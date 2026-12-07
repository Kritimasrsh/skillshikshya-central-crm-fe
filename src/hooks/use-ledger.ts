import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { leadsService } from "@/services/leads.service";
import type { LedgerParams } from "@/types/leads-api";

/** Leads on Ledger: from the old sheet, not answered yet. A call, follow-up or enquiry moves one to Responded. */
export function useLedger(params: LedgerParams) {
  return useQuery({
    queryKey: ["leads", "ledger", params],
    queryFn: () => leadsService.ledger(params),
    placeholderData: keepPreviousData,
  });
}

/** What the Ledger filters offer. */
export function useLedgerOptions() {
  return useQuery({
    queryKey: ["leads", "ledger-options"],
    queryFn: () => leadsService.ledgerOptions(),
    staleTime: 60 * 1000,
  });
}

/** The lead's rows from the old sheet. */
export function useSheetRows(leadId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: ["lead", "sheet-rows", leadId],
    queryFn: () => leadsService.sheetRows(leadId as number),
    enabled: enabled && leadId != null,
    staleTime: 5 * 60 * 1000,
  });
}
