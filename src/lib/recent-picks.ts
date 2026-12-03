import { useCallback, useState } from "react";

export interface RecentPick {
  value: string;
  label: string;
}

const MAX = 5;
const storageKey = (key: string) => `recent-picks:${key}`;

function read(key: string): RecentPick[] {
  try {
    const raw = localStorage.getItem(storageKey(key));
    const list = raw ? (JSON.parse(raw) as RecentPick[]) : [];
    return Array.isArray(list) ? list.filter((p) => p && p.value && p.label).slice(0, MAX) : [];
  } catch {
    return [];
  }
}

/** What this browser picked last for a field (newest first), to offer as chips. */
export function useRecentPicks(key: string) {
  const [picks, setPicks] = useState<RecentPick[]>(() => read(key));
  const remember = useCallback(
    (pick: RecentPick | null | undefined) => {
      if (!pick?.value || !pick.label) return;
      const next = [pick, ...read(key).filter((p) => p.value !== pick.value)].slice(0, MAX);
      try {
        localStorage.setItem(storageKey(key), JSON.stringify(next));
      } catch {
        // storage full or blocked: chips just stay as they were
      }
      setPicks(next);
    },
    [key],
  );
  return { picks, remember };
}
