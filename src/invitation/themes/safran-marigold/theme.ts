import type { ThemeDefinition } from "../../engine/theme";

/**
 * Safran marigold : soie safran à paisley, guirlande de soucis, arche moghole dorée et sceau paisley.
 * Table de scrapbook (layouts/Scrapbook.tsx) et ouverture en lettre ; décors générés avec Canva
 * dans public/themes/safran-marigold/. Contrastes mesurés sur la palette (≥ 4,5:1).
 */
export const safranMarigoldTheme: ThemeDefinition = {
  slug: "safran-marigold",
  opener: "letter",
  layout: "scrapbook",
  art: "safran-marigold",
  tone: "party",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#FBF3E4",
      groundDeep: "#F1E1C3",
      accent: "#B4501A",
      soft: "#5C3D2A",
      bright: "#4A1F0E",
      paper: "#FFFBF3",
      ink: "#3A1A0A",
      action: "#B4501A",
      onAction: "#FFFFFF",
      dark: "#7A2A12",
      darkDeep: "#4A1508",
      envelope: "#E08A2E",
      flap: "#E89A45",
      lace: "#FBE9C8",
      onEnvelope: "#3A1A0A",
      onDark: "#FBE9C8",
      gold: "#D9A441",
      goldSoft: "#EBC77A",
    },
  },
  confetti: ["#D9A441", "#B4501A", "#FBE9C8", "#E08A2E"],
  pattern: 'url("/themes/safran-marigold/soie-claire.webp")',
};
