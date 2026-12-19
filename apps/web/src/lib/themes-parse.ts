/** Configuration des thèmes, partagée entre le site et le panneau admin. */

export type ThemeMode = "light" | "dark" | "amoled" | "ios-glass";

export interface ThemeColors {
  background: string;
  surface: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
}

export interface ThemeDefinition {
  id: string;
  name: string;
  mode: ThemeMode;
  colors: ThemeColors;
}

export interface ThemeConfig {
  themes: ThemeDefinition[];
}

const HEX_COLOR = /^#[\da-f]{6}$/i;
const THEME_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const COLOR_KEYS: (keyof ThemeColors)[] = ["background", "surface", "border", "text", "muted", "accent"];

export function readThemeConfig(raw: unknown): ThemeConfig {
  if (!raw || typeof raw !== "object" || !Array.isArray((raw as { themes?: unknown }).themes)) {
    throw new Error("La configuration doit contenir une liste de thèmes.");
  }
  const rawThemes = (raw as { themes: unknown[] }).themes;
  if (rawThemes.length === 0 || rawThemes.length > 20) {
    throw new Error("La configuration doit contenir de 1 à 20 thèmes.");
  }

  const ids = new Set<string>();
  const themes = rawThemes.map((rawTheme, index): ThemeDefinition => {
    if (!rawTheme || typeof rawTheme !== "object") {
      throw new Error(`Le thème ${index + 1} est invalide.`);
    }
    const theme = rawTheme as Record<string, unknown>;
    const id = typeof theme.id === "string" ? theme.id.trim() : "";
    const name = typeof theme.name === "string" ? theme.name.trim() : "";
    if (!THEME_ID.test(id)) throw new Error(`L’identifiant du thème ${index + 1} est invalide.`);
    if (ids.has(id)) throw new Error(`L’identifiant « ${id} » est utilisé plus d’une fois.`);
    ids.add(id);
    if (!name || name.length > 32) throw new Error(`Le nom du thème « ${id} » doit contenir de 1 à 32 caractères.`);
    if (theme.mode !== "light" && theme.mode !== "dark" && theme.mode !== "amoled" && theme.mode !== "ios-glass") {
      throw new Error(`Le mode du thème « ${name} » est invalide.`);
    }
    if (!theme.colors || typeof theme.colors !== "object") {
      throw new Error(`Les couleurs du thème « ${name} » sont manquantes.`);
    }
    const rawColors = theme.colors as Record<string, unknown>;
    const colors = {} as ThemeColors;
    for (const key of COLOR_KEYS) {
      const value = typeof rawColors[key] === "string" ? rawColors[key].trim() : "";
      if (!HEX_COLOR.test(value)) throw new Error(`La couleur « ${key} » du thème « ${name} » doit être au format #RRGGBB.`);
      colors[key] = value.toLowerCase();
    }
    return { id, name, mode: theme.mode, colors };
  });

  return { themes };
}
