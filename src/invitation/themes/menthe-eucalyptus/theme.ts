import type { ThemeDefinition } from "../../engine/theme";

/**
 * Menthe eucalyptus : papier menthe, eucalyptus et gypsophile, cadre en arche blanchi, sceau sauge.
 * Table de scrapbook (layouts/Scrapbook.tsx) et ouverture en lettre ; décors générés avec Canva
 * dans public/themes/menthe-eucalyptus/. Contrastes mesurés sur la palette (≥ 4,5:1).
 */
export const mentheEucalyptusTheme: ThemeDefinition = {
  slug: "menthe-eucalyptus",
  opener: "letter",
  layout: "scrapbook",
  art: "menthe-eucalyptus",
  tone: "love",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#F3F6F0",
      groundDeep: "#E1EADB",
      accent: "#3F6B52",
      soft: "#3F5348",
      bright: "#1F3A2D",
      paper: "#FFFFFF",
      ink: "#1B2E24",
      action: "#3F6B52",
      onAction: "#FFFFFF",
      dark: "#1F3A2D",
      darkDeep: "#10241A",
      envelope: "#A9BFA7",
      flap: "#B7CBB5",
      lace: "#F3F6F0",
      onEnvelope: "#1F3A2D",
      onDark: "#F1F5EC",
      gold: "#C9A85C",
      goldSoft: "#E0CB8E",
    },
  },
  confetti: ["#C9A85C", "#3F6B52", "#F3F6F0", "#A9BFA7"],
  pattern: 'url("/themes/menthe-eucalyptus/soie-claire.webp")',
};
