import axios from "axios";

/**
 * The server refused because the user isn't the lead's counselor: the counselor's
 * name (null when nobody is assigned). undefined for any other error.
 */
export function counselorNeededIn(error: unknown): { counselor: string | null } | undefined {
  if (!axios.isAxiosError(error)) return undefined;
  const data = error.response?.data as { code?: string; counselor?: string } | undefined;
  if (data?.code !== "counselor_needed") return undefined;
  return { counselor: data.counselor ?? null };
}
