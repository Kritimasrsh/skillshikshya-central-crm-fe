import { CalendarPlus, CheckCircle2, GraduationCap, Skull, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Chip } from "@/components/chips";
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
import { Textarea } from "@/components/ui/textarea";
import { useRole } from "@/context/role";
import { useCompleteFollowup } from "@/hooks/use-followups";
import { useLeadStatuses } from "@/hooks/use-lead-config";
import { DEAD_REASONS } from "@/lib/dead-reasons";
import { followUpIso, formatDateToNepalIso, morningOf } from "@/lib/leads-format";
import { cn } from "@/lib/utils";
import { SuggestionChips } from "@/pages/leads/components/call-form-fields";
import { EnrollDialog } from "@/pages/leads/components/enroll-dialog";
import type { ApiFollowup, ApiFollowupNext } from "@/types/leads-api";
import { type When, WhenPicker } from "./when-picker";

const HOUR = 60 * 60_000;
const HAPPENED = ["Talked", "Call not received", "Will visit office", "Needs time to decide", "Asked for fee details"];

/** The follow-up being completed and the lead it is for. */
export interface CompleteTarget {
  leadApiId: number;
  followupId: number;
  leadName: string;
  purpose?: string | null;
  /** The follow-up's time of day ("" for any time), kept for the next one. */
  time?: string;
  isConverted?: boolean;
  statusId?: number | null;
  courseId?: number | null;
}

interface Choice {
  key: ApiFollowupNext;
  label: string;
  icon: LucideIcon;
  tone: string;
}

const CHOICES: Choice[] = [
  { key: "follow_up", label: "Next follow-up", icon: CalendarPlus, tone: "text-brand" },
  { key: "student", label: "Convert to student", icon: GraduationCap, tone: "text-emerald-600 dark:text-emerald-400" },
  { key: "dead", label: "Move to Dead leads", icon: Skull, tone: "text-destructive" },
  { key: "done", label: "Nothing more", icon: CheckCircle2, tone: "text-muted-foreground" },
];

const SAVE_LABEL: Record<ApiFollowupNext, string> = {
  follow_up: "Complete and set next",
  student: "Complete and convert",
  dead: "Complete and move",
  done: "Complete",
};

/**
 * Complete a follow-up: what happened, the lead's status, and what comes
 * next — another follow-up, Convert to student, Dead leads, or nothing.
 * Convert to student opens right after.
 */
