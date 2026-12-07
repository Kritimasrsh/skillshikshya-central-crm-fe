import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/leads-format";

/** A follow-up that was missed and moved on: how often, and the day it was first due. */
export function MissedBadge({ count, since }: { count?: number; since?: string | null }) {
  if (!count) return null;
  const first = since ? `First due ${formatDate(since)}` : "";
  return (
    <Badge variant="destructive" title={[first, `Missed ${count} ${count === 1 ? "time" : "times"}`].filter(Boolean).join(" · ")}>
      Missed{count > 1 ? ` ×${count}` : ""}
    </Badge>
  );
}
