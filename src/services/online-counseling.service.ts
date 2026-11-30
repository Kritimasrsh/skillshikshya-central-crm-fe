import { api } from "@/lib/api";
import type {
  BookingType,
  BookingsPage,
  CalendarPage,
  CounselingSummary,
  CounselingView,
} from "@/types/online-counseling";

/** null = every counselor. */
export type HostFilter = number | null;

/**
 * TidyCal bookings, read through the CRM API (the token never reaches the browser).
 * The server keeps one copy of the bookings and reads TidyCal again only when they change.
 */
export const onlineCounselingService = {
  /** refresh: read the bookings from TidyCal again first. */
  async summary(host: HostFilter, refresh = false) {
    const { data } = await api.get<CounselingSummary>("/online-counseling/", {
      params: { host: host ?? undefined, refresh: refresh ? 1 : undefined },
    });
    return data;
  },

  async bookings(view: CounselingView, page: number, host: HostFilter) {
    const { data } = await api.get<BookingsPage>("/online-counseling/bookings/", {
      params: { view, page, host: host ?? undefined },
    });
    return data;
  },

  /** Bookings starting from start up to end (ISO times), cancelled ones too. */
  async calendar(start: string, end: string, host: HostFilter) {
    const { data } = await api.get<CalendarPage>("/online-counseling/calendar/", {
      params: { start, end, host: host ?? undefined },
    });
    return data.results;
  },

  async bookingTypes() {
    const { data } = await api.get<{ results: BookingType[] }>("/online-counseling/booking-types/");
    return data.results;
  },
};
