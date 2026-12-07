import { api } from "@/lib/api";
import type {
  BulkEmailCheck,
  BulkEmailResult,
  EmailPreview,
  EmailTemplate,
  EmailTemplatePayload,
  EmailText,
  EmailVariable,
  SentEmail,
} from "@/types/email";

export const emailService = {
  /** Saved templates, most used first. */
  async templates() {
    const { data } = await api.get<EmailTemplate[]>("/email-templates/");
    return data;
  },

  async createTemplate(body: EmailTemplatePayload) {
    const { data } = await api.post<EmailTemplate>("/email-templates/", body);
    return data;
  },

  async updateTemplate(id: number, body: EmailTemplatePayload) {
    const { data } = await api.patch<EmailTemplate>(`/email-templates/${id}/`, body);
    return data;
  },

  async deleteTemplate(id: number) {
    await api.delete(`/email-templates/${id}/`);
  },

  async variables() {
    const { data } = await api.get<EmailVariable[]>("/email-templates/variables/");
    return data;
  },

  /** The email as it would go out to `lead`, or with example values. */
  async preview(body: { subject: string; body: string; lead?: number | null }) {
    const { data } = await api.post<EmailPreview>("/email-templates/preview/", body);
    return data;
  },

  /** `to` only when the lead has no email; it is saved on the lead. */
  async send(leadId: number, body: EmailText & { to?: string }) {
    const { data } = await api.post<{ id: number; to: string; status: string }>(
      `/leads/${leadId}/send-email/`,
      body,
    );
    return data;
  },

  async checkBulk(body: EmailText & { leads: number[] }) {
    const { data } = await api.post<BulkEmailCheck>("/leads/bulk-email/", { ...body, dry_run: true });
    return data;
  },

  async sendBulk(body: EmailText & { leads: number[] }) {
    const { data } = await api.post<BulkEmailResult>("/leads/bulk-email/", body);
    return data;
  },

  async sent(leadId: number, emailId: number) {
    const { data } = await api.get<SentEmail>(`/leads/${leadId}/emails/${emailId}/`);
    return data;
  },
};
