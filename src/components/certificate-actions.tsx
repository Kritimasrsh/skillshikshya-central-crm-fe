import { Download, Printer, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useOpenCertificate, usePrintCertificate, useSendCertificate } from "@/hooks/use-certificates";
import type { Certificate } from "@/types/certificates";

/** Open or print the certificate PDF, and send it to the student (a saved-only one) or again. */
export function CertificateActions({ certificate, canSend }: { certificate: Certificate; canSend: boolean }) {
  const open = useOpenCertificate();
  const print = usePrintCertificate();
  const send = useSendCertificate();
  const live = !certificate.cancelled_at;
  const sent = certificate.email_sent_at != null;
  return (
    <div className="flex items-center gap-1">
      {live && !sent && <Badge variant="warning">Not sent</Badge>}
      <Button
        size="sm"
        variant="ghost"
        onClick={() => open.mutate(certificate.id)}
        loading={open.isPending}
        aria-label="Open certificate"
      >
        <Download /> PDF
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => print.mutate(certificate.id)}
        loading={print.isPending}
        aria-label="Print certificate"
      >
        <Printer /> Print
      </Button>
      {canSend && live && (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => send.mutate(certificate.id)}
          loading={send.isPending}
          aria-label={sent ? "Send certificate again" : "Send certificate"}
        >
          <Send /> {sent ? "Send again" : "Send"}
        </Button>
      )}
    </div>
  );
}
