import { EmailPreviewFrame } from "@/components/email/email-preview-frame";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useSentEmail } from "@/hooks/use-email";
import { formatDateTime } from "@/lib/leads-format";

const TONE: Record<string, "brand" | "warning" | "destructive" | "secondary"> = {
  sent: "brand",
  queued: "warning",
  failed: "destructive",
  skipped: "secondary",
};

/** An email written to the lead, as it went out. */
export function SentEmailDialog({
  leadId,
  emailId,
  onClose,
}: {
  leadId: number;
  emailId: number | null;
  onClose: () => void;
}) {
  const { data, isLoading } = useSentEmail(leadId, emailId);
  return (
    <Dialog open={emailId != null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex h-[90dvh] flex-col gap-4 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="pr-6">{data?.subject ?? "Email"}</DialogTitle>
          <DialogDescription asChild>
            <div className="text-muted-foreground space-y-0.5 text-sm">
              {data && (
                <>
                  <p className="flex flex-wrap items-center gap-2">
                    To {data.to_email}
                    <Badge variant={TONE[data.status] ?? "secondary"}>{data.status_display}</Badge>
                  </p>
                  <p>{[data.by, formatDateTime(data.sent_at ?? data.created_at)].filter(Boolean).join(" · ")}</p>
                  {data.reply_to && <p>Replies to {data.reply_to}</p>}
                  {data.error && <p className="text-destructive">{data.error}</p>}
                </>
              )}
            </div>
          </DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <Skeleton className="min-h-0 flex-1 rounded-lg" />
        ) : (
          <EmailPreviewFrame html={data?.body_html} className="min-h-0 flex-1" />
        )}
      </DialogContent>
    </Dialog>
  );
}