export function CompleteFollowUpDialog({
  open,
  onClose,
  target,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  target: CompleteTarget | null;
  /** After saving, with the new follow-up when one was set. */
  onDone?: (next: ApiFollowup | null) => void;
}) {
  const [converting, setConverting] = useState<CompleteTarget | null>(null);
  return (
    <>
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          {target && (
            <CompleteForm
              key={target.followupId}
              target={target}
              onCancel={onClose}
              onSaved={(next, followup) => {
                onClose();
                onDone?.(followup);
                if (next === "student") setConverting(target);
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <EnrollDialog
        open={converting != null}
        onClose={() => setConverting(null)}
        leadId={converting?.leadApiId}
        leadName={converting?.leadName}
        primaryCourseId={converting?.courseId ?? null}
        usePending
      />
    </>
  );
}

/** The dialog's fields; mounted on each open, so it starts empty. */
function CompleteForm({
  target,
  onCancel,
  onSaved,
}: {
  target: CompleteTarget;
  onCancel: () => void;
  onSaved: (next: ApiFollowupNext, followup: ApiFollowup | null) => void;
}) {
  const { can } = useRole();
  const complete = useCompleteFollowup();
  const statusesQ = useLeadStatuses(true);
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<number | null>(null);
  const [next, setNext] = useState<ApiFollowupNext>(() => (can("followups.add") ? "follow_up" : "done"));
  const [when, setWhen] = useState<When | null>(null);
  const [purpose, setPurpose] = useState(target.purpose ?? "");
  const [reason, setReason] = useState("");

  const choices = CHOICES.filter((c) => {
    if (c.key === "follow_up") return can("followups.add");
    if (c.key === "student") return !target.isConverted && (can("enrollment.create") || can("enrollment.manage"));
    if (c.key === "dead") return !target.isConverted && can("leads.edit");
    return true;
  });

  const statuses = (statusesQ.data?.results ?? []).filter((s) => s.is_active);
  const ready = next === "follow_up" ? !!when?.date : next === "dead" ? !!reason.trim() : true;

  function save() {
    if (!ready) return;
    const at = next === "follow_up" && when ? followUpIso(when.date, when.time) : undefined;
    complete.mutate(
      {
        leadApiId: target.leadApiId,
        followupId: target.followupId,
        body: {
          next,
          notes: notes.trim(),
          status,
          ...(at &&
            when && {
              scheduled_at: at,
              reminder_at: when.time ? formatDateToNepalIso(new Date(new Date(at).getTime() - HOUR)) : morningOf(when.date),
              purpose: purpose.trim() || null,
            }),
          ...(next === "dead" && { dead_reason: reason.trim() }),
        },
      },
      { onSuccess: (data) => onSaved(next, data.next_followup) },
    );
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Complete follow-up</DialogTitle>
        <DialogDescription className="truncate">
          {[target.leadName, target.purpose].filter(Boolean).join(" · ")}
        </DialogDescription>
      </DialogHeader>
      <form
        id="complete-follow-up"
        className="grid gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div className="grid gap-2">
          <Label htmlFor="followup-happened">What happened?</Label>
          <SuggestionChips options={HAPPENED} value={notes} onChange={setNotes} />
          <Textarea
            id="followup-happened"
            rows={2}
            value={notes}
            placeholder="What happened?"
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        {statuses.length > 0 && (
          <div className="grid gap-2">
            <Label>Status</Label>
            <div className="flex flex-wrap gap-1.5">
              {statuses.map((s) => {
                const current = s.id === target.statusId;
                return (
                  <Chip
                    key={s.id}
                    active={status === s.id}
                    disabled={current}
                    title={current ? "Current status" : undefined}
                    onClick={() => setStatus(status === s.id ? null : s.id)}
                  >
                    <span className="size-2 rounded-full" style={{ backgroundColor: s.color || "#64748b" }} />
                    {s.name}
                  </Chip>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid gap-2">
          <Label>What next?</Label>
          <div role="radiogroup" aria-label="What next?" className="grid grid-cols-2 gap-2">
            {choices.map((c) => {
              const Icon = c.icon;
              const picked = next === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  role="radio"
                  aria-checked={picked}
                  onClick={() => setNext(c.key)}
                  className={cn(
                    "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition-colors",
                    picked
                      ? "border-brand bg-brand/5 ring-brand/30 ring-2"
                      : "hover:bg-accent/60 hover:border-foreground/20",
                  )}
                >
                  <Icon className={cn("size-4 shrink-0", c.tone)} />
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        {next === "follow_up" && (
          <div className="grid gap-3 rounded-lg border p-3">
            <div className="grid gap-2">
              <Label>When</Label>
              <WhenPicker value={when} onChange={setWhen} time={target.time ?? ""} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="followup-next-purpose">Purpose</Label>
              <Input
                id="followup-next-purpose"
                value={purpose}
                placeholder="Purpose"
                onChange={(e) => setPurpose(e.target.value)}
              />
            </div>
          </div>
        )}

        {next === "dead" && (
          <div className="grid gap-2 rounded-lg border p-3">
            <Label htmlFor="followup-dead-reason" required>
              Reason
            </Label>
            <div className="flex flex-wrap gap-1.5">
              {DEAD_REASONS.map((r) => (
                <Chip key={r} active={reason.trim() === r} onClick={() => setReason(r)}>
                  {r}
                </Chip>
              ))}
            </div>
            <Input
              id="followup-dead-reason"
              value={reason}
              maxLength={255}
              placeholder="Reason"
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
        )}
      </form>

      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="submit"
          form="complete-follow-up"
          variant={next === "dead" ? "destructive" : "brand"}
          disabled={!ready}
          loading={complete.isPending}
        >
          {SAVE_LABEL[next]}
        </Button>
      </DialogFooter>
    </>
  );
}
