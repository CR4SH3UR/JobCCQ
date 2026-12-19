import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { SentryBoot } from "@/components/SentryBoot";
import { siteUrl } from "@/lib/site";

// Analytics léger et respectueux de la vie privée (Plausible), activé seulement
// si NEXT_PUBLIC_PLAUSIBLE_DOMAIN est défini au build. Aucun cookie, aucune
// donnée personnelle → pas de bannière de consentement requise. `SRC` permet de
// pointer vers une instance auto-hébergée si besoin.
const PLAUSIBLE_DOMAIN = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
const PLAUSIBLE_SRC = process.env.NEXT_PUBLIC_PLAUSIBLE_SRC ?? "https://plausible.io/js/script.js";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl("/")),
  title: {
    default: "JobCCQc — Qui recrute au Québec ?",
    template: "%s",
  },
  description:
    "Agrégateur d'offres d'emploi du Québec et du Canada. Découvrez quelles entreprises recrutent, pour quels postes, et filtrez par région, domaine, salaire et plus.",
  appleWebApp: {
    capable: true,
    title: "JobCCQc",
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
  alternates: {
    types: {
      "application/rss+xml": siteUrl("/emplois.rss"),
    },
  },
};

/** Viewport mobile : safe-areas (encoche) + thème barre d'état. */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [{ color: "#ffffff" }],
};

// Applique le thème avant le premier rendu (évite le flash clair→sombre).
const THEME_SCRIPT = `!function(){try{var r=document.documentElement,s=localStorage.getItem("theme"),c=JSON.parse(localStorage.getItem("jobccq:themes-cache")||"null"),t=c&&Array.isArray(c.themes)?c.themes.find(function(x){return x.id===s}):null;if(!t&&s==="amoled")t={id:"amoled",mode:"amoled",colors:{background:"#000000",surface:"#000000",border:"#1c1c1c",text:"#f6f8fb",muted:"#9aa7bb",accent:"#3563f6"}};if(!t&&s==="dark")t={id:"dark",mode:"dark",colors:{background:"#0b1120",surface:"#131c2e",border:"#263449",text:"#f6f8fb",muted:"#9aa7bb",accent:"#3563f6"}};if(t){r.dataset.themeId=t.id;r.dataset.theme=t.mode==="light"?"light":"dark";if(t.mode==="amoled")r.dataset.themeMode="amoled";else delete r.dataset.themeMode;var p=t.colors||{};r.style.setProperty("--color-slate-50",p.background);r.style.setProperty("--color-slate-100",p.surface);r.style.setProperty("--color-slate-200",p.border);r.style.setProperty("--color-slate-300",p.border);r.style.setProperty("--color-slate-400",p.muted);r.style.setProperty("--color-slate-500",p.muted);r.style.setProperty("--color-slate-600",p.muted);r.style.setProperty("--color-slate-700",p.text);r.style.setProperty("--color-slate-800",p.text);r.style.setProperty("--color-slate-900",p.text);r.style.setProperty("--color-brand-500",p.accent);r.style.setProperty("--color-brand-600",p.accent);r.style.setProperty("--color-brand-700",p.accent);r.style.setProperty("--surface",p.surface);var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",t.mode==="amoled"?"#000000":p.background)}else{var e=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";r.dataset.theme=e}var l=localStorage.getItem("jobccq:lang");if(l==="en")r.lang="en-CA"}catch(t){}}()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr-CA" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {PLAUSIBLE_DOMAIN && <script defer data-domain={PLAUSIBLE_DOMAIN} src={PLAUSIBLE_SRC} />}
      </head>
      <body className="min-h-screen flex flex-col">
        <SentryBoot />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
