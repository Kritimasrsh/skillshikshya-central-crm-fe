import { useAuth } from "@/context/auth";
import { useAddCall, useUploadCallRecording } from "@/hooks/use-leads";
import { fileSeconds } from "@/lib/audio-waveform";
import { followUpIso } from "@/lib/leads-format";

export interface CallDraft {
  direction: "outbound" | "inbound";
  outcome: string;
  /** Minutes, as typed ("0.5" for 30 seconds). */
  duration: string;
  recording: File | null;
  notes: string;
  nextDate: string;
  nextTime: string;
  nextAction: string;
}

export const EMPTY_CALL: CallDraft = {
  direction: "outbound",
  outcome: "interested",
  duration: "",
  recording: null,
  notes: "",
  nextDate: "",
  nextTime: "",
  nextAction: "",
};

/**
 * Log a call on a lead, then upload its recording if one was picked. The
 * call is kept even if the recording fails (it can be added from Edit call).
 * `log` resolves true once the call is saved.
 */
export function useLogCall(lead: { apiId?: number; primaryPhone?: string } | null) {
  const { user } = useAuth();
  const addCall = useAddCall(lead?.apiId);
  const uploadRecording = useUploadCallRecording(lead?.apiId);

  async function log(call: CallDraft): Promise<boolean> {
    if (lead?.apiId == null) return false;
    const seconds = call.duration ? Math.round(Number(call.duration) * 60) : 0;
    let saved;
    try {
      saved = await addCall.mutateAsync({
        call_timestamp: new Date().toISOString(),
        caller: user?.id ?? null,
        direction: call.direction,
        outcome: call.outcome || null,
        duration_seconds: seconds,
        notes: call.notes.trim() || null,
        next_followup_at: call.nextDate ? followUpIso(call.nextDate, call.nextTime) : null,
        next_action: call.nextAction.trim() || null,
        phone_number: lead.primaryPhone ?? null,
      });
    } catch {
      return false; // the hook shows the error
    }
    if (call.recording) {
      const recordingSeconds = await fileSeconds(call.recording);
      await uploadRecording
        .mutateAsync({ callId: saved.id, file: call.recording, durationSeconds: recordingSeconds })
        .catch(() => undefined);
    }
    return true;
  }

  return { log, saving: addCall.isPending || uploadRecording.isPending };
}
