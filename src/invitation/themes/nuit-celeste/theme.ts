import type { ThemeDefinition } from "../../engine/theme";

/**
 * Nuit céleste : velours bleu nuit étoilé, croissant doré et fenêtre en arche.
 * Table de scrapbook (layouts/Scrapbook.tsx) et ouverture en lettre ; décors générés avec Canva
 * dans public/themes/nuit-celeste/. Contrastes mesurés sur la palette (≥ 4,5:1).
 */
export const nuitCelesteTheme: ThemeDefinition = {
  slug: "nuit-celeste",
  opener: "letter",
  layout: "scrapbook",
  art: "nuit-celeste",
  tone: "love",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#F4F1E8",
      groundDeep: "#E4DFCF",
      accent: "#1E3A6B",
      soft: "#3A4660",
      bright: "#0E1E40",
      paper: "#FFFFFF",
      ink: "#0E1E40",
      action: "#1E3A6B",
      onAction: "#FFFFFF",
      dark: "#0E1E40",
      darkDeep: "#060F26",
      envelope: "#14284F",
      flap: "#1C3563",
      lace: "#EFE7CF",
      onEnvelope: "#F2E7C4",
      onDark: "#F3EBD2",
      gold: "#D9B65A",
      goldSoft: "#E8D08C",
    },
  },
  confetti: ["#D9B65A", "#1E3A6B", "#EFE7CF", "#E8D08C"],
  pattern: 'url("/themes/nuit-celeste/soie-claire.webp")',
};
