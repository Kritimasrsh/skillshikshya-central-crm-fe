/** Call minutes: balances are kept in seconds; admins add minutes, each logged call takes its length. */

export type CallMinutesTransactionType = "topup" | "deduction" | "adjustment";

/** One row of call minutes history. */
export interface CallMinutesTransaction {
  id: number;
  user: number;
  user_name: string;
  user_email: string;
  /** Seconds: positive when added, negative for a call. */
  amount: number;
  amount_minutes: number;
  type: CallMinutesTransactionType;
  /** Seconds left after this row. */
  balance_after: number;
  balance_after_minutes: number;
  /** The logged call (calls only) and the lead it was with. */
  call: number | null;
  lead_id: number | null;
  lead_name: string | null;
  note: string;
  /** Who added the minutes (top-ups only). */
  created_by: number | null;
  created_by_name?: string;
  created_at: string;
}

export interface AddCallMinutesPayload {
  /** Whole minutes. */
  amount: number;
  note?: string;
}

export interface AddCallMinutesResponse {
  detail: string;
  user: { id: number; email: string };
  balance_minutes: number;
  balance_seconds: number;
  transaction: CallMinutesTransaction;
}

export interface CallMinutesHistoryParams {
  page?: number;
  page_size?: number;
  type?: CallMinutesTransactionType;
  /** Staff only: one person's history. */
  user?: number;
  search?: string;
}

/** GET /users/me/call-minutes/ — own balance + last 10 rows. */
export interface MyCallMinutes {
  balance_seconds: number;
  balance_minutes: number;
  recent_transactions: CallMinutesTransaction[];
}

/** GET /call-balance/ (staff) — every active user's balance. */
export interface UserCallBalance {
  id: number;
  name: string;
  email: string;
  call_seconds_balance: number;
  recent_topups: CallMinutesTransaction[];
}
