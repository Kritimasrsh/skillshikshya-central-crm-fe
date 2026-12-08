import { Toaster } from "sonner";
import { useTheme } from "@/lib/use-theme";

/** A green dot that pops in, then a tick that draws itself (styles in index.css). */
function SuccessIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <circle className="toast-check-dot" cx="12" cy="12" r="11" fill="currentColor" />
      <path
        className="toast-check-tick"
        d="M7 12.5l3.2 3.2L17 9"
        pathLength={1}
        fill="none"
        stroke="white"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** A red dot that pops in, then a cross that draws itself; the toast shakes once (index.css). */
function ErrorIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <circle className="toast-cross-dot" cx="12" cy="12" r="11" fill="currentColor" />
      <path className="toast-cross-line" d="M8.5 8.5l7 7" pathLength={1} fill="none" stroke="white" strokeWidth={2.4} strokeLinecap="round" />
      <path className="toast-cross-line" d="M15.5 8.5l-7 7" pathLength={1} fill="none" stroke="white" strokeWidth={2.4} strokeLinecap="round" />
    </svg>
  );
}

/** Toasts in the page's theme. */
export function ThemedToaster() {
  const { theme } = useTheme();
  return (
    <Toaster theme={theme} richColors closeButton position="bottom-right" icons={{ success: <SuccessIcon />, error: <ErrorIcon /> }} />
  );
}
