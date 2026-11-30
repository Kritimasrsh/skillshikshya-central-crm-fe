import { AlertTriangle, CheckCircle, Info, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const STYLES = {
  info: "bg-info-accent/50 border-info-border/50 text-info-text",
  success: "bg-success-accent/50 border-success-border/50 text-success-text",
  warning: "bg-warning-accent/50 border-warning-border/50 text-warning-text",
  error: "bg-error-accent/50 border-error-border/50 text-error-text",
} as const;

const ICONS = { info: Info, success: CheckCircle, warning: AlertTriangle, error: XCircle } as const;

/** Orbit banner for warning, success, info and error notes. */
export function AlertBanner({
  intent = "info",
  className,
  children,
}: {
  intent?: keyof typeof STYLES;
  className?: string;
  children: React.ReactNode;
}) {
  const Icon = ICONS[intent];
  return (
    <div className={cn("font-general-sans flex w-full items-center gap-3 rounded-md border p-3 text-sm", STYLES[intent], className)}>
      <Icon className="size-5 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
