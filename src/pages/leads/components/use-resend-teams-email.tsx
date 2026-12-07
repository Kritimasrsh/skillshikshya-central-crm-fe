import { useState } from "react";
import { useSendTeamsDetails } from "@/hooks/use-teams";
import { SendTeamsDetailsDialog } from "./teams-licence";

/** Sends the sign-in email again. With no saved password, asks for it first. */
export function useResendTeamsEmail() {
  const send = useSendTeamsDetails();
  const [asking, setAsking] = useState<{ id: number; account: string } | null>(null);
  function resend(licence: { id: number; account: string; has_password?: boolean }) {
    if (licence.has_password) send.mutate({ id: licence.id });
    else setAsking({ id: licence.id, account: licence.account });
  }
  const dialog = <SendTeamsDetailsDialog licence={asking} onClose={() => setAsking(null)} />;
  return { resend, pending: send.isPending ? send.variables?.id : undefined, dialog };
}
