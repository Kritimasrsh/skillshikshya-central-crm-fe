/** A completion certificate (GET /certificates/). */
export interface Certificate {
  id: number;
  number: string;
  enrollment: number;
  lead: number;
  student_id: string | null;
  course_batch: number;
  batch_shift: number | null;
  shift_name: string | null;
  student_name: string;
  course_name: string;
  batch_name: string;
  start_date: string | null;
  completed_on: string;
  issued_at: string;
  issued_by_name: string | null;
  cancelled_at: string | null;
  cancelled_by_name: string | null;
  cancel_reason: string;
  verify_link: string;
}

export interface CertificateListParams {
  course_batch?: number;
  enrollment?: number;
  status?: "valid" | "cancelled";
  search?: string;
  page?: number;
  page_size?: number;
}

/** POST /certificates/give/ */
export interface GiveCertificatesResult {
  given: Certificate[];
  /** Students who already had a live certificate for the batch. */
  had: number;
}

/** GET /public/certificates/{number}/ — no sign in. */
export interface CertificateCheck {
  organisation: { name: string; logo_url: string };
  number: string;
  student_name: string;
  course_name: string;
  batch_name: string;
  start_date: string | null;
  completed_on: string;
  status: "valid" | "cancelled";
}

/** Settings › Certificate. */
export interface CertificateSettings {
  signer_name: string;
  signer_title: string;
  signature_url: string;
  stamp_url: string;
  updated_at: string | null;
  updated_by_name: string;
}

export type CertificateSettingsForm = Omit<CertificateSettings, "updated_at" | "updated_by_name">;
