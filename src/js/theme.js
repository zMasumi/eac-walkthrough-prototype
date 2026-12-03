// Dark mode. Every page loads this in its <head>, before anything is drawn, so
// the page never flashes the wrong colours. It sets data-theme="light" or
// "dark" on <html>, and css/style.css picks the colours from that.
// Until someone uses the "Dark mode" button in the top bar, the page follows
// the computer's own light/dark setting. The button's choice is remembered
// in this browser (see App.renderTopbar in common.js).
(() => {
  "use strict";

  const KEY = "eac-theme";
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

  function saved() {
    try {
      const theme = localStorage.getItem(KEY);
      return theme === "dark" || theme === "light" ? theme : null;
    } catch (err) {
      return null; // the browser blocks storage (e.g. some private windows)
    }
  }

  function apply(theme) {
    document.documentElement.dataset.theme = theme;
    window.dispatchEvent(new CustomEvent("themechange", { detail: theme }));
  }

  const followSystem = () => apply(saved() || (systemDark.matches ? "dark" : "light"));
  followSystem();

  // The computer switched between light and dark (some do this at sunset).
  systemDark.addEventListener("change", followSystem);
  // The button was used in another tab of this site.
  window.addEventListener("storage", (event) => {
    if (event.key === KEY) followSystem();
  });

  window.Theme = {
    current: () => document.documentElement.dataset.theme,
    set(theme) {
      try {
        localStorage.setItem(KEY, theme);
      } catch (err) {
        // Not remembered, but still used on this page.
      }
      apply(theme);
    }
  };
})();
