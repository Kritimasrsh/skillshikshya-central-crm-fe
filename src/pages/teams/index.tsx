import {
  ArchiveRestore,
  Ban,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Mail,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Undo2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ReasonDialog } from "@/components/reason-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/auth";
import {
  useAddTeamsAccounts,
  useRestoreTeamsAccount,
  useRetireTeamsAccount,
  useTeamsAccounts,
  useTeamsLicences,
  useTeamsSummary,
} from "@/hooks/use-teams";
import { formatDate, formatDateTime } from "@/lib/leads-format";
import { cn } from "@/lib/utils";
import { teamsService } from "@/services/teams.service";
import type { ApiTeamsAccount, ApiTeamsLicence, ApiTeamsState } from "@/types/leads-api";
import {
  FreeLicenceDialog,
  SendTeamsDetailsDialog,
  TeamsLicenceDialog,
  TeamsStateBadge,
} from "../leads/components/teams-licence";
import { useResendTeamsEmail } from "../leads/components/use-resend-teams-email";

type View = "students" | "accounts" | "taken_back";
type AccountTab = "all" | ApiTeamsState;

const ACCOUNT_TABS: { value: AccountTab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "ready", label: "Ready to give" },
  { value: "in_use", label: "In use" },
  { value: "safe_to_remove", label: "Safe to remove" },
  { value: "action_required", label: "Action required" },
  { value: "retired", label: "Retired" },
];

const PAGE_SIZE = 20;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Kpi({
  label,
  value,
  loading,
  active,
  tone,
  onClick,
}: {
  label: string;
  value: number | string;
  loading: boolean;
  active: boolean;
  tone?: string;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className="text-left">
      <Card
        className={cn(
          "hover:border-foreground/20 gap-2 py-5 transition-colors",
          active && "border-brand ring-brand/20 ring-2",
        )}
      >
        <CardHeader>
          <CardDescription className="text-sm text-neutral-500">
            {label}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-8 w-16" />
          ) : (
            <p className={cn("text-2xl font-semibold tabular-nums", tone)}>
              {value}
            </p>
          )}
        </CardContent>
      </Card>
    </button>
  );
}

