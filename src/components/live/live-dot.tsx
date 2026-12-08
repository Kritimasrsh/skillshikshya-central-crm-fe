import { useEffect, useState, useSyncExternalStore } from "react";
import { live } from "@/lib/live/socket";
import { cn } from "@/lib/utils";

/** Amber only when a drop lasts: a quick reconnect shows nothing. */
const RETRY_SHOWN_AFTER_MS = 3_000;

/** A small dot in the header: green and breathing while updates are live. */
export function LiveDot() {
  const status = useSyncExternalStore(
    (fn) => live.onStatus(fn),
    () => live.status,
    () => "off" as const,
  );
  const [longDrop, setLongDrop] = useState(false);
  useEffect(() => {
    setLongDrop(false);
    if (status !== "retrying") return;
    const t = window.setTimeout(() => setLongDrop(true), RETRY_SHOWN_AFTER_MS);
    return () => window.clearTimeout(t);
  }, [status]);

  const on = status === "live";
  if (!on && !longDrop) return null;
  const label = on ? "Live" : "Reconnecting";
  return (
    <span role="img" aria-label={label} title={label} className="grid size-9 place-items-center">
      <span className={cn("live-dot size-2 rounded-full", on ? "bg-primary-500" : "bg-amber-400")} data-on={on} />
    </span>
  );
}
