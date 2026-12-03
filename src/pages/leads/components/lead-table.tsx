import {
  CalendarCheck,
  CalendarPlus,
  Copy,
  GraduationCap,
  MessageCircle,
  MoreHorizontal,
  NotebookPen,
  PencilLine,
  Phone,
  PhoneCall,
  Presentation,
  StickyNote,
  Tag,
  Trash2,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SourceIcon } from "@/components/source-icon";
import { useAssignLead } from "@/hooks/use-leads";
import { useLeadStatuses } from "@/hooks/use-lead-config";
import { useChangeLeadStatus } from "@/hooks/use-lead-status-change";
import { useCounselors } from "@/hooks/use-users";
import { CALL_OUTCOMES, CALL_OUTCOME_TONE } from "@/data/lead-lookups";
import { formatDate, formatDateTime, formatDue, formatPhone, formatTime, isDueToday, isOverdue, relativeToToday, timeAgo } from "@/lib/leads-format";
import { telHref, whatsappHref } from "@/lib/phone";
import { cn } from "@/lib/utils";
import type { LeadListItem } from "@/types/leads";
import type { LeadAction } from "./lead-action-dialogs";
import { StatusBadge } from "./lead-badges";

export type LeadTab = "new" | "responded";

interface Props {
  leads: LeadListItem[];
  /** New: leads nobody has answered yet. Responded: the rest. */
  tab: LeadTab;
  selected: Set<string>;
  /** The lead open in the side panel. */
  openId?: string | null;
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  onOpen: (id: string) => void;
  onAction: (action: LeadAction, id: string) => void;
  can: {
    edit: boolean;
    delete: boolean;
    assign: boolean;
    logActivity: boolean;
    /** Make a lead a student (or confirm its pending enrollment). */
    convert: boolean;
    /** Record a payment for a student. */
    pay: boolean;
  };
}

function copyPhone(phone: string) {
  void navigator.clipboard.writeText(phone).then(
    () => toast.success("Phone copied"),
    () => toast.error("Could not copy"),
  );
}

/** When a new lead came in: the date, with the time below. */
function Arrived({ at }: { at: string }) {
  return (
    <div title={formatDateTime(at)}>
      <p className="text-sm tabular-nums">{formatDate(at)}</p>
      <p className="text-muted-foreground text-xs tabular-nums">{formatTime(at)}</p>
    </div>
  );
}

const ago = (at: string) => (timeAgo(at) === "just now" ? "just now" : `${timeAgo(at)} ago`);

const OTHER: Record<string, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  status: { label: "Status", icon: Tag },
  status_change: { label: "Status", icon: Tag },
  counselor: { label: "Counselor", icon: UserRound },
  assignment_change: { label: "Counselor", icon: UserRound },
  follow_up: { label: "Follow-up added", icon: CalendarPlus },
  follow_up_done: { label: "Follow-up done", icon: CalendarCheck },
  note: { label: "Note", icon: StickyNote },
  whatsapp: { label: "WhatsApp", icon: MessageCircle },
  meeting: { label: "Meeting", icon: Users },
  demo_class: { label: "Demo class", icon: Presentation },
  payment: { label: "Payment", icon: Wallet },
  enrollment: { label: "Enrollment", icon: GraduationCap },
};

export type ActivityView = "call" | "other";

const VIEW_KEY = "leads.last-activity";

function readView(): ActivityView {
  try {
    return localStorage.getItem(VIEW_KEY) === "other" ? "other" : "call";
  } catch {
    return "call";
  }
}

