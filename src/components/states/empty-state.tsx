import { cn } from "@/lib/utils";

/**
 * Orbit empty state. "block" is a dashed box for a page or section with nothing
 * in it; "inline" is one gray line inside a card or list.
 */
export function EmptyState({
  title,
  description,
  action,
  icon,
  variant = "block",
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  variant?: "block" | "inline";
  className?: string;
}) {
  if (variant === "inline") {
    return <p className={cn("text-sm text-neutral-500", className)}>{title}</p>;
  }
  return (
    <div
      className={cn(
        "bg-utility-static-white flex flex-col items-center gap-3 rounded-lg border border-dashed p-10 text-center",
        className,
      )}
    >
      {icon && <span className="text-text-tertiary [&_svg]:size-8">{icon}</span>}
      <p className="font-medium">{title}</p>
      {description && <p className="max-w-sm text-sm text-neutral-600">{description}</p>}
      {action && <div className="mt-1 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
