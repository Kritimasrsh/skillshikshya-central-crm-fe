import { api } from "@/lib/api";
import type { Paginated } from "@/types";
import type { CourseBatch } from "@/types";
import type {
  Certificate,
  CertificateListParams,
  CertificateSettings,
  CertificateSettingsForm,
  GiveCertificatesResult,
} from "@/types/certificates";

export const certificatesService = {
  async list(params: CertificateListParams) {
    const { data } = await api.get<Paginated<Certificate>>("/certificates/", { params });
    return data;
  },

  /** Opens the PDF in a new tab; the tab opens first so the browser doesn't block it. */
  async openPdf(id: number) {
    const tab = window.open("", "_blank");
    try {
      const { data } = await api.get<Blob>(`/certificates/${id}/pdf/`, { responseType: "blob" });
      const url = URL.createObjectURL(data);
      if (tab) tab.location.href = url;
      else window.location.assign(url);
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) {
      tab?.close();
      throw e;
    }
  },

  async send(id: number) {
    const { data } = await api.post<{ detail: string; to: string }>(`/certificates/${id}/send/`, {});
    return data;
  },

  async give(courseBatch: number, enrollments: number[]) {
    const { data } = await api.post<GiveCertificatesResult>("/certificates/give/", {
      course_batch: courseBatch,
      enrollments,
    });
    return data;
  },

  async cancel(id: number, reason: string) {
    const { data } = await api.post<Certificate>(`/certificates/${id}/cancel/`, { reason });
    return data;
  },

  async completeShift(batchId: number, shiftId: number, reason: string) {
    const { data } = await api.post<CourseBatch>(`/course-batches/${batchId}/shifts/${shiftId}/complete/`, { reason });
    return data;
  },

  async reopenShift(batchId: number, shiftId: number, reason: string) {
    const { data } = await api.post<CourseBatch>(`/course-batches/${batchId}/shifts/${shiftId}/reopen/`, { reason });
    return data;
  },

  async getSettings() {
    const { data } = await api.get<CertificateSettings>("/settings/certificate/");
    return data;
  },

  async saveSettings(form: CertificateSettingsForm) {
    const { data } = await api.put<CertificateSettings>("/settings/certificate/", form);
    return data;
  },
};
