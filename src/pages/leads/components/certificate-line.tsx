import { Award } from "lucide-react";
import { CertificateActions } from "@/components/certificate-actions";
import { useRole } from "@/context/role";
import { useCertificates } from "@/hooks/use-certificates";
import type { ApiEnrollment } from "@/types/leads-api";

/** A completed student's certificate: its number, the PDF and Send again. */
export function CertificateLine({ enrollment }: { enrollment: ApiEnrollment }) {
  const { can } = useRole();
  const completed = enrollment.status === "completed";
  const { data } = useCertificates({ enrollment: enrollment.id }, completed);
  const live = (data?.results ?? []).filter((c) => !c.cancelled_at);
  if (!completed || live.length === 0) return null;
  return (
    <div className="mt-2 space-y-1">
      {live.map((c) => (
        <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="flex items-center gap-1.5">
            <Award className="text-brand-container size-4" />
            Certificate <span className="font-mono">{c.number}</span>
          </span>
          <CertificateActions certificate={c} canSend={can("enrollment.manage")} />
        </div>
      ))}
    </div>
  );
}
