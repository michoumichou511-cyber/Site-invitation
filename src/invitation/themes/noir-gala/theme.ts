import type { ThemeDefinition } from "../../engine/theme";

/**
 * Noir gala : velours noir, marbre à veines d'or, cadre art déco doré et calas blancs.
 * Table de scrapbook (layouts/Scrapbook.tsx) et ouverture en lettre ; décors générés avec Canva
 * dans public/themes/noir-gala/. Contrastes mesurés sur la palette (≥ 4,5:1).
 */
export const noirGalaTheme: ThemeDefinition = {
  slug: "noir-gala",
  opener: "letter",
  layout: "scrapbook",
  art: "noir-gala",
  tone: "party",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#F6F3EE",
      groundDeep: "#E8E2D6",
      accent: "#7A5A20",
      soft: "#4A4538",
      bright: "#111111",
      paper: "#FFFFFF",
      ink: "#151515",
      action: "#1C1C1C",
      onAction: "#FFFFFF",
      dark: "#141414",
      darkDeep: "#080808",
      envelope: "#1B1B1B",
      flap: "#262626",
      lace: "#F1E6C8",
      onEnvelope: "#F1E6C8",
      onDark: "#F5ECD0",
      gold: "#D4AF5A",
      goldSoft: "#E6CF8E",
    },
  },
  confetti: ["#D4AF5A", "#1C1C1C", "#F1E6C8", "#E6CF8E"],
  pattern: 'url("/themes/noir-gala/soie-claire.webp")',
};
