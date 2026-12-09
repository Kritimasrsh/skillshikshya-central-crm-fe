import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiErrorMessage } from "@/lib/api";
import { systemSettingsService } from "@/services/system-settings.service";
import type {
  EmailSettingsForm,
  FonepaySettingsForm,
  OrganisationSettingsForm,
  StorageSettingsForm,
  TidyCalSettingsForm,
} from "@/types/system-settings";

const STORAGE_KEY = ["settings", "storage"];
const EMAIL_KEY = ["settings", "email"];
const ORGANISATION_KEY = ["settings", "organisation"];
const TIDYCAL_KEY = ["settings", "tidycal"];
const FONEPAY_KEY = ["settings", "fonepay"];

export function useStorageSettings(enabled = true) {
  return useQuery({
    queryKey: STORAGE_KEY,
    queryFn: () => systemSettingsService.getStorage(),
    enabled,
  });
}

/** Field errors are left to the form; it shows them under each field. */
export function useSaveStorageSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: StorageSettingsForm) => systemSettingsService.saveStorage(payload),
    onSuccess: (data) => {
      qc.setQueryData(STORAGE_KEY, data);
      toast.success("Cloud storage settings saved");
    },
  });
}

export function useTestStorage() {
  return useMutation({
    mutationFn: (payload: StorageSettingsForm) => systemSettingsService.testStorage(payload),
    onError: (e) => toast.error(apiErrorMessage(e, "Couldn't run the test")),
  });
}

export function useEmailSettings(enabled = true) {
  return useQuery({
    queryKey: EMAIL_KEY,
    queryFn: () => systemSettingsService.getEmail(),
    enabled,
  });
}

export function useSaveEmailSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: EmailSettingsForm) => systemSettingsService.saveEmail(payload),
    onSuccess: (data) => {
      qc.setQueryData(EMAIL_KEY, data);
      toast.success("Email settings saved");
    },
  });
}

export function useSendTestEmail() {
  return useMutation({
    mutationFn: (payload: EmailSettingsForm & { to: string }) =>
      systemSettingsService.sendTestEmail(payload),
    onError: (e) => toast.error(apiErrorMessage(e, "Couldn't send the test email")),
  });
}

export function useOrganisationSettings(enabled = true) {
  return useQuery({
    queryKey: ORGANISATION_KEY,
    queryFn: () => systemSettingsService.getOrganisation(),
    enabled,
  });
}

export function useSaveOrganisationSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: OrganisationSettingsForm) => systemSettingsService.saveOrganisation(payload),
    onSuccess: (data) => {
      qc.setQueryData(ORGANISATION_KEY, data);
      toast.success("Organisation details saved");
    },
  });
}

export function useTidyCalSettings(enabled = true) {
  return useQuery({
    queryKey: TIDYCAL_KEY,
    queryFn: () => systemSettingsService.getTidyCal(),
    enabled,
  });
}

export function useSaveTidyCalSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: TidyCalSettingsForm) => systemSettingsService.saveTidyCal(payload),
    onSuccess: (data) => {
      qc.setQueryData(TIDYCAL_KEY, data);
      void qc.invalidateQueries({ queryKey: ["online-counseling"] });
      toast.success("TidyCal settings saved");
    },
  });
}

export function useRemoveTidyCal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => systemSettingsService.removeTidyCal(),
    onSuccess: (data) => {
      qc.setQueryData(TIDYCAL_KEY, data);
      void qc.invalidateQueries({ queryKey: ["online-counseling"] });
      toast.success("TidyCal token removed");
    },
    onError: (e) => toast.error(apiErrorMessage(e, "Couldn't remove the token")),
  });
}

export function useTidyCalLiveUpdates() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (on: boolean) => systemSettingsService.setTidyCalLiveUpdates(on),
    onSuccess: (data) => {
      qc.setQueryData(TIDYCAL_KEY, data);
      void qc.invalidateQueries({ queryKey: ["online-counseling"] });
      toast.success(data.live_updates ? "Live updates on" : "Live updates off");
    },
    onError: (e) => toast.error(apiErrorMessage(e, "Couldn't change live updates")),
  });
}

export function useTestTidyCal() {
  return useMutation({
    mutationFn: (payload: TidyCalSettingsForm) => systemSettingsService.testTidyCal(payload),
    onError: (e) => toast.error(apiErrorMessage(e, "Couldn't run the test")),
  });
}

export function useFonepaySettings(enabled = true) {
  return useQuery({
    queryKey: FONEPAY_KEY,
    queryFn: () => systemSettingsService.getFonepay(),
    enabled,
  });
}

export function useSaveFonepaySettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: FonepaySettingsForm) => systemSettingsService.saveFonepay(payload),
    onSuccess: (data) => {
      qc.setQueryData(FONEPAY_KEY, data);
      toast.success("Fonepay settings saved");
    },
  });
}

export function useRemoveFonepay() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => systemSettingsService.removeFonepay(),
    onSuccess: (data) => {
      qc.setQueryData(FONEPAY_KEY, data);
      toast.success("Fonepay details removed");
    },
    onError: (e) => toast.error(apiErrorMessage(e, "Couldn't remove the details")),
  });
}

const LEAD_EXPORT_KEY = ["settings", "lead-exports"];

export function useLeadExportSettings() {
  return useQuery({
    queryKey: LEAD_EXPORT_KEY,
    queryFn: () => systemSettingsService.getLeadExportSettings(),
  });
}

export function useSaveLeadExportSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (notifyAdmins: boolean) => systemSettingsService.saveLeadExportSettings(notifyAdmins),
    onSuccess: (data) => {
      qc.setQueryData(LEAD_EXPORT_KEY, data);
      toast.success("Lead export settings saved");
    },
    onError: (e) => toast.error(apiErrorMessage(e, "Couldn't save the settings")),
  });
}

export function useLeadExports(page: number, pageSize: number) {
  return useQuery({
    queryKey: ["lead-exports", page, pageSize],
    queryFn: () => systemSettingsService.listLeadExports(page, pageSize),
    placeholderData: keepPreviousData,
  });
}
