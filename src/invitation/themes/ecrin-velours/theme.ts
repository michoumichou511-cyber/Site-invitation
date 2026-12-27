import type { ThemeDefinition } from "../../engine/theme";
import { CARTES } from "../cartes";

/**
 * Écrin de velours : photo du modèle (public/themes/ecrin-velours/scene.webp) animée par
 * openers/PhotoScene.tsx. Contrastes du texte ≥ 4,5:1.
 * Mise en page « carte » : décor Canva « fiancailles » (themes/cartes.ts).
 */
export const ecrinVeloursTheme: ThemeDefinition = {
  slug: "ecrin-velours",
  opener: "photo",
  layout: "carte",
  carte: CARTES.fiancailles,
  art: "ecrin-velours",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#3B0A14",
      groundDeep: "#26060D",
      accent: "#E2BE72",
      soft: "#EAD9C4",
      bright: "#FBF3E6",
      paper: "#FBF3E6",
      ink: "#2A0A10",
      action: "#7A1830",
      onAction: "#FFFFFF",
    },
  },
  confetti: ["#E2BE72", "#EAD9C4", "#7A1830", "#FBF3E6"],
  pattern: "none",
};
