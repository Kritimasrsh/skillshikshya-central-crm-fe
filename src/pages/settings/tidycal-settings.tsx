import { ExternalLink, KeyRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { apiErrorMessage } from "@/lib/api";
import { initialsOf } from "@/lib/leads-format";
import {
  useRemoveTidyCal,
  useSaveTidyCalSettings,
  useTestTidyCal,
  useTidyCalLiveUpdates,
  useTidyCalSettings,
} from "@/hooks/use-system-settings";
import type { TidyCalAccount } from "@/types/online-counseling";
import type { TidyCalSettings, TidyCalSettingsForm } from "@/types/system-settings";
import { FieldError, LastSaved, ResultLine, SourceBadge } from "./system-settings-parts";
import { SECRET_PLACEHOLDER, fieldErrorsOf } from "./system-settings-utils";
import { ErrorState } from "@/components/states/error-state";

const TOKENS_PAGE = "https://tidycal.com/integrations/advanced";
const ALL_BOOKINGS = "all";

/** TidyCal: the account whose bookings show on the Online counseling page. */
export function TidyCalSettingsPanel() {
  const query = useTidyCalSettings();

  if (query.isLoading) {
    return (
      <Card>
        <CardContent className="space-y-3 py-6">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-9 w-full" />
        </CardContent>
      </Card>
    );
  }
  if (query.isError || !query.data) {
    return (
      <ErrorState description={apiErrorMessage(query.error, "Couldn't load these settings.")} onRetry={() => void query.refetch()} />
    );
  }
  return <TidyCalForm key={`${query.data.updated_at}-${query.data.token_hint}`} settings={query.data} />;
}

export function AccountCard({ account, hint }: { account: TidyCalAccount; hint?: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border p-3">
      {account.picture ? (
        <img src={account.picture} alt="" className="bg-muted size-10 shrink-0 rounded-full object-cover" />
      ) : (
        <span className="bg-brand/10 text-brand grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold">
          {initialsOf(account.name || account.email)}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{account.name || account.email}</p>
        <p className="text-muted-foreground truncate text-xs">{account.email}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          <span className="size-2 rounded-full bg-emerald-500" />
          Connected
        </span>
        {hint && (
          <span className="text-muted-foreground inline-flex items-center gap-1 font-mono text-[11px]">
            <KeyRound className="size-3" />
            ••••{hint}
          </span>
        )}
      </div>
    </div>
  );
}

function TidyCalForm({ settings }: { settings: TidyCalSettings }) {
  const save = useSaveTidyCalSettings();
  const remove = useRemoveTidyCal();
  const test = useTestTidyCal();
  const live = useTidyCalLiveUpdates();
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const savedTeam = settings.team ? String(settings.team.id) : ALL_BOOKINGS;
  const [team, setTeam] = useState(savedTeam);
  const [teamError, setTeamError] = useState("");
  const [confirmRemove, setConfirmRemove] = useState(false);

  // The saved team stays in the list even if TidyCal no longer lists it.
  const listed = settings.teams ?? [];
  const teamOptions =
    settings.team && !listed.some((t) => t.id === settings.team?.id) ? [settings.team, ...listed] : listed;

  function onSave(event: React.FormEvent) {
    event.preventDefault();
    if (!token.trim() && !settings.token_set) {
      setError("Enter the API token.");
      return;
    }
    const payload: TidyCalSettingsForm = { api_token: token.trim() };
    // Sent only when changed: a new token on its own starts with no team.
    if (team !== savedTeam) payload.team_id = team === ALL_BOOKINGS ? null : Number(team);
    save.mutate(payload, {
      onError: (err) => {
        const fields = fieldErrorsOf(err);
        if (fields.api_token) setError(fields.api_token);
        if (fields.team_id) setTeamError(fields.team_id);
        if (!fields.api_token && !fields.team_id) {
          toast.error(apiErrorMessage(err, "Couldn't save the settings"));
        }
      },
    });
  }

  function onTest() {
    if (!token.trim() && !settings.token_set) {
      setError("Enter the API token.");
      return;
    }
    test.mutate({ api_token: token.trim() });
  }

  const result = test.data;

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3">
        <CardTitle className="text-base">TidyCal</CardTitle>
        <SourceBadge source={settings.ready ? settings.source : "none"} />
      </CardHeader>
      <CardContent>
        <form onSubmit={onSave} noValidate className="space-y-4">
          {settings.account ? (
            <div className="grid gap-2">
              <AccountCard account={settings.account} hint={settings.token_hint} />
              {settings.account.booking_page && (
                <a
                  href={settings.account.booking_page}
                  target="_blank"
                  rel="noreferrer"
                  className="text-brand inline-flex w-fit items-center gap-1 text-xs font-medium hover:underline"
                >
                  {settings.account.booking_page.replace(/^https:\/\//, "")}
                  <ExternalLink className="size-3" />
                </a>
              )}
            </div>
          ) : (
            settings.account_error && <ResultLine ok={false}>{settings.account_error}</ResultLine>
          )}

          <div className="grid gap-2">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="tidycal-token" required={!settings.token_set}>
                API token
              </Label>
              <a
                href={TOKENS_PAGE}
                target="_blank"
                rel="noreferrer"
                className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs"
              >
                TidyCal API keys
                <ExternalLink className="size-3" />
              </a>
            </div>
            <Input
              id="tidycal-token"
              type="password"
              autoComplete="new-password"
              spellCheck={false}
              placeholder={settings.token_set ? SECRET_PLACEHOLDER : ""}
              aria-invalid={!!error}
              value={token}
              onChange={(e) => {
                setToken(e.target.value);
                setError("");
                test.reset();
              }}
            />
            <FieldError text={error} />
          </div>

          {settings.token_set && teamOptions.length > 0 && (
            <div className="grid gap-2">
              <Label htmlFor="tidycal-team">Team</Label>
              <Select
                value={team}
                onValueChange={(value) => {
                  setTeam(value);
                  setTeamError("");
                }}
              >
                <SelectTrigger id="tidycal-team" className="w-full sm:w-72" aria-invalid={!!teamError}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_BOOKINGS}>All bookings</SelectItem>
                  {teamOptions.map((t) => (
                    <SelectItem key={t.id} value={String(t.id)}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError text={teamError} />
            </div>
          )}

          {settings.source === "saved" && settings.account && (
            <div className="flex items-center justify-between gap-3 rounded-xl border p-3 sm:w-fit sm:min-w-72">
              <Label htmlFor="tidycal-live">Live updates</Label>
              <Switch
                id="tidycal-live"
                checked={live.isPending ? live.variables : settings.live_updates}
                disabled={live.isPending}
                onCheckedChange={(on) => live.mutate(on)}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button loading={save.isPending} type="submit" variant="brand" disabled={save.isPending}>
              Save
            </Button>
            <Button loading={test.isPending} type="button" variant="outline" onClick={onTest} disabled={test.isPending}>
              Test connection
            </Button>
            {settings.token_set && (
              <Button
                type="button"
                variant="ghost"
                className="text-destructive hover:text-destructive"
                onClick={() => setConfirmRemove(true)}
                disabled={remove.isPending}
              >
                Remove token
              </Button>
            )}
            <div className="ml-auto">
              <LastSaved at={settings.updated_at} by={settings.updated_by_name} />
            </div>
          </div>

          {result && (
            <ResultLine ok={result.ok}>
              {result.ok && result.account
                ? `Connected to ${result.account.name || result.account.email}${
                    result.account.name && result.account.email ? ` (${result.account.email})` : ""
                  } · ${result.ms} ms`
                : result.error}
            </ResultLine>
          )}
        </form>
      </CardContent>

      <AlertDialog open={confirmRemove} onOpenChange={setConfirmRemove}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove the TidyCal token?</AlertDialogTitle>
            <AlertDialogDescription>
              The Online counseling page stops showing bookings until a token is saved again.
            </AlertDialogDescription>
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
