import { useEffect, useSyncExternalStore } from "react";
import { live, type LivePerson } from "@/lib/live/socket";

/**
 * Who has which lead open, from the live connection, and what this tab tells
 * the others: the lead it shows, and "editing" while someone types in it.
 * A hidden tab tells nothing, so only people actually looking are shown.
 */

const EDITING_MS = 6_000;
const EMPTY: LivePerson[] = [];

let me: number | null = null;
let people: LivePerson[] = EMPTY;
const listeners = new Set<() => void>();

function emit() {
  forLead.clear();
  for (const fn of listeners) fn();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

live.onMessage((m) => {
  if (m.t === "hello") me = m.me;
  if (m.t === "presence") {
    people = m.people.length ? m.people : EMPTY;
    emit();
  }
});

// Offline, the list would go stale: show no one until connected again.
live.onStatus(() => {
  if (live.status !== "live" && people !== EMPTY) {
    people = EMPTY;
    emit();
  }
});

/** Lead id -> the others on it (one per person, "editing" first). Rebuilt when the list changes. */
const forLead = new Map<number, LivePerson[]>();

function othersOn(leadId: number): LivePerson[] {
  const cached = forLead.get(leadId);
  if (cached) return cached;
  const byUser = new Map<number, LivePerson>();
  for (const p of people) {
    if (p.lead !== leadId || p.user === me) continue;
    const seen = byUser.get(p.user);
    if (!seen || (seen.state === "viewing" && p.state === "editing")) byUser.set(p.user, p);
  }
  const list = byUser.size
    ? [...byUser.values()].sort((a, b) => Number(b.state === "editing") - Number(a.state === "editing"))
    : EMPTY;
  forLead.set(leadId, list);
  return list;
}

/** The other people who have this lead open now. */
export function useLeadPeople(leadId: number | null | undefined): LivePerson[] {
  return useSyncExternalStore(
    subscribe,
    () => (leadId ? othersOn(leadId) : EMPTY),
    () => EMPTY,
  );
}

// What this tab tells the others.

/** Leads shown by open pages and panels; the last one opened is the one told. */
const shown: number[] = [];
let editingUntil = 0;
let editTimer: number | undefined;
let told = "";

function tell() {
  const lead = typeof document !== "undefined" && document.hidden ? null : (shown.at(-1) ?? null);
  const state = Date.now() < editingUntil ? "editing" : "viewing";
  const message = { t: "presence", lead, state: lead ? state : null };
  const key = JSON.stringify(message);
  if (key === told) return;
  told = key;
  live.send(message);
}

live.onOpen(() => {
  told = "";
  tell();
});

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", tell);
  // Typing in the open lead (its page, panel or a dialog over it) is "editing".
  document.addEventListener(
    "input",
    (event) => {
      if (!shown.length) return;
      const el = event.target as HTMLElement | null;
      if (!el || el.closest("header")) return;
      if (el instanceof HTMLInputElement && (el.type === "search" || /^search/i.test(el.placeholder))) return;
      markEditing();
    },
    true,
  );
}

function markEditing() {
  const was = Date.now() < editingUntil;
  editingUntil = Date.now() + EDITING_MS;
  if (!was) tell();
  window.clearTimeout(editTimer);
  editTimer = window.setTimeout(tell, EDITING_MS + 50);
}

/** Tell the others this lead is open here, until the returned function is called. */
export function showLead(leadId: number) {
  shown.push(leadId);
  tell();
  return () => {
    const at = shown.lastIndexOf(leadId);
    if (at >= 0) shown.splice(at, 1);
    if (!shown.length) editingUntil = 0;
    tell();
  };
}

/** Tell the others this lead is open here while the component is shown. */
export function useShowLead(leadId: number | string | null | undefined) {
  const id = Number(leadId);
  useEffect(() => {
    if (!id) return;
    return showLead(id);
  }, [id]);
}
