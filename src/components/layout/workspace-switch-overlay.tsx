import { useIsFetching } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/layout/logo";
import { useWorkspace } from "@/context/workspace";
import { cn } from "@/lib/utils";

/** Shown at least this long, so the switch reads as one smooth step. */
const MIN_MS = 900;
/** Never longer than this, even if a page is still loading. */
const MAX_MS = 3000;
/** The fade out. */
const LEAVE_MS = 300;

type Phase = "in" | "out";

/**
 * When the workspace changes, a short animation in the middle of the screen:
 * the SkillShikshya mark in a turning green ring, and the new workspace's name.
 * It stays until the new workspace's data has loaded.
 */
export function WorkspaceSwitchOverlay() {
  const { workspace } = useWorkspace();
  const fetching = useIsFetching();
  const last = useRef<string | null>(null);
  const [shown, setShown] = useState<{ name: string; at: number; key: number } | null>(null);
  const [phase, setPhase] = useState<Phase>("in");

  // A new workspace (not the first one opened) starts the animation.
  useEffect(() => {
    const slug = workspace?.slug ?? null;
    const before = last.current;
    last.current = slug;
    if (!before || !slug || before === slug) return;
    setPhase("in");
    setShown({ name: workspace?.name ?? "", at: Date.now(), key: Date.now() });
  }, [workspace?.slug, workspace?.name]);

  // Leave once the data is in (after the shortest time), or at the longest time.
  useEffect(() => {
    if (!shown || phase !== "in") return;
    const elapsed = Date.now() - shown.at;
    const wait = fetching > 0 ? Math.max(0, MAX_MS - elapsed) : Math.max(0, MIN_MS - elapsed);
    const t = window.setTimeout(() => setPhase("out"), wait);
    return () => window.clearTimeout(t);
  }, [shown, phase, fetching]);

  useEffect(() => {
    if (phase !== "out") return;
    const t = window.setTimeout(() => setShown(null), LEAVE_MS);
    return () => window.clearTimeout(t);
  }, [phase]);

  if (!shown) return null;
  const leaving = phase === "out";

  return (
    <div
      key={shown.key}
      role="status"
      aria-live="polite"
      className={cn(
        "bg-background/75 fixed inset-0 z-[70] grid place-items-center backdrop-blur-md",
        leaving ? "animate-out fade-out-0 fill-mode-forwards duration-300" : "animate-in fade-in-0 duration-200",
      )}
    >
      <div
        className={cn(
          "flex flex-col items-center gap-5",
          leaving
            ? "animate-out fade-out-0 zoom-out-95 fill-mode-forwards duration-300"
            : "animate-in fade-in-0 zoom-in-90 duration-500 ease-out",
        )}
      >
        <div className="relative grid size-28 place-items-center">
          {/* The turning ring: a green sweep that fades to nothing. */}
          <span
            aria-hidden
            className="absolute inset-0 animate-spin rounded-full [animation-duration:1.1s] motion-reduce:animate-none"
            style={{
              background: "conic-gradient(from 0deg, transparent 0deg, #b9e2d5 120deg, #1da077 300deg, #1a926c 360deg)",
              mask: "radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 3px))",
              WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 3px))",
            }}
          />
          <span className="bg-card grid size-[92px] place-items-center rounded-full shadow-lg ring-1 ring-black/5">
            <Logo markOnly className="ws-breathe text-primary-600 h-14" />
          </span>
        </div>
        <p
          className="animate-in fade-in-0 slide-in-from-bottom-3 fill-mode-both text-2xl font-semibold tracking-tight text-neutral-800 delay-150 duration-500"
        >
          {shown.name}
        </p>
      </div>
    </div>
  );
}
