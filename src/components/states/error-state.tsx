import { RotateCw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Orbit error state for a failed load: light red box, X icon, and a retry button. */
export function ErrorState({
  title = "Couldn't load this.",
  description = "Check your connection and try again.",
  onRetry,
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "bg-error-accent/50 border-error-border/50 flex flex-col items-center gap-3 rounded-lg border p-10 text-center",
        className,
      )}
    >
      <XCircle className="text-error-key size-8" />
      <p className="text-error-text font-medium">{title}</p>
      {description && <p className="max-w-sm text-sm text-neutral-600">{description}</p>}
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-1">
          <RotateCw /> Try again
        </Button>
      )}
    </div>
  );
}
