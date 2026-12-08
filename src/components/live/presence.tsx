import { useEffect, useState } from "react";
import { useLeadPeople } from "@/lib/live/presence";
import { useRemoteChange } from "@/lib/live/recent";
import type { LivePerson } from "@/lib/live/socket";
import { cn } from "@/lib/utils";

const AVATAR_COLORS = [
  "bg-emerald-100 text-emerald-800",
  "bg-sky-100 text-sky-800",
  "bg-amber-100 text-amber-800",
  "bg-violet-100 text-violet-800",
  "bg-rose-100 text-rose-800",
  "bg-teal-100 text-teal-800",
];

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "")).toUpperCase() || "?";
}

function names(people: LivePerson[]) {
  const first = people.map((p) => firstName(p.name));
  if (first.length <= 2) return first.join(" and ");
  return `${first[0]}, ${first[1]} and ${first.length - 2} more`;
}

/** Three dots bobbing one after another, like someone typing. */
export function TypingDots({ className }: { className?: string }) {
  return (
    <span className={cn("typing-dots", className)} aria-hidden>
      <span />
      <span />
      <span />
    </span>
  );
}

function Avatars({ people, size = "md" }: { people: LivePerson[]; size?: "sm" | "md" }) {
  const shown = people.slice(0, 3);
  return (
    <span className="flex -space-x-1.5">
      {shown.map((p) => (
        <span
          key={p.user}
          className={cn(
            "ring-background grid shrink-0 place-items-center rounded-full font-semibold ring-2",
            size === "sm" ? "size-5 text-[9px]" : "size-6 text-[10px]",
            AVATAR_COLORS[p.user % AVATAR_COLORS.length],
          )}
        >
          {initials(p.name)}
        </span>
      ))}
    </span>
  );
}

/** Who is there and what they're doing, as a key: it changes when someone arrives or starts typing. */
function who(people: LivePerson[]) {
  return people.map((p) => `${p.user}:${p.state}`).join(",");
}

function describe(people: LivePerson[]) {
  const editing = people.filter((p) => p.state === "editing");
  if (editing.length) return `${names(editing)} ${editing.length > 1 ? "are" : "is"} editing`;
  return `${names(people)} ${people.length > 1 ? "are" : "is"} viewing`;
}

/** How long "Updated by …" stays after someone else changes the open lead. */
const UPDATED_MS = 8_000;

/**
 * At the top of a lead: who else has it open (bobbing dots while they type),
 * and who changed it a moment ago. Nothing when you're alone on it.
 */
export function LeadPresence({ leadId, className }: { leadId: number | string; className?: string }) {
  const id = Number(leadId);
  const people = useLeadPeople(id);
  const change = useRemoteChange(id);
  const [now, setNow] = useState(() => Date.now());
  const fresh = change != null && now - change.at < UPDATED_MS && change.by;

  // Take "Updated by …" away when its time is up.
  useEffect(() => {
    if (!change) return;
    setNow(Date.now());
    const t = window.setTimeout(() => setNow(Date.now()), UPDATED_MS + 50);
    return () => window.clearTimeout(t);
  }, [change]);

  if (!people.length && !fresh) return null;
  const editing = people.some((p) => p.state === "editing");

  return (
    <div role="status" aria-live="polite" className={cn("flex flex-wrap items-center gap-2", className)}>
      {people.length > 0 && (
        // A new key when someone arrives or starts typing, so the flash plays again.
        <span
          key={who(people)}
          className="live-pill live-flash bg-primary-50 text-primary-800 inline-flex items-center gap-2 rounded-full py-0.5 pr-3 pl-0.5 text-xs font-medium"
        >
          <Avatars people={people} />
          {describe(people)}
          {editing && <TypingDots />}
        </span>
      )}
      {fresh && (
        <span key={change.at} className="live-pill text-muted-foreground text-xs">
          Updated by {firstName(change.by as string)}
        </span>
      )}
    </div>
  );
}

/** In a list row: who has this lead open, small. */
export function RowPresence({ leadId, className }: { leadId: number | string; className?: string }) {
  const people = useLeadPeople(Number(leadId));
  if (!people.length) return null;
  const editing = people.some((p) => p.state === "editing");
  const label = describe(people);
  return (
    <span
      key={who(people)}
      role="img"
      aria-label={label}
      title={label}
      className={cn("live-pill live-flash inline-flex items-center gap-1 rounded-full align-middle", className)}
    >
      <Avatars people={people} size="sm" />
      {editing && <TypingDots className="text-primary-600" />}
    </span>
  );
}
