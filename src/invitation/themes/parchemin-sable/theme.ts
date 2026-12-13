import type { ThemeDefinition } from "../../engine/theme";

/**
 * Parchemin du désert : photo du modèle (public/themes/parchemin-sable/scene.webp) animée par
 * openers/PhotoScene.tsx. Contrastes du texte ≥ 4,5:1.
 */
export const parcheminSableTheme: ThemeDefinition = {
  slug: "parchemin-sable",
  opener: "photo",
  art: "parchemin-sable",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#4E2C13",
      groundDeep: "#35200C",
      accent: "#F0C476",
      soft: "#F2DFC2",
      bright: "#FFF5E2",
      paper: "#F7E9CC",
      ink: "#33190A",
      action: "#7C4418",
      onAction: "#FFFFFF",
    },
  },
  confetti: ["#F0C476", "#F2DFC2", "#7C4418", "#F7E9CC"],
  pattern: "none",
};
