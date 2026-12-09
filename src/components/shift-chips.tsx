import { Chip } from "@/components/chips";
import { Label } from "@/components/ui/label";
import { shiftLabel } from "@/lib/time-slots";
import { needsShift, openShifts } from "@/lib/shifts";
import type { CourseBatch } from "@/types";

/** Pick the shift of a batch. Shown only when the batch has more than one open shift. */
export function ShiftChips({
  batch,
  value,
  onChange,
  error,
  always = false,
}: {
  batch: CourseBatch | null | undefined;
  /** The batch's shift row id (CourseBatchShift.id), or "". */
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  /** Show even when there is only one shift to pick. */
  always?: boolean;
}) {
  if (always ? openShifts(batch).length === 0 : !needsShift(batch)) return null;
  return (
    <div className="grid gap-2">
      <Label required>Shift</Label>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Shift">
        {openShifts(batch).map((s) => (
          <Chip key={s.id} active={value === String(s.id)} onClick={() => onChange(String(s.id))}>
            {shiftLabel(s)}
          </Chip>
        ))}
      </div>
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  );
}
