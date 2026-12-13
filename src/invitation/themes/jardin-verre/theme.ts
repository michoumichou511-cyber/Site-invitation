import type { ThemeDefinition } from "../../engine/theme";

/**
 * Jardin de verre : photo du modèle (public/themes/jardin-verre/scene.webp) animée par
 * openers/PhotoScene.tsx. Contrastes du texte ≥ 4,5:1.
 */
export const jardinVerreTheme: ThemeDefinition = {
  slug: "jardin-verre",
  opener: "photo",
  art: "jardin-verre",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#E9F0EC",
      groundDeep: "#D8E3DD",
      accent: "#2F5E4C",
      soft: "#33483E",
      bright: "#14352A",
      paper: "#FFFFFF",
      ink: "#16352A",
      action: "#1F4A3C",
      onAction: "#FFFFFF",
    },
  },
  confetti: ["#2F5E4C", "#33483E", "#1F4A3C", "#FFFFFF"],
  pattern: "none",
};
