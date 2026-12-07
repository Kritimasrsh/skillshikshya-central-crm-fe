/**
 * Keyboard shortcut helpers.
 *
 * A button gets a shortcut with the standard `aria-keyshortcuts` attribute
 * (e.g. aria-keyshortcuts="C", or "Control+B Meta+B" for either). The global
 * handler in components/shortcuts presses the visible one; the ? sheet lists them.
 */

export const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** ⌘ on a Mac, Ctrl elsewhere. */
export const MOD = isMac ? "⌘" : "Ctrl";

/** True when the key goes into a text field, so letter shortcuts must not fire. */
export function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el || !el.tagName) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag === "INPUT") {
    const type = (el as HTMLInputElement).type;
    return !["checkbox", "radio", "button", "submit", "reset", "range", "color", "file"].includes(type);
  }
  return false;
}

export function isVisible(el: Element): boolean {
  const html = el as HTMLElement;
  if (html.closest("[hidden], [aria-hidden='true'], [inert]")) return false;
  return html.getClientRects().length > 0;
}

/** A menu, list box or other picker is open: it uses letters itself. */
export function pickerOpen(): boolean {
  return Array.from(document.querySelectorAll("[role='menu'], [role='listbox']")).some(
    (el) => isVisible(el) && !el.closest("[data-state='closed']"),
  );
}

/** The open dialog or side panel on top, else null. */
export function topDialog(): HTMLElement | null {
  const open = Array.from(
    document.querySelectorAll<HTMLElement>(
      "[role='dialog'][data-state='open'], [role='alertdialog'][data-state='open']",
    ),
  ).filter(isVisible);
  return open.at(-1) ?? null;
}

/** Where shortcuts act: the top dialog or side panel, else the whole page. */
export function scope(): ParentNode {
  return topDialog() ?? document;
}

/** "Control+Shift+K" style name of a key press, for matching aria-keyshortcuts. */
export function comboOf(e: KeyboardEvent): string {
  const parts: string[] = [];
  if (e.ctrlKey) parts.push("control");
  if (e.altKey) parts.push("alt");
  if (e.metaKey) parts.push("meta");
  // Shift is part of the character for keys like ? and [.
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase();
  if (e.shiftKey && e.key.length !== 1) parts.push("shift");
  parts.push(key === " " ? "space" : key);
  return parts.join("+");
}

/** The combos an aria-keyshortcuts value allows, lower-cased ("Control+B Meta+B" → two). */
export function combosOf(value: string): string[] {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .map((c) => c.toLowerCase());
}

/** How a combo is shown to people: "Meta+B" → "⌘ B", "C" → "C". */
export function showCombo(combo: string): string[] {
  return combo.split("+").map((part) => {
    const p = part.toLowerCase();
    if (p === "meta") return "⌘";
    if (p === "control") return "Ctrl";
    if (p === "alt") return isMac ? "⌥" : "Alt";
    if (p === "shift") return "⇧";
    if (p === "enter") return "Enter";
    if (p === "escape") return "Esc";
    return part.length === 1 ? part.toUpperCase() : part;
  });
}

/** The aria-keyshortcuts combo for this computer: on a Mac the Meta one, elsewhere the Control one. */
export function localCombo(value: string): string {
  const combos = value.split(/\s+/).filter(Boolean);
  const wanted = combos.find((c) => (isMac ? !/control/i.test(c) : !/meta/i.test(c)));
  return wanted ?? combos[0] ?? "";
}
