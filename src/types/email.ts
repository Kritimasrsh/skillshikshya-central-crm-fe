/** Emails to leads: saved templates, {{variables}}, previews and sends. */

export interface EmailTemplate {
  id: number;
  name: string;
  subject: string;
  /** Cleaned HTML; variables are written {{key}}. */
  body: string;
  use_count: number;
  last_used_at: string | null;
  created_by_name: string | null;
  updated_by_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface EmailTemplatePayload {
  name: string;
  subject: string;
  body: string;
}

export interface EmailVariable {
  key: string;
  label: string;
  group: "Lead" | "Counselor" | "Me" | "Other" | string;
  sample: string;
}

export interface EmailText {
  subject: string;
  body: string;
  /** The template it started from, counted as used. */
  template?: number | null;
}

export interface EmailPreview {
  subject: string;
  /** The whole email, for an iframe. */
  html: string;
  /** Variables used that this lead has no value for (left blank). */
  missing: { key: string; label: string }[];
  /** {{keys}} that are not variables. */
  unknown: string[];
  /** Every variable's value for this lead (example values with no lead). */
  values: Record<string, string>;
  to: string;
}

export interface BulkEmailCheck {
  sending: number;
  no_email: { id: number; name: string }[];
  missing: { key: string; label: string; leads: number }[];
}

export interface BulkEmailResult {
  sent: number;
  skipped: { id: number; name: string; reason: string }[];
}

export interface SentEmail {
  id: number;
  subject: string;
  to_email: string;
  reply_to: string;
  status: "queued" | "sent" | "failed" | "skipped";
  status_display: string;
  error: string;
  created_at: string;
  sent_at: string | null;
  by: string | null;
  body_html: string;
}
