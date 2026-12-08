import { Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ChipPicker } from "@/components/chips";
import { ErrorState } from "@/components/states/error-state";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { usePaymentAccounts } from "@/hooks/use-lead-config";
import { useFonepaySettings, useRemoveFonepay, useSaveFonepaySettings } from "@/hooks/use-system-settings";
import { apiErrorMessage } from "@/lib/api";
import type { FonepaySettings } from "@/types/system-settings";
import { FieldError, LastSaved } from "./system-settings-parts";
import { SECRET_PLACEHOLDER, fieldErrorsOf } from "./system-settings-utils";

type Mode = "test" | "live";

/** Fonepay: students pay their fees online from the fee page. */
export function FonepaySettingsPanel() {
  const query = useFonepaySettings();

  if (query.isLoading) {
    return (
      <Card>
        <CardContent className="space-y-3 py-6">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </CardContent>
      </Card>
    );
  }
  if (query.isError || !query.data) {
    return (
      <ErrorState
        description={apiErrorMessage(query.error, "Couldn't load these settings.")}
        onRetry={() => void query.refetch()}
      />
    );
  }
  return <FonepayForm key={query.data.updated_at ?? "new"} settings={query.data} />;
}

function FonepayForm({ settings }: { settings: FonepaySettings }) {
  const save = useSaveFonepaySettings();
  const remove = useRemoveFonepay();
  const accountsQ = usePaymentAccounts();
  const [enabled, setEnabled] = useState(settings.enabled);
  const [mode, setMode] = useState<Mode>(settings.live ? "live" : "test");
  const [merchantCode, setMerchantCode] = useState(settings.merchant_code);
  const [secretKey, setSecretKey] = useState("");
  const [account, setAccount] = useState(settings.account ? String(settings.account) : "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmRemove, setConfirmRemove] = useState(false);

  const active = (accountsQ.data?.results ?? []).filter((a) => a.is_active);
  // The saved account stays in the list even if it was switched off since.
  const accounts =
    settings.account && !active.some((a) => a.id === settings.account)
      ? [{ id: settings.account, name: settings.account_name, is_active: false }, ...active]
      : active;

  function clear(field: string) {
    setErrors((e) => ({ ...e, [field]: "" }));
  }

  function onSave(event: React.FormEvent) {
    event.preventDefault();
    const missing: Record<string, string> = {};
    if (!merchantCode.trim()) missing.merchant_code = "Enter the merchant code.";
    if (!secretKey.trim() && !settings.secret_key_set) missing.secret_key = "Enter the secret key.";
    if (!account) missing.account = "Pick an account.";
    if (Object.keys(missing).length) {
      setErrors(missing);
      return;
    }
    save.mutate(
      {
        enabled,
        live: mode === "live",
        merchant_code: merchantCode.trim(),
        secret_key: secretKey.trim(),
        account: Number(account),
      },
      {
        onError: (err) => {
          const fields = fieldErrorsOf(err);
          setErrors(fields);
          if (!Object.keys(fields).length) toast.error(apiErrorMessage(err, "Couldn't save the settings"));
        },
      },
    );
  }

  async function copyReturnUrl() {
    try {
      await navigator.clipboard.writeText(settings.return_url);
      toast.success("Return URL copied");
    } catch {
      toast.error("Couldn't copy");
    }
  }

  const on = settings.enabled && settings.ready;

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3">
        <CardTitle className="text-base">Fonepay</CardTitle>
        <div className="flex items-center gap-1.5">
          {settings.ready && !settings.live && <Badge variant="warning">Test</Badge>}
          {on ? <Badge variant="brand">On</Badge> : <Badge variant="secondary">Off</Badge>}
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSave} noValidate className="space-y-4">
          <div className="flex items-center justify-between gap-3 rounded-xl border p-3 sm:w-fit sm:min-w-72">
            <Label htmlFor="fonepay-enabled">Online payment</Label>
            <Switch id="fonepay-enabled" checked={enabled} onCheckedChange={setEnabled} />
          </div>

          <div className="grid gap-2">
            <Label>Mode</Label>
            <ChipPicker<Mode>
              options={[
                { value: "test", label: "Test" },
                { value: "live", label: "Live" },
              ]}
              value={mode}
              onChange={(v) => v && setMode(v)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="fonepay-merchant" required>
                Merchant code
              </Label>
              <Input
                id="fonepay-merchant"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={!!errors.merchant_code}
                value={merchantCode}
                onChange={(e) => {
                  setMerchantCode(e.target.value);
                  clear("merchant_code");
                }}
              />
              <FieldError text={errors.merchant_code} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="fonepay-secret" required={!settings.secret_key_set}>
                Secret key
              </Label>
              <Input
                id="fonepay-secret"
                type="password"
                autoComplete="new-password"
                spellCheck={false}
                placeholder={settings.secret_key_set ? SECRET_PLACEHOLDER : ""}
                aria-invalid={!!errors.secret_key}
                value={secretKey}
                onChange={(e) => {
                  setSecretKey(e.target.value);
                  clear("secret_key");
                }}
              />
              <FieldError text={errors.secret_key} />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="fonepay-account" required>
              Account
            </Label>
            <Select
              value={account}
              onValueChange={(value) => {
                setAccount(value);
                clear("account");
              }}
            >
              <SelectTrigger id="fonepay-account" className="w-full sm:w-72" aria-invalid={!!errors.account}>
                <SelectValue placeholder="Pick an account" />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((a) => (
                  <SelectItem key={a.id} value={String(a.id)}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError text={errors.account} />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="fonepay-return">Return URL</Label>
            <div className="flex gap-2">
              <Input id="fonepay-return" readOnly value={settings.return_url} className="font-mono text-xs" />
              <Button type="button" variant="outline" size="icon" aria-label="Copy" onClick={copyReturnUrl}>
                <Copy />
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button loading={save.isPending} type="submit" variant="brand" disabled={save.isPending}>
              Save
            </Button>
            {settings.secret_key_set && (
              <Button
                type="button"
                variant="ghost"
                className="text-destructive hover:text-destructive"
                onClick={() => setConfirmRemove(true)}
                disabled={remove.isPending}
              >
                Remove details
              </Button>
            )}
            <div className="ml-auto">
              <LastSaved at={settings.updated_at} by={settings.updated_by_name} />
            </div>
          </div>
        </form>
      </CardContent>

      <AlertDialog open={confirmRemove} onOpenChange={setConfirmRemove}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove the Fonepay details?</AlertDialogTitle>
            <AlertDialogDescription>Students can't pay online until they are saved again.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90 text-white"
              onClick={() => remove.mutate()}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
