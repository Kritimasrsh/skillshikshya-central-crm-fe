import {
  AlarmClock,
  Ban,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  CircleAlert,
  Maximize2,
  MessageCircle,
  Phone,
  PhoneCall,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Chip } from "@/components/chips";
import { SourceIcon } from "@/components/source-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useRole } from "@/context/role";
import { CALL_OUTCOMES, CALL_OUTCOME_TONE } from "@/data/lead-lookups";
import { useLeadFollowups, useUpdateFollowup } from "@/hooks/use-followups";
import { useAddFollowup, useLead } from "@/hooks/use-leads";
import {
  followUpIso,
  formatDateTime,
  formatDateToNepalIso,
  formatDue,
  formatDuration,
  formatPhone,
  isAnyTime,
  isDueToday,
  isOverdue,
  morningOf,
  relativeToToday,
  splitFollowUp,
} from "@/lib/leads-format";
import { telHref, whatsappHref } from "@/lib/phone";
import { dayFromNow, minutesFromNow } from "@/lib/quick-times";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/pages/leads/components/lead-badges";
import { LogCallDialog } from "@/pages/leads/components/log-call-dialog";
import { PaymentDialog } from "@/pages/leads/components/enrollment-dialogs";
import { CallRecordingPlayer } from "@/pages/leads/components/voice-notes";
import type { Activity } from "@/types/leads";
import type { ApiFollowup } from "@/types/leads-api";
import { ScheduleFollowUpDialog } from "./schedule-follow-up-dialog";

export interface FollowUpTarget {
  leadId: string;
  leadApiId: number;
  followupId: number;
}

const HOUR = 60 * 60_000;

function Heading({ children, count }: { children: React.ReactNode; count?: number }) {
  return (
    <h3 className="font-headline mb-2 flex items-center gap-2 text-sm font-semibold">
      {children}
      {count != null && <span className="text-muted-foreground text-xs font-medium">{count}</span>}
    </h3>
  );
}

/** Where a follow-up stands: its word and colour. */
function stateOf(f: ApiFollowup): { label: string; tone: string } {
  if (f.status === "completed") return { label: "Completed", tone: "text-emerald-600 dark:text-emerald-400" };
  if (f.status === "cancelled") return { label: "Cancelled", tone: "text-muted-foreground" };
  if (f.status === "missed") return { label: "Missed", tone: "text-destructive" };
  if (isDueToday(f.scheduled_at)) return { label: "Due today", tone: "text-amber-600 dark:text-amber-400" };
  if (isOverdue(f.scheduled_at)) return { label: "Overdue", tone: "text-destructive" };
  return { label: "Upcoming", tone: "text-brand" };
}

type When = { date: string; time: string };
const CHIPS: { key: string; label: string; when: (time: string) => When }[] = [
  { key: "hour", label: "In 1 hour", when: () => minutesFromNow(60) },
  { key: "tomorrow", label: "Tomorrow", when: (time) => ({ date: dayFromNow(1), time }) },
  { key: "3days", label: "In 3 days", when: (time) => ({ date: dayFromNow(3), time }) },
  { key: "week", label: "Next week", when: (time) => ({ date: dayFromNow(7), time }) },
];

/** One-tap times, or a day and time picked by hand. `time` is kept for the day chips. */
function WhenPicker({
  value,
  onChange,
  time,
  withHour = true,
}: {
  value: When | null;
  onChange: (when: When | null) => void;
  time: string;
  withHour?: boolean;
}) {
  const [chip, setChip] = useState<string | null>(null);
  const chips = withHour ? CHIPS : CHIPS.filter((c) => c.key !== "hour");
  const pick = (key: string, when: When | null) => {
    setChip(key === chip ? null : key);
    onChange(key === chip ? null : when);
  };
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-1.5">
        {chips.map((c) => (
          <Chip key={c.key} active={chip === c.key} onClick={() => pick(c.key, c.when(time))}>
            {c.label}
          </Chip>
        ))}
        <Chip active={chip === "pick"} onClick={() => pick("pick", { date: dayFromNow(1), time })}>
          Pick a day
        </Chip>
      </div>
      {chip === "pick" && value && (
        <div className="grid grid-cols-2 gap-2">
          <Input type="date" value={value.date} onChange={(e) => onChange({ ...value, date: e.target.value })} />
          <Input type="time" value={value.time} onChange={(e) => onChange({ ...value, time: e.target.value })} />
        </div>
      )}
      {chip && chip !== "pick" && value && (
        <p className="text-muted-foreground text-xs">{formatDue(followUpIso(value.date, value.time))}</p>
      )}
    </div>
  );
}

