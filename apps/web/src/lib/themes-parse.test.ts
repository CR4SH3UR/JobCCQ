import test from "node:test";
import assert from "node:assert/strict";
import { readThemeConfig } from "./themes-parse.js";

const theme = {
  id: "nuit",
  name: "Nuit",
  mode: "dark",
  colors: {
    background: "#000000",
    surface: "#111111",
    border: "#222222",
    text: "#ffffff",
    muted: "#aaaaaa",
    accent: "#3366ff",
  },
};

test("normalise les thèmes valides", () => {
  const config = readThemeConfig({ themes: [theme] });
  const parsed = config.themes[0];
  assert.ok(parsed);
  assert.equal(parsed.id, "nuit");
  assert.equal(parsed.colors.background, "#000000");
  assert.equal(readThemeConfig({ themes: [{ ...theme, mode: "ios-glass" }] }).themes[0]?.mode, "ios-glass");
});

test("refuse les identifiants en double et les couleurs invalides", () => {
  assert.throws(() => readThemeConfig({ themes: [theme, theme] }), /utilisé plus d’une fois/);
  assert.throws(
    () => readThemeConfig({ themes: [{ ...theme, colors: { ...theme.colors, accent: "bleu" } }] }),
    /format #RRGGBB/,
  );
});
