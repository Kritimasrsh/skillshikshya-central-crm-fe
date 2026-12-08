import { Hand, UserRoundPen } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useIsMine, useTakeOverFollowup } from "@/hooks/use-followups";
import type { FollowUp } from "@/types/leads";
import { ChangeCounselorDialog } from "./change-counselor-dialog";

/** Complete for the person the follow-up is assigned to; Take over for anyone else. Both can hand it on. */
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
  const [changing, setChanging] = useState(false);
  const followupId = Number(followUp.id.replace(/\D/g, ""));
  return (
    <div className="flex shrink-0 items-center gap-1">
      {mine ? (
        <Button size="sm" variant="outline" onClick={onComplete}>
          Complete
        </Button>
      ) : (
        <Button
          size="sm"
          variant="outline"
          loading={takeOver.isPending}
          onClick={() => takeOver.mutate({ leadApiId, followupId })}
        >
          <Hand /> Take over
        </Button>
      )}
      <Button
        size="icon"
        variant="ghost"
        className="size-8"
        aria-label="Change counselor"
        title="Change counselor"
        onClick={() => setChanging(true)}
      >
        <UserRoundPen />
      </Button>
      <ChangeCounselorDialog
        open={changing}
        onClose={() => setChanging(false)}
        leadApiId={leadApiId}
        followupId={followupId}
        assignedTo={followUp.assignedToId}
        assignedToName={followUp.assignedTo}
      />
    </div>
  );
}
