import { Toaster } from "sonner";
import { useTheme } from "@/lib/use-theme";

/** Toasts in the page's theme. */
export function ThemedToaster() {
  const { theme } = useTheme();
  return <Toaster theme={theme} richColors closeButton position="bottom-right" />;
}
