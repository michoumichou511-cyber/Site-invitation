import type { ThemeDefinition } from "../../engine/theme";

/**
 * Henné safran : portes de la Casbah qui s'ouvrent sur un livre de henné (ouverture « doors »,
 * mise en page « book »). Décors générés avec Canva dans public/themes/henne-safran/.
 * Contrastes mesurés sur la palette (≥ 4,5:1).
 */
export const henneSafranTheme: ThemeDefinition = {
  slug: "henne-safran",
  opener: "doors",
  layout: "book",
  art: "henne-safran",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#FBF1E1",
      groundDeep: "#F3DFBF",
      accent: "#8A3B12",
      soft: "#5B3A24",
      bright: "#5A1E0A",
      paper: "#FFFAF0",
      ink: "#3A1B0C",
      action: "#9A3E10",
      onAction: "#FFFFFF",
      dark: "#7A2E12",
      darkDeep: "#4F1B09",
      onDark: "#FCEBD0",
      gold: "#E3A93B",
      goldSoft: "#F0C878",
    },
  },
  confetti: ["#E3A93B", "#9A3E10", "#F0C878", "#FFFAF0"],
  pattern: 'url("/themes/henne-safran/soie-claire.webp")',
};
