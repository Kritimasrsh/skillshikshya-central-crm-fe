import { api } from "@/lib/api";
import type {
  BookingType,
  BookingsPage,
  CounselingSummary,
  CounselingView,
} from "@/types/online-counseling";

/** TidyCal bookings, read through the CRM API (the token never reaches the browser). */
export const onlineCounselingService = {
  async summary() {
    const { data } = await api.get<CounselingSummary>("/online-counseling/");
    return data;
  },

  async bookings(view: CounselingView, page: number) {
    const { data } = await api.get<BookingsPage>("/online-counseling/bookings/", {
      params: { view, page },
    });
    return data;
  },

  async bookingTypes() {
    const { data } = await api.get<{ results: BookingType[] }>("/online-counseling/booking-types/");
    return data.results;
  },
};
