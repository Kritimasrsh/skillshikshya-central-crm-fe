import {
  CalendarClock,
  ChevronDown,
  Copy,
  ExternalLink,
  Mail,
  Phone,
  RefreshCw,
  Search,
  UserPlus,
  Video,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/auth";
import { useBookingTypes, useBookings, useCounselingSummary } from "@/hooks/use-online-counseling";
import { apiErrorMessage } from "@/lib/api";
import { formatPhone, initialsOf } from "@/lib/leads-format";
import { cn } from "@/lib/utils";
import type { Booking, BookingStatus, BookingType, CounselingView } from "@/types/online-counseling";

/* ------------------------------------------------------------ time helpers */

const HERE = Intl.DateTimeFormat().resolvedOptions().timeZone;
const TIME = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });
const DAY = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "short" });
const DAY_YEAR = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});
const DATETIME = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

function dayKey(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const diff = Math.round(
    (new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() -
      new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) /
      86_400_000,
  );
  if (diff === 0) return `Today · ${DAY.format(d)}`;
  if (diff === 1) return `Tomorrow · ${DAY.format(d)}`;
  if (diff === -1) return `Yesterday · ${DAY.format(d)}`;
  return d.getFullYear() === today.getFullYear() ? DAY.format(d) : DAY_YEAR.format(d);
}

