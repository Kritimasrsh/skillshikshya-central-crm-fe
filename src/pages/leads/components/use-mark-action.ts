import { useAuth } from "@/context/auth";
import { pickableActions, useLeadActions } from "@/hooks/use-lead-actions";
import { useAddCall } from "@/hooks/use-leads";
import type { ApiLeadAction } from "@/types/leads-api";

/**
 * One tap: the lead takes an action and moves to its tab on Leads. It is
 * logged as a call with that action, like Log call, so only the lead's
 * counselor can do it. `actions` are the tabs this person may move it to.
 */
export function useMarkAction(
  lead: { apiId?: number; primaryPhone?: string | null; isConverted?: boolean } | null,
  { canMove, enabled = true }: { canMove: boolean; enabled?: boolean },
) {
  const { user } = useAuth();
  const actionsQ = useLeadActions(enabled);
  const add = useAddCall(lead?.apiId, (payload) => `Moved to ${payload.outcome}`);
  const actions = pickableActions(actionsQ.data, { canMove, converted: lead?.isConverted }).filter(
    (a) => a.show_on_leads && a.kind !== "enrolled",
  );

  async function mark(action: ApiLeadAction): Promise<boolean> {
    if (lead?.apiId == null) return false;
    try {
      await add.mutateAsync({
        call_timestamp: new Date().toISOString(),
        caller: user?.id ?? null,
        direction: "outbound",
        outcome: action.name,
        action: action.id,
        duration_seconds: 0,
        notes: action.name,
        phone_number: lead.primaryPhone ?? null,
      });
      return true;
    } catch {
      return false; // the hook shows the error
    }
  }

  return { actions, mark, pending: add.isPending, marking: add.isPending ? add.variables?.action : undefined };
}
