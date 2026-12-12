import type { ThemeDefinition } from "../../engine/theme";

/**
 * Jardin andalou : lettre scellée d'un khatam turquoise, puis défilement continu (pas de table
 * ni de livre). Décors générés avec Canva dans public/themes/jardin-andalou/.
 * Contrastes mesurés sur la palette (≥ 4,5:1).
 */
export const jardinAndalouTheme: ThemeDefinition = {
  slug: "jardin-andalou",
  opener: "letter",
  art: "jardin-andalou",
  tone: "love",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#EEF6F1",
      groundDeep: "#D6E8DE",
      accent: "#0F5E57",
      soft: "#2F4A46",
      bright: "#0A3B38",
      paper: "#FFFFFF",
      ink: "#0F2B29",
      action: "#0E6B63",
      onAction: "#FFFFFF",
      dark: "#0B3F3B",
      darkDeep: "#062826",
      envelope: "#F6F1E4",
      flap: "#EBE4D0",
      lace: "#FFFFFF",
      onEnvelope: "#0F2B29",
      onDark: "#F3F8F4",
      gold: "#D9B65A",
      goldSoft: "#E8D08C",
    },
  },
  confetti: ["#0E6B63", "#D9B65A", "#FFFFFF", "#F2A65A"],
  pattern: 'url("/themes/jardin-andalou/soie-claire.webp")',
};
