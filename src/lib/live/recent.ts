import { useSyncExternalStore } from "react";

/**
 * Leads someone else changed a moment ago, and who: the lead's page says
 * "Updated by …" and its row in a list glows once.
 */

export interface RemoteChange {
  at: number;
  by: string | null;
}

const changes = new Map<number, RemoteChange>();
const listeners = new Set<(leadId: number) => void>();

export function noteRemoteChange(leadId: number, by: string | null) {
  changes.set(leadId, { at: Date.now(), by });
  for (const fn of listeners) fn(leadId);
}

export function onRemoteChange(fn: (leadId: number) => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

/** The last change someone else made to this lead (any time this session), or null. */
export function useRemoteChange(leadId: number | null | undefined): RemoteChange | null {
  return useSyncExternalStore(
    (fn) => onRemoteChange((id) => id === leadId && fn()),
    () => (leadId ? (changes.get(leadId) ?? null) : null),
    () => null,
  );
}