/** Column header: Last activity, by call or by other changes. */
function LastActivityHead({ view, onView }: { view: ActivityView; onView: (v: ActivityView) => void }) {
  return (
    <div className="flex flex-col items-start gap-1 py-1.5">
      <span>Last activity</span>
      <div className="bg-muted inline-flex rounded-full p-0.5">
        {(["call", "other"] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => onView(v)}
            className={cn(
              "cursor-pointer rounded-full px-2 py-0.5 text-xs font-medium transition-colors",
              view === v ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {v === "call" ? "Call" : "Other"}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The newest call (outcome, when), or the newest other change (what, when). */
function LastActivity({ lead, view }: { lead: LeadListItem; view: ActivityView }) {
  if (view === "call") {
    if (!lead.lastCallAt) return <span className="text-muted-foreground text-sm">No calls</span>;
    const outcome = CALL_OUTCOMES.find((o) => o.value === lead.lastCallOutcome)?.label ?? lead.lastCallOutcome;
    return (
      <div className="space-y-1" title={`Last call · ${formatDateTime(lead.lastCallAt)}`}>
        <div className="flex items-center gap-1.5 text-sm">
          <PhoneCall className="text-muted-foreground size-4 shrink-0" />
          {outcome ? (
            <span
              className={cn(
                "inline-flex rounded-full px-2 py-px text-xs font-medium",
                CALL_OUTCOME_TONE[lead.lastCallOutcome ?? ""] ?? "bg-muted text-muted-foreground",
              )}
            >
              {outcome}
            </span>
          ) : (
            <span>Call</span>
          )}
        </div>
        <p className="text-muted-foreground text-xs">
          {ago(lead.lastCallAt)}
          {(lead.callsCount ?? 0) > 1 && ` · ${lead.callsCount} calls`}
        </p>
      </div>
    );
  }
  if (!lead.lastActivityAt) return <span className="text-muted-foreground text-sm">—</span>;
  const other = lead.lastActivityType ? OTHER[lead.lastActivityType] : undefined;
  const Icon = other?.icon ?? StickyNote;
  const label = other?.label ?? "Activity";
  // A status or counselor change shows the new value first, then what changed.
  const changed = !!lead.lastActivityDetail;
  return (
    <div
      className="max-w-[8rem] space-y-1"
      title={`${[label, lead.lastActivityDetail].filter(Boolean).join(" → ")} · ${formatDateTime(lead.lastActivityAt)}`}
    >
      <div className="flex items-center gap-1.5 text-sm">
        <Icon className="text-muted-foreground size-4 shrink-0" />
        <span className="truncate">{changed ? lead.lastActivityDetail : label}</span>
      </div>
      <p className="text-muted-foreground truncate text-xs">
        {changed ? `${label} · ${ago(lead.lastActivityAt)}` : ago(lead.lastActivityAt)}
      </p>
    </div>
  );
}

/** A hex colour as text, with a light background of the same colour. */
function tint(hex?: string): React.CSSProperties | undefined {
  if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return undefined;
  return { color: hex, backgroundColor: `${hex}1f` };
}

/** Change the lead's status right in the row. */
function StatusPicker({
  lead,
  options,
}: {
  lead: LeadListItem;
  options: { value: string; label: string; color?: string }[];
}) {
  const change = useChangeLeadStatus();
  const current = lead.statusId != null ? String(lead.statusId) : "";
  const list =
    current && !options.some((o) => o.value === current)
      ? [...options, { value: current, label: lead.statusName ?? "Current", color: lead.statusColor }]
      : options;
  return (
    <Select
      value={current}
      disabled={change.isPending || lead.apiId == null}
      onValueChange={(v) => {
        if (v === current || lead.apiId == null) return;
        change.mutate({ id: lead.apiId, statusId: Number(v) });
      }}
    >
      <SelectTrigger
        aria-label="Status"
        style={tint(lead.statusColor)}
        className={cn(
          "h-8 w-fit max-w-32 min-w-24 gap-1.5 rounded-full border-transparent px-3 text-xs font-medium shadow-none [&>span]:truncate",
          !tint(lead.statusColor) && "bg-muted text-muted-foreground",
          "[&_svg]:text-current [&_svg]:opacity-60",
        )}
      >
        <SelectValue placeholder="Set status" />
      </SelectTrigger>
      <SelectContent>
        {list.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            <span className="size-2 rounded-full" style={{ backgroundColor: o.color ?? "#64748b" }} />
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const UNASSIGNED = "none";

/** Pick, change or clear the lead's counselor right in the row. */
function CounselorPicker({
  lead,
  options,
}: {
  lead: LeadListItem;
  options: { value: string; label: string }[];
}) {
  const assign = useAssignLead();
  const current = lead.assignedTo ?? UNASSIGNED;
  // The current owner may not be a counselor (a manager, say): keep them in the list.
  const list =
    current !== UNASSIGNED && !options.some((o) => o.value === current)
      ? [...options, { value: current, label: lead.assignedToName ?? "Current" }]
      : options;
  return (
    <Select
      value={current}
      disabled={assign.isPending || lead.apiId == null}
      onValueChange={(v) => {
        if (v === current || lead.apiId == null) return;
        assign.mutate({ id: lead.apiId, counselorId: v === UNASSIGNED ? null : Number(v) });
      }}
    >
      <SelectTrigger
        aria-label="Counselor"
        className={cn(
          "hover:border-input hover:bg-background h-8 w-[7.5rem] border-transparent bg-transparent px-2 shadow-none dark:bg-transparent",
          current === UNASSIGNED && "text-muted-foreground",
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={UNASSIGNED} className="text-muted-foreground">
          Unassigned
        </SelectItem>
        {list.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function NextFollowUp({ at, done }: { at?: string; done: boolean }) {
  if (!at || done) return <span className="text-muted-foreground text-sm">—</span>;
  const overdue = isOverdue(at) && !isDueToday(at);
  return (
    <span
      title={formatDue(at)}
      className={cn(
        "text-sm",
        overdue ? "text-destructive font-medium" : isDueToday(at) ? "font-medium text-amber-600" : "text-foreground",
      )}
    >
      {overdue ? "Overdue" : isDueToday(at) ? "Today" : relativeToToday(at)}
    </span>
  );
}

/** Leads with Call, WhatsApp, Log call and Convert or Payment on every row. A click opens the side panel. */
export function LeadTable({ leads, tab, selected, openId, onToggle, onToggleAll, onOpen, onAction, can }: Props) {
  const navigate = useNavigate();
  const allSelected = leads.length > 0 && leads.every((l) => selected.has(l.id));
  const columns = 7;
  const counselorsQ = useCounselors("", can.assign);
  const counselorOptions = useMemo(
    () => (counselorsQ.data?.results ?? []).map((u) => ({ value: String(u.id), label: u.name })),
    [counselorsQ.data],
  );
  const statusesQ = useLeadStatuses(can.edit);
  const statusOptions = useMemo(
    () =>
      (statusesQ.data?.results ?? [])
        .filter((st) => st.is_active)
        .map((st) => ({ value: String(st.id), label: st.name, color: st.color })),
    [statusesQ.data],
  );
  const [view, setView] = useState<ActivityView>(readView);
  const pickView = (v: ActivityView) => {
    setView(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      // Storage blocked: the pick lasts until reload.
    }
  };

  return (
    <div className="overflow-x-auto">
      <Table className="[&_td]:px-3 [&_th]:px-3">
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <Checkbox checked={allSelected} onCheckedChange={onToggleAll} aria-label="Select all" />
            </TableHead>
            <TableHead>Lead</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Counselor</TableHead>
            <TableHead>
              <LastActivityHead view={view} onView={pickView} />
            </TableHead>
            <TableHead>{tab === "new" ? "Arrived" : "Next follow-up"}</TableHead>
            <TableHead className="w-0" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {leads.length === 0 && (
            <TableRow>
              <TableCell colSpan={columns} className="py-16 text-center">
                <p className="font-headline text-base font-semibold">
                  {tab === "new" ? "No new leads" : "No responded leads"}
                </p>
              </TableCell>
            </TableRow>
          )}
          {leads.map((lead) => {
            const followUpDone = lead.status === "enrolled" || !!lead.isConverted;
            const overdue = !!lead.nextFollowUpAt && isOverdue(lead.nextFollowUpAt) && !followUpDone;
            const isSelected = selected.has(lead.id);
            const phone = lead.primaryPhone;
            return (
              <TableRow
                key={lead.id}
                onClick={() => onOpen(lead.id)}
                data-state={openId === lead.id ? "selected" : undefined}
                className={cn(
                  "group cursor-pointer border-l-2 border-l-transparent [&>td]:py-4",
                  (isSelected || openId === lead.id) && "bg-brand-fixed-dim/10",
                  tab === "responded" && overdue && "border-l-destructive",
                  lead.priority === "hot" && !overdue && "border-l-orange-400",
                )}
              >
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => onToggle(lead.id)}
                    aria-label={`Select ${lead.fullName}`}
                  />
                </TableCell>

                <TableCell className="whitespace-normal">
                  <div className="max-w-[15rem] min-w-[9rem]">
                    <p className="text-base leading-6 font-semibold">{lead.fullName}</p>
                    <div className="text-muted-foreground mt-1 flex items-center gap-1.5 text-sm">
                      {lead.manual ? (
                        <span
                          role="img"
                          aria-label={["Added by hand", lead.sourceName].filter(Boolean).join(" · ")}
                          title={["Added by hand", lead.sourceName].filter(Boolean).join(" · ")}
                          className="inline-flex shrink-0"
                        >
                          <NotebookPen className="text-muted-foreground size-4" />
                        </span>
                      ) : (
                        <SourceIcon name={lead.sourceName} campaign={lead.campaign} className="size-4" />
                      )}
                      {phone ? (
                        <button
                          type="button"
                          title="Copy phone"
                          onClick={(e) => {
                            e.stopPropagation();
                            copyPhone(phone);
                          }}
                          className="hover:text-foreground inline-flex cursor-pointer items-center gap-1"
                        >
                          {formatPhone(phone)}
                          <Copy className="size-3.5 opacity-0 transition-opacity group-hover:opacity-60" />
                        </button>
                      ) : (
                        !lead.sourceName && <span>—</span>
                      )}
                      {lead.name && lead.username && <span>· {lead.username}</span>}
                    </div>
                    {lead.primaryCourse && (
                      <p className="mt-0.5 line-clamp-1 text-sm" title={[lead.primaryCourse, lead.campaign].filter(Boolean).join(" · ")}>
                        {lead.primaryCourse}
                      </p>
                    )}
                  </div>
                </TableCell>

                {can.edit ? (
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <StatusPicker lead={lead} options={statusOptions} />
                  </TableCell>
                ) : (
                  <TableCell>
                    {lead.statusName ? (
                      <StatusBadge name={lead.statusName} color={lead.statusColor} className="whitespace-nowrap" />
                    ) : (
                      <span className="text-muted-foreground text-sm">—</span>
                    )}
                  </TableCell>
                )}


                {can.assign ? (
                  <TableCell onClick={(e) => e.stopPropagation()} className="py-1">
                    <CounselorPicker lead={lead} options={counselorOptions} />
                  </TableCell>
                ) : (
                  <TableCell>
                    {lead.assignedToName ? (
                      <span className="text-sm">{lead.assignedToName}</span>
                    ) : (
                      <span className="text-muted-foreground text-sm">Unassigned</span>
                    )}
                  </TableCell>
                )}

                <TableCell>
                  <LastActivity lead={lead} view={view} />
                </TableCell>
                <TableCell>
                  {tab === "new" ? (
                    <Arrived at={lead.createdAt} />
                  ) : (
                    <NextFollowUp at={lead.nextFollowUpAt} done={followUpDone} />
                  )}
                </TableCell>

                <TableCell onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-end gap-0.5">
                    {phone && (
                      <>
                        <Button variant="ghost" size="icon" className="size-8" title="Call" asChild>
                          <a href={telHref(phone)} aria-label="Call">
                            <Phone />
                          </a>
                        </Button>
                        <Button variant="ghost" size="icon" className="size-8" title="WhatsApp" asChild>
                          <a href={whatsappHref(phone)} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
                            <MessageCircle />
                          </a>
                        </Button>
                      </>
                    )}
                    {can.logActivity && (
                      <Button size="sm" variant="outline" title="Log call" onClick={() => onAction("log_call", lead.id)}>
                        <PhoneCall /> <span className="hidden 2xl:inline">Log call</span>
                      </Button>
                    )}
                    {lead.isConverted
                      ? can.pay && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onAction("payment", lead.id)}
                          >
                            <Wallet /> Record payment
                          </Button>
                        )
                      : can.convert && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-brand-container/40 text-brand-container hover:text-brand-container"
                            onClick={() => onAction("convert", lead.id)}
                          >
                            <GraduationCap /> Convert to student
                          </Button>
                        )}
                    {(can.edit || can.delete) && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8 rounded-full" aria-label="More">
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          {can.edit && (
                            <DropdownMenuItem onSelect={() => navigate(`/leads/${lead.id}/edit`)}>
                              <PencilLine /> Edit
                            </DropdownMenuItem>
                          )}
                          {can.edit && can.delete && <DropdownMenuSeparator />}
                          {can.delete && (
                            <DropdownMenuItem variant="destructive" onSelect={() => onAction("delete", lead.id)}>
                              <Trash2 /> Delete
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
