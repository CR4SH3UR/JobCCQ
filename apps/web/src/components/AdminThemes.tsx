"use client";

import { useEffect, useRef, useState } from "react";
import {
  getThemeConfig,
  readThemeConfig,
  setThemeConfig,
  themesRawUrl,
  type ThemeColors,
  type ThemeConfig,
  type ThemeDefinition,
  type ThemeMode,
} from "@/lib/themes";

const TOKEN_KEY = "admin:ghtoken";
const FILE_PATH = "apps/web/src/data/themes.json";
const BUILTIN_IDS = new Set(["light", "dark", "amoled", "ios-glass"]);
const GH_HEADERS = (token: string) => ({
  Authorization: `Bearer ${token}`,
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
});
const FIELD =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100";

function ghRepo(): { owner: string; repo: string } {
  try {
    const host = location.hostname.split(".")[0];
    const segment = location.pathname.split("/").filter(Boolean)[0];
    if (location.hostname.endsWith("github.io") && host && segment) return { owner: host, repo: segment };
  } catch {
    /* SSR */
  }
  return { owner: "CR4SH3UR", repo: "JobCCQ" };
}

function readToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? "";
  } catch {
    return "";
  }
}

function decodeContent(content: string): string {
  return decodeURIComponent(escape(atob(content.replace(/\s/g, ""))));
}

