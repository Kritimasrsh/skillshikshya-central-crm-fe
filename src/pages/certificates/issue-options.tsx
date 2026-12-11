import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { localToday } from "@/lib/seats";

/** The date on the certificate; today unless changed. A later day warns the Chat space. */
export function useIssueDate() {
  return useState(localToday);
}

export function IssueDateField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const future = !!value && value > localToday();
  return (
    <div className="grid gap-2">
      <Label htmlFor="cert-date" required>
        Completion date
      </Label>
      <div className="flex items-center gap-2">
        <Input id="cert-date" type="date" className="w-44" value={value} onChange={(e) => onChange(e.target.value)} />
        {future && <Badge variant="warning">Future date</Badge>}
      </div>
    </div>
  );
}

/** Cancel, Save only and Save and send, like the website admin. */
export function IssueButtons({
  disabled,
  pending,
  sending,
  onCancel,
  onIssue,
}: {
  disabled: boolean;
  pending: boolean;
  /** Which of the two is running. */
  sending: boolean;
  onCancel: () => void;
  onIssue: (send: boolean) => void;
}) {
  return (
    <DialogFooter>
      <Button variant="outline" onClick={onCancel}>
        Cancel
      </Button>
      <Button
        variant="outline"
        disabled={disabled || pending}
        loading={pending && !sending}
        onClick={() => onIssue(false)}
      >
        Save only
      </Button>
      <Button variant="brand" disabled={disabled || pending} loading={pending && sending} onClick={() => onIssue(true)}>
        Save and send
      </Button>
    </DialogFooter>
  );
}
