/** Saved emails anyone who works leads can use: pick one on the left, change it on the right. */
import { AlertTriangle, ArrowLeft, Mail, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { EmailFields, type EmailValue } from "@/components/email/email-fields";
import { EmailPreviewFrame } from "@/components/email/email-preview-frame";
import { VariableText } from "@/components/email/variable-text";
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useRole } from "@/context/role";
import {
  useDeleteEmailTemplate,
  useEmailPreview,
  useEmailTemplates,
  useSaveEmailTemplate,
} from "@/hooks/use-email";
import { apiErrorMessage, fieldErrorsOf } from "@/lib/api";
import { formatDate } from "@/lib/leads-format";
import { cn } from "@/lib/utils";
import type { EmailTemplate } from "@/types/email";

type Selected = number | "new" | null;
const EMPTY: EmailValue = { subject: "", body: "" };

export default function EmailTemplatesPage() {
  const { can } = useRole();
  const templatesQ = useEmailTemplates();
  const templates = templatesQ.data ?? [];
  const save = useSaveEmailTemplate();
  const remove = useDeleteEmailTemplate();

  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Selected>(null);
  const [name, setName] = useState("");
  const [text, setText] = useState<EmailValue>(EMPTY);
  const [baseline, setBaseline] = useState<{ name: string } & EmailValue>({ name: "", ...EMPTY });
  const [resetKey, setResetKey] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [askLeave, setAskLeave] = useState<null | (() => void)>(null);
  const [askDelete, setAskDelete] = useState(false);

  const current = typeof selected === "number" ? templates.find((t) => t.id === selected) : undefined;
  const isNew = selected === "new";
  const editable = isNew ? can("email.templates.add") : can("email.templates.change");
  const dirty =
    name !== baseline.name || text.subject !== baseline.subject || text.body !== baseline.body;
  const preview = useEmailPreview(text.subject, text.body, null, selected != null);
  const unknown = preview.data?.unknown ?? [];

  function open(next: Selected, t?: EmailTemplate) {
    setSelected(next);
    setName(t?.name ?? "");
    setText(t ? { subject: t.subject, body: t.body } : EMPTY);
    setBaseline({ name: t?.name ?? "", subject: t?.subject ?? "", body: t?.body ?? "" });
    setErrors({});
    setResetKey((k) => k + 1);
  }

  function guard(then: () => void) {
    if (selected != null && dirty) setAskLeave(() => then);
    else then();
  }

  // The most used template opens first, once the list is in.
  const [started, setStarted] = useState(false);
  if (!started && templatesQ.isSuccess) {
    setStarted(true);
    if (selected == null && templates.length > 0) open(templates[0].id, templates[0]);
  }

  const q = search.trim().toLowerCase();
  const shown = q
    ? templates.filter((t) => t.name.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q))
    : templates;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!editable) return;
    save.mutate(
      { id: current?.id, name: name.trim(), ...text },
      {
        onSuccess: (t) => {
          setSelected(t.id);
          setName(t.name);
          setBaseline({ name: t.name, subject: text.subject, body: text.body });
          setErrors({});
        },
        onError: (err) => {
          const fields = fieldErrorsOf(err);
          setErrors(fields);
          if (Object.keys(fields).length === 0) toast.error(apiErrorMessage(err, "Could not save the template"));
        },
      },
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/leads" className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm">
        <ArrowLeft className="size-4" /> Back to leads
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl leading-8 font-semibold tracking-[-0.48px]">Email templates</h1>
        {can("email.templates.add") && (
          <Button variant="brand" onClick={() => guard(() => open("new"))}>
            <Plus /> New template
          </Button>
        )}
      </div>

      <div className="bg-card grid overflow-hidden rounded-lg border lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="border-b lg:border-r lg:border-b-0">
          <div className="border-b p-3">
            <div className="relative">
              <Search className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search templates"
                className="pl-8"
              />
            </div>
          </div>
          {templatesQ.isLoading ? (
            <div className="space-y-2 p-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : shown.length === 0 ? (
            <p className="text-muted-foreground p-6 text-center text-sm">
              {templates.length === 0 ? "No templates yet" : "No template found"}
            </p>
          ) : (
            <ul className="max-h-[70dvh] overflow-y-auto p-2">
              {shown.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => t.id !== selected && guard(() => open(t.id, t))}
                    aria-current={t.id === selected}
                    className={cn(
                      "w-full rounded-md px-3 py-2.5 text-left transition-colors",
                      t.id === selected ? "bg-brand-fixed-dim/20" : "hover:bg-muted",
                    )}
                  >
                    <span className="block truncate text-sm font-medium">{t.name}</span>
                    <VariableText text={t.subject} className="text-muted-foreground block truncate text-xs" />
                    <span className="text-muted-foreground mt-0.5 block text-[11px]">
                      {t.use_count > 0
                        ? `Used ${t.use_count} time${t.use_count === 1 ? "" : "s"}${t.last_used_at ? ` · last ${formatDate(t.last_used_at)}` : ""}`
                        : "Not used yet"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        {selected == null ? (
          <div className="text-muted-foreground flex min-h-80 flex-col items-center justify-center gap-3 p-8 text-sm">
            <Mail className="size-8 opacity-40" />
            {can("email.templates.add") ? (
              <Button variant="outline" onClick={() => open("new")}>
                <Plus /> New template
              </Button>
            ) : (
              "No template picked"
            )}
          </div>
        ) : (
          <form onSubmit={submit} className="grid min-w-0 xl:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
            <div className="flex min-w-0 flex-col gap-4 p-5">
              <div className="space-y-1.5">
                <Label htmlFor="template-name" required>
                  Name
                </Label>
                <Input
                  key={String(selected)}
                  id="template-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={120}
                  autoFocus={isNew}
                  disabled={!editable}
                  aria-invalid={!!errors.name}
                />
                {errors.name && <p className="text-destructive text-xs">{errors.name}</p>}
              </div>
              {editable ? (
                <EmailFields
                  value={text}
                  resetKey={resetKey}
                  className="min-h-[26rem] flex-1"
                  onChange={(v, reset) => {
                    setText(v);
                    if (reset) setBaseline((b) => ({ ...b, ...v }));
                  }}
                />
              ) : (
                <p className="text-sm">
                  <span className="text-muted-foreground">Subject: </span>
                  {current?.subject}
                </p>
              )}
              {(errors.subject || errors.body || unknown.length > 0) && (
                <div className="space-y-1 text-xs">
                  {errors.subject && <p className="text-destructive">{errors.subject}</p>}
                  {errors.body && <p className="text-destructive">{errors.body}</p>}
                  {unknown.length > 0 && !errors.subject && !errors.body && (
                    <p className="text-destructive flex items-start gap-1.5">
                      <AlertTriangle className="mt-px size-3.5 shrink-0" />
                      Not a variable: {unknown.map((k) => `{{${k}}}`).join(", ")}
                    </p>
                  )}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                {current && can("email.templates.delete") ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setAskDelete(true)}
                  >
                    <Trash2 /> Delete
                  </Button>
                ) : (
                  <span />
                )}
                {editable && (
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={!dirty || save.isPending}
                      onClick={() => (isNew ? open(null) : current && open(current.id, current))}
                    >
                      {isNew ? "Cancel" : "Undo changes"}
                    </Button>
                    <Button
                      type="submit"
                      variant="brand"
                      loading={save.isPending}
                      disabled={
                        !dirty || !name.trim() || !text.subject.trim() || !text.body || unknown.length > 0
                      }
                    >
                      {isNew ? "Add template" : "Save"}
                    </Button>
                  </div>
                )}
              </div>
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
                className="h-[560px] xl:h-auto xl:min-h-[560px] xl:flex-1"
              />
            </div>
          </form>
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

      <AlertDialog open={askDelete} onOpenChange={setAskDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{current?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>It is deleted for everyone and cannot be brought back.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90 text-white"
              disabled={remove.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!current) return;
                remove.mutate(current.id, {
                  onSuccess: () => {
                    setAskDelete(false);
                    const next = templates.find((t) => t.id !== current.id);
                    if (next) open(next.id, next);
                    else open(null);
                  },
                });
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
