/**
 * The colour theme: light or dark.
 *
 * The listener picks Match PC (the default), Light or Dark in Settings → Display. Match PC follows the PC's own
 * light/dark setting live: change it in Windows or macOS and the app follows at once. The result lands on <html>
 * as data-theme="light|dark" (index.css redefines the colour variables for light) plus color-scheme, so the
 * scrollbars and form controls follow too; and the main process is told (window colour behind the page).
 *
 * public/theme-boot.js applies the saved choice before the first paint, from the localStorage mirror kept here.
 * The miniplayer's window never calls this: it is always dark.
 */
import { useEffect, useState } from "react";
import { isThemeMode, useSettings, type ThemeMode } from "../stores/settings";

export type ResolvedTheme = "light" | "dark";

/** localStorage key public/theme-boot.js reads. */
export const THEME_MIRROR_KEY = "blutheist.theme";

const lightQuery = (): MediaQueryList | null => {
  try {
    return window.matchMedia("(prefers-color-scheme: light)");
  } catch {
    return null;
  }
};

/** What a choice looks like right now: Match PC asks the PC. */
export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === "light" || mode === "dark") return mode;
  return lightQuery()?.matches ? "light" : "dark";
}

/** Puts the theme on <html> and tells the main process. Returns what was applied. */
export function applyTheme(mode: ThemeMode): ResolvedTheme {
  const theme = resolveTheme(mode);
  const root = document.documentElement;
  if (root.getAttribute("data-theme") !== theme) root.setAttribute("data-theme", theme);
  root.style.colorScheme = theme;
  root.style.backgroundColor = theme === "light" ? "#f4eee0" : "#0a0a0a";
  try {
    window.bytune?.setTheme?.(theme);
  } catch {
    /* an older main process: the window keeps its dark ground */
  }
  return theme;
}

/** The theme the page is wearing now (what public/theme-boot.js or applyTheme set). */
export function currentTheme(): ResolvedTheme {
  return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
}

/** True once the settings file has been read, so a default is never mistaken for the listener's choice. */
function useSettingsHydrated(): boolean {
  const [hydrated, setHydrated] = useState(() => useSettings.persist.hasHydrated());
  useEffect(() => {
    if (useSettings.persist.hasHydrated()) {
      setHydrated(true);
      return;
    }
    return useSettings.persist.onFinishHydration(() => setHydrated(true));
  }, []);
  return hydrated;
}

/** Keeps the page in the chosen theme, and in step with the PC's when the choice is Match PC. */
export function useTheme(): void {
  const stored = useSettings((s) => s.themeMode);
  const hydrated = useSettingsHydrated();
  const mode: ThemeMode = isThemeMode(stored) ? stored : "system";

  useEffect(() => {
    // Until the settings are read the page keeps what theme-boot.js gave it; the store's default is not a choice.
    if (!hydrated) return;
    try {
      localStorage.setItem(THEME_MIRROR_KEY, mode);
    } catch {
      /* no storage: the next launch follows the PC */
    }
    applyTheme(mode);
    if (mode !== "system") return;
    const query = lightQuery();
    if (!query) return;
    const follow = (): void => {
      applyTheme("system");
    };
    query.addEventListener("change", follow);
    return () => query.removeEventListener("change", follow);
  }, [mode, hydrated]);
}
