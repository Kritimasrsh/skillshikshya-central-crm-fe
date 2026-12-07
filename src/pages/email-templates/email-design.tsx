/** Email templates › Design: the look of every email (logo, colour, links, footer, signature). */
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { EmailPreviewFrame } from "@/components/email/email-preview-frame";
import { ErrorState } from "@/components/states/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useAutoEmailPreview, useAutoEmails, useEmailDesign, useSaveEmailDesign } from "@/hooks/use-email";
import { apiErrorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/leads-format";
import type { EmailDesign, EmailDesignInfo } from "@/types/email";
import axios from "axios";

const COLOR = /^#[0-9a-fA-F]{6}$/;

type TextKey = {
  [K in keyof EmailDesign]: EmailDesign[K] extends string ? K : never;
}[keyof EmailDesign];

function formOf(d: EmailDesignInfo): EmailDesign {
  return {
    logo_url: d.logo_url,
    brand_color: d.brand_color,
    socials: d.socials.map((s) => ({ ...s })),
    help_phones: [...d.help_phones],
    help_email: d.help_email,
    contact_email: d.contact_email,
    signoff: d.signoff,
    copyright_name: d.copyright_name,
    credit_name: d.credit_name,
    credit_url: d.credit_url,
    counselling_url: d.counselling_url,
    note_icon_url: d.note_icon_url,
    teams_setup_url: d.teams_setup_url,
    vscode_guide_url: d.vscode_guide_url,
    code_of_conduct_url: d.code_of_conduct_url,
    signature_on: d.signature_on,
    signature_name: d.signature_name,
    signature_title: d.signature_title,
    signature_phone: d.signature_phone,
    signature_email: d.signature_email,
    signature_address: d.signature_address,
    signature_website: d.signature_website,
    signature_photo_url: d.signature_photo_url,
  };
}

/** The first message of each field, social links included ("socials.2.url"). */
function errorsOf(error: unknown): Record<string, string> {
  if (!axios.isAxiosError(error)) return {};
  const data = error.response?.data as Record<string, unknown> | undefined;
  if (!data || typeof data !== "object") return {};
  const out: Record<string, string> = {};
  const walk = (value: unknown, path: string) => {
    if (typeof value === "string") {
      if (!out[path]) out[path] = value;
    } else if (Array.isArray(value)) {
      if (value.every((v) => typeof v === "string")) {
        if (value.length && !out[path]) out[path] = value[0] as string;
      } else value.forEach((v, i) => walk(v, `${path}.${i}`));
    } else if (value && typeof value === "object") {
      Object.entries(value).forEach(([k, v]) => walk(v, path ? `${path}.${k}` : k));
    }
  };
  walk(data, "");
  return out;
}

export function EmailDesignForm() {
  const query = useEmailDesign();
  if (query.isLoading) {
    return <Skeleton className="h-[640px] w-full rounded-lg" />;
  }
  if (query.isError || !query.data) {
    return (
      <ErrorState
        description={apiErrorMessage(query.error, "Couldn't load the email design.")}
        onRetry={() => void query.refetch()}
      />
    );
  }
  return <DesignForm key={query.data.updated_at ?? "default"} info={query.data} />;
}

function DesignForm({ info }: { info: EmailDesignInfo }) {
  const save = useSaveEmailDesign();
  const emailsQ = useAutoEmails();
  const [form, setForm] = useState<EmailDesign>(() => formOf(info));
  const [baseline] = useState<EmailDesign>(() => formOf(info));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [previewKind, setPreviewKind] = useState("payment_received");
  const dirty = JSON.stringify(form) !== JSON.stringify(baseline);
  const colorOk = COLOR.test(form.brand_color);
  // As typed, less what cannot be shown yet (a half-typed colour, a link with no address).
  const preview = useAutoEmailPreview(previewKind, undefined, {
    ...form,
    brand_color: colorOk ? form.brand_color : baseline.brand_color,
    socials: form.socials.filter((s) => s.url.trim()),
  });

  function set<K extends keyof EmailDesign>(key: K, value: EmailDesign[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  }

  function text(key: TextKey, label: string, props: React.ComponentProps<typeof Input> = {}) {
    return (
      <div className="grid gap-1.5">
        <Label htmlFor={`design-${key}`}>{label}</Label>
        <Input
          id={`design-${key}`}
          value={form[key]}
          onChange={(e) => set(key, e.target.value)}
          aria-invalid={!!errors[key]}
          {...props}
        />
        {errors[key] && <p className="text-destructive text-xs">{errors[key]}</p>}
      </div>
    );
  }

  function setSocial(i: number, change: Partial<EmailDesign["socials"][number]>) {
    set(
      "socials",
      form.socials.map((s, j) => (j === i ? { ...s, ...change } : s)),
    );
  }

  function move(i: number, by: number) {
    const next = [...form.socials];
    const [item] = next.splice(i, 1);
    next.splice(i + by, 0, item);
    set("socials", next);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const body: EmailDesign = {
      ...form,
      help_phones: form.help_phones.map((p) => p.trim()).filter(Boolean),
      socials: form.socials.filter((s) => s.url.trim()),
    };
    save.mutate(body, {
      onSuccess: () => toast.success("Email design saved"),
      onError: (err) => {
        const fields = errorsOf(err);
        setErrors(fields);
        if (Object.keys(fields).length === 0) toast.error(apiErrorMessage(err, "Could not save the design"));
      },
    });
  }

  const icons = Object.fromEntries(info.networks.map((n) => [n.network, n.icon]));

  return (
    <form onSubmit={submit} className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {info.shared_from ? (
            <Badge variant="secondary">Same as {info.shared_from}</Badge>
          ) : info.saved ? (
            <Badge variant="brand">Saved</Badge>
          ) : (
            <Badge variant="secondary">Default</Badge>
          )}
          {info.updated_at && (
            <span className="text-muted-foreground text-xs">
              Last saved{info.updated_by_name ? ` by ${info.updated_by_name}` : ""} · {formatDateTime(info.updated_at)}
            </span>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Brand</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
            <div className="grid gap-1.5">
              <Label htmlFor="design-logo_url">Logo link</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="design-logo_url"
                  value={form.logo_url}
                  onChange={(e) => set("logo_url", e.target.value)}
                  placeholder="https://"
                  aria-invalid={!!errors.logo_url}
                />
                {form.logo_url && (
                  <img src={form.logo_url} alt="" className="h-9 max-w-24 shrink-0 rounded border object-contain p-1" />
                )}
              </div>
              {errors.logo_url && <p className="text-destructive text-xs">{errors.logo_url}</p>}
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="design-brand_color">Colour</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Pick a colour"
                  value={colorOk ? form.brand_color : "#1da077"}
                  onChange={(e) => set("brand_color", e.target.value)}
                  className="h-9 w-10 shrink-0 cursor-pointer rounded border bg-transparent p-0.5"
                />
                <Input
                  id="design-brand_color"
                  value={form.brand_color}
                  maxLength={7}
                  onChange={(e) => set("brand_color", e.target.value)}
                  aria-invalid={!colorOk || !!errors.brand_color}
                />
              </div>
              {(errors.brand_color || !colorOk) && (
                <p className="text-destructive text-xs">{errors.brand_color || "Use a colour like #1da077."}</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between gap-3">
            <CardTitle className="text-base">Social links</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => set("socials", [...form.socials, { network: "website", url: "", icon: "" }])}
            >
              <Plus /> Add link
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {form.socials.length === 0 && <p className="text-muted-foreground text-sm">No social links</p>}
            {form.socials.map((s, i) => {
              const icon = s.icon || icons[s.network];
              return (
                <div key={i} className="space-y-1">
                  <div className="grid grid-cols-[2.25rem_8.5rem_minmax(0,1fr)_auto] items-center gap-2 max-sm:grid-cols-[2.25rem_minmax(0,1fr)_auto]">
                    <span className="bg-muted flex size-9 items-center justify-center rounded-md">
                      {icon ? <img src={icon} alt="" className="size-5 object-contain" /> : null}
                    </span>
                    <Select value={s.network} onValueChange={(v) => setSocial(i, { network: v })}>
                      <SelectTrigger aria-label="Network" className="w-full max-sm:hidden">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {info.networks.map((n) => (
                          <SelectItem key={n.network} value={n.network}>
                            {n.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      value={s.url}
                      placeholder="https://"
                      aria-label="Link"
                      onChange={(e) => setSocial(i, { url: e.target.value })}
                      aria-invalid={!!errors[`socials.${i}.url`]}
                    />
                    <div className="flex">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label="Move up"
                        disabled={i === 0}
                        onClick={() => move(i, -1)}
                      >
                        <ArrowUp />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label="Move down"
                        disabled={i === form.socials.length - 1}
                        onClick={() => move(i, 1)}
                      >
                        <ArrowDown />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label="Remove"
                        onClick={() => set("socials", form.socials.filter((_, j) => j !== i))}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                  {!icons[s.network] && (
                    <Input
                      value={s.icon}
                      placeholder="Icon link"
                      aria-label="Icon link"
                      className="ml-11 w-[calc(100%-2.75rem)]"
                      onChange={(e) => setSocial(i, { icon: e.target.value })}
                      aria-invalid={!!errors[`socials.${i}.icon`]}
                    />
                  )}
                  {(errors[`socials.${i}.url`] || errors[`socials.${i}.icon`]) && (
                    <p className="text-destructive ml-11 text-xs">
                      {errors[`socials.${i}.url`] || errors[`socials.${i}.icon`]}
                    </p>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Help box</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-1.5">
              <Label>Phone numbers</Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {form.help_phones.map((phone, i) => (
                  <div key={i} className="flex gap-1">
                    <Input
                      value={phone}
                      inputMode="tel"
                      maxLength={30}
                      aria-label={`Phone ${i + 1}`}
                      onChange={(e) =>
                        set(
                          "help_phones",
                          form.help_phones.map((p, j) => (j === i ? e.target.value : p)),
                        )
                      }
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Remove"
                      onClick={() =>
                        set(
                          "help_phones",
                          form.help_phones.filter((_, j) => j !== i),
                        )
                      }
                    >
                      <Trash2 />
                    </Button>
                  </div>
                ))}
                {form.help_phones.length < 8 && (
                  <Button
                    type="button"
                    variant="outline"
                    className="justify-start"
                    onClick={() => set("help_phones", [...form.help_phones, ""])}
                  >
                    <Plus /> Add phone
                  </Button>
                )}
              </div>
              {errors.help_phones && <p className="text-destructive text-xs">{errors.help_phones}</p>}
            </div>
            {text("help_email", "Email", { type: "email" })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Footer</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {text("signoff", "Sign-off")}
            {text("contact_email", "Contact email", { type: "email" })}
            {text("copyright_name", "Copyright name")}
            <span className="max-sm:hidden" />
            {text("credit_name", "Made by")}
            {text("credit_url", "Made by link", { placeholder: "https://" })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Links</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {text("counselling_url", "Book counselling", { placeholder: "https://" })}
            {text("note_icon_url", "Note icon", { placeholder: "https://" })}
            {text("teams_setup_url", "Teams setup video", { placeholder: "https://" })}
            {text("vscode_guide_url", "VS Code setup video", { placeholder: "https://" })}
            {text("code_of_conduct_url", "Code of conduct", { placeholder: "https://" })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between gap-3">
            <CardTitle className="text-base">Signature</CardTitle>
            <label className="flex items-center gap-2 text-sm font-medium">
              <Switch checked={form.signature_on} onCheckedChange={(on) => set("signature_on", on)} />
              {form.signature_on ? "On" : "Off"}
            </label>
          </CardHeader>
          {form.signature_on && (
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {text("signature_name", "Name", { maxLength: 120 })}
              {text("signature_title", "Title", { maxLength: 120 })}
              {text("signature_phone", "Phone", { inputMode: "tel" })}
              {text("signature_email", "Email", { type: "email" })}
              {text("signature_address", "Address")}
              {text("signature_website", "Website")}
              <div className="sm:col-span-2">{text("signature_photo_url", "Photo link", { placeholder: "https://" })}</div>
            </CardContent>
          )}
        </Card>

        <div className="bg-background/95 sticky bottom-0 flex justify-end gap-2 border-t py-3">
          <Button
            type="button"
            variant="outline"
            disabled={!dirty || save.isPending}
            onClick={() => {
              setForm(baseline);
              setErrors({});
            }}
          >
            Undo changes
          </Button>
          <Button type="submit" variant="brand" loading={save.isPending} disabled={!dirty || !colorOk}>
            Save
          </Button>
        </div>
      </div>

      <div className="flex min-h-0 flex-col gap-3 xl:sticky xl:top-4 xl:self-start">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium">Preview</span>
          <Select value={previewKind} onValueChange={setPreviewKind}>
            <SelectTrigger aria-label="Email" className="h-8 w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(emailsQ.data ?? []).map((e) => (
                <SelectItem key={e.kind} value={e.kind}>
                  {e.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <EmailPreviewFrame html={preview.data?.html} loading={preview.isFetching} className="h-[760px]" />
      </div>
    </form>
  );
}
