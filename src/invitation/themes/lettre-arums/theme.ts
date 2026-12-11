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
    },
  },
  confetti: ["#D8BC94", "#FFFBF4", "#7E5737", "#8FA06A"],
  pattern: 'url("/themes/lettre-arums/soie-ivoire.webp")',
};
