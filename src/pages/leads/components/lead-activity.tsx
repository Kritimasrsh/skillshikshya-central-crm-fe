import { MessageCircle, PhoneCall, StickyNote, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/auth";
import { CALL_OUTCOMES } from "@/data/lead-lookups";
import { useAddActivity } from "@/hooks/use-leads";
import { useLeadTimeline } from "@/hooks/use-voice-notes";
import { formatDateTime } from "@/lib/leads-format";
import { cn } from "@/lib/utils";
import type { ApiActivityType } from "@/types/leads-api";
import { DurationField, RecordingPicker } from "./call-form-fields";
import { ICONS, TONES } from "./timeline-kinds";
import { type CallDraft, EMPTY_CALL, useLogCall } from "./use-log-call";
import { CallRecordingPlayer, VoiceNotePlayer } from "./voice-notes";

type Kind = "note" | "call" | "whatsapp" | "meeting";

const KINDS: { value: Kind; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: "note", label: "Note", icon: StickyNote },
  { value: "call", label: "Call", icon: PhoneCall },
  { value: "whatsapp", label: "WhatsApp", icon: MessageCircle },
  { value: "meeting", label: "Meeting", icon: Users },
];

const TITLES: Record<Exclude<Kind, "call">, string> = {
  note: "Note",
  whatsapp: "WhatsApp chat",
  meeting: "Meeting",
};

const PLACEHOLDERS: Record<Kind, string> = {
  note: "Write a note…",
  call: "What did the caller say?",
  whatsapp: "What was said on WhatsApp?",
  meeting: "What was discussed?",
};

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors [&_svg]:size-3.5",
        active
          ? "border-brand-container bg-brand-fixed-dim/20 text-brand-container"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

/** Add a note, a WhatsApp chat or a meeting to the lead's activity, or log a call. */
export function ActivityComposer({ lead }: { lead: { apiId?: number; primaryPhone?: string } }) {
  const { hasPerm } = useAuth();
  const canNote = hasPerm("lead.add_leadactivity");
  const canCall = hasPerm("lead.add_leadcall");
  const kinds = KINDS.filter((k) => (k.value === "call" ? canCall : canNote));
  const [kind, setKind] = useState<Kind>(canNote ? "note" : "call");
  const [text, setText] = useState("");
  const [call, setCall] = useState<CallDraft>(EMPTY_CALL);
  const addActivity = useAddActivity(lead.apiId);
  const logCall = useLogCall(lead);

  if (kinds.length === 0 || lead.apiId == null) return null;

  const setC = <K extends keyof CallDraft>(k: K, v: CallDraft[K]) => setCall((c) => ({ ...c, [k]: v }));
  const saving = addActivity.isPending || logCall.saving;

  async function post() {
    if (kind === "call") {
      if (!(await logCall.log({ ...call, notes: text }))) return;
      setCall(EMPTY_CALL);
      setText("");
      return;
    }
    if (!text.trim()) {
      toast.error("Write something first.");
      return;
    }
    addActivity.mutate(
      {
        activity_type: kind as ApiActivityType,
        title: TITLES[kind],
        description: text.trim(),
        activity_at: new Date().toISOString(),
      },
      {
        onSuccess: () => {
          toast.success(`${TITLES[kind]} added`);
          setText("");
        },
      },
    );
  }

  return (
    <div className="space-y-3 rounded-lg border p-3">
      {kinds.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {kinds.map((k) => (
            <Chip key={k.value} active={kind === k.value} onClick={() => setKind(k.value)}>
              <k.icon /> {k.label}
            </Chip>
          ))}
        </div>
      )}

      {kind === "call" && (
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3">
            <Select value={call.direction} onValueChange={(v) => setC("direction", v as CallDraft["direction"])}>
              <SelectTrigger aria-label="Direction">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="outbound">Outbound</SelectItem>
                <SelectItem value="inbound">Inbound</SelectItem>
              </SelectContent>
            </Select>
            <Select value={call.outcome} onValueChange={(v) => setC("outcome", v)}>
              <SelectTrigger aria-label="Outcome">
                <SelectValue placeholder="Outcome" />
              </SelectTrigger>
              <SelectContent>
                {CALL_OUTCOMES.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DurationField value={call.duration} onChange={(v) => setC("duration", v)} />
        </div>
      )}

      <Textarea
        rows={kind === "call" ? 2 : 3}
        placeholder={PLACEHOLDERS[kind]}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />

      {kind === "call" && <RecordingPicker file={call.recording} onChange={(f) => setC("recording", f)} />}

      <div className="flex justify-end">
        <Button size="sm" variant="brand" loading={saving} disabled={saving} onClick={() => void post()}>
          {kind === "call" ? "Log call" : "Post"}
        </Button>
      </div>
    </div>
  );
}

/** The newest few items of the lead's activity, for the side panel. */
export function RecentActivity({ leadId, limit = 6 }: { leadId: number; limit?: number }) {
  const { data, isLoading } = useLeadTimeline(leadId);
  if (isLoading) return <Skeleton className="h-32 w-full rounded-lg" />;
  const items = (data ?? []).slice(0, limit);
  if (items.length === 0) return <p className="text-muted-foreground text-sm">No activity yet</p>;

  return (
    <ol className="space-y-3">
      {items.map((i) => {
        const Icon = ICONS[i.kind] ?? StickyNote;
        return (
          <li key={i.id} className="flex gap-3">
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full",
                TONES[i.kind] ?? "bg-muted text-muted-foreground",
              )}
            >
              <Icon className="size-3.5" />
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm font-medium">
                {i.title}
                {i.course && <span className="text-muted-foreground font-normal"> · {i.course}</span>}
              </p>
              {i.detail && <p className="text-muted-foreground line-clamp-2 text-sm">{i.detail}</p>}
              {i.voice_note != null && <VoiceNotePlayer leadId={leadId} id={i.voice_note} seconds={i.duration_seconds} />}
              {i.call_recording != null && (
                <CallRecordingPlayer leadId={leadId} callId={i.call_recording} />
              )}
              <p className="text-muted-foreground text-xs">{[i.by, formatDateTime(i.at)].filter(Boolean).join(" · ")}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
