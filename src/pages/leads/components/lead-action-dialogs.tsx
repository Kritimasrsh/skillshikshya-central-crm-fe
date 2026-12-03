import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/auth";
import { CALL_OUTCOMES } from "@/data/lead-lookups";
import { formatDateToNepalIso, followUpIso, morningOf } from "@/lib/leads-format";
import { useAddFollowup, useAssignLead } from "@/hooks/use-leads";
import { useCounselors } from "@/hooks/use-users";
import { DurationField, FollowUpWhenFields, RecordingPicker } from "./call-form-fields";
import { EnrollDialog } from "./enroll-dialog";
import { PaymentDialog } from "./enrollment-dialogs";
import { type CallDraft, EMPTY_CALL, useLogCall } from "./use-log-call";

export type LeadAction = "log_call" | "follow_up" | "assign" | "convert" | "payment" | null;

/** Minimal shape the dialogs need — satisfied by both Lead and LeadListItem. */
export interface LeadActionTarget {
  fullName: string;
  assignedTo: string | null;
  assignedToName?: string;
  /** Numeric backend id — required to persist actions on the live path. */
  apiId?: number;
  primaryPhone?: string;
  isConverted?: boolean;
  primaryCourseId?: number | string | null;
}

interface Props {
  action: LeadAction;
  lead: LeadActionTarget | null;
  onClose: () => void;
}

type CallForm = CallDraft;

interface FollowUpForm {
  date: string;
  time: string;
  assignedTo: string;
  purpose: string;
  reminder: "30m" | "1h" | "1d";
}

const EMPTY_FU: FollowUpForm = { date: "", time: "", assignedTo: "", purpose: "", reminder: "1h" };

const REMINDER_OFFSETS_MS: Record<FollowUpForm["reminder"], number> = {
  "30m": 30 * 60_000,
  "1h": 60 * 60_000,
  "1d": 24 * 60 * 60_000,
};

/**
 * All lead quick-actions live here. This is the static phase: the forms are
 * laid out with the fields the real workflow needs, but Save only shows a
 * toast — no mutation is performed.
 */
