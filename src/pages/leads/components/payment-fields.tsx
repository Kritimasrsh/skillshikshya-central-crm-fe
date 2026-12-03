import { Chip as PillButton } from "@/components/chips";
import type { ApiPaymentMethod } from "@/types/leads-api";

const METHODS: { value: ApiPaymentMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "esewa", label: "eSewa" },
  { value: "khalti", label: "Khalti" },
  { value: "bank_transfer", label: "Bank" },
  { value: "card", label: "Card" },
  { value: "connectips", label: "ConnectIPS" },
];

export { PillButton };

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

