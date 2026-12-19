"use client";

import { useSyncExternalStore } from "react";
import bundledConfig from "@/data/themes.json";
import { readThemeConfig, type ThemeConfig, type ThemeDefinition } from "./themes-parse.js";

export { readThemeConfig, type ThemeColors, type ThemeConfig, type ThemeDefinition, type ThemeMode } from "./themes-parse.js";

const THEME_KEY = "theme";
const CONFIG_CACHE_KEY = "jobccq:themes-cache";
const listeners = new Set<() => void>();
const DEFAULT_THEME_CONFIG = readThemeConfig(bundledConfig);
let cache = DEFAULT_THEME_CONFIG;

if (typeof window !== "undefined") {
  try {
    const storedConfig = localStorage.getItem(CONFIG_CACHE_KEY);
    if (storedConfig) cache = readThemeConfig(JSON.parse(storedConfig));
  } catch {
    /* La configuration du paquet reste le repli. */
  }
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function getThemeConfig(): ThemeConfig {
  return cache;
}

export function setThemeConfig(config: ThemeConfig): void {
  cache = config;
  try {
    localStorage.setItem(CONFIG_CACHE_KEY, JSON.stringify(config));
  } catch {
    /* La configuration reste active jusqu'au prochain chargement. */
  }
  emit();
  const selectedId = readSelectedThemeId();
  const selected = cache.themes.find((theme) => theme.id === selectedId);
  if (selected) applyThemeDefinition(selected);
  else selectTheme("light");
}

export function useThemeConfig(): ThemeConfig {
  return useSyncExternalStore(
    (callback) => {
      listeners.add(callback);
      return () => listeners.delete(callback);
    },
    getThemeConfig,
    () => DEFAULT_THEME_CONFIG,
  );
}

export function getThemeById(id: string): ThemeDefinition | undefined {
  return cache.themes.find((theme) => theme.id === id);
}

export function readSelectedThemeId(): string {
  try {
    const storedId = localStorage.getItem(THEME_KEY);
    if (storedId) return storedId;
  } catch {
    return "light";
  }
  const root = typeof document === "undefined" ? undefined : document.documentElement;
  if (root?.dataset.themeId) return root.dataset.themeId;
  const preferredMode = root?.dataset.theme === "dark" ? "dark" : "light";
  return cache.themes.find((theme) => theme.mode === preferredMode)?.id ?? preferredMode;
}

export function selectTheme(id: string): void {
  const theme = getThemeById(id) ?? getThemeById("light") ?? cache.themes[0];
  if (!theme) return;
  try {
    localStorage.setItem(THEME_KEY, theme.id);
  } catch {
    /* Le thème reste appliqué pour la session. */
  }
  applyTheme(theme.id);
}

export function applyTheme(id: string): void {
  const theme = getThemeById(id) ?? getThemeById("light") ?? cache.themes[0];
  if (!theme) return;
  applyThemeDefinition(theme);
  window.dispatchEvent(new CustomEvent("jobccq:theme", { detail: theme.id }));
}

function applyThemeDefinition(theme: ThemeDefinition): void {
  const root = document.documentElement;
  root.dataset.themeId = theme.id;
  root.dataset.theme = theme.mode === "dark" || theme.mode === "amoled" ? "dark" : "light";
  if (theme.mode === "amoled" || theme.mode === "ios-glass") root.dataset.themeMode = theme.mode;
  else delete root.dataset.themeMode;
  root.style.setProperty("--color-slate-50", theme.colors.background);
  root.style.setProperty("--color-slate-100", theme.colors.surface);
  root.style.setProperty("--color-slate-200", theme.colors.border);
  root.style.setProperty("--color-slate-300", theme.colors.border);
  root.style.setProperty("--color-slate-400", theme.colors.muted);
  root.style.setProperty("--color-slate-500", theme.colors.muted);
  root.style.setProperty("--color-slate-600", theme.colors.muted);
  root.style.setProperty("--color-slate-700", theme.colors.text);
  root.style.setProperty("--color-slate-800", theme.colors.text);
  root.style.setProperty("--color-slate-900", theme.colors.text);
  root.style.setProperty("--color-brand-500", theme.colors.accent);
  root.style.setProperty("--color-brand-600", theme.colors.accent);
  root.style.setProperty("--color-brand-700", theme.colors.accent);
  root.style.setProperty(
    "--surface",
    theme.mode === "ios-glass"
      ? `color-mix(in srgb, ${theme.colors.surface} 76%, transparent)`
      : theme.colors.surface,
  );
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme.mode === "amoled" ? "#000000" : theme.colors.background);
}

export function themesRawUrl(): string {
  let owner = "CR4SH3UR";
  let repo = "JobCCQ";
  try {
    const host = location.hostname.split(".")[0];
    const segment = location.pathname.split("/").filter(Boolean)[0];
    if (location.hostname.endsWith("github.io") && host && segment) {
      owner = host;
      repo = segment;
    }
  } catch {
    /* SSR */
  }
  return `https://raw.githubusercontent.com/${owner}/${repo}/main/apps/web/src/data/themes.json?t=${Date.now()}`;
}

export async function hydrateThemes(): Promise<ThemeConfig> {
  const response = await fetch(themesRawUrl(), { cache: "no-store" });
  if (!response.ok) throw new Error(`Impossible de charger la configuration de thèmes (HTTP ${response.status}).`);
  const config = readThemeConfig(await response.json());
  setThemeConfig(config);
  return config;
}
