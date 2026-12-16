/*
 * Blutheist's colour theme, applied before anything is drawn so the window never flashes the wrong one.
 *
 * A classic script, run as soon as the page is parsed (index.html loads it first). The listener's choice
 * (Match PC / Light / Dark) is kept in localStorage "blutheist.theme" by src/lib/theme.ts, because the
 * settings file is read later, once the app is up. "Match PC" (or nothing saved yet) follows the PC's own
 * light/dark setting. Not run in the miniplayer's window (?window=pip), which is always dark.
 */
(function () {
  "use strict";
  if (new URLSearchParams(window.location.search).get("window") === "pip") return;
  var mode = "system";
  try {
    var saved = localStorage.getItem("blutheist.theme");
    if (saved === "light" || saved === "dark" || saved === "system") mode = saved;
  } catch (e) {
    /* no storage: follow the PC */
  }
  var theme = mode;
  if (mode === "system") {
    theme = window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }
  var root = document.documentElement;
  root.setAttribute("data-theme", theme);
  root.style.colorScheme = theme;
  root.style.backgroundColor = theme === "light" ? "#f4eee0" : "#0a0a0a";
})();
