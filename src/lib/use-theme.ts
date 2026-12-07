import { useCallback, useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

/** Also read by the script in index.html, so a dark page never flashes white. */
const KEY = "theme";
const listeners = new Set<() => void>();

function stored(): Theme {
  try {
    return window.localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

let current: Theme = typeof window === "undefined" ? "light" : stored();

/** Puts the `.dark` class on <html> (Tailwind's `dark` variant and the dark colors in index.css). */
export function applyTheme(theme: Theme = current) {
  current = theme;
  document.documentElement.classList.toggle("dark", theme === "dark");
}

function setTheme(theme: Theme) {
  try {
    window.localStorage.setItem(KEY, theme);
  } catch {
    // storage blocked: the theme still changes until the page is reloaded
  }
  applyTheme(theme);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Light or dark, kept in this browser. Light until the user picks dark. */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, () => current, () => "light" as Theme);
  const toggle = useCallback(() => setTheme(current === "dark" ? "light" : "dark"), []);
  return { theme, toggle };
}
