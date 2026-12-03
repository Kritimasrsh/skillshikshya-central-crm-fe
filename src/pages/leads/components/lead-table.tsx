import { CalendarPlus, Copy, GraduationCap, MessageCircle, MoreHorizontal, PencilLine, Phone, PhoneCall, UserPlus, Wallet } from "lucide-react";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CALL_OUTCOMES, CALL_OUTCOME_TONE } from "@/data/lead-lookups";
import { formatDate, formatDateTime, formatDue, formatPhone, formatTime, initialsOf, isDueToday, isOverdue, relativeToToday, timeAgo } from "@/lib/leads-format";
import { telHref, whatsappHref } from "@/lib/phone";
import { cn } from "@/lib/utils";
import type { LeadListItem } from "@/types/leads";
import type { LeadAction } from "./lead-action-dialogs";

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

function LastCall({ lead }: { lead: LeadListItem }) {
  if (!lead.lastCallAt) return <span className="text-muted-foreground text-sm">—</span>;
  const label = CALL_OUTCOMES.find((o) => o.value === lead.lastCallOutcome)?.label ?? lead.lastCallOutcome;
  return (
    <div className="space-y-1">
      {label && (
        <span
          className={cn(
            "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
            CALL_OUTCOME_TONE[lead.lastCallOutcome ?? ""] ?? "bg-muted text-muted-foreground",
          )}
        >
          {label}
        </span>
      )}
      <p className="text-muted-foreground text-xs" title={formatDateTime(lead.lastCallAt)}>
        {timeAgo(lead.lastCallAt) === "just now" ? "just now" : `${timeAgo(lead.lastCallAt)} ago`}
        {(lead.callsCount ?? 0) > 1 && ` · ${lead.callsCount} calls`}
      </p>
    </div>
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
  const columns = tab === "new" ? 6 : 7;

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <Checkbox checked={allSelected} onCheckedChange={onToggleAll} aria-label="Select all" />
            </TableHead>
            <TableHead>Lead</TableHead>
            <TableHead>Course</TableHead>
            <TableHead>Counselor</TableHead>
            {tab === "new" ? (
              <TableHead>Arrived</TableHead>
            ) : (
              <>
                <TableHead>Last call</TableHead>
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
                  <div className="flex items-center gap-3">
                    <span className="bg-brand-fixed-dim/30 text-brand-container dark:text-brand-fixed flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold">
                      {initialsOf(lead.fullName)}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-semibold">{lead.fullName}</p>
                        {lead.statusName && (
                          <span className="text-muted-foreground inline-flex items-center gap-1 rounded-full border px-1.5 py-px text-[11px] leading-4">
                            <span
                              className="size-1.5 rounded-full"
                              style={{ backgroundColor: lead.statusColor || "currentColor" }}
                            />
                            {lead.statusName}
                          </span>
                        )}
                      </div>
                      <div className="text-muted-foreground mt-0.5 flex items-center gap-1 text-xs">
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
                          <span>—</span>
                        )}
                        {lead.name && lead.username && <span>· {lead.username}</span>}
                      </div>
                    </div>
                  </div>
                </TableCell>

                <TableCell>
                  <p className="line-clamp-1 max-w-[16rem] text-sm">{lead.primaryCourse ?? "—"}</p>
                  {lead.sourceName && (
                    <p className="text-muted-foreground line-clamp-1 max-w-[16rem] text-xs">
                      {[lead.sourceName, lead.campaign].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </TableCell>

                <TableCell>
                  {lead.assignedToName ? (
                    <span className="text-sm">{lead.assignedToName}</span>
                  ) : (
                    <span className="text-muted-foreground text-sm">Unassigned</span>
                  )}
                </TableCell>

                {tab === "new" ? (
                  <TableCell>
                    <Arrived at={lead.createdAt} />
                  </TableCell>
                ) : (
                  <>
                    <TableCell>
                      <LastCall lead={lead} />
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
                          <PhoneCall /> <span className="hidden xl:inline">Log call</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          title="Follow-up"
                          onClick={() => onAction("follow_up", lead.id)}
                        >
                          <CalendarPlus /> <span className="hidden xl:inline">Follow-up</span>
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
                            <Wallet /> <span className="hidden xl:inline">Payment</span>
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
                            <GraduationCap /> <span className="hidden xl:inline">Convert</span>
                          </Button>
                        )}
                    {(phone || can.edit || can.assign) && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="size-8 rounded-full" aria-label="More">
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        {phone && (
                          <DropdownMenuItem onSelect={() => copyPhone(phone)}>
                            <Copy /> Copy phone
                          </DropdownMenuItem>
                        )}
                        {(can.edit || can.assign) && phone && <DropdownMenuSeparator />}
                        {can.edit && (
                          <DropdownMenuItem onSelect={() => navigate(`/leads/${lead.id}/edit`)}>
                            <PencilLine /> Edit
                          </DropdownMenuItem>
                        )}
                        {can.assign && (
                          <DropdownMenuItem onSelect={() => onAction("assign", lead.id)}>
                            <UserPlus /> Assign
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
