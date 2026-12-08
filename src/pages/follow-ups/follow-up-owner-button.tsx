import { Hand } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useIsMine, useTakeOverFollowup } from "@/hooks/use-followups";
import type { FollowUp } from "@/types/leads";

/** Complete for the person the follow-up is assigned to; Take over for anyone else. */
export function FollowUpOwnerButton({
  leadApiId,
  followUp,
  onComplete,
}: {
  leadApiId: number;
  followUp: FollowUp;
  onComplete: () => void;
}) {
  const mine = useIsMine()(followUp.assignedToId);
  const takeOver = useTakeOverFollowup();
  if (mine) {
    return (
      <Button size="sm" variant="outline" onClick={onComplete}>
        Complete
      </Button>
    );
  }
  return (
    <Button
      size="sm"
      variant="outline"
      loading={takeOver.isPending}
      onClick={() => takeOver.mutate({ leadApiId, followupId: Number(followUp.id.replace(/\D/g, "")) })}
    >
      <Hand /> Take over
    </Button>
  );
}
