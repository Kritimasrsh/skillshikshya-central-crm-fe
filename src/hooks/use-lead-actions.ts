import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiErrorMessage } from "@/lib/api";
import { leadActionsService } from "@/services/lead-config.service";
import type { ApiLeadAction } from "@/types/leads-api";

const KEY = ["lead-actions"] as const;

/** Settings › Actions, in order: what a call or follow-up ended with. */
export function useLeadActions(enabled = true) {
  return useQuery({
    queryKey: KEY,
    queryFn: () => leadActionsService.list(),
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}

/** The actions someone can pick for a lead: setting it aside needs the right to change leads. */
export function pickableActions(
  actions: ApiLeadAction[] | undefined,
  { canMove, converted }: { canMove: boolean; converted?: boolean },
) {
  return (actions ?? []).filter((a) => {
    if (a.kind === "not_interested" || a.kind === "next_batch") return canMove && !converted;
    if (a.kind === "enrolled") return !converted;
    return true;
  });
}

/** Add, change, reorder or remove an action; the leads lists follow. */
export function useSaveLeadAction() {
  const qc = useQueryClient();
  const done = (message: string) => () => {
    toast.success(message);
    void qc.invalidateQueries({ queryKey: KEY });
    void qc.invalidateQueries({ queryKey: ["leads"] });
    void qc.invalidateQueries({ queryKey: ["lead"] });
  };
  const failed = (fallback: string) => (e: unknown) => toast.error(apiErrorMessage(e, fallback));
  const create = useMutation({
    mutationFn: leadActionsService.create,
    onSuccess: done("Action added"),
    onError: failed("Could not add the action"),
  });
  const update = useMutation({
    mutationFn: ({ id, ...payload }: Partial<ApiLeadAction> & { id: number }) =>
      leadActionsService.update(id, payload),
    onSuccess: done("Action saved"),
    onError: failed("Could not save the action"),
  });
  const remove = useMutation({
    mutationFn: leadActionsService.remove,
    onSuccess: done("Action deleted"),
    onError: failed("Could not delete the action"),
  });
  const reorder = useMutation({
    mutationFn: leadActionsService.reorder,
    onSuccess: (rows) => qc.setQueryData(KEY, rows),
    onError: failed("Could not save the order"),
  });
  return { create, update, remove, reorder };
}