/** The follow-up that was clicked: when, what for, and Complete / Move / Cancel. */
function ThisFollowUp({
  f,
  leadApiId,
  canAct,
  onPay,
  onSelect,
}: {
  f: ApiFollowup;
  leadApiId: number;
  canAct: boolean;
  onPay?: () => void;
  onSelect: (id: number) => void;
}) {
  const [mode, setMode] = useState<"complete" | "move" | null>(null);
  const [notes, setNotes] = useState(f.notes ?? "");
  const [next, setNext] = useState<When | null>(null);
  const [moveTo, setMoveTo] = useState<When | null>(null);
  const update = useUpdateFollowup();
  const add = useAddFollowup(leadApiId);
  const state = stateOf(f);
  const pending = f.status === "pending";
  const time = isAnyTime(f.scheduled_at) ? "" : splitFollowUp(f.scheduled_at).time;
  const busy = update.isPending || add.isPending;

  async function complete() {
    try {
      await update.mutateAsync({
        leadApiId,
        followupId: f.id,
        payload: { status: "completed", completed_at: formatDateToNepalIso(new Date()), notes: notes.trim() || null },
        done: "Follow-up completed",
      });
      if (next) {
        const at = followUpIso(next.date, next.time);
        const created = await add.mutateAsync({
          scheduled_at: at,
          assigned_to: f.assigned_to,
          purpose: f.purpose,
          reminder_at: next.time ? formatDateToNepalIso(new Date(new Date(at).getTime() - HOUR)) : morningOf(next.date),
          status: "pending",
        });
        onSelect(created.id);
      }
      setMode(null);
    } catch {
      // the hooks show the error
    }
  }

  function move() {
    if (!moveTo) return;
    update.mutate(
      {
        leadApiId,
        followupId: f.id,
        payload: { scheduled_at: followUpIso(moveTo.date, moveTo.time) },
        done: "Follow-up moved",
      },
      { onSuccess: () => setMode(null) },
    );
  }

  return (
    <div className="rounded-xl border">
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className={cn("text-xs font-semibold tracking-wide uppercase", state.tone)}>{state.label}</p>
            <p className="font-headline mt-0.5 text-lg font-semibold">{formatDue(f.scheduled_at)}</p>
            {pending && !isDueToday(f.scheduled_at) && (
              <p className="text-muted-foreground text-sm first-letter:uppercase">{relativeToToday(f.scheduled_at)}</p>
            )}
          </div>
          {f.enrollment != null && (
            <Badge variant="warning">
              <Wallet /> Payment
            </Badge>
          )}
        </div>
        {(f.purpose || f.enrollment_course_name) && (
          <p className="text-sm">
            {[f.purpose, f.enrollment != null ? f.enrollment_course_name : null].filter(Boolean).join(" · ")}
          </p>
        )}
        <dl className="text-muted-foreground grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
          <dt>Assigned to</dt>
          <dd className="text-foreground">{f.assigned_to_name ?? "—"}</dd>
          {pending && f.reminder_at && (
            <>
              <dt>Reminder</dt>
              <dd className="text-foreground">{formatDue(f.reminder_at)}</dd>
            </>
          )}
          {f.completed_at && (
            <>
              <dt>{f.status === "completed" ? "Completed" : "Closed"}</dt>
              <dd className="text-foreground">{formatDateTime(f.completed_at)}</dd>
            </>
          )}
          {f.created_at && (
            <>
              <dt>Scheduled</dt>
              <dd className="text-foreground">
                {[formatDateTime(f.created_at), f.created_by_name, f.call != null ? "from a call" : null]
                  .filter(Boolean)
                  .join(" · ")}
              </dd>
            </>
          )}
        </dl>
        {!pending && f.notes && <p className="bg-muted/50 rounded-lg p-2.5 text-sm whitespace-pre-wrap">{f.notes}</p>}
      </div>

      {pending && canAct && mode === null && (
        <div className="flex flex-wrap items-center gap-2 border-t p-3">
          <Button size="sm" variant="brand" onClick={() => setMode("complete")}>
            <CheckCircle2 /> Complete
          </Button>
          <Button size="sm" variant="outline" onClick={() => setMode("move")}>
            <AlarmClock /> Move
          </Button>
          {onPay && (
            <Button size="sm" variant="outline" onClick={onPay}>
              <Wallet /> Record payment
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            className="text-muted-foreground ml-auto"
            disabled={busy}
            onClick={() =>
              update.mutate({
                leadApiId,
                followupId: f.id,
                payload: { status: "cancelled" },
                done: "Follow-up cancelled",
              })
            }
          >
            <Ban /> Cancel
          </Button>
        </div>
      )}

      {pending && canAct && mode === "complete" && (
        <div className="grid gap-3 border-t p-3">
          <div className="grid gap-2">
            <Label>Outcome</Label>
            <Textarea rows={3} placeholder="What happened?" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>Next follow-up</Label>
            <WhenPicker value={next} onChange={setNext} time={time} withHour={false} />
          </div>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" disabled={busy} onClick={() => setMode(null)}>
              Back
            </Button>
            <Button size="sm" variant="brand" loading={busy} disabled={busy} onClick={() => void complete()}>
              Complete
            </Button>
          </div>
        </div>
      )}

      {pending && canAct && mode === "move" && (
        <div className="grid gap-3 border-t p-3">
          <Label>Move to</Label>
          <WhenPicker value={moveTo} onChange={setMoveTo} time={time} />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" disabled={busy} onClick={() => setMode(null)}>
              Back
            </Button>
            <Button size="sm" variant="brand" loading={busy} disabled={busy || !moveTo?.date} onClick={move}>
              Move
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

type HistoryItem =
  | { kind: "followup"; at: string; f: ApiFollowup }
  | { kind: "call"; at: string; call: Activity };

const FOLLOWUP_ICON = { completed: CheckCircle2, cancelled: Ban, missed: CircleAlert } as const;

function HistoryRow({ item, leadApiId, onSelect }: { item: HistoryItem; leadApiId: number; onSelect: (id: number) => void }) {
  if (item.kind === "call") {
    const c = item.call;
    const outcome = CALL_OUTCOMES.find((o) => o.value === c.outcome)?.label;
    return (
      <li className="flex gap-3 py-2.5">
        <PhoneCall className="text-muted-foreground mt-0.5 size-4 shrink-0" />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5 text-sm">
            <span className="font-medium">{c.direction === "inbound" ? "Inbound call" : "Call"}</span>
            {outcome && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-px text-xs font-medium",
                  CALL_OUTCOME_TONE[c.outcome ?? ""] ?? "bg-muted text-muted-foreground",
                )}
              >
                {outcome}
              </span>
            )}
          </div>
          <p className="text-muted-foreground text-xs">
            {[formatDateTime(c.at), c.performedBy, c.durationSeconds ? formatDuration(c.durationSeconds) : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {c.notes && <p className="text-sm whitespace-pre-wrap">{c.notes}</p>}
          {c.recording && c.apiCallId != null && (
            <CallRecordingPlayer leadId={leadApiId} callId={c.apiCallId} seconds={c.recording.durationSeconds} />
          )}
        </div>
      </li>
    );
  }
  const f = item.f;
  const state = stateOf(f);
  const Icon = FOLLOWUP_ICON[f.status as keyof typeof FOLLOWUP_ICON] ?? CalendarClock;
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(f.id)}
        className="hover:bg-accent/50 -mx-2 flex w-[calc(100%+1rem)] cursor-pointer gap-3 rounded-lg px-2 py-2.5 text-left"
      >
        <Icon className={cn("mt-0.5 size-4 shrink-0", state.tone)} />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm">
            <span className="font-medium">Follow-up {state.label.toLowerCase()}</span>
            {f.purpose && <span className="text-muted-foreground"> · {f.purpose}</span>}
          </p>
          <p className="text-muted-foreground text-xs">
            {[`Due ${formatDue(f.scheduled_at)}`, f.assigned_to_name].filter(Boolean).join(" · ")}
          </p>
          {f.notes && <p className="line-clamp-3 text-sm whitespace-pre-wrap">{f.notes}</p>}
        </div>
      </button>
    </li>
  );
}

/** Opened from a follow-up: the lead, this follow-up and its actions, what else is coming, and the history. */
export function FollowUpPanel({
  target,
  open,
  onClose,
}: {
  /** Kept while the panel slides out, so it does not go blank. */
  target: FollowUpTarget | null;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Sheet open={open && target != null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-lg" aria-describedby={undefined}>
        {target && <PanelBody key={`${target.leadApiId}-${target.followupId}`} target={target} />}
      </SheetContent>
    </Sheet>
  );
}

const HISTORY_SHOWN = 6;

function PanelBody({ target }: { target: FollowUpTarget }) {
  const { can } = useRole();
  const { lead, isLoading } = useLead(target.leadId);
  const followupsQ = useLeadFollowups(target.leadApiId);
  const [selectedId, setSelectedId] = useState(target.followupId);
  const [dialog, setDialog] = useState<"log_call" | "payment" | "add" | null>(null);
  const [allHistory, setAllHistory] = useState(false);

  const all = followupsQ.data?.results ?? [];
  const current = all.find((f) => f.id === selectedId);
  const upcoming = all
    .filter((f) => f.status === "pending" && f.id !== selectedId)
    .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime());
  const history: HistoryItem[] = [
    ...all
      .filter((f) => f.status !== "pending" && f.id !== selectedId)
      .map((f) => ({ kind: "followup" as const, at: f.completed_at ?? f.scheduled_at, f })),
    ...(lead?.activities ?? []).filter((a) => a.type === "call").map((call) => ({ kind: "call" as const, at: call.at, call })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  const shown = allHistory ? history : history.slice(0, HISTORY_SHOWN);

  const canAct = can("followups.complete");
  const canLog = can("leads.log_activity");
  const course =
    lead?.courseInterests.find((c) => c.isPrimary)?.courseName ?? lead?.courseInterests[0]?.courseName;

  if (isLoading || followupsQ.isLoading) {
    return (
      <>
        <SheetHeader className="pr-24">
          <SheetTitle className="sr-only">Follow-up</SheetTitle>
          <Skeleton className="h-12 w-56" />
        </SheetHeader>
        <SheetBody className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-32 w-full" />
        </SheetBody>
      </>
    );
  }

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="text-muted-foreground absolute top-3.5 right-12 size-8"
        title="Open lead"
        asChild
      >
        <Link to={`/leads/${target.leadId}`} aria-label="Open lead">
          <Maximize2 className="size-4" />
        </Link>
      </Button>

      <SheetHeader className="gap-2 pr-24">
        <SheetTitle className="truncate">{lead?.fullName ?? "Follow-up"}</SheetTitle>
        {lead && (
          <>
            <div className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-sm">
              <SourceIcon name={lead.sourceName} campaign={lead.campaign} />
              <span className="truncate">
                {[lead.primaryPhone ? formatPhone(lead.primaryPhone) : null, course].filter(Boolean).join(" · ") || "—"}
              </span>
            </div>
            {lead.statusName && (
              <div>
                <StatusBadge name={lead.statusName} color={lead.statusColor} />
              </div>
            )}
          </>
        )}
      </SheetHeader>

      <SheetBody className="space-y-6">
        {lead && (
          <div className="grid grid-cols-3 gap-2">
            {lead.primaryPhone && (
              <>
                <Button variant="outline" asChild>
                  <a href={telHref(lead.primaryPhone)}>
                    <Phone /> Call
                  </a>
                </Button>
                <Button variant="outline" asChild>
                  <a href={whatsappHref(lead.primaryPhone)} target="_blank" rel="noopener noreferrer">
                    <MessageCircle /> WhatsApp
                  </a>
                </Button>
              </>
            )}
            {canLog && (
              <Button variant="outline" onClick={() => setDialog("log_call")}>
                <PhoneCall /> Log call
              </Button>
            )}
          </div>
        )}

        <section>
          <Heading>This follow-up</Heading>
          {current ? (
            <ThisFollowUp
              key={current.id}
              f={current}
              leadApiId={target.leadApiId}
              canAct={canAct}
              onPay={current.enrollment != null && can("payment.record") ? () => setDialog("payment") : undefined}
              onSelect={setSelectedId}
            />
          ) : (
            <p className="text-muted-foreground text-sm">This follow-up is no longer there.</p>
          )}
        </section>

        {upcoming.length > 0 && (
          <section>
            <Heading count={upcoming.length}>Upcoming</Heading>
            <ul className="divide-y rounded-xl border">
              {upcoming.map((f) => {
                const state = stateOf(f);
                return (
                  <li key={f.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(f.id)}
                      className="hover:bg-accent/50 flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-left"
                    >
                      <CalendarClock className={cn("size-4 shrink-0", state.tone)} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{f.purpose ?? "Follow-up"}</p>
                        <p className="text-muted-foreground truncate text-xs">
                          {[formatDue(f.scheduled_at), f.assigned_to_name].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      <span className={cn("shrink-0 text-xs font-medium", state.tone)}>
                        {relativeToToday(f.scheduled_at)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section>
          <Heading count={history.length}>History</Heading>
          {history.length === 0 ? (
            <p className="text-muted-foreground text-sm">No calls or past follow-ups yet</p>
          ) : (
            <>
              <ul className="divide-y">
                {shown.map((item) => (
                  <HistoryRow
                    key={item.kind === "call" ? item.call.id : `fu-${item.f.id}`}
                    item={item}
                    leadApiId={target.leadApiId}
                    onSelect={setSelectedId}
                  />
                ))}
              </ul>
              {history.length > HISTORY_SHOWN && (
                <Button variant="ghost" size="sm" className="mt-1 w-full" onClick={() => setAllHistory((v) => !v)}>
                  {allHistory ? "Show less" : `Show all ${history.length}`}
                </Button>
              )}
            </>
          )}
        </section>
      </SheetBody>

      <SheetFooter>
        <Button variant="outline" className="flex-1" asChild>
          <Link to={`/leads/${target.leadId}`}>
            <Maximize2 /> Open lead
          </Link>
        </Button>
        {canAct && (
          <Button variant="brand" className="flex-1" onClick={() => setDialog("add")}>
            <CalendarPlus /> Add follow-up
          </Button>
        )}
      </SheetFooter>

      <LogCallDialog
        open={dialog === "log_call"}
        onClose={() => setDialog(null)}
        lead={{ apiId: target.leadApiId, fullName: lead?.fullName, primaryPhone: lead?.primaryPhone }}
      />
      <ScheduleFollowUpDialog
        open={dialog === "add"}
        onClose={() => setDialog(null)}
        leadApiId={target.leadApiId}
        leadName={lead?.fullName}
      />
      {current?.enrollment != null && (
        <PaymentDialog
          open={dialog === "payment"}
          onClose={() => setDialog(null)}
          leadId={target.leadApiId}
          leadName={lead?.fullName}
          converted
          enrollmentApiId={current.enrollment}
        />
      )}
    </>
  );
}
