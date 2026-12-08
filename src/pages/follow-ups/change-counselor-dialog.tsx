import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/context/auth";
import { useUpdateFollowup } from "@/hooks/use-followups";
import { useCounselors } from "@/hooks/use-users";

/** Hand a follow-up to another counselor. The change shows in the lead's history. */
export function ChangeCounselorDialog({
  open,
  onClose,
  leadApiId,
  followupId,
  assignedTo,
  assignedToName,
}: {
  open: boolean;
  onClose: () => void;
  leadApiId: number;
  followupId: number;
  assignedTo: number | null | undefined;
  assignedToName?: string | null;
}) {
  const { user } = useAuth();
  const counselorsQ = useCounselors("", open);
  const update = useUpdateFollowup();
  const [picked, setPicked] = useState("");

  const options = (counselorsQ.data?.results ?? []).map((u) => ({ value: String(u.id), label: u.name }));
  if (user?.id != null && !options.some((o) => o.value === String(user.id))) {
    options.push({ value: String(user.id), label: `${user.name ?? "Me"} (me)` });
  }
  const choices = options.filter((o) => o.value !== String(assignedTo ?? ""));

  function save() {
    if (!picked) return;
    update.mutate(
      {
        leadApiId,
        followupId,
        // Only the person: anything else needs it to be yours first.
        payload: { assigned_to: Number(picked) },
        done: "Follow-up reassigned",
      },
      {
        onSuccess: () => {
          setPicked("");
          onClose();
        },
      },
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setPicked("");
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Change counselor</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-1">
            <Label>Now with</Label>
            <p className="text-sm">{assignedToName || "Unassigned"}</p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="fu-new-counselor" required>
              Move to
            </Label>
            <Select value={picked} onValueChange={setPicked}>
              <SelectTrigger id="fu-new-counselor" className="w-full">
                <SelectValue placeholder="Pick a counselor" />
              </SelectTrigger>
              <SelectContent>
                {choices.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={update.isPending}>
            Cancel
          </Button>
          <Button variant="brand" onClick={save} loading={update.isPending} disabled={!picked || update.isPending}>
            Move
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
