import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiErrorMessage } from "@/lib/api";
import { certificatesService } from "@/services/certificates.service";
import type { CertificateSettingsForm } from "@/types/certificates";

export function useCertificates(params: { course_batch?: number; enrollment?: number }, enabled = true) {
  return useQuery({
    queryKey: ["certificates", params],
    queryFn: () => certificatesService.list({ ...params, page_size: 200 }),
    enabled,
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
