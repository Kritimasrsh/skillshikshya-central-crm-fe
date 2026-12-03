import { cn } from "@/lib/utils";
import type { ApiPaymentMethod } from "@/types/leads-api";

const METHODS: { value: ApiPaymentMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "esewa", label: "eSewa" },
  { value: "khalti", label: "Khalti" },
  { value: "bank_transfer", label: "Bank" },
  { value: "card", label: "Card" },
  { value: "connectips", label: "ConnectIPS" },
];

/** A small pill button, as on the activity composer. */
export function PillButton({
  active = false,
  onClick,
  children,
  className,
}: {
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
        active
          ? "border-brand-container bg-brand-fixed-dim/20 text-brand-container"
          : "text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** How the money came in, as one row of chips. */
export function MethodChips({
  value,
  onChange,
}: {
  value: ApiPaymentMethod;
  onChange: (v: ApiPaymentMethod) => void;
}) {
  return (
    <div role="group" aria-label="Method" className="flex flex-wrap gap-1.5">
      {METHODS.map((m) => (
        <PillButton key={m.value} active={value === m.value} onClick={() => onChange(m.value)}>
          {m.label}
        </PillButton>
      ))}
    </div>
  );
}

