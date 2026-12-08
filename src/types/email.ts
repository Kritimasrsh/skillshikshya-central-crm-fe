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

/** Email templates › Automatic: emails the CRM sends by itself. */
export interface AutoEmailWords {
  subject: string;
  /** HTML, above the details. */
  message: string;
  /** HTML, under the details. */
  closing: string;
  signoff: string;
}

export interface AutoEmail extends AutoEmailWords {
  kind: string;
  label: string;
  /** Lead, Student or Counselor. */
  to: string;
  when: string;
  enabled: boolean;
  /** Payment reminder only: when each step goes out. */
  reminder: ReminderDays | null;
  can_turn_off: boolean;
  /** False when the words are fixed (only on/off and CC). */
  words: boolean;
  has_cc: boolean;
  cc: string[];
  built_in: AutoEmailWords;
  changed: boolean;
  variables: { key: string; label: string; sample: string }[];
  updated_at: string | null;
  updated_by_name: string;
}

export interface ReminderDays {
  /** Email this many days before a due date. */
  days_before: number;
  /** Overdue email this many days after it. */
  late_days: number;
  /** Call follow-up for the counselor this many days after it. */
  call_days: number;
}

export type AutoEmailSave = Partial<AutoEmailWords> &
  Partial<ReminderDays> & { enabled?: boolean; cc?: string[] };

export interface EmailSocial {
  network: string;
  url: string;
  /** Blank: the network's own icon. */
  icon: string;
}

/** Email templates › Design: the look of every email. */
export interface EmailDesign {
  logo_url: string;
  brand_color: string;
  socials: EmailSocial[];
  help_phones: string[];
  help_email: string;
  contact_email: string;
  signoff: string;
  copyright_name: string;
  credit_name: string;
  credit_url: string;
  counselling_url: string;
  note_icon_url: string;
  teams_setup_url: string;
  vscode_guide_url: string;
  code_of_conduct_url: string;
  signature_on: boolean;
  signature_name: string;
  signature_title: string;
  signature_phone: string;
  signature_email: string;
  signature_address: string;
  signature_website: string;
  signature_photo_url: string;
}

export interface EmailDesignInfo extends EmailDesign {
  networks: { network: string; label: string; icon: string }[];
  saved: boolean;
  /** Name of the workspace whose design this one uses. */
  shared_from: string;
  updated_at: string | null;
  updated_by_name: string;
}

export interface AutoEmailPreview {
  subject: string;
  html: string;
}

export interface AutoEmailTest {
  ok: boolean;
  to: string;
  error: string;
}
