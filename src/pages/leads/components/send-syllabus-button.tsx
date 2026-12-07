import { BookOpenCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSendSyllabus } from "@/hooks/use-email";

/** Emails the lead the syllabus of their course. */
export function SendSyllabusButton({ leadId, size }: { leadId: number; size?: "sm" | "default" }) {
  const send = useSendSyllabus();
  return (
    <Button variant="outline" size={size} loading={send.isPending} onClick={() => send.mutate(leadId)}>
      <BookOpenCheck /> Syllabus
    </Button>
  );
}
