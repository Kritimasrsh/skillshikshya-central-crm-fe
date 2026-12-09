import { Download, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useOpenCertificate, useSendCertificate } from "@/hooks/use-certificates";
import type { Certificate } from "@/types/certificates";

/** Open the certificate PDF, and send it to the student again. */
export function CertificateActions({ certificate, canSend }: { certificate: Certificate; canSend: boolean }) {
  const open = useOpenCertificate();
  const send = useSendCertificate();
  return (
    <div className="flex items-center gap-1">
      <Button
        size="sm"
        variant="ghost"
        onClick={() => open.mutate(certificate.id)}
        loading={open.isPending}
        aria-label="Open certificate"
      >
        <Download /> PDF
      </Button>
      {canSend && !certificate.cancelled_at && (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => send.mutate(certificate.id)}
          loading={send.isPending}
          aria-label="Send certificate again"
        >
          <Send /> Send again
        </Button>
      )}
    </div>
  );
}
