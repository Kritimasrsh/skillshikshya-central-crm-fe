import type { TidyCalAccount, TidyCalTeam } from "./online-counseling";

/**
 * Settings page: Cloud storage (Cloudflare R2) and Email (SMTP). Admin only.
 * Backend: apps/global_config/settings_views.py.
 *
 * `source`: "saved" = saved on the Settings page, "server" = from the
 * server's .env file (nothing saved yet), "none" = not set up.
 * Secrets are never sent back, only whether one is set.
 */
export type SettingsSource = "saved" | "server" | "none";

export interface StorageSettings {
  source: SettingsSource;
  ready: boolean;
  account_id: string;
  access_key_id: string;
  secret_access_key_set: boolean;
  bucket_name: string;
  public_url: string;
  updated_at: string | null;
  updated_by_name: string;
}

/** A blank secret keeps the one in use. */
export interface StorageSettingsForm {
  account_id: string;
  access_key_id: string;
  secret_access_key: string;
  bucket_name: string;
  public_url: string;
}

export interface StorageTestStep {
  name: string;
  ok: boolean;
  ms: number;
  error: string | null;
}

export interface StorageTestResult {
  ok: boolean;
  key: string;
  steps: StorageTestStep[];
}

export type EmailSecurity = "starttls" | "ssl" | "none";

export interface EmailSettings {
  source: SettingsSource;
  ready: boolean;
  host: string;
  port: number;
  security: EmailSecurity;
  username: string;
  password_set: boolean;
  from_email: string;
  /** Set when this workspace sends with another workspace's account (its name). */
  shared_from: string;
  /** The signed-in admin's email, used as the default test address. */
  test_to: string;
  updated_at: string | null;
  updated_by_name: string;
}

/** A blank password keeps the one in use. */
export interface EmailSettingsForm {
  host: string;
  port: number;
  security: EmailSecurity;
  username: string;
  password: string;
  from_email: string;
}

export interface EmailTestResult {
  ok: boolean;
  ms: number;
  error: string | null;
}

/** GET/PUT /api/settings/organisation/: who emails, invoices and receipts come from. */
export interface OrganisationSettingsForm {
  name: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  pan_number: string;
  logo_url: string;
  receipt_note: string;
}

export interface OrganisationSettings extends OrganisationSettingsForm {
  updated_at: string | null;
  updated_by_name: string;
}

/** TidyCal: the account behind the Online counseling page. */
export interface TidyCalSettings {
  source: SettingsSource;
  ready: boolean;
  token_set: boolean;
  /** Last 4 characters of the token in use, or "". */
  token_hint: string;
  account: TidyCalAccount | null;
  /** Why the account couldn't be loaded, or "". */
  account_error: string;
  /** The team whose bookings show, or null for every booking. */
  team: TidyCalTeam | null;
  /** The account's teams, to pick from. */
  teams: TidyCalTeam[];
  /** A TidyCal webhook tells the CRM when a booking changes. */
  live_updates: boolean;
  updated_at: string | null;
  updated_by_name: string;
}

/** A blank token keeps the one in use; a left-out team_id keeps the team. */
export interface TidyCalSettingsForm {
  api_token: string;
  team_id?: number | null;
}

export interface TidyCalTestResult {
  ok: boolean;
  ms: number;
  error: string | null;
  account: TidyCalAccount | null;
}

/** Fonepay: students pay their fees online from the fee page. */
export interface FonepaySettings {
  enabled: boolean;
  /** Live: real money. Off: Fonepay's test site. */
  live: boolean;
  /** Merchant code, secret key and account are all saved. */
  ready: boolean;
  merchant_code: string;
  secret_key_set: boolean;
  /** The payment account online payments are recorded in. */
  account: number | null;
  account_name: string;
  /** Where Fonepay sends the student back: given to Fonepay when setting up. */
  return_url: string;
  updated_at: string | null;
  updated_by_name: string;
}

/** A blank secret key keeps the saved one. */
export interface FonepaySettingsForm {
  enabled: boolean;
  live: boolean;
  merchant_code: string;
  secret_key: string;
  account: number | null;
}

/** Settings › Lead exports: email admins after each leads export. */
export interface LeadExportSettings {
  notify_admins: boolean;
  updated_at: string | null;
  updated_by_name: string;
}

/** One leads export, as recorded by the server. */
export interface LeadExportRow {
  id: number;
  exported_by: number | null;
  exported_by_name: string;
  created_at: string;
  rows: number;
  file_type: "csv" | "xlsx";
  scope: "selected" | "list";
  filters: Record<string, string | string[]>;
  /** What was exported, in words: "Selected leads", or the tab and filters. */
  what: string;
}