function encodeContent(content: string): string {
  return btoa(unescape(encodeURIComponent(content)));
}

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function AdminThemes() {
  const [config, setConfig] = useState<ThemeConfig>(() => getThemeConfig());
  const [selectedId, setSelectedId] = useState(config.themes[0]?.id ?? "light");
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<{ kind: "idle" | "saving" | "success" | "error"; message?: string }>({
    kind: "idle",
  });
  const dirtyRef = useRef(false);
  const selected = config.themes.find((theme) => theme.id === selectedId) ?? config.themes[0];

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const token = readToken();
        const { owner, repo } = ghRepo();
        let next: ThemeConfig | undefined;
        if (token) {
          const response = await fetch(
            `https://api.github.com/repos/${owner}/${repo}/contents/${FILE_PATH}?ref=main`,
            { headers: GH_HEADERS(token), cache: "no-store" },
          );
          if (response.ok) {
            const file = (await response.json()) as { content?: string };
            if (file.content) next = readThemeConfig(JSON.parse(decodeContent(file.content)));
          }
        }
        if (!next) {
          const response = await fetch(themesRawUrl(), { cache: "no-store" });
          if (!response.ok) throw new Error(`Impossible de charger les thèmes publiés (HTTP ${response.status}).`);
          next = readThemeConfig(await response.json());
        }
        if (!active || dirtyRef.current) return;
        setConfig(next);
        setSelectedId(next.themes[0]?.id ?? "light");
        setThemeConfig(next);
        setLoaded(true);
      } catch (error) {
        if (!active) return;
        setStatus({
          kind: "error",
          message: error instanceof Error ? error.message : "Le chargement des thèmes a échoué.",
        });
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const editTheme = (patch: Partial<ThemeDefinition>) => {
    if (!selected) return;
    dirtyRef.current = true;
    setConfig((current) => ({
      themes: current.themes.map((theme) => (theme.id === selected.id ? { ...theme, ...patch } : theme)),
    }));
    setStatus({ kind: "idle" });
  };

  const editColor = (key: keyof ThemeColors, value: string) => {
    if (!selected) return;
    editTheme({ colors: { ...selected.colors, [key]: value } });
  };

  const addTheme = () => {
    const stem = slugify(`theme-${config.themes.length + 1}`) || "nouveau-theme";
    let id = stem;
    let suffix = 2;
    while (config.themes.some((theme) => theme.id === id)) id = `${stem}-${suffix++}`;
    const base = config.themes.find((theme) => theme.id === "dark") ?? config.themes[0];
    if (!base) return;
    const theme: ThemeDefinition = {
      id,
      name: "Nouveau thème",
      mode: "dark",
      colors: { ...base.colors },
    };
    dirtyRef.current = true;
    setConfig((current) => ({ themes: [...current.themes, theme] }));
    setSelectedId(id);
    setStatus({ kind: "idle" });
  };

  const removeTheme = (theme: ThemeDefinition) => {
    if (BUILTIN_IDS.has(theme.id)) return;
    dirtyRef.current = true;
    setConfig((current) => ({ themes: current.themes.filter((item) => item.id !== theme.id) }));
    setSelectedId(config.themes.find((item) => item.id === "light")?.id ?? config.themes[0]?.id ?? "");
    setStatus({ kind: "idle" });
  };

  const publish = async () => {
    const token = readToken();
    if (!token) {
      setStatus({
        kind: "error",
        message: "Connecte d’abord GitHub dans le panneau Sources / employeurs pour publier la configuration.",
      });
      return;
    }

    setStatus({ kind: "saving" });
    try {
      const clean = readThemeConfig(config);
      const { owner, repo } = ghRepo();
      const endpoint = `https://api.github.com/repos/${owner}/${repo}/contents/${FILE_PATH}`;
      const existing = await fetch(`${endpoint}?ref=main`, { headers: GH_HEADERS(token), cache: "no-store" });
      if (!existing.ok) throw new Error(`Lecture GitHub impossible (HTTP ${existing.status}).`);
      const file = (await existing.json()) as { sha?: string };
      if (!file.sha) throw new Error("GitHub n’a pas retourné le SHA du fichier.");

      const response = await fetch(endpoint, {
        method: "PUT",
        headers: GH_HEADERS(token),
        body: JSON.stringify({
          message: "Admin : mise à jour des thèmes",
          content: encodeContent(`${JSON.stringify(clean, null, 2)}\n`),
          branch: "main",
          sha: file.sha,
        }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { message?: string };
        throw new Error(body.message ?? `Publication GitHub impossible (HTTP ${response.status}).`);
      }

      setConfig(clean);
      dirtyRef.current = false;
      setLoaded(true);
      setThemeConfig(clean);
      setStatus({ kind: "success", message: "Thèmes publiés. Ils seront disponibles pour tous les visiteurs." });
    } catch (error) {
      setStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "La publication des thèmes a échoué.",
      });
    }
  };

  const colorLabels: { key: keyof ThemeColors; label: string }[] = [
    { key: "background", label: "Arrière-plan" },
    { key: "surface", label: "Cartes et surfaces" },
    { key: "border", label: "Bordures" },
    { key: "text", label: "Texte principal" },
    { key: "muted", label: "Texte secondaire" },
    { key: "accent", label: "Accent et boutons" },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 pb-10">
      <section className="card p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight">🎨 Thèmes du site</h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Modifie les palettes ou ajoute des thèmes. La publication met à jour le sélecteur pour tous les visiteurs.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              La publication utilise le jeton GitHub configuré dans « Sources / employeurs » et écrit la configuration sur la branche principale.
            </p>
          </div>
          <button
            type="button"
            onClick={addTheme}
            disabled={config.themes.length >= 20}
            className="rounded-lg border border-brand-300 px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 dark:border-brand-500 dark:text-brand-300"
          >
            + Ajouter un thème
          </button>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(12rem,0.7fr)_minmax(0,1.3fr)]">
          <div>
            <h3 className="mb-2 text-sm font-semibold">Thèmes ({config.themes.length}/20)</h3>
            <ul className="space-y-2">
              {config.themes.map((theme) => (
                <li key={theme.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(theme.id)}
                    aria-pressed={selectedId === theme.id}
                    className={`flex w-full items-center gap-3 rounded-lg border p-2 text-left ${
                      selectedId === theme.id
                        ? "border-brand-400 bg-brand-50 dark:bg-brand-500/15"
                        : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span
                      className="h-8 w-8 shrink-0 rounded-full border"
                      style={{ background: theme.colors.background, borderColor: theme.colors.border }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{theme.name}</span>
                      <span className="block text-xs text-slate-500">{theme.mode} · {theme.id}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {selected ? (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nom affiché">
                  <input className={FIELD} value={selected.name} maxLength={32} onChange={(event) => editTheme({ name: event.target.value })} />
                </Field>
                <Field label="Style de base">
                  <select className={FIELD} value={selected.mode} onChange={(event) => editTheme({ mode: event.target.value as ThemeMode })}>
                    <option value="light">Clair</option>
                    <option value="dark">Sombre</option>
                    <option value="amoled">AMOLED (noir pur)</option>
                    <option value="ios-glass">iOS Glass (verre dépoli)</option>
                  </select>
                </Field>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {colorLabels.map(({ key, label }) => (
                  <label key={key} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                    <span className="text-sm font-medium">{label}</span>
                    <span className="flex items-center gap-2">
                      <input
                        type="color"
                        value={selected.colors[key]}
                        onChange={(event) => editColor(key, event.target.value)}
                        aria-label={label}
                        className="h-9 w-12 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <code className="text-xs uppercase text-slate-500">{selected.colors[key]}</code>
                    </span>
                  </label>
                ))}
              </div>

              <div className="overflow-hidden rounded-xl border" style={{ background: selected.colors.background, borderColor: selected.colors.border, color: selected.colors.text }}>
                <div className="p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: selected.colors.muted }}>Aperçu du thème</p>
                  <p className="mt-2 text-lg font-bold">JobCCQc — offres en construction</p>
                  <p className="mt-1 text-sm" style={{ color: selected.colors.muted }}>Un aperçu des couleurs choisies.</p>
                  <span className="mt-3 inline-block rounded-lg px-3 py-1.5 text-sm font-semibold text-white" style={{ background: selected.colors.accent }}>Bouton d’action</span>
                </div>
                <div
                  className="border-t p-3"
                  style={{
                    background:
                      selected.mode === "ios-glass"
                        ? `color-mix(in srgb, ${selected.colors.surface} 76%, transparent)`
                        : selected.colors.surface,
                    borderColor: selected.colors.border,
                    backdropFilter: selected.mode === "ios-glass" ? "blur(16px) saturate(1.5)" : undefined,
                  }}
                >
                  Surface de carte
                </div>
              </div>

              {!BUILTIN_IDS.has(selected.id) ? (
                <button
                  type="button"
                  onClick={() => removeTheme(selected)}
                  className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50 dark:border-red-500/50 dark:text-red-300"
                >
                  Supprimer ce thème
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-4 dark:border-slate-700">
          <button
            type="button"
            onClick={() => void publish()}
            disabled={status.kind === "saving"}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {status.kind === "saving" ? "Publication…" : "Publier les thèmes"}
          </button>
          {status.message ? (
            <span className={`text-sm ${status.kind === "error" ? "text-red-700 dark:text-red-400" : "text-green-700 dark:text-green-400"}`} role="status">
              {status.message}
            </span>
          ) : null}
          {!loaded && status.kind === "idle" ? <span className="text-xs text-slate-500">Chargement de la configuration publiée…</span> : null}
        </div>
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">{label}</span>
      {children}
    </label>
  );
}
