import { CalendarPlus, MoreHorizontal, PencilLine, PhoneCall, UserPlus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatPhone, initialsOf, isOverdue } from "@/lib/leads-format";
import { cn } from "@/lib/utils";
import type { LeadListItem } from "@/types/leads";
import type { LeadAction } from "./lead-action-dialogs";

interface Props {
  leads: LeadListItem[];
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
  };
}

/** Lead, course and source, with Log call and Follow-up on every row. A click opens the side panel. */
export function LeadTable({ leads, selected, openId, onToggle, onToggleAll, onOpen, onAction, can }: Props) {
  const navigate = useNavigate();
  const allSelected = leads.length > 0 && leads.every((l) => selected.has(l.id));
  const hasMenu = can.edit || can.assign;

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
            <TableHead>Source</TableHead>
            {(can.logActivity || hasMenu) && <TableHead className="w-0" />}
          </TableRow>
        </TableHeader>
        <TableBody>
          {leads.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="py-16 text-center">
                <p className="font-headline text-base font-semibold">No leads found</p>
                <p className="text-muted-foreground mt-1 text-sm">
                  Try changing your filters or create a new lead.
                </p>
              </TableCell>
            </TableRow>
          )}
          {leads.map((lead) => {
            const overdue = !!lead.nextFollowUpAt && isOverdue(lead.nextFollowUpAt) && lead.status !== "enrolled";
            const isSelected = selected.has(lead.id);
            return (
              <TableRow
                key={lead.id}
                onClick={() => onOpen(lead.id)}
                data-state={openId === lead.id ? "selected" : undefined}
                className={cn(
                  "group cursor-pointer border-l-2 border-l-transparent",
                  (isSelected || openId === lead.id) && "bg-brand-fixed-dim/10",
                  overdue && "border-l-destructive",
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
                      <p className="font-semibold">{lead.fullName}</p>
                      <p className="text-muted-foreground mt-0.5 text-xs">
                        {[lead.primaryPhone ? formatPhone(lead.primaryPhone) : null, lead.name ? lead.username : null]
                          .filter(Boolean)
                          .join(" · ") || "—"}
                      </p>
                    </div>
                  </div>
                </TableCell>

                <TableCell>
                  <p className="line-clamp-1 max-w-[16rem] text-sm">{lead.primaryCourse ?? "—"}</p>
                </TableCell>

                <TableCell>
                  <span className="text-sm">{lead.sourceName ?? "—"}</span>
                  {lead.campaign && (
                    <p className="text-muted-foreground line-clamp-1 max-w-[12rem] text-xs">
                      {lead.campaign}
                    </p>
                  )}
                </TableCell>

                {(can.logActivity || hasMenu) && (
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1.5">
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
                      {hasMenu && (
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
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
