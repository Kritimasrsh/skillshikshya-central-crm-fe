import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { MOD, showCombo } from "@/lib/shortcuts";
import type { PageKeys } from "./page-actions";

function Row({ keys, label }: { keys: string[]; label: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="min-w-0 truncate text-sm">{label}</span>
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

/** ?: the keys that work where you are now, then the few that work everywhere. */
export function ShortcutsHelp({ open, onClose, keys }: { open: boolean; onClose: () => void; keys: PageKeys | null }) {
  const here = keys?.actions.filter((a) => a.where === "page") ?? [];
  const app = keys?.actions.filter((a) => a.where === "app") ?? [];
  const tabs = keys?.tabs ?? [];
  const onPage = here.length > 0 || keys?.search || keys?.form;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent instant className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
        </DialogHeader>
        <div className="space-y-5">
          {onPage && (
            <Group title="On this page">
              {here.map((a) => (
                <Row key={a.combo} keys={showCombo(a.combo)} label={a.label} />
              ))}
              {keys?.search && <Row keys={["/"]} label="Search" />}
              {keys?.form && <Row keys={[MOD, "S"]} label="Save" />}
            </Group>
          )}
          {tabs.length > 1 && (
            <Group title="Tabs">
              {tabs.slice(0, 9).map((t, i) => (
                <Row key={`tab-${i}`} keys={[String(i + 1)]} label={t} />
              ))}
            </Group>
          )}
          {keys?.rows && (
            <Group title="List">
              <Row keys={["J", "K"]} label="Next / previous row" />
              <Row keys={["Enter"]} label="Open row" />
            </Group>
          )}
          <Group title="Anywhere">
            <Row keys={[MOD, "K"]} label="Find a lead or page" />
            {app.map((a) => (
              <Row key={a.combo} keys={showCombo(a.combo)} label={a.label} />
            ))}
            <Row keys={["?"]} label="Keyboard shortcuts" />
            <Row keys={["Esc"]} label="Close" />
          </Group>
        </div>
      </DialogContent>
    </Dialog>
  );
}
