import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useLeadActions, useSaveLeadAction } from "@/hooks/use-lead-actions";
import type { ApiLeadAction, ApiLeadActionKind } from "@/types/leads-api";

const KIND_LABEL: Record<ApiLeadActionKind, string> = {
  "": "Tag only",
  not_interested: "Not interested",
  next_batch: "Interested in next batch",
  enrolled: "Enrolled",
};
const SETS_ASIDE: ApiLeadActionKind[] = ["not_interested", "next_batch"];

/**
 * Settings › Actions: what a call or follow-up ended with. Each one switched
 * on is a tab on the Leads page. The effect is set when an action is added.
 */
export function ActionsSettingsPanel({ canManage }: { canManage: boolean }) {
  const actionsQ = useLeadActions();
  const save = useSaveLeadAction();
  const [editing, setEditing] = useState<ApiLeadAction | "new" | null>(null);
  const [deleting, setDeleting] = useState<ApiLeadAction | null>(null);
  const actions = actionsQ.data ?? [];
  const usedKinds = new Set(actions.map((a) => a.kind).filter(Boolean));

  function move(index: number, by: -1 | 1) {
    const ids = actions.map((a) => a.id);
    const [id] = ids.splice(index, 1);
    ids.splice(index + by, 0, id);
    save.reorder.mutate(ids);
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="text-base">Actions</CardTitle>
        {canManage && (
          <Button variant="outline" size="sm" onClick={() => setEditing("new")}>
            <Plus /> New
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-2">
        {actionsQ.isLoading
          ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-lg" />)
          : actions.length === 0 && <p className="text-muted-foreground py-8 text-center text-sm">No actions yet.</p>}
        {actions.map((a, i) => (
          <div key={a.id} className="flex items-center gap-3 rounded-lg border px-3 py-2.5">
            {canManage && (
              <div className="flex flex-col">
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-6"
                  aria-label={`Move ${a.name} up`}
                  disabled={i === 0 || save.reorder.isPending}
                  onClick={() => move(i, -1)}
                >
                  <ArrowUp />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-6"
                  aria-label={`Move ${a.name} down`}
                  disabled={i === actions.length - 1 || save.reorder.isPending}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDown />
                </Button>
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                {a.name}
                {a.kind && a.name !== KIND_LABEL[a.kind] && <Badge variant="outline">{KIND_LABEL[a.kind]}</Badge>}
              </p>
              <p className="text-muted-foreground text-xs">
                {a.leads} {a.leads === 1 ? "lead" : "leads"}
              </p>
            </div>
            <label className="flex shrink-0 items-center gap-2 text-sm">
              <Switch
                checked={a.show_on_leads}
                disabled={!canManage || save.update.isPending}
                onCheckedChange={(on) => save.update.mutate({ id: a.id, show_on_leads: on })}
                aria-label={`Show ${a.name} on Leads`}
              />
              Show on Leads
            </label>
            {canManage && (
              <div className="flex shrink-0 gap-1">
                <Button variant="ghost" size="icon" className="size-8" aria-label={`Rename ${a.name}`} onClick={() => setEditing(a)}>
                  <Pencil />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-destructive size-8"
                  aria-label={`Delete ${a.name}`}
                  onClick={() => setDeleting(a)}
                >
                  <Trash2 />
                </Button>
              </div>
            )}
          </div>
        ))}
      </CardContent>

      <ActionEditor
        open={editing != null}
        action={editing === "new" ? null : editing}
        usedKinds={usedKinds}
        onClose={() => setEditing(null)}
      />

      <AlertDialog open={deleting != null} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{deleting?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting && deleting.leads > 0
                ? `${deleting.leads} ${deleting.leads === 1 ? "lead has" : "leads have"} this action. ${
                    SETS_ASIDE.includes(deleting.kind) ? "They go back to Responded." : "They keep their history."
                  }`
                : "No lead has this action."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90 text-white"
              onClick={() => {
                if (deleting) save.remove.mutate(deleting.id);
                setDeleting(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

/** Add an action (name, effect, Show on Leads) or rename one. */
function ActionEditor({
  open,
  action,
  usedKinds,
  onClose,
}: {
  open: boolean;
  action: ApiLeadAction | null;
  usedKinds: Set<ApiLeadActionKind>;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        {open && <ActionForm action={action} usedKinds={usedKinds} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function ActionForm({
  action,
  usedKinds,
  onClose,
}: {
  action: ApiLeadAction | null;
  usedKinds: Set<ApiLeadActionKind>;
  onClose: () => void;
}) {
  const save = useSaveLeadAction();
  const [name, setName] = useState(action?.name ?? "");
  const [kind, setKind] = useState<ApiLeadActionKind>(action?.kind ?? "");
  const [show, setShow] = useState(action?.show_on_leads ?? true);
  const kinds = (Object.keys(KIND_LABEL) as ApiLeadActionKind[]).filter((k) => k === "" || !usedKinds.has(k));
  const pending = save.create.isPending || save.update.isPending;

  function submit() {
    if (!name.trim()) return;
    if (action) save.update.mutate({ id: action.id, name: name.trim(), show_on_leads: show }, { onSuccess: onClose });
    else save.create.mutate({ name: name.trim(), kind, show_on_leads: show }, { onSuccess: onClose });
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{action ? "Edit action" : "New action"}</DialogTitle>
        <DialogDescription className="sr-only">Action details</DialogDescription>
      </DialogHeader>
      <form
        id="action-form"
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="grid gap-2">
          <Label htmlFor="action-name" required>
            Name
          </Label>
          <Input id="action-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} autoFocus />
        </div>
        <div className="grid gap-2">
          <Label>Effect</Label>
          {action ? (
            <p className="text-sm">{KIND_LABEL[action.kind]}</p>
          ) : (
            <Select value={kind || "tag"} onValueChange={(v) => setKind(v === "tag" ? "" : (v as ApiLeadActionKind))}>
              <SelectTrigger aria-label="Effect" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {kinds.map((k) => (
                  <SelectItem key={k || "tag"} value={k || "tag"}>
                    {KIND_LABEL[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={show} onCheckedChange={setShow} aria-label="Show on Leads" />
          Show on Leads
        </label>
      </form>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" form="action-form" variant="brand" loading={pending} disabled={!name.trim()}>
          Save
        </Button>
      </DialogFooter>
    </>
  );
}
