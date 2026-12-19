"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark" | "amoled";

const THEME_EVENT = "jobccq:theme";
const THEME_KEY = "theme";
const NEXT_THEME: Record<Theme, Theme> = {
  light: "dark",
  dark: "amoled",
  amoled: "light",
};
const THEME_LABELS: Record<Theme, string> = {
  light: "clair",
  dark: "sombre",
  amoled: "AMOLED",
};

function isTheme(value: string | null): value is Theme {
  return value === "light" || value === "dark" || value === "amoled";
}

function getSystemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function syncTheme(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme === "amoled" ? "dark" : theme;
  if (theme === "amoled") root.dataset.themeMode = "amoled";
  else delete root.dataset.themeMode;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme === "amoled" ? "#000000" : theme === "dark" ? "#0b1120" : "#ffffff");
}

/** Applique le thème au <html> et le mémorise. */
function apply(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* stockage indisponible : le thème reste appliqué pour la session */
  }
  syncTheme(theme);
  window.dispatchEvent(new CustomEvent<Theme>(THEME_EVENT, { detail: theme }));
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Le script inline (layout) a déjà posé data-theme avant le rendu.
    const root = document.documentElement;
    const current: Theme =
      root.dataset.themeMode === "amoled" ? "amoled" : root.dataset.theme === "dark" ? "dark" : "light";
    setTheme(current);
    setMounted(true);

    const onTheme = (event: Event) => {
      const next = (event as CustomEvent<Theme>).detail;
      if (isTheme(next)) setTheme(next);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== THEME_KEY) return;
      const next = isTheme(event.newValue) ? event.newValue : getSystemTheme();
      syncTheme(next);
      setTheme(next);
    };

    window.addEventListener(THEME_EVENT, onTheme);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(THEME_EVENT, onTheme);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const toggle = () => {
    const next = NEXT_THEME[theme];
    setTheme(next);
    apply(next);
  };

  const nextTheme = NEXT_THEME[theme];
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Thème actuel : ${THEME_LABELS[theme]}. Passer au thème ${THEME_LABELS[nextTheme]}.`}
      title={`Thème ${THEME_LABELS[theme]} — cliquer pour changer`}
      className="grid h-9 w-9 place-items-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
    >
      {!mounted || theme === "light" ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      ) : theme === "dark" ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="#000" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
        </svg>
      )}
    </button>
  );
}
