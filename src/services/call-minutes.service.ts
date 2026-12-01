import { api } from "@/lib/api";
import type { Paginated } from "@/types";
import type {
  AddCallMinutesPayload,
  AddCallMinutesResponse,
  CallMinutesHistoryParams,
  CallMinutesTransaction,
  MyCallMinutes,
  UserCallBalance,
} from "@/types/call-minutes";

export const callMinutesService = {
  /** Admin only: add minutes to a user's balance. */
  async add(userId: number, payload: AddCallMinutesPayload) {
    const { data } = await api.post<AddCallMinutesResponse>(`/users/${userId}/call-minutes/add/`, payload);
    return data;
  },

  /** History: staff get everyone's (or one user's), others their own. */
  async history(params: CallMinutesHistoryParams = {}) {
    const { data } = await api.get<Paginated<CallMinutesTransaction>>("/call-minutes/history/", { params });
    return data;
  },

  /** Admin only: every active user's balance, with their last top-up. */
  async balances(params: { page?: number; page_size?: number; search?: string } = {}) {
    const { data } = await api.get<Paginated<UserCallBalance>>("/call-balance/", {
      params: { ...params, transactions_limit: 1, topups_limit: 1 },
    });
    return data;
  },

  /** Own balance + last 10 rows. */
  async myBalance() {
    const { data } = await api.get<MyCallMinutes>("/users/me/call-minutes/");
    return data;
  },
};
