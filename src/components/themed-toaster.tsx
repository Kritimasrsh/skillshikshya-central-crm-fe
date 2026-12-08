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

/** Toasts in the page's theme. */
export function ThemedToaster() {
  const { theme } = useTheme();
  return (
    <Toaster theme={theme} richColors closeButton position="bottom-right" icons={{ success: <SuccessIcon /> }} />
  );
}
