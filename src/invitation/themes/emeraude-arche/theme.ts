import type { ThemeDefinition } from "../../engine/theme";

/**
 * Émeraude arche : velours émeraude, arche islamique dorée, jasmin et sceau khatam.
 * Table de scrapbook (layouts/Scrapbook.tsx) et ouverture en lettre ; décors générés avec Canva
 * dans public/themes/emeraude-arche/. Contrastes mesurés sur la palette (≥ 4,5:1).
 */
export const emeraudeArcheTheme: ThemeDefinition = {
  slug: "emeraude-arche",
  opener: "letter",
  layout: "scrapbook",
  art: "emeraude-arche",
  tone: "love",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#F4F0E4",
      groundDeep: "#E6DFC9",
      accent: "#0F5A45",
      soft: "#34473F",
      bright: "#0B3B2D",
      paper: "#FFFFFF",
      ink: "#0F2A22",
      action: "#0F5A45",
      onAction: "#FFFFFF",
      dark: "#0B3B2D",
      darkDeep: "#062418",
      envelope: "#0F4A39",
      flap: "#155A46",
      lace: "#F1E6C8",
      onEnvelope: "#F5E9C9",
      onDark: "#F5ECD0",
      gold: "#D4AF5A",
      goldSoft: "#E6CF8E",
    },
  },
  confetti: ["#D4AF5A", "#0F5A45", "#F1E6C8", "#E6CF8E"],
  pattern: 'url("/themes/emeraude-arche/soie-claire.webp")',
};
