import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiErrorMessage } from "@/lib/api";
import { certificatesService } from "@/services/certificates.service";
import type { CertificateListParams, CertificateSettingsForm } from "@/types/certificates";

export function useCertificates(params: CertificateListParams, enabled = true) {
  return useQuery({
    queryKey: ["certificates", params],
    queryFn: () => certificatesService.list({ page_size: 200, ...params }),
    enabled,
    placeholderData: keepPreviousData,
  });
}

function refreshAfterChange(qc: ReturnType<typeof useQueryClient>) {
  for (const key of ["certificates", "lead", "enrollments"]) void qc.invalidateQueries({ queryKey: [key] });
}

/** Give certificates to students sitting in a batch; they are emailed. */
export function useGiveCertificates() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ courseBatch, enrollments }: { courseBatch: number; enrollments: number[] }) =>
      certificatesService.give(courseBatch, enrollments),
    onSuccess: (data) => {
      const n = data.given.length;
      toast.success(n === 1 ? "1 certificate given" : `${n} certificates given`, {
        description: data.had ? `${data.had} already had one` : undefined,
      });
      refreshAfterChange(qc);
    },
    onError: (e) => toast.error(apiErrorMessage(e, "Could not give the certificates")),
  });
}

export function useCancelCertificate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => certificatesService.cancel(id, reason),
    onSuccess: () => {
      toast.success("Certificate cancelled");
      refreshAfterChange(qc);
    },
    onError: (e) => toast.error(apiErrorMessage(e, "Could not cancel the certificate")),
  });
}

export function useSendCertificate() {
  return useMutation({
    mutationFn: (id: number) => certificatesService.send(id),
    onSuccess: (data) => toast.success("Certificate sent", { description: data.to }),
    onError: (e) => toast.error(apiErrorMessage(e, "Could not send the certificate")),
  });
}

export function useOpenCertificate() {
  return useMutation({
    mutationFn: (id: number) => certificatesService.openPdf(id),
    onError: (e) => toast.error(apiErrorMessage(e, "Could not open the certificate")),
  });
}

/** Mark a shift complete, or reopen it. */
export function useShiftCompletion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      batchId,
      shiftId,
      action,
      reason,
    }: {
      batchId: number;
      shiftId: number;
      action: "complete" | "reopen";
      reason: string;
    }) =>
      action === "complete"
        ? certificatesService.completeShift(batchId, shiftId, reason)
        : certificatesService.reopenShift(batchId, shiftId, reason),
    onSuccess: (_data, vars) => {
      toast.success(vars.action === "complete" ? "Shift completed" : "Shift reopened");
      for (const key of ["course-batches", "certificates", "lead", "enrollments", "teams"]) {
        void qc.invalidateQueries({ queryKey: [key] });
      }
    },
    onError: (e) => toast.error(apiErrorMessage(e, "Could not change the shift")),
  });
}

const SETTINGS_KEY = ["settings", "certificate"];

export function useCertificateSettings() {
  return useQuery({ queryKey: SETTINGS_KEY, queryFn: () => certificatesService.getSettings() });
}

export function useSaveCertificateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (form: CertificateSettingsForm) => certificatesService.saveSettings(form),
    onSuccess: (data) => {
      qc.setQueryData(SETTINGS_KEY, data);
      toast.success("Certificate settings saved");
    },
    onError: (e) => toast.error(apiErrorMessage(e, "Couldn't save the settings")),
  });
}
