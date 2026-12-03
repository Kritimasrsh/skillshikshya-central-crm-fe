import {
  CalendarPlus,
  Copy,
  GraduationCap,
  MessageCircle,
  MoreHorizontal,
  PencilLine,
  Phone,
  PhoneCall,
  Presentation,
  StickyNote,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import { useMemo } from "react";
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

const ACTIVITY: Record<string, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  note: { label: "Note", icon: StickyNote },
  whatsapp: { label: "WhatsApp", icon: MessageCircle },
  meeting: { label: "Meeting", icon: Users },
  demo_class: { label: "Demo class", icon: Presentation },
  payment: { label: "Payment", icon: Wallet },
  enrollment: { label: "Enrollment", icon: GraduationCap },
};

/** The newest call (outcome, when) and the newest other activity (type, when). */
function LastActivity({ lead }: { lead: LeadListItem }) {
  if (!lead.lastCallAt && !lead.lastActivityAt) return <span className="text-muted-foreground text-sm">—</span>;
  const outcome = CALL_OUTCOMES.find((o) => o.value === lead.lastCallOutcome)?.label ?? lead.lastCallOutcome;
  const other = lead.lastActivityType ? ACTIVITY[lead.lastActivityType] : undefined;
  const OtherIcon = other?.icon ?? StickyNote;
  return (
    <div className="space-y-1 text-xs">
      {lead.lastCallAt && (
        <div className="flex items-center gap-1.5" title={`Last call · ${formatDateTime(lead.lastCallAt)}`}>
          <PhoneCall className="text-muted-foreground size-3.5 shrink-0" />
          {outcome ? (
            <span
              className={cn(
                "inline-flex rounded-full px-1.5 py-px font-medium",
                CALL_OUTCOME_TONE[lead.lastCallOutcome ?? ""] ?? "bg-muted text-muted-foreground",
              )}
            >
              {outcome}
            </span>
          ) : (
            <span>Call</span>
          )}
          <span className="text-muted-foreground whitespace-nowrap">
            {ago(lead.lastCallAt)}
            {(lead.callsCount ?? 0) > 1 && ` · ${lead.callsCount} calls`}
          </span>
        </div>
      )}
      {lead.lastActivityAt && (
        <div className="flex items-center gap-1.5" title={formatDateTime(lead.lastActivityAt)}>
          <OtherIcon className="text-muted-foreground size-3.5 shrink-0" />
          <span>{other?.label ?? "Activity"}</span>
          <span className="text-muted-foreground whitespace-nowrap">{ago(lead.lastActivityAt)}</span>
        </div>
      )}
    </div>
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
          "hover:border-input hover:bg-background h-8 w-36 border-transparent bg-transparent px-2 shadow-none dark:bg-transparent",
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

/** Leads with Call, WhatsApp, Log call, Follow-up and Convert or Payment on every row. A click opens the side panel. */
export function LeadTable({ leads, tab, selected, openId, onToggle, onToggleAll, onOpen, onAction, can }: Props) {
  const navigate = useNavigate();
  const allSelected = leads.length > 0 && leads.every((l) => selected.has(l.id));
  const columns = tab === "new" ? 7 : 8;
  const counselorsQ = useCounselors("", undefined, can.assign);
  const counselorOptions = useMemo(
    () => (counselorsQ.data?.results ?? []).map((u) => ({ value: String(u.id), label: u.name })),
    [counselorsQ.data],
  );

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <Checkbox checked={allSelected} onCheckedChange={onToggleAll} aria-label="Select all" />
            </TableHead>
            <TableHead>Lead</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Course</TableHead>
            <TableHead>Counselor</TableHead>
            {tab === "new" ? (
              <TableHead>Arrived</TableHead>
            ) : (
              <>
                <TableHead>Last activity</TableHead>
                <TableHead>Next follow-up</TableHead>
              </>
            )}
            <TableHead className="w-0" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {leads.length === 0 && (
            <TableRow>
              <TableCell colSpan={columns + 1} className="py-16 text-center">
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
                  "group cursor-pointer border-l-2 border-l-transparent",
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

                <TableCell>
                  <div className="min-w-0">
                    <p className="font-semibold">{lead.fullName}</p>
                    <div className="text-muted-foreground mt-0.5 flex items-center gap-1.5 text-xs">
                      <SourceIcon name={lead.sourceName} campaign={lead.campaign} />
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
                          <Copy className="size-3 opacity-0 transition-opacity group-hover:opacity-60" />
                        </button>
                      ) : (
                        !lead.sourceName && <span>—</span>
                      )}
                      {lead.name && lead.username && <span>· {lead.username}</span>}
                    </div>
                  </div>
                </TableCell>

                <TableCell>
                  {lead.statusName ? (
                    <StatusBadge name={lead.statusName} color={lead.statusColor} className="whitespace-nowrap" />
                  ) : (
                    <span className="text-muted-foreground text-sm">—</span>
                  )}
                </TableCell>

                <TableCell>
                  <p className="line-clamp-1 max-w-[16rem] text-sm">{lead.primaryCourse ?? "—"}</p>
                  {lead.campaign && (
                    <p className="text-muted-foreground line-clamp-1 max-w-[16rem] text-xs">{lead.campaign}</p>
                  )}
                </TableCell>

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

                {tab === "new" ? (
                  <TableCell>
                    <Arrived at={lead.createdAt} />
                  </TableCell>
                ) : (
                  <>
                    <TableCell>
                      <LastActivity lead={lead} />
                    </TableCell>
                    <TableCell>
                      <NextFollowUp at={lead.nextFollowUpAt} done={followUpDone} />
                    </TableCell>
                  </>
                )}

                <TableCell onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-end gap-1">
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
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          title="Log call"
                          onClick={() => onAction("log_call", lead.id)}
                        >
                          <PhoneCall /> <span className="hidden 2xl:inline">Log call</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          title="Follow-up"
                          onClick={() => onAction("follow_up", lead.id)}
                        >
                          <CalendarPlus /> <span className="hidden 2xl:inline">Follow-up</span>
                        </Button>
                      </>
                    )}
                    {lead.isConverted
                      ? can.pay && (
                          <Button
                            size="sm"
                            variant="outline"
                            title="Record payment"
                            onClick={() => onAction("payment", lead.id)}
                          >
                            <Wallet /> <span className="hidden 2xl:inline">Payment</span>
                          </Button>
                        )
                      : can.convert && (
                          <Button
                            size="sm"
                            variant="outline"
                            title="Convert to student"
                            className="border-brand-container/40 text-brand-container hover:text-brand-container"
                            onClick={() => onAction("convert", lead.id)}
                          >
                            <GraduationCap /> <span className="hidden 2xl:inline">Convert</span>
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
