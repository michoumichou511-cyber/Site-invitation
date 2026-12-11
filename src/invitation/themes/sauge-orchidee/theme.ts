import type { ThemeDefinition } from "../../engine/theme";

/**
 * Sauge et orchidées : table de scrapbook (voir layouts/Scrapbook.tsx) et ouverture en lettre.
 * Décors générés avec Canva dans public/themes/sauge-orchidee/. Contrastes mesurés sur la palette (≥ 4,5:1).
 */
export const saugeOrchideeTheme: ThemeDefinition = {
  slug: "sauge-orchidee",
  opener: "letter",
  layout: "scrapbook",
  art: "sauge-orchidee",
  tone: "love",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#F2F4EA",
      groundDeep: "#E3E8D5",
      accent: "#50633F",
      soft: "#465538",
      bright: "#26331E",
      paper: "#FBFCF6",
      ink: "#1F2A19",
      action: "#3F5232",
      onAction: "#FFFFFF",
      dark: "#3D4F33",
      darkDeep: "#222D1C",
      envelope: "#5E7350",
      flap: "#6B8159",
      lace: "#F3F0E2",
      onDark: "#F6F8EE",
      gold: "#D9D3A8",
      goldSoft: "#E3E0BF",
    },
  },
  confetti: ["#D9D3A8", "#FBFCF6", "#50633F", "#B9C7A0"],
  pattern: 'url("/themes/sauge-orchidee/soie-claire.webp")',
};
