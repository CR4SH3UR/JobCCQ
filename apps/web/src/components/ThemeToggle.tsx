"use client";

import { useEffect, useState } from "react";
import { applyTheme, getThemeConfig, readSelectedThemeId, selectTheme, useThemeConfig } from "@/lib/themes";

export function ThemeToggle() {
  const config = useThemeConfig();
  const [selectedId, setSelectedId] = useState("light");
  const [mounted, setMounted] = useState(false);
  const currentTheme = config.themes.find((theme) => theme.id === selectedId) ?? config.themes[0];

  useEffect(() => {
    const storedId = readSelectedThemeId();
    const current = getThemeConfig().themes.find((theme) => theme.id === storedId) ?? getThemeConfig().themes[0];
    if (current) {
      setSelectedId(current.id);
      applyTheme(current.id);
    }
    setMounted(true);

    const onTheme = (event: Event) => {
      const nextId = (event as CustomEvent<string>).detail;
      if (typeof nextId === "string") setSelectedId(nextId);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== "theme") return;
      const nextId = event.newValue ?? "light";
      selectTheme(nextId);
      setSelectedId(readSelectedThemeId());
    };

    window.addEventListener("jobccq:theme", onTheme);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("jobccq:theme", onTheme);
      window.removeEventListener("storage", onStorage);
    };
  }, [config]);

  const toggle = () => {
    if (config.themes.length < 2 || !currentTheme) return;
    const index = config.themes.findIndex((theme) => theme.id === currentTheme.id);
    const next = config.themes[(index + 1) % config.themes.length];
    if (!next) return;
    setSelectedId(next.id);
    selectTheme(next.id);
  };

  const currentIndex = currentTheme ? config.themes.findIndex((theme) => theme.id === currentTheme.id) : -1;
  const nextTheme = config.themes[(currentIndex + 1) % config.themes.length];
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Thème actuel : ${currentTheme?.name ?? "Clair"}. Passer au thème ${nextTheme?.name ?? "Clair"}.`}
      title={`Thème ${currentTheme?.name ?? "Clair"} — cliquer pour changer`}
      className="grid h-9 w-9 place-items-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
    >
      {!mounted || currentTheme?.mode === "light" ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      ) : currentTheme?.mode === "amoled" ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="#000" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      )}
    </button>
  );
}
