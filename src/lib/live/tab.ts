/**
 * This browser tab's name, sent with every API request (X-Live-Tab). The live
 * messages say which tab made a change, so the tab that made it doesn't fetch
 * it a second time (its own save already did).
 */
export const LIVE_TAB =
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
    : Math.random().toString(36).slice(2, 18);
