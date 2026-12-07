import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { MOD, showCombo } from "@/lib/shortcuts";
import type { NavItem } from "@/components/layout/nav";
import type { PageAction } from "./page-actions";

function Row({ keys, label }: { keys: string[]; label: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <span className="text-sm">{label}</span>
      <span className="flex shrink-0 items-center gap-1">
        {keys.map((k, i) => (
          <Kbd key={i}>{k}</Kbd>
        ))}
      </span>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-muted-foreground mb-1 text-xs font-medium">{title}</p>
      <div className="divide-border divide-y">{children}</div>
    </div>
  );
}

/** ?: every shortcut, with the ones this page offers first. */
export function ShortcutsHelp({
  open,
  onClose,
  pages,
  actions,
}: {
  open: boolean;
  onClose: () => void;
  pages: NavItem[];
  actions: PageAction[];
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
        </DialogHeader>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-5">
            {actions.length > 0 && (
              <Group title="On this page">
                {actions.map((a) => (
                  <Row key={a.combo} keys={showCombo(a.combo)} label={a.label} />
                ))}
              </Group>
            )}
            <Group title="Anywhere">
              <Row keys={[MOD, "K"]} label="Search leads, pages, actions" />
              <Row keys={["/"]} label="Search on this page" />
              <Row keys={["?"]} label="Keyboard shortcuts" />
              <Row keys={["Esc"]} label="Close" />
            </Group>
            <Group title="Lists">
              <Row keys={["J", "K"]} label="Next / previous row" />
              <Row keys={["Enter"]} label="Open row" />
              <Row keys={["[", "]"]} label="Previous / next page" />
              <Row keys={["1", "–", "9"]} label="Switch tab" />
            </Group>
            <Group title="Forms">
              <Row keys={[MOD, "Enter"]} label="Save" />
              <Row keys={[MOD, "S"]} label="Save" />
            </Group>
          </div>
          <Group title="Go to">
            {pages
              .filter((p) => p.goKey)
              .map((p) => (
                <Row key={p.to} keys={["G", ...showCombo(p.goKey as string)]} label={p.label} />
              ))}
          </Group>
        </div>
      </DialogContent>
    </Dialog>
  );
}
