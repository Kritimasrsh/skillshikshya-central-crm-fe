import { Link } from "react-router-dom";
import { CertificateActions } from "@/components/certificate-actions";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useCertificates } from "@/hooks/use-certificates";
import { formatDate } from "@/lib/leads-format";

/** Certificates given in the batch, newest first. */
export function BatchCertificatesPanel({ batchId, canSend }: { batchId: number; canSend: boolean }) {
  const { data, isLoading } = useCertificates({ course_batch: batchId });
  const rows = data?.results ?? [];

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
      </div>
    );
  }
  if (rows.length === 0) return <p className="text-muted-foreground py-3 text-sm">No certificates.</p>;

  return (
    <ul className="divide-border divide-y">
      {rows.map((c) => (
        <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="min-w-0">
            <Link to={`/enrollments/${c.enrollment}`} className="font-medium hover:underline">
              {c.student_name}
            </Link>
            <p className="text-muted-foreground text-xs">
              <span className="font-mono">{c.number}</span>
              {c.shift_name ? ` · ${c.shift_name}` : ""} · {formatDate(c.completed_on)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {c.cancelled_at && <Badge variant="outline">Cancelled</Badge>}
            <CertificateActions certificate={c} canSend={canSend} />
          </div>
        </li>
      ))}
    </ul>
  );
}
