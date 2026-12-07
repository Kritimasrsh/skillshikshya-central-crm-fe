import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useSheetRows } from "@/hooks/use-ledger";
import { formatDateTime } from "@/lib/leads-format";
import type { ApiLeadSheetRow } from "@/types/leads-api";

/** The lead's rows from the old Google Sheet, newest first, with every column. */
export function SheetRows({ leadId }: { leadId: number }) {
  const rowsQ = useSheetRows(leadId);
  if (rowsQ.isLoading) return <Skeleton className="h-40 w-full rounded-lg" />;
  const rows = rowsQ.data ?? [];
  if (rows.length === 0) return <p className="text-muted-foreground text-sm">No sheet rows</p>;
  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <SheetRowCard key={row.id} row={row} />
      ))}
    </div>
  );
}

export function SheetRowCard({ row }: { row: ApiLeadSheetRow }) {
  return (
    <div className="rounded-lg border">
      <div className="bg-surface-container-low flex flex-wrap items-center gap-2 border-b px-3 py-2 text-sm">
        <span className="font-medium">{row.submitted_at ? formatDateTime(row.submitted_at) : "No date"}</span>
        {row.course_name && <span className="text-muted-foreground">{row.course_name}</span>}
        <span className="ml-auto flex flex-wrap gap-1.5">
          {row.highlight && <Badge variant="outline">{row.highlight}</Badge>}
          {row.enrollment_status && (
            <Badge variant={row.enrollment_status.toLowerCase() === "enrolled" ? "brand" : "outline"}>
              {row.enrollment_status}
            </Badge>
          )}
        </span>
      </div>
      <dl className="divide-y px-3">
        {row.columns.map(([name, value], i) => (
          <div key={i} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 py-1.5 text-sm">
            <dt className="text-muted-foreground">{name}</dt>
            <dd className="font-medium break-words whitespace-pre-line">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
