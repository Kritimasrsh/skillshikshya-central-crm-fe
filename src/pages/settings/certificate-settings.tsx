import { Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/states/error-state";
import { useCertificateSettings, useSaveCertificateSettings } from "@/hooks/use-certificates";
import { apiErrorMessage, fieldErrorsOf } from "@/lib/api";
import { uploadService } from "@/services/upload.service";
import type { CertificateSettingsForm } from "@/types/certificates";
import { LastSaved } from "./system-settings-parts";

const EMPTY: CertificateSettingsForm = {
  signer_name: "",
  signer_title: "",
  signature_url: "",
  stamp_url: "",
};

/** An image link with an Upload button and a preview. */
function ImageField({
  id,
  label,
  value,
  error,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  error?: string;
  onChange: (url: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function upload(file: File) {
    setUploading(true);
    try {
      const data = await uploadService.upload(file, "certificates");
      onChange(data.url);
    } catch (e) {
      toast.error(apiErrorMessage(e, "Upload failed"));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <Input id={id} type="url" value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} />
        <Button type="button" variant="outline" loading={uploading} onClick={() => input.current?.click()}>
          <Upload /> Upload
        </Button>
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void upload(file);
          }}
        />
      </div>
      {error && <p className="text-destructive text-xs">{error}</p>}
      {/^https?:\/\//.test(value) && (
        <img src={value} alt="" className="h-16 max-w-48 rounded border bg-white object-contain p-1" />
      )}
    </div>
  );
}

/** Settings › Certificate: who signs the completion certificates. */
export function CertificateSettingsPanel() {
  const query = useCertificateSettings();
  const save = useSaveCertificateSettings();
  const [form, setForm] = useState<CertificateSettingsForm>(EMPTY);
  const errors = fieldErrorsOf(save.error) as Partial<Record<keyof CertificateSettingsForm, string>>;

  useEffect(() => {
    if (query.data) {
      const { signer_name, signer_title, signature_url, stamp_url } = query.data;
      setForm({
        signer_name,
        signer_title,
        signature_url,
        stamp_url,
        chat_webhook: "",
      });
    }
  }, [query.data]);

  const set = (k: keyof CertificateSettingsForm, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const chatSaved = query.data?.chat_webhook_set ?? false;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Certificate</CardTitle>
      </CardHeader>
      <CardContent>
        {query.isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : query.isError || !query.data ? (
          <ErrorState
            description={apiErrorMessage(query.error, "Couldn't load these settings.")}
            onRetry={() => void query.refetch()}
          />
        ) : (
          <form
            className="grid max-w-2xl gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate(form, { onSuccess: () => set("chat_webhook", "") });
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="cert-signer">Signed by</Label>
                <Input id="cert-signer" value={form.signer_name} onChange={(e) => set("signer_name", e.target.value)} />
                {errors.signer_name && <p className="text-destructive text-xs">{errors.signer_name}</p>}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="cert-title">Title</Label>
                <Input
                  id="cert-title"
                  value={form.signer_title}
                  onChange={(e) => set("signer_title", e.target.value)}
                />
                {errors.signer_title && <p className="text-destructive text-xs">{errors.signer_title}</p>}
              </div>
            </div>
            <ImageField
              id="cert-signature"
              label="Signature"
              value={form.signature_url}
              error={errors.signature_url}
              onChange={(v) => set("signature_url", v)}
            />
            <ImageField
              id="cert-stamp"
              label="Stamp"
              value={form.stamp_url}
              error={errors.stamp_url}
              onChange={(v) => set("stamp_url", v)}
            />
            <div className="grid gap-2">
              <Label htmlFor="cert-chat">Google Chat webhook</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="cert-chat"
                  type="password"
                  autoComplete="off"
                  placeholder={chatSaved ? "Saved" : "https://chat.googleapis.com/v1/spaces/…"}
                  value={form.chat_webhook ?? ""}
                  onChange={(e) => set("chat_webhook", e.target.value)}
                  aria-invalid={!!errors.chat_webhook}
                />
                {chatSaved && (
                  <Button
                    type="button"
                    variant="outline"
                    loading={save.isPending && !!save.variables?.chat_webhook_clear}
                    onClick={() =>
                      save.mutate({
                        ...form,
                        chat_webhook: "",
                        chat_webhook_clear: true,
                      })
                    }
                  >
                    Remove
                  </Button>
                )}
              </div>
              {errors.chat_webhook && <p className="text-destructive text-xs">{errors.chat_webhook}</p>}
            </div>
            <div className="flex items-center justify-between gap-3">
              <LastSaved at={query.data.updated_at} by={query.data.updated_by_name} />
              <Button type="submit" loading={save.isPending}>
                Save
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
