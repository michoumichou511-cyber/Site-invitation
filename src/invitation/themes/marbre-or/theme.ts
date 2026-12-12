import type { ThemeDefinition } from "../../engine/theme";

/**
 * Marbre et or : enveloppe noire, livre art déco en marbre et filets d'or (ouverture
 * « envelope », mise en page « book »). Décors générés avec Canva dans public/themes/marbre-or/.
 * Contrastes mesurés sur la palette (≥ 4,5:1).
 */
export const marbreOrTheme: ThemeDefinition = {
  slug: "marbre-or",
  opener: "envelope",
  layout: "book",
  art: "marbre-or",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#F4F2EE",
      groundDeep: "#E4E0D8",
      accent: "#7A5E1E",
      soft: "#4A453C",
      bright: "#151515",
      paper: "#FFFFFF",
      ink: "#151515",
      action: "#1A1A1A",
      onAction: "#FFFFFF",
      dark: "#111111",
      darkDeep: "#050505",
      onDark: "#F6EFD9",
      gold: "#C9A24A",
      goldSoft: "#E2C98A",
    },
  },
  confetti: ["#C9A24A", "#E2C98A", "#FFFFFF", "#151515"],
  pattern: 'url("/themes/marbre-or/soie-claire.webp")',
};
