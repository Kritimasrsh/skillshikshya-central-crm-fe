import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { onlineCounselingService } from "@/services/online-counseling.service";
import type { CounselingView } from "@/types/online-counseling";

const KEY = ["online-counseling"];
// TidyCal allows 60 requests a minute; the server caches for a minute too.
const STALE = 60_000;

export function useCounselingSummary() {
  return useQuery({
    queryKey: [...KEY, "summary"],
    queryFn: () => onlineCounselingService.summary(),
    staleTime: STALE,
    refetchInterval: 5 * 60_000,
  });
}

export function useBookings(view: CounselingView, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: [...KEY, "bookings", view],
    queryFn: ({ pageParam }) => onlineCounselingService.bookings(view, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.has_next ? last.page + 1 : undefined),
    staleTime: STALE,
    enabled,
  });
}

export function useBookingTypes(enabled: boolean) {
  return useQuery({
    queryKey: [...KEY, "booking-types"],
    queryFn: () => onlineCounselingService.bookingTypes(),
    staleTime: 5 * 60_000,
    enabled,
  });
}
