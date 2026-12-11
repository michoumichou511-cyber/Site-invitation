import type { ThemeDefinition } from "../../engine/theme";

/**
 * Pivoines poudrées : table de scrapbook (voir layouts/Scrapbook.tsx) et ouverture en lettre.
 * Décors générés avec Canva dans public/themes/rose-pivoines/. Contrastes mesurés sur la palette (≥ 4,5:1).
 */
export const rosePivoinesTheme: ThemeDefinition = {
  slug: "rose-pivoines",
  opener: "letter",
  layout: "scrapbook",
  art: "rose-pivoines",
  tone: "party",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#FBEEF0",
      groundDeep: "#F3D9DE",
      accent: "#93415A",
      soft: "#6E3A49",
      bright: "#4A1D2D",
      paper: "#FFF8F9",
      ink: "#3A1622",
      action: "#7B2D47",
      onAction: "#FFFFFF",
      dark: "#5E2437",
      darkDeep: "#3A1422",
      envelope: "#7B2D47",
      flap: "#8B3A56",
      lace: "#FBE3E8",
      onDark: "#FFF3F5",
      gold: "#E8BFC8",
      goldSoft: "#F3D3DA",
    },
  },
  confetti: ["#E8BFC8", "#FFF8F9", "#93415A", "#F3D3DA"],
  pattern: 'url("/themes/rose-pivoines/soie-claire.webp")',
};
