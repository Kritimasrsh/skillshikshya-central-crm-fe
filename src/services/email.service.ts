import { api } from "@/lib/api";
import type {
  AutoEmail,
  AutoEmailPreview,
  AutoEmailSave,
  AutoEmailTest,
  AutoEmailWords,
  BulkEmailCheck,
  BulkEmailResult,
  EmailPreview,
  EmailTemplate,
  EmailDesign,
  EmailDesignInfo,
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

  /** Emails the CRM sends by itself (admins). */
  async automatic() {
    const { data } = await api.get<AutoEmail[]>("/emails/automatic/");
    return data;
  },

  async saveAutomatic(kind: string, body: AutoEmailSave) {
    const { data } = await api.put<AutoEmail>(`/emails/automatic/${kind}/`, body);
    return data;
  },

  /** Back to the built-in words; the switch and CC stay. */
  async resetAutomatic(kind: string) {
    const { data } = await api.post<AutoEmail>(`/emails/automatic/${kind}/reset/`);
    return data;
  },

  /** Sends it to me with example values, as written now. */
  async testAutomatic(kind: string, body: { words?: Partial<AutoEmailWords>; design?: Partial<EmailDesign> }) {
    const { data } = await api.post<AutoEmailTest>(`/emails/automatic/${kind}/test/`, body);
    return data;
  },

  async previewAutomatic(body: { kind: string; words?: Partial<AutoEmailWords>; design?: Partial<EmailDesign> }) {
    const { data } = await api.post<AutoEmailPreview>("/emails/preview/", body);
    return data;
  },

  async design() {
    const { data } = await api.get<EmailDesignInfo>("/emails/design/");
    return data;
  },

  async saveDesign(body: EmailDesign) {
    const { data } = await api.put<EmailDesignInfo>("/emails/design/", body);
    return data;
  },

  /** The course syllabus email to this lead. */
  async sendSyllabus(leadId: number) {
    const { data } = await api.post<{ id: number; to: string }>(`/leads/${leadId}/send-syllabus/`);
    return data;
  },
};