function parseEmails(text: string) {
  const all = text
    .split(/[\s,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const unique = [...new Set(all)];
  return { valid: unique.filter((e) => EMAIL.test(e)), invalid: unique.filter((e) => !EMAIL.test(e)) };
}

function AddAccountsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [text, setText] = useState("");
  const add = useAddTeamsAccounts();
  const { valid, invalid } = parseEmails(text);

  useEffect(() => {
    if (open) setText("");
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Teams accounts</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="teams-emails" required>
              Teams emails
            </Label>
            <Textarea
              id="teams-emails"
              rows={6}
              className="font-mono text-sm"
              placeholder={"student1@skillshikshya.com\nstudent2@skillshikshya.com"}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <p className="text-muted-foreground text-xs">
              {valid.length} email{valid.length === 1 ? "" : "s"}
              {invalid.length > 0 && (
                <span className="text-destructive"> · Not an email: {invalid.join(", ")}</span>
              )}
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Back
          </Button>
          <Button loading={add.isPending}
            variant="brand"
            disabled={valid.length === 0 || invalid.length > 0 || add.isPending}
            onClick={() =>
              add.mutate({ emails: valid }, { onSuccess: onClose })
            }
          >
            Add
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StudentCell({ row }: { row: ApiTeamsAccount }) {
  const l = row.licence;
  if (!l) return <span className="text-muted-foreground">—</span>;
  return (
    <>
      <Link to={`/leads/${l.lead}`} className="font-semibold hover:underline">
        {l.name}
      </Link>
      {l.student_id && <span className="text-muted-foreground ml-1.5 text-xs">{l.student_id}</span>}
      <p className="text-muted-foreground text-xs">
        <Link to={`/enrollments/${l.enrollment}`} className="hover:underline">
          {l.course_name}
        </Link>
        {l.batch_name ? ` · ${l.batch_name}` : ""}
      </p>
    </>
  );
}

function AccountsTable({
  rows,
  loading,
  onSend,
  onTakeBack,
  onRetire,
}: {
  rows: ApiTeamsAccount[];
  loading: boolean;
  onSend: (row: ApiTeamsAccount) => void;
  onTakeBack: (row: ApiTeamsAccount) => void;
  onRetire: (row: ApiTeamsAccount) => void;
}) {
  const { hasPerm } = useAuth();
  const restore = useRestoreTeamsAccount();
  const canGive = hasPerm("lead.add_teamslicence");
  const canFree = hasPerm("lead.change_teamslicence");
  const canChangeAccount = hasPerm("lead.change_teamsaccount");

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">Teams account</TableHead>
          <TableHead>State</TableHead>
          <TableHead>Student</TableHead>
          <TableHead>Given</TableHead>
          <TableHead>Details sent</TableHead>
          <TableHead className="w-12 pr-6" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading &&
          Array.from({ length: 3 }).map((_, i) => (
            <TableRow key={i}>
              <TableCell colSpan={6} className="pl-6">
                <Skeleton className="h-5 w-full" />
              </TableCell>
            </TableRow>
          ))}
        {!loading && rows.length === 0 && (
          <TableRow>
            <TableCell colSpan={6} className="text-muted-foreground py-10 text-center">
              No accounts.
            </TableCell>
          </TableRow>
        )}
        {!loading &&
          rows.map((r) => {
            const l = r.licence;
            const mine = l != null;
            const actions = [
              mine && canGive && { key: "send", label: "Send details", icon: Mail, run: () => onSend(r) },
              mine && canFree && { key: "back", label: "Take back", icon: Undo2, run: () => onTakeBack(r) },
              r.state === "ready" &&
                canChangeAccount && { key: "retire", label: "Retire", icon: Ban, run: () => onRetire(r), danger: true },
              r.state === "retired" &&
                canChangeAccount && {
                  key: "restore",
                  label: "Restore",
                  icon: ArchiveRestore,
                  run: () => restore.mutate(r.id),
                },
            ].filter(Boolean) as {
              key: string;
              label: string;
              icon: typeof Mail;
              run: () => void;
              danger?: boolean;
            }[];
            return (
              <TableRow key={r.id} className={cn(r.state === "retired" && "opacity-60")}>
                <TableCell className="pl-6">
                  <p className="font-mono text-sm">{r.email}</p>
                </TableCell>
                <TableCell>
                  <TeamsStateBadge state={r.state} label={r.state_label} reason={r.reason} />
                  {r.state === "retired" && r.reason && (
                    <p className="text-muted-foreground mt-1 text-xs">{r.reason}</p>
                  )}
                </TableCell>
                <TableCell>
                  <StudentCell row={r} />
                </TableCell>
                <TableCell>
                  {mine ? (
                    <>
                      <p>{formatDate(l.assigned_at)}</p>
                      <p className="text-muted-foreground text-xs">{l.assigned_by_name}</p>
                    </>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell>
                  {mine && l.details_sent_at ? (
                    <>
                      <p>{formatDate(l.details_sent_at)}</p>
                      <p className="text-muted-foreground text-xs">{l.details_sent_to}</p>
                    </>
                  ) : mine ? (
                    <span className="text-muted-foreground text-xs">Not sent</span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="pr-6 text-right">
                  {actions.length > 0 && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="rounded-full">
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {actions.map((a) => (
                          <DropdownMenuItem
                            key={a.key}
                            onSelect={a.run}
                            className={cn(a.danger && "text-destructive focus:text-destructive")}
                          >
                            <a.icon className="size-4" /> {a.label}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
      </TableBody>
    </Table>
  );
}

/** The saved password as dots, shown on a tap. */
function PasswordCell({ licence }: { licence: ApiTeamsLicence }) {
  const [shown, setShown] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  if (!licence.has_password) return <span className="text-muted-foreground text-xs">Not saved</span>;
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="font-mono text-sm">{shown ?? "••••••••"}</span>
      <button
        type="button"
        aria-label={shown ? "Hide password" : "Show password"}
        className="text-muted-foreground hover:text-foreground rounded p-1"
        onClick={async () => {
          if (shown) return setShown(null);
          setLoading(true);
          try {
            setShown(await teamsService.password(licence.id));
          } finally {
            setLoading(false);
          }
        }}
      >
        {loading ? <Spinner className="size-4" /> : shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </span>
  );
}

function StudentsTable({
  search,
  onEdit,
  onTakeBack,
}: {
  search: string;
  onEdit: (licence: ApiTeamsLicence) => void;
  onTakeBack: (licence: ApiTeamsLicence) => void;
}) {
  const { hasPerm } = useAuth();
  const canSend = hasPerm("lead.add_teamslicence");
  const canChange = hasPerm("lead.change_teamslicence");
  const { resend, pending, dialog } = useResendTeamsEmail();
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [search]);
  const { data, isLoading } = useTeamsLicences({
    page,
    page_size: PAGE_SIZE,
    search: search || undefined,
    open: true,
  });
  const rows = data?.results ?? [];
  const count = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-6">ID</TableHead>
            <TableHead>Created</TableHead>
            <TableHead>Student</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Teams email</TableHead>
            <TableHead>Password</TableHead>
            <TableHead>Email sent</TableHead>
            <TableHead className="pr-4" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading &&
            Array.from({ length: 3 }).map((_, i) => (
              <TableRow key={i}>
                <TableCell colSpan={8} className="pl-6">
                  <Skeleton className="h-5 w-full" />
                </TableCell>
              </TableRow>
            ))}
          {!isLoading && rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={8} className="text-muted-foreground py-10 text-center">
                No Teams licences.
              </TableCell>
            </TableRow>
          )}
          {!isLoading &&
            rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="text-muted-foreground pl-6 tabular-nums">{r.id}</TableCell>
                <TableCell className="whitespace-nowrap">{formatDate(r.assigned_at)}</TableCell>
                <TableCell className="max-w-52 min-w-28 whitespace-normal">
                  <Link to={`/leads/${r.lead}`} className="font-semibold hover:underline">
                    {r.name}
                  </Link>
                  <p className="text-muted-foreground text-xs">
                    {r.course_name}
                    {r.batch_name ? ` · ${r.batch_name}` : ""}
                    {r.is_coding ? " · Coding" : ""}
                  </p>
                </TableCell>
                <TableCell className="max-w-32 truncate text-sm" title={r.student_email || undefined}>
                  {r.student_email || <span className="text-muted-foreground">—</span>}
                </TableCell>
                <TableCell className="text-sm">{r.account}</TableCell>
                <TableCell>
                  <PasswordCell licence={r} />
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {r.details_sent_at ? (
                    <span title={formatDateTime(r.details_sent_at)}>{formatDate(r.details_sent_at)}</span>
                  ) : (
                    <span className="text-muted-foreground text-xs">Not sent</span>
                  )}
                </TableCell>
                <TableCell className="pr-4 whitespace-nowrap">
                  {canSend && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="mr-1"
                      aria-label="Resend email"
                      loading={pending === r.id}
                      onClick={() => resend(r)}
                    >
                      <Mail /> Resend
                    </Button>
                  )}
                  {canChange && (
                    <>
                      <Button aria-keyshortcuts="E" size="icon" variant="ghost" aria-label="Edit" title="Edit" onClick={() => onEdit(r)}>
                        <Pencil />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Take back"
                        title="Take back"
                        className="text-destructive hover:text-destructive"
                        onClick={() => onTakeBack(r)}
                      >
                        <Undo2 />
                      </Button>
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
      {count > PAGE_SIZE && (
        <div className="bg-muted/50 flex items-center justify-between border-t px-6 py-3">
          <span className="text-muted-foreground text-sm">
            Showing {rows.length} of {count}
          </span>
          <div className="flex items-center gap-2">
            <Button aria-keyshortcuts="[" aria-label="Previous page" variant="ghost" size="icon" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              <ChevronLeft />
            </Button>
            <span className="text-muted-foreground text-sm">
              {page} / {totalPages}
            </span>
            <Button aria-keyshortcuts="]" aria-label="Next page" variant="ghost" size="icon" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
              <ChevronRight />
            </Button>
          </div>
        </div>
      )}
      {dialog}
    </>
  );
}

function TakenBackTable({ search }: { search: string }) {
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [search]);
  const { data, isLoading } = useTeamsLicences({
    page,
    page_size: PAGE_SIZE,
    search: search || undefined,
    open: false,
  });
  const rows = data?.results ?? [];
  const count = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-6">Teams account</TableHead>
            <TableHead>Student</TableHead>
            <TableHead>Given</TableHead>
            <TableHead>Taken back</TableHead>
            <TableHead className="pr-6">Reason</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading &&
            Array.from({ length: 3 }).map((_, i) => (
              <TableRow key={i}>
                <TableCell colSpan={5} className="pl-6">
                  <Skeleton className="h-5 w-full" />
                </TableCell>
              </TableRow>
            ))}
          {!isLoading && rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="text-muted-foreground py-10 text-center">
                No licences.
              </TableCell>
            </TableRow>
          )}
          {!isLoading &&
            rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="pl-6 font-mono text-sm">{r.account}</TableCell>
                <TableCell>
                  <Link to={`/leads/${r.lead}`} className="font-semibold hover:underline">
                    {r.name}
                  </Link>
                  <p className="text-muted-foreground text-xs">
                    {r.course_name}
                    {r.batch_name ? ` · ${r.batch_name}` : ""}
                  </p>
                </TableCell>
                <TableCell>
                  <p>{formatDate(r.assigned_at)}</p>
                  <p className="text-muted-foreground text-xs">{r.assigned_by_name}</p>
                </TableCell>
                <TableCell>
                  <p>{formatDate(r.released_at ?? undefined)}</p>
                  <p className="text-muted-foreground text-xs">{r.released_by_name}</p>
                </TableCell>
                <TableCell className="pr-6 text-sm">{r.release_reason}</TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
      {count > PAGE_SIZE && (
        <div className="bg-muted/50 flex items-center justify-between border-t px-6 py-3">
          <span className="text-muted-foreground text-sm">
            Showing {rows.length} of {count}
          </span>
          <div className="flex items-center gap-2">
            <Button aria-keyshortcuts="[" aria-label="Previous page" variant="ghost" size="icon" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              <ChevronLeft />
            </Button>
            <span className="text-muted-foreground text-sm">
              {page} / {totalPages}
            </span>
            <Button aria-keyshortcuts="]" aria-label="Next page"
              variant="ghost"
              size="icon"
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

export default function TeamsPage() {
  const { hasPerm } = useAuth();
  const [view, setView] = useState<View>("students");
  const [tab, setTab] = useState<AccountTab>("all");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [adding, setAdding] = useState(false);
  const [giving, setGiving] = useState(false);
  const [editing, setEditing] = useState<ApiTeamsLicence | null>(null);
  const [sending, setSending] = useState<{ id: number; account: string } | null>(null);
  const [takingBack, setTakingBack] = useState<{ id: number; account: string } | null>(null);
  const [retiring, setRetiring] = useState<ApiTeamsAccount | null>(null);
  const retire = useRetireTeamsAccount();

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const summary = useTeamsSummary();
  const accounts = useTeamsAccounts(
    { search: debounced || undefined, state: tab === "all" ? undefined : tab },
    view === "accounts",
  );
  const rows = useMemo(() => accounts.data ?? [], [accounts.data]);
  const s = summary.data;

  const licenceOf = (r: ApiTeamsAccount) => (r.licence ? { id: r.licence.id, account: r.email } : null);
  const pickTab = (t: AccountTab) => {
    setView("accounts");
    setTab(t);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl leading-8 font-semibold tracking-[-0.48px]">Teams licences</h1>
        <div className="flex flex-wrap gap-2">
          {hasPerm("lead.add_teamsaccount") && (
            <Button variant="outline" onClick={() => setAdding(true)}>
              <Plus />
              Add accounts
            </Button>
          )}
          {hasPerm("lead.add_teamslicence") && (
            <Button aria-keyshortcuts="N" variant="brand" onClick={() => setGiving(true)}>
              <Plus />
              Add Teams licence
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Kpi
          label="Total"
          value={s?.total ?? 0}
          loading={summary.isLoading}
          active={view === "accounts" && tab === "all"}
          onClick={() => pickTab("all")}
        />
        <Kpi
          label="Ready to give"
          value={s?.ready ?? 0}
          loading={summary.isLoading}
          active={view === "accounts" && tab === "ready"}
          onClick={() => pickTab("ready")}
        />
        <Kpi
          label="In use"
          value={s?.in_use ?? 0}
          loading={summary.isLoading}
          active={view === "students"}
          onClick={() => setView("students")}
        />
        <Kpi
          label="Safe to remove"
          value={s?.safe_to_remove ?? 0}
          loading={summary.isLoading}
          active={view === "accounts" && tab === "safe_to_remove"}
          tone={s?.safe_to_remove ? "text-sky-700" : undefined}
          onClick={() => pickTab("safe_to_remove")}
        />
        <Kpi
          label="Action required"
          value={s?.action_required ?? 0}
          loading={summary.isLoading}
          active={view === "accounts" && tab === "action_required"}
          tone={s?.action_required ? "text-amber-700" : undefined}
          onClick={() => pickTab("action_required")}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Tabs value={view} onValueChange={(v) => setView(v as View)}>
            <TabsList>
              <TabsTrigger value="students">Students</TabsTrigger>
              <TabsTrigger value="accounts">Accounts</TabsTrigger>
              <TabsTrigger value="taken_back">Taken back</TabsTrigger>
            </TabsList>
          </Tabs>
          {view === "accounts" && (
            <Tabs value={tab} onValueChange={(v) => setTab(v as AccountTab)}>
              <TabsList className="h-auto flex-wrap">
                {ACCOUNT_TABS.map((t) => (
                  <TabsTrigger key={t.value} value={t.value}>
                    {t.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          )}
        </div>
        <div className="relative min-w-[16rem]">
          <Search className="text-muted-foreground absolute top-2.5 left-3 size-4" />
          <Input
            placeholder={view === "accounts" ? "Search account or student…" : "Search student or Teams email…"}
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-card overflow-hidden rounded-lg border">
        {view === "students" && (
          <StudentsTable
            search={debounced}
            onEdit={setEditing}
            onTakeBack={(r) => setTakingBack({ id: r.id, account: r.account })}
          />
        )}
        {view === "taken_back" && <TakenBackTable search={debounced} />}
        {view === "accounts" && (
          <AccountsTable
            rows={rows}
            loading={accounts.isLoading}
            onSend={(r) => setSending(licenceOf(r))}
            onTakeBack={(r) => setTakingBack(licenceOf(r))}
            onRetire={setRetiring}
          />
        )}
      </div>

      <TeamsLicenceDialog open={giving} onClose={() => setGiving(false)} />
      <TeamsLicenceDialog open={editing != null} licence={editing} onClose={() => setEditing(null)} />
      <AddAccountsDialog open={adding} onClose={() => setAdding(false)} />
      <SendTeamsDetailsDialog licence={sending} onClose={() => setSending(null)} />
      <FreeLicenceDialog licence={takingBack} onClose={() => setTakingBack(null)} />
      <ReasonDialog
        open={retiring != null}
        onClose={() => setRetiring(null)}
        title="Retire Teams account"
        description={retiring?.email}
        confirmLabel="Retire"
        destructive
        pending={retire.isPending}
        onConfirm={(reason) =>
          retiring &&
          retire.mutate({ id: retiring.id, reason }, { onSuccess: () => setRetiring(null) })
        }
      />
    </div>
  );
}
