import type { ThemeDefinition } from "../../engine/theme";

/**
 * Lettre aux arums : soie ivoire, papeterie chocolat, dentelle et bouquet d'arums.
 * Décors dans public/themes/lettre-arums/ (images générées avec Canva).
 * Contrastes vérifiés sur l'ivoire (≥ 4,5:1).
 */
export const lettreArumsTheme: ThemeDefinition = {
  slug: "lettre-arums",
  opener: "letter",
  layout: "scrapbook",
  art: "lettre-arums",
  defaultPalette: "chocolat",
  palettes: {
    chocolat: {
      ground: "#F3ECE2",
      groundDeep: "#E7DCCD",
      accent: "#7E5737",
      soft: "#5A4334",
      bright: "#3A2418",
      paper: "#FFFBF4",
      ink: "#2E1B10",
      action: "#4A2D1D",
      onAction: "#FFFFFF",
      dark: "#3F2618",
      darkDeep: "#2B1A10",
      envelope: "#4A2D1D",
      flap: "#563521",
      lace: "#EFE3D0",
      onDark: "#F7EFE4",
      gold: "#D8BC94",
      goldSoft: "#E3C9A1",
    },
  },
  confetti: ["#D8BC94", "#FFFBF4", "#7E5737", "#8FA06A"],
  pattern: 'url("/themes/lettre-arums/soie-claire.webp")',
};
