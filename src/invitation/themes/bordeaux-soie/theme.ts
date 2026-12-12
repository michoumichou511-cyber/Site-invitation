import type { ThemeDefinition } from "../../engine/theme";

/**
 * Bordeaux soie : satin bordeaux, roses sombres et cadre baroque doré, photographiques.
 * Table de scrapbook (layouts/Scrapbook.tsx) et ouverture en lettre ; décors générés avec Canva
 * dans public/themes/bordeaux-soie/. Contrastes mesurés sur la palette (≥ 4,5:1).
 */
export const bordeauxSoieTheme: ThemeDefinition = {
  slug: "bordeaux-soie",
  opener: "letter",
  layout: "scrapbook",
  art: "bordeaux-soie",
  tone: "love",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#F8F1EA",
      groundDeep: "#EBDCCF",
      accent: "#7A1F34",
      soft: "#4A2630",
      bright: "#3A0F1C",
      paper: "#FFFFFF",
      ink: "#2A0A12",
      action: "#7A1F34",
      onAction: "#FFFFFF",
      dark: "#5A1226",
      darkDeep: "#330A15",
      envelope: "#6B1A2E",
      flap: "#7A2338",
      lace: "#F3E3D2",
      onEnvelope: "#F6E7D2",
      onDark: "#F8ECD8",
      gold: "#D4AF5A",
      goldSoft: "#E6CF8E",
    },
  },
  confetti: ["#D4AF5A", "#7A1F34", "#F3E3D2", "#E6CF8E"],
  pattern: 'url("/themes/bordeaux-soie/soie-claire.webp")',
};