/** "in 25 min", "in 3 h", "in 2 days", "now". */
function fromNow(iso: string) {
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60_000);
  if (minutes <= 0) return "now";
  if (minutes < 60) return `in ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `in ${hours} h`;
  const days = Math.round(hours / 24);
  return `in ${days} ${days === 1 ? "day" : "days"}`;
}

/** The booker's own time, when they booked from another time zone. */
function theirTime(booking: Booking) {
  if (!booking.timezone || booking.timezone === HERE) return null;
  try {
    const t = new Intl.DateTimeFormat("en-GB", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: booking.timezone,
    }).format(new Date(booking.starts_at));
    return `${t} ${booking.timezone.replace(/_/g, " ")}`;
  } catch {
    return null;
  }
}

function price(type: BookingType) {
  if (!type.price) return "Free";
  return `${type.currency_code} ${type.price.toLocaleString("en-IN")}`;
}

function copy(text: string) {
  void navigator.clipboard?.writeText(text);
  toast.success("Link copied");
}

/* ------------------------------------------------------------ small parts */

const STATUS: Record<BookingStatus, { label: string; className: string }> = {
  live: { label: "Now", className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
  upcoming: { label: "Upcoming", className: "bg-brand-fixed-dim/20 text-brand-container" },
  done: { label: "Done", className: "bg-muted text-muted-foreground" },
  cancelled: { label: "Cancelled", className: "bg-destructive/10 text-destructive" },
};

function StatusPill({ status }: { status: BookingStatus }) {
  const s = STATUS[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium", s.className)}>
      {status === "live" && <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />}
      {s.label}
    </span>
  );
}

function Kpi({
  label,
  value,
  loading,
  tone,
}: {
  label: string;
  value: string | number | undefined;
  loading: boolean;
  tone?: "warn";
}) {
  return (
    <Card className="gap-2 py-5">
      <CardHeader>
        <CardDescription className="font-mono text-[11px] font-medium tracking-wider uppercase">
          {label}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-16" />
        ) : (
          <p
            className={cn(
              "font-headline text-2xl font-semibold tabular-nums",
              tone === "warn" && Number(value) > 0 && "text-amber-600 dark:text-amber-400",
            )}
          >
            {value ?? 0}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      className={cn(
        "bg-brand/10 text-brand grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold",
        className,
      )}
    >
      {initialsOf(name)}
    </span>
  );
}

/** Opens the New lead form filled in from the booking. */
function useAddLead() {
  const navigate = useNavigate();
  return (booking: Booking) => {
    const when = DATETIME.format(new Date(booking.starts_at));
    const notes = [
      `Online counseling: ${when}${booking.booking_type ? ` (${booking.booking_type.title})` : ""}.`,
      ...booking.questions.map((q) => `${q.question}: ${q.answer}`),
    ].join("\n");
    navigate("/leads/new", {
      state: {
        prefill: { full_name: booking.name, email: booking.email, phone: booking.phone, notes },
      },
    });
  };
}

function LeadChip({ booking, onAdd }: { booking: Booking; onAdd: (b: Booking) => void }) {
  if (booking.lead) {
    return (
      <Link
        to={`/leads/${booking.lead.id}`}
        className="bg-secondary hover:bg-secondary/80 inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[11px] font-medium"
        title={booking.lead.branch_name || undefined}
      >
        {booking.lead.reference_number}
      </Link>
    );
  }
  return (
    <Button size="sm" variant="outline" className="h-7" onClick={() => onAdd(booking)}>
      <UserPlus /> Add lead
    </Button>
  );
}

/* ------------------------------------------------------------ booking row */

function BookingRow({ booking, onAdd }: { booking: Booking; onAdd: (b: Booking) => void }) {
  const [open, setOpen] = useState(false);
  const who = booking.name || booking.email || "No name";
  const joinable = booking.meeting_url && (booking.status === "upcoming" || booking.status === "live");
  const their = theirTime(booking);
  const hasMore = booking.questions.length > 0 || booking.hosts.length > 0 || !!their || !!booking.created_at;

  return (
    <li className={cn("px-4 py-3 sm:px-5", booking.status === "live" && "bg-emerald-500/5")}>
      <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
        <div className="w-20 shrink-0 pt-0.5">
          <p
            className={cn(
              "text-sm font-semibold tabular-nums",
              booking.status === "cancelled" && "text-muted-foreground line-through",
            )}
          >
            {TIME.format(new Date(booking.starts_at))}
          </p>
          {booking.duration_minutes != null && (
            <p className="text-muted-foreground text-xs">{booking.duration_minutes} min</p>
          )}
        </div>

        <div className="flex min-w-0 flex-1 basis-56 items-start gap-3">
          <Avatar name={who} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-semibold">{who}</p>
              {(booking.status === "live" || booking.status === "cancelled") && (
                <StatusPill status={booking.status} />
              )}
            </div>
            {booking.booking_type && (
              <p className="text-muted-foreground truncate text-xs">{booking.booking_type.title}</p>
            )}
            <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              {booking.email && (
                <a
                  href={`mailto:${booking.email}`}
                  className="hover:text-foreground inline-flex min-w-0 items-center gap-1 wrap-anywhere"
                >
                  <Mail className="size-3" />
                  {booking.email}
                </a>
              )}
              {booking.phone && (
                <a href={`tel:${booking.phone}`} className="hover:text-foreground inline-flex items-center gap-1">
                  <Phone className="size-3" />
                  {formatPhone(booking.phone)}
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <LeadChip booking={booking} onAdd={onAdd} />
          {joinable && (
            <Button asChild size="sm" variant={booking.status === "live" ? "brand" : "outline"} className="h-7">
              <a href={booking.meeting_url} target="_blank" rel="noreferrer">
                <Video /> Join
              </a>
            </Button>
          )}
          {hasMore && (
            <Button
              size="icon"
              variant="ghost"
              className="size-7"
              aria-label={open ? "Hide details" : "Show details"}
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
            >
              <ChevronDown className={cn("transition-transform", open && "rotate-180")} />
            </Button>
          )}
        </div>
      </div>

      {open && (
        <div className="bg-muted/40 mt-3 grid min-w-0 grid-cols-1 gap-3 rounded-xl p-3 text-sm sm:ml-24">
          {booking.questions.length > 0 && (
            <dl className="grid gap-2">
              {booking.questions.map((q, i) => (
                <div key={i}>
                  <dt className="text-muted-foreground text-xs">{q.question}</dt>
                  <dd className="whitespace-pre-wrap wrap-anywhere">{q.answer}</dd>
                </div>
              ))}
            </dl>
          )}
          <dl className="text-muted-foreground grid gap-1 text-xs sm:grid-cols-2">
            {their && (
              <div>
                <dt className="inline">Their time: </dt>
                <dd className="text-foreground inline">{their}</dd>
              </div>
            )}
            {booking.hosts.length > 0 && (
              <div>
                <dt className="inline">Host: </dt>
                <dd className="text-foreground inline">{booking.hosts.join(", ")}</dd>
              </div>
            )}
            {booking.created_at && (
              <div>
                <dt className="inline">Booked: </dt>
                <dd className="text-foreground inline">{DATETIME.format(new Date(booking.created_at))}</dd>
              </div>
            )}
            {booking.cancelled_at && (
              <div>
                <dt className="inline">Cancelled: </dt>
                <dd className="text-foreground inline">{DATETIME.format(new Date(booking.cancelled_at))}</dd>
              </div>
            )}
            {booking.lead && (
              <div>
                <dt className="inline">Lead: </dt>
                <dd className="text-foreground inline">
                  {booking.lead.name}
                  {booking.lead.branch_name ? ` · ${booking.lead.branch_name}` : ""}
                </dd>
              </div>
            )}
          </dl>
        </div>
      )}
    </li>
  );
}

/* ------------------------------------------------------------ the list */

const EMPTY: Record<CounselingView, string> = {
  upcoming: "No upcoming sessions.",
  past: "No past sessions.",
  cancelled: "No cancelled sessions.",
};

function BookingList({ view, search }: { view: CounselingView; search: string }) {
  const query = useBookings(view, true);
  const onAdd = useAddLead();
  const rows = useMemo(() => {
    const all = query.data?.pages.flatMap((p) => p.results) ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return all;
    return all.filter((b) =>
      [b.name, b.email, b.phone, b.booking_type?.title, b.lead?.reference_number]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    );
  }, [query.data, search]);

  const groups = useMemo(() => {
    const out: { key: string; label: string; items: Booking[] }[] = [];
    for (const b of rows) {
      const key = dayKey(b.starts_at);
      const last = out[out.length - 1];
      if (last && last.key === key) last.items.push(b);
      else out.push({ key, label: dayLabel(b.starts_at), items: [b] });
    }
    return out;
  }, [rows]);

  if (query.isLoading) {
    return (
      <div className="space-y-3 p-5">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex items-center gap-4">
            <Skeleton className="h-9 w-16" />
            <Skeleton className="size-9 rounded-full" />
            <Skeleton className="h-9 flex-1" />
          </div>
        ))}
      </div>
    );
  }
  if (query.isError) {
    return (
      <div className="space-y-3 py-12 text-center">
        <p className="text-destructive text-sm">{apiErrorMessage(query.error, "Couldn't load the sessions.")}</p>
        <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  if (groups.length === 0) {
    return (
      <p className="text-muted-foreground py-12 text-center text-sm">
        {search.trim() ? "No sessions match." : EMPTY[view]}
      </p>
    );
  }

  return (
    <div>
      {groups.map((g) => (
        <section key={g.key}>
          <h3 className="bg-muted/50 text-muted-foreground sticky top-0 z-10 flex items-center justify-between border-y px-5 py-1.5 font-mono text-[11px] font-semibold tracking-wider uppercase backdrop-blur">
            <span>{g.label}</span>
            <span className="font-normal normal-case">
              {g.items.length} {g.items.length === 1 ? "session" : "sessions"}
            </span>
          </h3>
          <ul className="divide-y">
            {g.items.map((b) => (
              <BookingRow key={b.id} booking={b} onAdd={onAdd} />
            ))}
          </ul>
        </section>
      ))}
      {query.hasNextPage && (
        <div className="border-t p-3 text-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void query.fetchNextPage()}
            disabled={query.isFetchingNextPage}
          >
            {query.isFetchingNextPage ? "Loading…" : "Load more"}
          </Button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ side cards */

function NextSession({ booking, onAdd }: { booking: Booking | null; onAdd: (b: Booking) => void }) {
  return (
    <Card className="gap-3">
      <CardHeader>
        <CardTitle className="text-base">Next session</CardTitle>
      </CardHeader>
      <CardContent>
        {!booking ? (
          <p className="text-muted-foreground text-sm">No upcoming sessions.</p>
        ) : (
          <div className="space-y-3">
            <div>
              <p className="font-headline text-2xl font-semibold tabular-nums">
                {TIME.format(new Date(booking.starts_at))}
              </p>
              <p className="text-muted-foreground text-xs">
                {dayLabel(booking.starts_at)} · {fromNow(booking.starts_at)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Avatar name={booking.name || booking.email} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{booking.name || booking.email}</p>
                {booking.booking_type && (
                  <p className="text-muted-foreground truncate text-xs">{booking.booking_type.title}</p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {booking.meeting_url && (
                <Button asChild size="sm" variant="brand">
                  <a href={booking.meeting_url} target="_blank" rel="noreferrer">
                    <Video /> Join
                  </a>
                </Button>
              )}
              <LeadChip booking={booking} onAdd={onAdd} />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function BookingTypes() {
  const query = useBookingTypes(true);
  const types = query.data ?? [];
  return (
    <Card className="gap-3">
      <CardHeader>
        <CardTitle className="text-base">Booking links</CardTitle>
      </CardHeader>
      <CardContent className="px-0">
        {query.isLoading ? (
          <div className="space-y-2 px-6">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : query.isError ? (
          <p className="text-destructive px-6 text-sm">{apiErrorMessage(query.error, "Couldn't load the links.")}</p>
        ) : types.length === 0 ? (
          <p className="text-muted-foreground px-6 text-sm">No booking types yet.</p>
        ) : (
          <ul className="divide-y border-y">
            {types.map((t) => (
              <li key={t.id} className={cn("flex items-center gap-3 px-6 py-2.5", t.disabled && "opacity-60")}>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{t.title}</p>
                  <p className="text-muted-foreground text-xs">
                    {[t.duration_minutes ? `${t.duration_minutes} min` : null, price(t), t.disabled ? "Off" : t.private ? "Private" : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                {t.url && (
                  <div className="flex shrink-0 items-center">
                    <Button size="icon" variant="ghost" className="size-8" aria-label={`Copy ${t.title} link`} onClick={() => copy(t.url)}>
                      <Copy />
                    </Button>
                    <Button asChild size="icon" variant="ghost" className="size-8">
                      <a href={t.url} target="_blank" rel="noreferrer" aria-label={`Open ${t.title}`}>
                        <ExternalLink />
                      </a>
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------ the page */

export default function OnlineCounselingPage() {
  const summary = useCounselingSummary();
  const { user } = useAuth();
  const [view, setView] = useState<CounselingView>("upcoming");
  const [search, setSearch] = useState("");
  const onAdd = useAddLead();
  const data = summary.data;
  const counts = data?.counts;
  const account = data?.account;

  const header = (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-brand font-mono text-[11px] font-bold tracking-wider uppercase">CRM Workspace</p>
        <h1 className="font-headline mt-1 text-3xl font-semibold tracking-tight">Online counseling</h1>
      </div>
      {data?.ready && (
        <div className="flex flex-wrap items-center gap-2">
          {account && (
            <span className="text-muted-foreground inline-flex items-center gap-2 text-sm">
              {account.picture ? (
                <img src={account.picture} alt="" className="bg-muted size-6 rounded-full object-cover" />
              ) : (
                <Avatar name={account.name || account.email} className="size-6 text-[10px]" />
              )}
              {account.name || account.email}
            </span>
          )}
          {data.team && <Badge variant="outline">{data.team.name}</Badge>}
          {account?.booking_page && (
            <Button asChild variant="outline" size="sm">
              <a href={account.booking_page} target="_blank" rel="noreferrer">
                <ExternalLink /> Booking page
              </a>
            </Button>
          )}
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            aria-label="Refresh"
            onClick={() => void summary.refetch()}
            disabled={summary.isFetching}
          >
            <RefreshCw className={cn(summary.isFetching && "animate-spin")} />
          </Button>
        </div>
      )}
    </div>
  );

  if (summary.isLoading) {
    return (
      <div className="space-y-6">
        {header}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (summary.isError) {
    return (
      <div className="space-y-6">
        {header}
        <Card>
          <CardContent className="space-y-3 py-12 text-center">
            <p className="text-destructive text-sm">{apiErrorMessage(summary.error, "Couldn't reach TidyCal.")}</p>
            <div className="flex justify-center gap-2">
              <Button variant="outline" size="sm" onClick={() => void summary.refetch()}>
                Try again
              </Button>
              {user?.is_staff && (
                <Button asChild variant="ghost" size="sm">
                  <Link to="/settings?section=tidycal">TidyCal settings</Link>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!data?.ready) {
    return (
      <div className="space-y-6">
        {header}
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <span className="bg-brand/10 text-brand grid size-12 place-items-center rounded-full">
              <CalendarClock className="size-6" />
            </span>
            <p className="font-semibold">TidyCal is not connected</p>
            {user?.is_staff ? (
              <Button asChild variant="brand" size="sm">
                <Link to="/settings?section=tidycal">Connect TidyCal</Link>
              </Button>
            ) : (
              <p className="text-muted-foreground text-sm">Ask an admin to connect it.</p>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Today" value={counts?.today} loading={false} />
        <Kpi label="Next 7 days" value={counts?.next_7_days} loading={false} />
        <Kpi
          label="Upcoming"
          value={counts ? `${counts.upcoming}${counts.upcoming_more ? "+" : ""}` : undefined}
          loading={false}
        />
        <Kpi label="Not in leads" value={counts?.no_lead} loading={false} tone="warn" />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="bg-card min-w-0 overflow-hidden rounded-2xl border">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
            <Tabs value={view} onValueChange={(v) => setView(v as CounselingView)}>
              <TabsList>
                <TabsTrigger value="upcoming">
                  Upcoming
                  {!!counts?.live && (
                    <Badge variant="brand" className="ml-1 px-1.5 py-0 text-[10px]">
                      {counts.live} now
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="past">Past</TabsTrigger>
                <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="relative w-full sm:w-64">
              <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, phone"
                className="pl-8"
                aria-label="Search sessions"
              />
            </div>
          </div>
          <BookingList key={view} view={view} search={search} />
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-4">
          <NextSession booking={counts?.next ?? null} onAdd={onAdd} />
          <BookingTypes />
        </div>
      </div>
    </div>
  );
}
