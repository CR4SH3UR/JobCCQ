"use client";

import { useEffect, useRef, useState } from "react";
import { applyTheme, getThemeConfig, readSelectedThemeId, selectTheme, useThemeConfig } from "@/lib/themes";

const MODE_LABELS = {
  light: "Clair",
  dark: "Sombre",
  amoled: "Noir pur",
  "ios-glass": "Verre dépoli",
} as const;

export function ThemeSelector() {
  const config = useThemeConfig();
  const [selectedId, setSelectedId] = useState("light");
  const [mounted, setMounted] = useState(false);
  const dropdownRef = useRef<HTMLDetailsElement>(null);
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

  const chooseTheme = (id: string) => {
    selectTheme(id);
    setSelectedId(id);
    if (dropdownRef.current) dropdownRef.current.open = false;
  };

  return (
    <details
      ref={dropdownRef}
      className="relative z-[80]"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) event.currentTarget.open = false;
      }}
    >
      <summary
        aria-label={`Choisir un thème. Thème actuel : ${currentTheme?.name ?? "Clair"}`}
        title={`Thème actuel : ${currentTheme?.name ?? "Clair"}`}
        className="flex h-9 cursor-pointer list-none items-center gap-1.5 rounded-lg px-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 marker:hidden dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white [&::-webkit-details-marker]:hidden"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {!mounted || currentTheme?.mode === "light" ? (
            <>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
            </>
          ) : currentTheme?.mode === "amoled" ? (
            <circle cx="12" cy="12" r="8" fill="currentColor" />
          ) : currentTheme?.mode === "ios-glass" ? (
            <>
              <path d="M7 3.5h8.5a2 2 0 0 1 2 2V14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5.5a2 2 0 0 1 2-2Z" />
              <path d="M9 8h6M9 11h4" />
              <path d="M9 20.5h8a2 2 0 0 0 2-2V8" />
            </>
          ) : (
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          )}
        </svg>
        <span className="max-w-24 truncate text-xs font-semibold">{currentTheme?.name ?? "Thème"}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path d="m3 4.5 3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </summary>
      <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white/95 p-1.5 shadow-xl backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900">
        <p className="px-2.5 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          Thème du site
        </p>
        {config.themes.map((theme) => (
          <button
            key={theme.id}
            type="button"
            onClick={() => chooseTheme(theme.id)}
            aria-current={currentTheme?.id === theme.id ? "true" : undefined}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-slate-800 transition-colors hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <span
              className="h-7 w-7 shrink-0 rounded-full border shadow-sm"
              style={{ background: theme.colors.background, borderColor: theme.colors.border }}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{theme.name}</span>
              <span className="block text-[11px] text-slate-500">{MODE_LABELS[theme.mode]}</span>
            </span>
            {currentTheme?.id === theme.id ? (
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="m3 8 3.2 3.2L13 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : null}
          </button>
        ))}
      </div>
    </details>
  );
}
