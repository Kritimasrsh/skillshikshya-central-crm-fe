import { Navigate, useParams } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import { useEnrollmentLead } from "@/hooks/use-leads";

/** /enrollments/:id opens the enrollment on its lead's Enrollment tab. */
export default function OpenEnrollment() {
  const { id } = useParams();
  const enrollmentId = Number(id);
  const { data: leadId, isError } = useEnrollmentLead(Number.isFinite(enrollmentId) ? enrollmentId : undefined);

  if (isError || !Number.isFinite(enrollmentId)) {
    return (
      <div className="flex min-h-[40dvh] flex-col items-center justify-center gap-2 text-center">
        <h1 className="text-xl font-semibold">Enrollment not found</h1>
      </div>
    );
  }
  if (leadId == null) return <Skeleton className="h-32 w-full rounded-xl" />;
  return <Navigate replace to={`/leads/${leadId}?tab=enrollment&enrollment=${enrollmentId}`} />;
}
