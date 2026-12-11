import type { ThemeDefinition } from "../../engine/theme";

/**
 * Tulipes beurre : table de scrapbook (voir layouts/Scrapbook.tsx) et ouverture en lettre.
 * Décors générés avec Canva dans public/themes/tulipes-beurre/. Contrastes mesurés sur la palette (≥ 4,5:1).
 */
export const tulipesBeurreTheme: ThemeDefinition = {
  slug: "tulipes-beurre",
  opener: "letter",
  layout: "scrapbook",
  art: "tulipes-beurre",
  tone: "love",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#FBF5DF",
      groundDeep: "#F1E8C4",
      accent: "#7A6215",
      soft: "#5C4E1A",
      bright: "#3D3410",
      paper: "#FFFDF3",
      ink: "#2F2A0E",
      action: "#5A4A10",
      onAction: "#FFFFFF",
      dark: "#4B4318",
      darkDeep: "#2E2910",
      envelope: "#E9D27A",
      flap: "#F0DC86",
      lace: "#FFFDF3",
      onEnvelope: "#3D3410",
      onDark: "#FFF9E0",
      gold: "#E6D28A",
      goldSoft: "#F1E3A8",
    },
  },
  confetti: ["#E9D27A", "#FFFDF3", "#7A6215", "#9DB36A"],
  pattern: 'url("/themes/tulipes-beurre/soie-claire.webp")',
};
