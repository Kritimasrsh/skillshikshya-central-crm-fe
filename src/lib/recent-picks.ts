import { useCallback, useMemo, useState } from "react";
import { useWorkspace } from "@/context/workspace";

export interface RecentPick {
  value: string;
  label: string;
}

interface CountedPick extends RecentPick {
  count: number;
}

/** How many different picks are remembered (newest first), so counts survive a while. */
const KEEP = 30;
/** Picks are kept per workspace: a course or source id means nothing in another one. */
const storageKey = (workspace: string, key: string) => `recent-picks:${workspace}:${key}`;
/** Before picks were kept per workspace; read as the default workspace's until it saves its own. */
const legacyKey = (key: string) => `recent-picks:${key}`;

function parse(raw: string | null): CountedPick[] {
  try {
    const list = raw ? (JSON.parse(raw) as Partial<CountedPick>[]) : [];
    if (!Array.isArray(list)) return [];
    return list
      .filter((p): p is CountedPick => !!p && !!p.value && !!p.label)
      .map((p) => ({ value: p.value, label: p.label, count: p.count && p.count > 0 ? p.count : 1 }))
      .slice(0, KEEP);
  } catch {
    return [];
  }
}

function read(workspace: string, key: string, isDefault: boolean): CountedPick[] {
  try {
    const own = localStorage.getItem(storageKey(workspace, key));
    if (own != null || !isDefault) return parse(own);
    return parse(localStorage.getItem(legacyKey(key)));
  } catch {
    return [];
  }
}

/** Most picked first; equal counts keep the newest first (sort is stable). */
function top(list: CountedPick[], limit: number): RecentPick[] {
  return [...list]
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
    .map(({ value, label }) => ({ value, label }));
}

/** What this browser picks most for a field in the open workspace, to offer as chips. */
export function useRecentPicks(key: string, limit = 5) {
  const { workspace } = useWorkspace();
  const scope = workspace?.slug ?? "";
  const isDefault = workspace?.is_default ?? false;
  const field = `${scope}:${key}`;
  // The chips just saved, for this workspace and field; otherwise read from storage.
  const [saved, setSaved] = useState<{ field: string; picks: RecentPick[] } | null>(null);
  const picks = useMemo(() => {
    if (saved?.field === field) return saved.picks;
    return scope ? top(read(scope, key, isDefault), limit) : [];
  }, [saved, field, scope, key, isDefault, limit]);
  const remember = useCallback(
    (pick: RecentPick | null | undefined) => {
      if (!scope || !pick?.value || !pick.label) return;
      const list = read(scope, key, isDefault);
      const count = (list.find((p) => p.value === pick.value)?.count ?? 0) + 1;
      const next = [
        { value: pick.value, label: pick.label, count },
        ...list.filter((p) => p.value !== pick.value),
      ].slice(0, KEEP);
      try {
        localStorage.setItem(storageKey(scope, key), JSON.stringify(next));
      } catch {
        // storage full or blocked: chips just stay as they were
      }
      setSaved({ field, picks: top(next, limit) });
    },
    [scope, key, isDefault, field, limit],
  );
  return { picks, remember };
}
