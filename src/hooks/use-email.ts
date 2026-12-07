import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiErrorMessage } from "@/lib/api";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { emailService } from "@/services/email.service";
import type { EmailTemplatePayload, EmailText } from "@/types/email";

export function useEmailTemplates(enabled = true) {
  return useQuery({ queryKey: ["email-templates"], queryFn: emailService.templates, enabled });
}

/** The {{variables}} an email can use. They never change while the app is open. */
export function useEmailVariables() {
  return useQuery({ queryKey: ["email-variables"], queryFn: emailService.variables, staleTime: Infinity });
}

export function useSaveEmailTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: EmailTemplatePayload & { id?: number }) =>
      id != null ? emailService.updateTemplate(id, body) : emailService.createTemplate(body),
    onSuccess: (_, v) => {
      toast.success(v.id != null ? "Template saved" : "Template added");
      void qc.invalidateQueries({ queryKey: ["email-templates"] });
    },
  });
}

export function useDeleteEmailTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => emailService.deleteTemplate(id),
    onSuccess: () => {
      toast.success("Template deleted");
      void qc.invalidateQueries({ queryKey: ["email-templates"] });
    },
    onError: (e) => toast.error(apiErrorMessage(e, "Could not delete the template")),
  });
}

/** The email as it would go out, a moment after the typing stops. */
function useDebouncedText(subject: string, body: string, delay: number) {
  // One string, so an unchanged text never starts the timer again.
  const [s, b] = JSON.parse(useDebouncedValue(JSON.stringify([subject, body]), delay)) as [string, string];
  return { subject: s, body: b };
}

export function useEmailPreview(subject: string, body: string, lead: number | null, enabled = true) {
  const text = useDebouncedText(subject, body, 350);
  return useQuery({
    queryKey: ["email-preview", text.subject, text.body, lead],
    queryFn: () => emailService.preview({ subject: text.subject, body: text.body, lead }),
    placeholderData: keepPreviousData,
    enabled,
    staleTime: 30_000,
  });
}

/** Who a bulk email would reach and what is blank, as it is written. */
export function useBulkEmailCheck(leads: number[], subject: string, body: string, enabled = true) {
  const text = useDebouncedText(subject, body, 500);
  return useQuery({
    queryKey: ["email-bulk-check", leads, text.subject, text.body],
    queryFn: () => emailService.checkBulk({ leads, subject: text.subject, body: text.body }),
    placeholderData: keepPreviousData,
    enabled: enabled && leads.length > 0,
  });
}

export function useSendLeadEmail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ leadId, ...body }: EmailText & { leadId: number; to?: string }) =>
      emailService.send(leadId, body),
    onSuccess: (data, v) => {
      toast.success("Email sent", { description: `To ${data.to}` });
      void qc.invalidateQueries({ queryKey: ["lead", "timeline", v.leadId] });
      void qc.invalidateQueries({ queryKey: ["email-templates"] });
      if (v.to) {
        void qc.invalidateQueries({ queryKey: ["lead"] });
        void qc.invalidateQueries({ queryKey: ["leads"] });
      }
    },
  });
}

export function useSendBulkEmail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: EmailText & { leads: number[] }) => emailService.sendBulk(body),
    onSuccess: (data) => {
      const skipped = data.skipped.length;
      toast.success(`Email sent to ${data.sent} lead${data.sent === 1 ? "" : "s"}`, {
        description: skipped ? `${skipped} without an email address left out` : undefined,
      });
      void qc.invalidateQueries({ queryKey: ["lead", "timeline"] });
      void qc.invalidateQueries({ queryKey: ["email-templates"] });
    },
  });
}

export function useSentEmail(leadId: number, emailId: number | null) {
  return useQuery({
    queryKey: ["lead", "email", leadId, emailId],
    queryFn: () => emailService.sent(leadId, emailId as number),
    enabled: emailId != null,
  });
}
