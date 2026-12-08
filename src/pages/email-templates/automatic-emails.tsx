/** Email templates › Automatic: the emails the CRM sends by itself. Pick one on the left, change it on the right. */
import { AlertTriangle, RotateCcw, Send, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { EmailFields } from "@/components/email/email-fields";
import { EmailPreviewFrame } from "@/components/email/email-preview-frame";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { ErrorState } from "@/components/states/error-state";
import {
  useAutoEmailPreview,
  useAutoEmails,
  useEmailDesign,
  useResetAutoEmail,
  useSaveAutoEmail,
  useTestAutoEmail,
} from "@/hooks/use-email";
import { apiErrorMessage, fieldErrorsOf } from "@/lib/api";
import { formatDateTime } from "@/lib/leads-format";
import { cn } from "@/lib/utils";
import type { AutoEmail, EmailVariable, ReminderDays } from "@/types/email";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOKEN = /\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g;

interface Form {
  subject: string;
  message: string;
  closing: string;
  signoff: string;
  cc: string[];
  /** Payment reminder's days, as typed. */
  days: Record<keyof ReminderDays, string> | null;
}

const DAY_FIELDS: { key: keyof ReminderDays; label: string }[] = [
  { key: "days_before", label: "Days before due" },
  { key: "late_days", label: "Overdue after (days)" },
  { key: "call_days", label: "Call after (days)" },
];

function formOf(e: AutoEmail): Form {
  const days = e.reminder
    ? {
        days_before: String(e.reminder.days_before),
        late_days: String(e.reminder.late_days),
        call_days: String(e.reminder.call_days),
      }
    : null;
  return { subject: e.subject, message: e.message, closing: e.closing, signoff: e.signoff, cc: e.cc, days };
}

function same(a: Form, b: Form) {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function AutomaticEmails() {
  const emailsQ = useAutoEmails();
  const emails = emailsQ.data ?? [];
  const [selected, setSelected] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [askLeave, setAskLeave] = useState<null | (() => void)>(null);

  const kind = selected ?? emails[0]?.kind ?? null;
  const current = emails.find((e) => e.kind === kind);

  function pick(next: string) {
    if (next === kind) return;
    const go = () => {
      setDirty(false);
      setSelected(next);
    };
    if (dirty) setAskLeave(() => go);
    else go();
  }

  if (emailsQ.isError) {
    return (
      <ErrorState
        description={apiErrorMessage(emailsQ.error, "Couldn't load the automatic emails.")}
        onRetry={() => void emailsQ.refetch()}
      />
    );
  }

  return (
    <>
      <div className="bg-card grid overflow-hidden rounded-lg border lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="border-b lg:border-r lg:border-b-0">
          {emailsQ.isLoading ? (
            <div className="space-y-2 p-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : (
            <ul className="max-h-[75dvh] overflow-y-auto p-2">
              {emails.map((e) => (
                <li key={e.kind}>
                  <button
                    type="button"
                    onClick={() => pick(e.kind)}
                    aria-current={e.kind === kind}
                    className={cn(
                      "w-full rounded-md px-3 py-2.5 text-left transition-colors",
                      e.kind === kind ? "bg-brand-fixed-dim/20" : "hover:bg-muted",
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{e.label}</span>
                      {!e.enabled && (
                        <Badge variant="secondary" className="shrink-0">
                          Off
                        </Badge>
                      )}
                    </span>
                    <span className="text-muted-foreground block truncate text-xs">To {e.to.toLowerCase()}</span>
                    <span className="text-muted-foreground block truncate text-[11px]">{e.when}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        {current ? (
          <AutoEmailForm key={current.kind} email={current} onDirty={setDirty} />
        ) : (
          <div className="p-6">
            <Skeleton className="h-96 w-full" />
          </div>
        )}
      </div>

      <AlertDialog open={askLeave != null} onOpenChange={(o) => !o && setAskLeave(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard your changes?</AlertDialogTitle>
            <AlertDialogDescription className="sr-only">The changes are not saved.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90 text-white"
              onClick={() => {
                const then = askLeave;
                setAskLeave(null);
                then?.();
              }}
            >
              Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function AutoEmailForm({ email, onDirty }: { email: AutoEmail; onDirty: (dirty: boolean) => void }) {
  const designQ = useEmailDesign();
  const save = useSaveAutoEmail();
  const toggle = useSaveAutoEmail();
  const reset = useResetAutoEmail();
  const test = useTestAutoEmail();

  const [form, setForm] = useState<Form>(() => formOf(email));
  const [baseline, setBaseline] = useState<Form>(() => formOf(email));
  const [resetKey, setResetKey] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [askReset, setAskReset] = useState(false);

  const dirty = !same(form, baseline);
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  const variables: EmailVariable[] = email.variables.map((v) => ({ ...v, group: "Variables" }));
  const known = new Set(email.variables.map((v) => v.key));
  const unknown = [
    ...new Set(
      [form.subject, form.message, form.closing]
        .flatMap((text) => [...text.matchAll(new RegExp(TOKEN.source, "g"))].map((m) => m[1]))
        .filter((key) => !known.has(key)),
    ),
  ];
  const words = email.words
    ? { subject: form.subject, message: form.message, closing: form.closing, signoff: form.signoff }
    : undefined;
  const preview = useAutoEmailPreview(email.kind, words, undefined);

  function load(next: AutoEmail) {
    const f = formOf(next);
    setForm(f);
    setBaseline(f);
    setErrors({});
    setResetKey((k) => k + 1);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    save.mutate(
      {
        kind: email.kind,
        ...(words ?? {}),
        ...(email.has_cc ? { cc: form.cc } : {}),
        ...(form.days
          ? {
              days_before: Number(form.days.days_before),
              late_days: Number(form.days.late_days),
              call_days: Number(form.days.call_days),
            }
          : {}),
      },
      {
        onSuccess: (data) => {
          toast.success(`${email.label} saved`);
          load(data);
        },
        onError: (err) => {
          const fields = fieldErrorsOf(err);
          setErrors(fields);
          if (Object.keys(fields).length === 0) toast.error(apiErrorMessage(err, "Could not save the email"));
        },
      },
    );
  }

  const editable = email.words || email.has_cc;

  return (
    <form onSubmit={submit} className="grid min-w-0 xl:grid-cols-[minmax(0,1fr)_minmax(0,400px)]">
      <div className="flex min-w-0 flex-col gap-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">{email.label}</h2>
            <p className="text-muted-foreground text-sm">
              To {email.to.toLowerCase()} · {email.when}
            </p>
          </div>
          {email.can_turn_off ? (
            <label className="flex items-center gap-2 text-sm font-medium">
              <Switch
                checked={email.enabled}
                disabled={toggle.isPending}
                onCheckedChange={(on) =>
                  toggle.mutate(
                    { kind: email.kind, enabled: on },
                    {
                      onSuccess: () => toast.success(`${email.label} turned ${on ? "on" : "off"}`),
                      onError: (err) => toast.error(apiErrorMessage(err, "Could not change the email")),
                    },
                  )
                }
              />
              {email.enabled ? "On" : "Off"}
            </label>
          ) : (
            <Badge variant="brand">Always on</Badge>
          )}
        </div>

        {form.days && (
          <div className="grid gap-3 sm:grid-cols-3">
            {DAY_FIELDS.map(({ key, label }) => (
              <div key={key} className="space-y-1.5">
                <Label htmlFor={`reminder-${key}`}>{label}</Label>
                <Input
                  id={`reminder-${key}`}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={form.days?.[key] ?? ""}
                  aria-invalid={!!errors[key]}
                  onChange={(e) =>
                    setForm((f) => (f.days ? { ...f, days: { ...f.days, [key]: e.target.value } } : f))
                  }
                />
                {errors[key] && <p className="text-destructive text-xs">{errors[key]}</p>}
              </div>
            ))}
          </div>
        )}

        {email.words && (
          <>
            <div className="space-y-1.5">
              <Label>Message</Label>
              <EmailFields
                value={{ subject: form.subject, body: form.message }}
                resetKey={resetKey}
                variables={variables}
                bodyClassName="min-h-44"
                onChange={(v, isReset) => {
                  setForm((f) => ({ ...f, subject: v.subject, message: v.body }));
                  if (isReset) setBaseline((b) => ({ ...b, subject: v.subject, message: v.body }));
                }}
              />
              {errors.subject && <p className="text-destructive text-xs">{errors.subject}</p>}
              {errors.message && <p className="text-destructive text-xs">{errors.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Closing</Label>
              <EmailFields
                value={{ subject: "", body: form.closing }}
                resetKey={resetKey}
                variables={variables}
                hideSubject
                placeholder="Closing"
                bodyClassName="min-h-28"
                onChange={(v, isReset) => {
                  setForm((f) => ({ ...f, closing: v.body }));
                  if (isReset) setBaseline((b) => ({ ...b, closing: v.body }));
                }}
              />
              {errors.closing && <p className="text-destructive text-xs">{errors.closing}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="auto-signoff">Sign-off</Label>
              <Input
                id="auto-signoff"
                value={form.signoff}
                maxLength={120}
                placeholder={designQ.data?.signoff}
                onChange={(e) => setForm((f) => ({ ...f, signoff: e.target.value }))}
                aria-invalid={!!errors.signoff}
              />
              {errors.signoff && <p className="text-destructive text-xs">{errors.signoff}</p>}
            </div>
          </>
        )}

        {email.has_cc && (
          <div className="space-y-1.5">
            <Label htmlFor="auto-cc">CC</Label>
            <EmailListInput id="auto-cc" value={form.cc} onChange={(cc) => setForm((f) => ({ ...f, cc }))} />
            {errors.cc && <p className="text-destructive text-xs">{errors.cc}</p>}
          </div>
        )}

        {unknown.length > 0 && (
          <p className="text-destructive flex items-start gap-1.5 text-xs">
            <AlertTriangle className="mt-px size-3.5 shrink-0" />
            Not a variable of this email: {unknown.map((k) => `{{${k}}}`).join(", ")}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-4">
          <div className="flex flex-wrap items-center gap-2">
            {email.changed && (
              <Button type="button" variant="ghost" onClick={() => setAskReset(true)}>
                <RotateCcw /> Built-in words
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              loading={test.isPending}
              disabled={unknown.length > 0}
              onClick={() => test.mutate({ kind: email.kind, words })}
            >
              <Send /> Send test
            </Button>
          </div>
          {editable && (
            <div className="flex gap-2">
              <Button type="button" variant="outline" disabled={!dirty || save.isPending} onClick={() => load(email)}>
                Undo changes
              </Button>
              <Button
                type="submit"
                variant="brand"
                loading={save.isPending}
                disabled={!dirty || unknown.length > 0 || (email.words && !form.subject.trim())}
              >
                Save
              </Button>
            </div>
          )}
        </div>
        {email.updated_at && (
          <p className="text-muted-foreground text-xs">
            Last saved{email.updated_by_name ? ` by ${email.updated_by_name}` : ""} · {formatDateTime(email.updated_at)}
          </p>
        )}
      </div>

      <div className="bg-muted/40 flex min-h-0 flex-col gap-3 border-t p-4 xl:border-t-0 xl:border-l">
        <span className="text-sm font-medium">Preview</span>
        <div className="bg-background rounded-md border px-3 py-2 text-sm">
          <span className="text-muted-foreground">Subject: </span>
          <span className="font-medium">{preview.data?.subject || "—"}</span>
        </div>
        <EmailPreviewFrame
          html={preview.data?.html}
          loading={preview.isFetching}
          className="h-[620px] xl:h-auto xl:min-h-[620px] xl:flex-1"
        />
      </div>

      <AlertDialog open={askReset} onOpenChange={setAskReset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Use the built-in words?</AlertDialogTitle>
            <AlertDialogDescription>
              The subject, message, closing and sign-off go back to the built-in ones.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={reset.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={reset.isPending}
              onClick={(e) => {
                e.preventDefault();
                reset.mutate(email.kind, {
                  onSuccess: (data) => {
                    setAskReset(false);
                    toast.success(`${email.label} uses the built-in words`);
                    load(data);
                  },
                });
              }}
            >
              Use built-in words
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}

/** Email addresses as chips; type one and press Enter or a comma. */
export function EmailListInput({
  id,
  value,
  onChange,
}: {
  id?: string;
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const [text, setText] = useState("");
  const typed = text.trim().replace(/,$/, "").toLowerCase();
  const invalid = typed !== "" && !EMAIL.test(typed);

  function add() {
    if (!typed || invalid) return;
    if (!value.includes(typed)) onChange([...value, typed]);
    setText("");
  }

  return (
    <div
      className={cn(
        "focus-within:border-ring focus-within:ring-ring/50 flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border px-2 py-1.5 focus-within:ring-3",
        invalid && "border-destructive",
      )}
    >
      {value.map((address) => (
        <span key={address} className="bg-muted inline-flex items-center gap-1 rounded-md py-0.5 pr-1 pl-2 text-xs">
          {address}
          <button
            type="button"
            aria-label={`Remove ${address}`}
            className="text-muted-foreground hover:text-foreground rounded-sm"
            onClick={() => onChange(value.filter((a) => a !== address))}
          >
            <X className="size-3.5" />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={text}
        type="email"
        inputMode="email"
        placeholder={value.length ? "" : "name@example.com"}
        className="min-w-40 flex-1 bg-transparent text-sm outline-none"
        onChange={(e) => {
          const v = e.target.value;
          if (v.endsWith(",") || v.endsWith(" ")) {
            const t = v.slice(0, -1).trim().toLowerCase();
            if (EMAIL.test(t)) {
              if (!value.includes(t)) onChange([...value, t]);
              setText("");
              return;
            }
          }
          setText(v);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add();
          } else if (e.key === "Backspace" && !text && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={add}
      />
    </div>
  );
}