export function LeadActionDialogs({ action, lead, onClose }: Props) {
  const name = lead?.fullName ?? "lead";
  const { user } = useAuth();
  const logCall = useLogCall(lead);
  const addFollowup = useAddFollowup(lead?.apiId);
  const assignLead = useAssignLead();
  const counselorsQ = useCounselors("", undefined, action != null);
  const [call, setCall] = useState<CallForm>(EMPTY_CALL);
  const [fu, setFu] = useState<FollowUpForm>(EMPTY_FU);
  const [assignTo, setAssignTo] = useState("");

  // Pre-select the current owner when the Assign dialog opens.
  useEffect(() => {
    if (action === "assign") setAssignTo(lead?.assignedTo ?? "");
  }, [action, lead?.assignedTo]);
  const setC = <K extends keyof CallForm>(k: K, v: CallForm[K]) =>
    setCall((c) => ({ ...c, [k]: v }));
  const setF = <K extends keyof FollowUpForm>(k: K, v: FollowUpForm[K]) =>
    setFu((f) => ({ ...f, [k]: v }));

  // Counselors (Counselor role) the lead can be given to.
  const counselorOptions = (counselorsQ.data?.results ?? []).map((u) => ({ value: String(u.id), label: u.name }));
  // Default the follow-up owner to the lead's counsellor, else the current user.
  const fuAssigned = fu.assignedTo || lead?.assignedTo || (user?.id != null ? String(user.id) : "");

  const savingCall = logCall.saving;
  const courseId = lead?.primaryCourseId != null && lead.primaryCourseId !== "" ? Number(lead.primaryCourseId) : null;

  async function submitCall() {
    if (!(await logCall.log(call))) return;
    setCall(EMPTY_CALL);
    onClose();
  }

  function submitFollowUp() {
    if (lead?.apiId == null) return;
    if (!fu.date) {
      toast.error("Pick a date for the follow-up.");
      return;
    }
    const scheduledAt = followUpIso(fu.date, fu.time);
    addFollowup.mutate(
      {
        scheduled_at: scheduledAt,
        assigned_to: fuAssigned ? Number(fuAssigned) : null,
        purpose: fu.purpose.trim() || null,
        reminder_at: fu.time
          ? formatDateToNepalIso(new Date(new Date(scheduledAt).getTime() - REMINDER_OFFSETS_MS[fu.reminder]))
          : morningOf(fu.date),
        status: "pending",
      },
      {
        onSuccess: () => {
          setFu(EMPTY_FU);
          onClose();
        },
      },
    );
  }

  return (
    <>
      {/* Log Call */}
      <Dialog open={action === "log_call"} onOpenChange={(o) => !o && onClose()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log a call — {name}</DialogTitle>
            <DialogDescription>Record the outcome of this call on the lead timeline.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Direction</Label>
                <Select value={call.direction} onValueChange={(v) => setC("direction", v as CallForm["direction"])}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="outbound">Outbound</SelectItem>
                    <SelectItem value="inbound">Inbound</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Outcome</Label>
                <Select value={call.outcome} onValueChange={(v) => setC("outcome", v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select outcome" />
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
            </div>
            <div className="grid grid-cols-2 items-start gap-4">
              <DurationField value={call.duration} onChange={(v) => setC("duration", v)} />
              <RecordingPicker file={call.recording} onChange={(f) => setC("recording", f)} />
            </div>
            <div className="grid gap-2">
              <Label>Notes</Label>
              <Textarea
                rows={3}
                placeholder="What did the caller say?"
                value={call.notes}
                onChange={(e) => setC("notes", e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FollowUpWhenFields
                dateLabel="Next follow-up"
                date={call.nextDate}
                time={call.nextTime}
                onDate={(v) => setC("nextDate", v)}
                onTime={(v) => setC("nextTime", v)}
              />
            </div>
            <div className="grid gap-2">
              <Label>Next action</Label>
              <Input
                placeholder="e.g. Send fee plan on WhatsApp"
                value={call.nextAction}
                onChange={(e) => setC("nextAction", e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={onClose} disabled={savingCall}>
              Cancel
            </Button>
            <Button loading={savingCall} variant="brand" onClick={() => void submitCall()} disabled={savingCall}>
              Log call
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add follow-up */}
      <Dialog open={action === "follow_up"} onOpenChange={(o) => !o && onClose()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule follow-up — {name}</DialogTitle>
            <DialogDescription>Set the next touchpoint and its purpose.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <FollowUpWhenFields
                required
                date={fu.date}
                time={fu.time}
                onDate={(v) => setF("date", v)}
                onTime={(v) => setF("time", v)}
              />
            </div>
            <div className="grid gap-2">
              <Label>Assigned to</Label>
              <Select value={fuAssigned} onValueChange={(v) => setF("assignedTo", v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select counselor" />
                </SelectTrigger>
                <SelectContent>
                  {counselorOptions.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Purpose</Label>
              <Textarea
                rows={3}
                placeholder="e.g. Confirm preferred batch and share fee structure"
                value={fu.purpose}
                onChange={(e) => setF("purpose", e.target.value)}
              />
            </div>
            {fu.time && (
            <div className="grid gap-2">
              <Label>Reminder</Label>
              <Select value={fu.reminder} onValueChange={(v) => setF("reminder", v as FollowUpForm["reminder"])}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30m">30 minutes before</SelectItem>
                  <SelectItem value="1h">1 hour before</SelectItem>
                  <SelectItem value="1d">1 day before</SelectItem>
                </SelectContent>
              </Select>
            </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={onClose} disabled={addFollowup.isPending}>
              Cancel
            </Button>
            <Button loading={addFollowup.isPending} variant="brand" onClick={submitFollowUp} disabled={addFollowup.isPending}>
              Schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign */}
      <Dialog open={action === "assign"} onOpenChange={(o) => !o && onClose()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign lead — {name}</DialogTitle>
            <DialogDescription>
              Currently{" "}
              {lead?.assignedTo
                ? `assigned to ${lead.assignedToName ?? "Not yet assigned"}`
                : "in the unassigned pool"}
              .
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label required>Counselor</Label>
              <Select value={assignTo || undefined} onValueChange={setAssignTo}>
                <SelectTrigger>
                  <SelectValue placeholder={counselorsQ.isFetching ? "Loading counselors…" : "Select counselor"} />
                </SelectTrigger>
                <SelectContent>
                  {counselorOptions.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={onClose} disabled={assignLead.isPending}>
              Cancel
            </Button>
            <Button loading={assignLead.isPending}
              variant="brand"
              disabled={assignLead.isPending}
              onClick={() => {
                if (lead?.apiId == null) return;
                if (!assignTo) {
                  toast.error("Select a counselor.");
                  return;
                }
                assignLead.mutate(
                  { id: lead.apiId, counselorId: Number(assignTo) },
                  { onSuccess: () => onClose() },
                );
              }}
            >
              Assign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <EnrollDialog
        open={action === "convert"}
        onClose={onClose}
        leadId={lead?.apiId}
        leadName={lead?.fullName}
        primaryCourseId={courseId}
        converted={!!lead?.isConverted}
        usePending
      />
      <PaymentDialog
        open={action === "payment"}
        onClose={onClose}
        leadId={lead?.apiId}
        leadName={lead?.fullName}
        primaryCourseId={courseId}
        converted={!!lead?.isConverted}
      />
    </>
  );
}
