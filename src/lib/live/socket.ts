import { api } from "@/lib/api";

/**
 * The live connection to the realtime service (/ws/live/?ws=<workspace>,
 * backend apps.live). It tells this tab what others changed and who has which
 * lead open. It connects again by itself after a drop, a deploy or a lost
 * network, and refreshes the sign-in when it runs out.
 */

export type LiveStatus = "off" | "connecting" | "live" | "retrying";

export interface LiveChange {
  kind: string;
  id: number;
  lead: number | null;
  action: "created" | "updated" | "deleted";
}

export interface LivePerson {
  lead: number;
  user: number;
  name: string;
  state: "viewing" | "editing";
}

export type LiveMessage =
  | { t: "hello"; me: number }
  | {
      t: "changes";
      by: { id: number; name: string } | null;
      tab: string | null;
      items: LiveChange[];
      /** Many changes at once: refresh these kinds instead. */
      kinds?: string[];
    }
  | { t: "notify"; id: number; kind: string; title: string; message: string; link: string | null }
  | { t: "presence"; people: LivePerson[] }
  | { t: "pong" };

/** Not signed in, or the sign-in ran out. */
const CLOSE_SIGNED_OUT = 4001;
/** The workspace isn't one this person may open. */
const CLOSE_NO_WORKSPACE = 4003;

const PING_MS = 25_000;
/** Nothing heard for this long: the connection is dead even if it looks open. */
const SILENT_MS = 90_000;
const RETRY_MS = [1_000, 2_000, 4_000, 8_000, 15_000, 30_000];

function socketUrl(slug: string) {
  const scheme = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${scheme}//${window.location.host}/ws/live/?ws=${encodeURIComponent(slug)}`;
}

class LiveSocket {
  private ws: WebSocket | null = null;
  private slug: string | null = null;
  private state: LiveStatus = "off";
  private attempts = 0;
  private retryTimer: number | undefined;
  private pingTimer: number | undefined;
  private lastHeard = 0;
  /** Connected once already for this workspace: a later connect may have missed changes. */
  private wasLive = false;
  private messageListeners = new Set<(m: LiveMessage) => void>();
  private openListeners = new Set<(again: boolean) => void>();
  private statusListeners = new Set<() => void>();

  constructor() {
    if (typeof window === "undefined") return;
    window.addEventListener("online", () => this.retryNow());
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) this.retryNow();
    });
  }

  get status() {
    return this.state;
  }

  start(slug: string) {
    if (this.slug === slug && this.ws) return;
    this.slug = slug;
    this.wasLive = false;
    this.attempts = 0;
    this.drop();
    this.connect();
  }

  stop() {
    this.slug = null;
    this.drop();
    this.setStatus("off");
  }

  send(message: object) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(message));
  }

  onMessage(fn: (m: LiveMessage) => void) {
    this.messageListeners.add(fn);
    return () => void this.messageListeners.delete(fn);
  }

  /** Called on every connect; `again` when it follows a drop (changes may have been missed). */
  onOpen(fn: (again: boolean) => void) {
    this.openListeners.add(fn);
    return () => void this.openListeners.delete(fn);
  }

  onStatus(fn: () => void) {
    this.statusListeners.add(fn);
    return () => void this.statusListeners.delete(fn);
  }

  private setStatus(next: LiveStatus) {
    if (next === this.state) return;
    this.state = next;
    for (const fn of this.statusListeners) fn();
  }

  private connect() {
    if (!this.slug || typeof WebSocket === "undefined") return;
    window.clearTimeout(this.retryTimer);
    this.setStatus(this.wasLive || this.attempts > 0 ? "retrying" : "connecting");
    const ws = new WebSocket(socketUrl(this.slug));
    this.ws = ws;

    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.attempts = 0;
      this.lastHeard = Date.now();
      this.setStatus("live");
      const again = this.wasLive;
      this.wasLive = true;
      for (const fn of this.openListeners) fn(again);
      window.clearInterval(this.pingTimer);
      this.pingTimer = window.setInterval(() => {
        if (Date.now() - this.lastHeard > SILENT_MS) {
          ws.close();
          return;
        }
        this.send({ t: "ping" });
      }, PING_MS);
    };

    ws.onmessage = (event) => {
      if (this.ws !== ws) return;
      this.lastHeard = Date.now();
      let message: LiveMessage;
      try {
        message = JSON.parse(String(event.data)) as LiveMessage;
      } catch {
        return;
      }
      for (const fn of this.messageListeners) fn(message);
    };

    ws.onclose = (event) => {
      if (this.ws !== ws) return;
      this.ws = null;
      window.clearInterval(this.pingTimer);
      if (!this.slug) return;
      this.setStatus("retrying");
      if (event.code === CLOSE_SIGNED_OUT) {
        // Any API call refreshes the sign-in (or signs out if it can't).
        void api.get("/users/me/").then(
          () => this.connect(),
          () => this.retryLater(),
        );
        return;
      }
      if (event.code === CLOSE_NO_WORKSPACE) this.attempts = RETRY_MS.length - 1;
      this.retryLater();
    };
  }

  private retryLater() {
    const base = RETRY_MS[Math.min(this.attempts, RETRY_MS.length - 1)];
    this.attempts += 1;
    window.clearTimeout(this.retryTimer);
    this.retryTimer = window.setTimeout(() => this.connect(), base * (1 + Math.random() * 0.3));
  }

  /** Back online, or the tab is seen again: don't wait for the next try. */
  private retryNow() {
    if (this.slug && !this.ws) {
      this.attempts = 0;
      this.connect();
    }
  }

  private drop() {
    window.clearTimeout(this.retryTimer);
    window.clearInterval(this.pingTimer);
    const ws = this.ws;
    this.ws = null;
    if (ws) {
      ws.onopen = ws.onmessage = ws.onclose = null;
      ws.close();
    }
  }
}

export const live = new LiveSocket();
