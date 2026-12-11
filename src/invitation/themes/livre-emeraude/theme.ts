import type { ThemeDefinition } from "../../engine/theme";

/**
 * Livre d'émeraude : ouverture « book » et mise en page « book » (voir layouts/).
 * Décors générés avec Canva dans public/themes/livre-emeraude/. Contrastes mesurés sur la palette (≥ 4,5:1).
 */
export const livreEmeraudeTheme: ThemeDefinition = {
  slug: "livre-emeraude",
  opener: "book",
  layout: "book",
  art: "livre-emeraude",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#F5EDD8",
      groundDeep: "#EADFC2",
      accent: "#7A5B14",
      soft: "#4A4030",
      bright: "#1F3D2E",
      paper: "#FFFBEF",
      ink: "#1B2B22",
      action: "#1F4A38",
      onAction: "#FFFFFF",
      dark: "#123626",
      darkDeep: "#0B2218",
      onDark: "#F3E6BF",
      gold: "#D4AF5A",
      goldSoft: "#E6CF8E",
    },
  },
  confetti: ["#D4AF5A", "#FFFBEF", "#1F4A38", "#E6CF8E"],
  pattern: 'url("/themes/livre-emeraude/soie-claire.webp")',
};
