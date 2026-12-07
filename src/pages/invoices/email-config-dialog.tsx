import { Plus, X } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useInvoiceEmailConfig, useUpdateInvoiceEmailConfig } from "@/hooks/use-invoices";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A typed address, lower-cased; "" when blank, null when not an email. */
function cleanEmail(value: string): string | null {
  const email = value.trim().toLowerCase();
  if (!email) return "";
  return EMAIL_RE.test(email) ? email : null;
}

/** The list plus a half-typed address, which is almost always meant to be included. */
function withDraft(list: string[], draft: string): string[] | null {
  const email = cleanEmail(draft);
  if (email === null) {
    toast.error(`"${draft.trim()}" is not a valid email address.`);
    return null;
  }
  return email && !list.includes(email) ? [...list, email] : list;
}

function EmailListField({
  label,
  placeholder,
  emails,
  onEmailsChange,
  draft,
  onDraftChange,
  empty,
}: {
  label: string;
  placeholder: string;
  emails: string[];
  onEmailsChange: (emails: string[]) => void;
  draft: string;
  onDraftChange: (draft: string) => void;
  empty?: ReactNode;
}) {
  function add() {
    const next = withDraft(emails, draft);
    if (next === null) return;
    onEmailsChange(next);
    onDraftChange("");
  }

  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      <div className="flex gap-2">
        <Input
          type="email"
          placeholder={placeholder}
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add();
            }
          }}
        />
        <Button type="button" variant="outline" size="icon" onClick={add} aria-label={`Add to ${label}`}>
          <Plus />
        </Button>
      </div>
      {emails.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {emails.map((email) => (
            <span key={email} className="bg-muted flex items-center gap-1 rounded-full py-1 pr-1 pl-3 text-xs">
              {email}
              <button
                type="button"
                className="hover:bg-background cursor-pointer rounded-full p-0.5"
                onClick={() => onEmailsChange(emails.filter((e) => e !== email))}
                aria-label={`Remove ${email}`}
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      ) : (
        empty
      )}
    </div>
  );
}

/**
 * Admin-only editor for `/api/invoices/email-config/`: who is CC'd on invoice
 * and receipt emails, and on Teams sign-in emails. The endpoint is a PUT
 * singleton, so the whole config is sent.
 */
export function InvoiceEmailConfigDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data, isLoading } = useInvoiceEmailConfig(open);
  const save = useUpdateInvoiceEmailConfig();

  const [ccEmails, setCcEmails] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [teamsEmails, setTeamsEmails] = useState<string[]>([]);
  const [teamsDraft, setTeamsDraft] = useState("");
  const [prefix, setPrefix] = useState("");
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!open || !data) return;
    setCcEmails(data.cc_emails ?? []);
    setTeamsEmails(data.teams_cc_emails ?? []);
    setPrefix(data.subject_prefix ?? "");
    setIsActive(data.is_active);
    setDraft("");
    setTeamsDraft("");
  }, [open, data]);

  function submit() {
    if (!prefix.trim()) {
      toast.error("Subject prefix is required.");
      return;
    }
    const cc = withDraft(ccEmails, draft);
    const teams = withDraft(teamsEmails, teamsDraft);
    if (cc === null || teams === null) return;
    save.mutate(
      { cc_emails: cc, teams_cc_emails: teams, subject_prefix: prefix, is_active: isActive },
      { onSuccess: () => onOpenChange(false) },
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Email settings</DialogTitle>
          <DialogDescription>Who is copied on invoice, receipt and Teams emails.</DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-3 py-2">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : (
          <div className="grid gap-4 py-2">
            <EmailListField
              label="CC addresses"
              placeholder="accounts@skillshikshya.com"
              emails={ccEmails}
              onEmailsChange={setCcEmails}
              draft={draft}
              onDraftChange={setDraft}
              empty={<p className="text-muted-foreground text-xs">No CCs — invoices go to the student only.</p>}
            />

            <EmailListField
              label="Teams email CC"
              placeholder="it@skillshikshya.com"
              emails={teamsEmails}
              onEmailsChange={setTeamsEmails}
              draft={teamsDraft}
              onDraftChange={setTeamsDraft}
            />

            <div className="grid gap-2">
              <Label required>Subject prefix</Label>
              <Input
                value={prefix}
                onChange={(e) => setPrefix(e.target.value)}
                placeholder="Skill Shikshya"
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Send CCs</p>
                <p className="text-muted-foreground text-xs">
                  When off, invoice emails go to the student only.
                </p>
              </div>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button loading={save.isPending} variant="brand" onClick={submit} disabled={isLoading || save.isPending}>
            Save settings
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
