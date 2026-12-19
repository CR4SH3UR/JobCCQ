"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";

const THEME_EVENT = "jobccq:theme";

/** Applique le thème au <html> et le mémorise. */
function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("theme", theme);
  } catch {
    /* stockage indisponible : le thème reste appliqué pour la session */
  }
  window.dispatchEvent(new CustomEvent<Theme>(THEME_EVENT, { detail: theme }));
  document
    .querySelector('meta[name="theme-color"]:not([media])')
    ?.setAttribute("content", theme === "dark" ? "#0b1120" : "#ffffff");
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Le script inline (layout) a déjà posé data-theme avant le rendu.
    const current = (document.documentElement.dataset.theme as Theme) || "light";
    setTheme(current);
    setMounted(true);

    const onTheme = (event: Event) => {
      const next = (event as CustomEvent<Theme>).detail;
      if (next === "light" || next === "dark") setTheme(next);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== "theme") return;
      const next = event.newValue as Theme;
      if (next === "light" || next === "dark") {
        document.documentElement.dataset.theme = next;
        setTheme(next);
        document
          .querySelector('meta[name="theme-color"]:not([media])')
          ?.setAttribute("content", next === "dark" ? "#0b1120" : "#ffffff");
      }
    };

    window.addEventListener(THEME_EVENT, onTheme);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(THEME_EVENT, onTheme);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    apply(next);
  };

  const isDark = theme === "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Passer au thème clair" : "Passer au thème sombre"}
      aria-pressed={isDark}
      title={isDark ? "Thème clair" : "Thème sombre"}
      className="grid h-9 w-9 place-items-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
    >
      {/* Avant le montage, on évite un mismatch d'hydratation en rendant neutre. */}
      {mounted && isDark ? (
        // Soleil
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      ) : (
        // Lune
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      )}
    </button>
  );
}
