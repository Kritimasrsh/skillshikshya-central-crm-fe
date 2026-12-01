import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiErrorMessage } from "@/lib/api";
import { minutesText } from "@/lib/call-minutes";
import { callMinutesService } from "@/services/call-minutes.service";
import type { AddCallMinutesPayload, CallMinutesHistoryParams } from "@/types/call-minutes";

/** Call minutes history (staff: everyone's or one user's; others: their own). */
export function useCallMinutesHistory(params: CallMinutesHistoryParams) {
  return useQuery({
    queryKey: ["call-minutes", "history", params],
    queryFn: () => callMinutesService.history(params),
    placeholderData: keepPreviousData,
  });
}

/** Admin only: every active user's balance. */
export function useCallBalances(page: number, pageSize: number, search: string, enabled = true) {
  return useQuery({
    queryKey: ["call-minutes", "balances", page, pageSize, search],
    queryFn: () => callMinutesService.balances({ page, page_size: pageSize, search: search || undefined }),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** Own balance + last 10 rows. */
export function useMyCallMinutes() {
  return useQuery({
    queryKey: ["call-minutes", "me"],
    queryFn: () => callMinutesService.myBalance(),
    staleTime: 30 * 1000,
  });
}

/** Admin only: add minutes. Refreshes the users list and every call minutes view. */
export function useAddCallMinutes() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, payload }: { userId: number; payload: AddCallMinutesPayload; name: string }) =>
      callMinutesService.add(userId, payload),
    onSuccess: (data, { payload, name }) => {
      toast.success(`Added ${payload.amount} min to ${name}`, {
        description: `Balance: ${minutesText(data.balance_seconds)}`,
      });
      void qc.invalidateQueries({ queryKey: ["users"] });
      void qc.invalidateQueries({ queryKey: ["call-minutes"] });
    },
    onError: (e) => toast.error(apiErrorMessage(e, "Couldn't add minutes")),
  });
}
