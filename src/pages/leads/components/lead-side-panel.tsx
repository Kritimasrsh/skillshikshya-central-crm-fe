import {
  Building2,
  CalendarPlus,
  GraduationCap,
  Maximize2,
  MessageCircle,
  PencilLine,
  Phone,
  PhoneCall,
  UserPlus,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useRole } from "@/context/role";
import { CALL_OUTCOME_TONE } from "@/data/lead-lookups";
import { useCompleteFollowup } from "@/hooks/use-followups";
import { useLead } from "@/hooks/use-leads";
import {
  formatDate,
  formatDateTime,
  formatPhone,
  initialsOf,
  isOverdue,
  relativeToToday,
} from "@/lib/leads-format";
import { telHref, whatsappHref } from "@/lib/phone";
import { cn } from "@/lib/utils";
import type { LeadAction } from "./lead-action-dialogs";
import { PriorityBadge, StatusBadge } from "./lead-badges";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 text-sm">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="min-w-0 text-right font-medium break-words">{children}</span>
    </div>
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h3 className="font-headline mb-2 text-sm font-semibold">{children}</h3>;
}

/**
 * The lead's key facts and most-used actions, beside the list. The expand
 * button opens the full lead page.
 */
export function LeadSidePanel({
  leadId,
  open,
  onClose,
  onAction,
}: {
  /** Kept while the panel slides out, so it does not go blank. */
  leadId: string | null;
  open: boolean;
  onClose: () => void;
  onAction: (action: LeadAction, id: string) => void;
}) {
  const { can } = useRole();
  const { lead, isLoading, notFound } = useLead(leadId ?? undefined);
  const complete = useCompleteFollowup();

  const nextFollowUp = lead?.followUps
    .filter((f) => f.status === "pending" || f.status === "overdue")
    .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime())[0];
  const calls = (lead?.activities ?? []).filter((a) => a.type === "call").slice(0, 3);
  const course =
    lead?.courseInterests.find((c) => c.isPrimary)?.courseName ?? lead?.courseInterests[0]?.courseName;
  const canLog = can("leads.log_activity");

  return (
    <Sheet open={open && leadId != null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-lg" aria-describedby={undefined}>
        {leadId && (
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground absolute top-3.5 right-12 size-8"
            title="Open full page"
            asChild
          >
            <Link to={`/leads/${leadId}`} aria-label="Open full page">
              <Maximize2 className="size-4" />
            </Link>
          </Button>
        )}

        {isLoading || (!lead && !notFound) ? (
          <>
            <SheetHeader className="pr-24">
              <SheetTitle className="sr-only">Lead</SheetTitle>
              <Skeleton className="h-12 w-56" />
            </SheetHeader>
            <SheetBody className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-40 w-full" />
            </SheetBody>
          </>
        ) : !lead ? (
          <SheetHeader className="pr-24">
            <SheetTitle>Lead not found</SheetTitle>
          </SheetHeader>
        ) : (
          <>
            <SheetHeader className="gap-3 pr-24">
              <div className="flex items-center gap-3">
                <span className="bg-brand-fixed-dim/25 text-brand-container flex size-12 shrink-0 items-center justify-center rounded-xl text-base font-bold">
                  {initialsOf(lead.fullName)}
                </span>
                <div className="min-w-0">
                  <SheetTitle className="truncate">{lead.fullName}</SheetTitle>
                  <p className="text-muted-foreground truncate text-sm">
                    {[lead.primaryPhone ? formatPhone(lead.primaryPhone) : null, lead.name ? lead.username : null]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </p>
                </div>
              </div>
              {(lead.statusName || lead.priorityName || lead.visitedOffice || lead.isConverted) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {lead.statusName && <StatusBadge name={lead.statusName} color={lead.statusColor} />}
                {lead.priorityName && <PriorityBadge name={lead.priorityName} color={lead.priorityColor} />}
                {lead.visitedOffice && (
                  <Badge variant="brand">
                    <Building2 /> Visited office
                  </Badge>
                )}
                {lead.isConverted && (
                  <Badge variant="brand">
                    <GraduationCap /> Student
                  </Badge>
                )}
              </div>
              )}
            </SheetHeader>

            <SheetBody className="space-y-6">
              <div className="grid grid-cols-2 gap-2">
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
                  <>
                    <Button variant="outline" onClick={() => onAction("log_call", lead.id)}>
                      <PhoneCall /> Log call
                    </Button>
                    <Button variant="outline" onClick={() => onAction("follow_up", lead.id)}>
                      <CalendarPlus /> Follow-up
                    </Button>
                  </>
                )}
              </div>

              {can("followups.view") && (
                <section>
                  <Heading>Next follow-up</Heading>
                  {nextFollowUp ? (
                    <div className="bg-surface-container-low rounded-lg border p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className={cn("font-semibold", isOverdue(nextFollowUp.dueAt) && "text-destructive")}>
                            {relativeToToday(nextFollowUp.dueAt)}
                          </p>
                          <p className="text-muted-foreground text-xs">{formatDateTime(nextFollowUp.dueAt)}</p>
                          {nextFollowUp.purpose && <p className="mt-1 text-sm">{nextFollowUp.purpose}</p>}
                        </div>
                        {canLog && can("followups.complete") && lead.apiId != null && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={complete.isPending}
                            onClick={() =>
                              complete.mutate({
                                leadApiId: lead.apiId as number,
                                followupId: Number(nextFollowUp.id.replace(/\D/g, "")),
                              })
                            }
                          >
                            Complete
                          </Button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-sm">None scheduled</p>
                  )}
                </section>
              )}

              <section>
                <Heading>Details</Heading>
                <div className="divide-y rounded-lg border px-3">
                  <Row label="Course">{course ?? "—"}</Row>
                  <Row label="Source">{lead.sourceName ?? "—"}</Row>
                  {lead.campaign && <Row label="Campaign">{lead.campaign}</Row>}
                  <Row label="Assigned to">
                    <span className="inline-flex items-center gap-1.5">
                      {lead.assignedTo ? lead.assignedToName ?? "—" : "Not yet assigned"}
                      {can("leads.assign") && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-6"
                          title="Assign"
                          onClick={() => onAction("assign", lead.id)}
                        >
                          <UserPlus className="size-3.5" />
                        </Button>
                      )}
                    </span>
                  </Row>
                  {lead.email && <Row label="Email">{lead.email}</Row>}
                  <Row label="Last contact">{lead.lastContactedAt ? relativeToToday(lead.lastContactedAt) : "—"}</Row>
                  <Row label="Created">{formatDate(lead.createdAt)}</Row>
                </div>
              </section>

              {can("calls.view") && (
                <section>
                  <Heading>Recent calls</Heading>
                  {calls.length === 0 ? (
                    <p className="text-muted-foreground text-sm">No calls yet</p>
                  ) : (
                    <ul className="space-y-2">
                      {calls.map((c) => (
                        <li key={c.id} className="rounded-lg border p-3 text-sm">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-muted-foreground text-xs">
                              {[formatDateTime(c.at), c.performedBy].filter(Boolean).join(" · ")}
                            </span>
                            {c.outcome && (
                              <span
                                className={cn(
                                  "rounded-full px-2 py-0.5 text-xs font-medium capitalize",
                                  CALL_OUTCOME_TONE[c.outcome] ?? "bg-muted text-muted-foreground",
                                )}
                              >
                                {c.outcome.replace(/_/g, " ")}
                              </span>
                            )}
                          </div>
                          {c.notes && <p className="mt-1 line-clamp-2">{c.notes}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}

              {lead.generalNotes && (
                <section>
                  <Heading>Notes</Heading>
                  <p className="text-sm whitespace-pre-wrap">{lead.generalNotes}</p>
                </section>
              )}
            </SheetBody>

            <SheetFooter>
              <Button variant="outline" className="flex-1" asChild>
                <Link to={`/leads/${lead.id}`}>
                  <Maximize2 /> Open full page
                </Link>
              </Button>
              {can("leads.edit") && (
                <Button variant="brand" className="flex-1" asChild>
                  <Link to={`/leads/${lead.id}/edit`}>
                    <PencilLine /> Edit
                  </Link>
                </Button>
              )}
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
