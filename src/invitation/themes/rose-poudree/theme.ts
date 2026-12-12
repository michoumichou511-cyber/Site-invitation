import type { ThemeDefinition } from "../../engine/theme";

/**
 * Rose poudrée : satin rose pâle, pivoines et renoncules, cadre blanc en dentelle, sceau rose à perle.
 * Table de scrapbook (layouts/Scrapbook.tsx) et ouverture en lettre ; décors générés avec Canva
 * dans public/themes/rose-poudree/. Contrastes mesurés sur la palette (≥ 4,5:1).
 */
export const rosePoudreeTheme: ThemeDefinition = {
  slug: "rose-poudree",
  opener: "letter",
  layout: "scrapbook",
  art: "rose-poudree",
  tone: "love",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#FBF1EF",
      groundDeep: "#F2DDD9",
      accent: "#A44B63",
      soft: "#6B4550",
      bright: "#4A1F2E",
      paper: "#FFFFFF",
      ink: "#3A1A24",
      action: "#A44B63",
      onAction: "#FFFFFF",
      dark: "#7A3248",
      darkDeep: "#4A1A2C",
      envelope: "#E7B7B8",
      flap: "#EDC3C3",
      lace: "#FBEDEA",
      onEnvelope: "#5A2A38",
      onDark: "#FBEDEA",
      gold: "#D9B27C",
      goldSoft: "#E8CDA0",
    },
  },
  confetti: ["#D9B27C", "#A44B63", "#FBEDEA", "#E7B7B8"],
  pattern: 'url("/themes/rose-poudree/soie-claire.webp")',
};
