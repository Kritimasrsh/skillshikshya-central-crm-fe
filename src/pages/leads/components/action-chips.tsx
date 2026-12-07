import { Chip } from "@/components/chips";
import { useRole } from "@/context/role";
import { pickableActions, useLeadActions } from "@/hooks/use-lead-actions";
import type { ApiLeadAction } from "@/types/leads-api";

/** The actions from Settings › Actions as chips; a second tap clears the pick. `children` go after them. */
export function ActionChips({
  value,
  onChange,
  converted,
  children,
}: {
  value: number | null;
  onChange: (action: ApiLeadAction | null) => void;
  converted?: boolean;
  children?: React.ReactNode;
}) {
  const { can } = useRole();
  const actionsQ = useLeadActions();
  const actions = pickableActions(actionsQ.data, { canMove: can("leads.edit"), converted });
  return (
    <div role="group" aria-label="Action" className="flex flex-wrap gap-1.5">
      {actions.map((a) => (
        <Chip key={a.id} active={value === a.id} onClick={() => onChange(value === a.id ? null : a)}>
          {a.name}
        </Chip>
      ))}
      {children}
    </div>
  );
}
