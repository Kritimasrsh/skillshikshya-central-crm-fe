import type { CourseBatch } from "@/types";

/** The open shifts of a batch a student can sit in. */
export function openShifts(batch: CourseBatch | null | undefined) {
  return (batch?.shifts ?? []).filter((s) => !s.completed_at);
}

/** True when the batch needs a shift picked: it has more than one open shift. */
export function needsShift(batch: CourseBatch | null | undefined) {
  return openShifts(batch).length > 1;
}
