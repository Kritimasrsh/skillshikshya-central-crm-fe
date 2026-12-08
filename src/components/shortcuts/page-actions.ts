import { combosOf, isVisible, localCombo, scope, topDialog } from "@/lib/shortcuts";

export interface PageAction {
  combo: string;
  label: string;
  /** "app" for the header and sidebar buttons, which are there on every page. */
  where: "page" | "app";
  press: () => void;
}

/** What the open page (or the dialog on top) offers, for the ? list. */
export interface PageKeys {
  actions: PageAction[];
  /** The visible tabs of the first tab bar, in order. */
  tabs: string[];
  rows: boolean;
  search: boolean;
  form: boolean;
}

function disabled(el: HTMLElement) {
  return (el as HTMLButtonElement).disabled || el.getAttribute("aria-disabled") === "true";
}

/** Buttons with a shortcut in the top dialog (else the page), visible and usable. */
function withShortcuts(root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>("[aria-keyshortcuts]")).filter(
    (el) => isVisible(el) && !disabled(el),
  );
}

function labelOf(el: HTMLElement) {
  return (el.getAttribute("aria-label") || el.getAttribute("title") || el.textContent || "").trim();
}

/** Rows J / K move through: the visible body rows, without loading and empty rows. */
export function tableRows(): HTMLTableRowElement[] {
  return Array.from(scope().querySelectorAll<HTMLTableRowElement>("tbody tr")).filter(
    (r) => isVisible(r) && !(r.cells.length === 1 && r.cells[0].colSpan > 1),
  );
}

/** The search box / focuses. */
export function searchBox(): HTMLInputElement | undefined {
  return Array.from(
    scope().querySelectorAll<HTMLInputElement>("input[type='search'], input[placeholder^='search' i]"),
  ).find(isVisible);
}

/** The visible tabs of the first tab bar in the dialog, else the page. */
export function visibleTabs(): HTMLElement[] {
  const root = topDialog() ?? document.querySelector("main") ?? document;
  const bar = Array.from(root.querySelectorAll("[role='tablist']")).find(isVisible);
  return bar ? Array.from(bar.querySelectorAll<HTMLElement>("[role='tab']")).filter(isVisible) : [];
}

/**
 * Press the button for this key. With a row picked (J / K), a button in that
 * row wins; otherwise buttons inside table rows are left alone.
 */
export function pressShortcut(combo: string, row: HTMLTableRowElement | null): boolean {
  const all = withShortcuts(scope()).filter((el) => combosOf(el.getAttribute("aria-keyshortcuts") ?? "").includes(combo));
  const pick = (row && all.find((el) => row.contains(el))) || all.find((el) => !el.closest("tbody"));
  if (!pick) return false;
  pick.click();
  return true;
}

/** The shortcuts this page offers now, one per key, for ⌘K and the ? list. */
export function pageActions(row: HTMLTableRowElement | null): PageAction[] {
  const seen = new Set<string>();
  const out: PageAction[] = [];
  for (const el of withShortcuts(scope())) {
    if (el.closest("tbody") && !(row && row.contains(el))) continue;
    const combo = localCombo(el.getAttribute("aria-keyshortcuts") ?? "");
    const label = labelOf(el);
    if (!combo || !label || seen.has(combo)) continue;
    seen.add(combo);
    const where = el.closest("header, aside") && !topDialog() ? "app" : "page";
    out.push({ combo, label, where, press: () => el.click() });
  }
  // This page's own buttons first, then the header and sidebar ones.
  return [...out.filter((a) => a.where === "page"), ...out.filter((a) => a.where === "app")];
}

/** Everything the ? list shows for the page as it is now. */
export function pageKeys(row: HTMLTableRowElement | null): PageKeys {
  const dialog = topDialog();
  // The same forms ⌘S saves: the dialog's, or the only form on the page.
  const form = dialog
    ? dialog.getAttribute("role") !== "alertdialog" &&
      (dialog.querySelector("form") != null || dialog.querySelector("[data-slot='dialog-footer'] button") != null)
    : Array.from(document.querySelectorAll("main form")).filter(isVisible).length === 1;
  return {
    actions: pageActions(row),
    tabs: visibleTabs().map((t) => (t.textContent ?? "").replace(/\d+$/, "").trim()),
    rows: tableRows().length > 0,
    search: searchBox() != null,
    form,
  };
}
