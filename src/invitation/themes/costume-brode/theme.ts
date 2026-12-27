import type { ThemeDefinition } from "../../engine/theme";
import { CARTES } from "../cartes";

/**
 * Costume brodé (circoncision) : petit gilet de velours bleu nuit brodé d'or, en plein écran ; son
 * étiquette porte le prénom, les deux pans s'écartent (openers/VestScene.tsx). Puis la carte
 * « circoncision » (themes/cartes.ts), un décor par écran. Sources : design/costume-brode/.
 */
export const costumeBrodeTheme: ThemeDefinition = {
  slug: "costume-brode",
  opener: "photo",
  layout: "carte",
  carte: CARTES.circoncision,
  art: "costume-brode",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#142346",
      groundDeep: "#060C1E",
      accent: "#E6C987",
      soft: "#F1E8D6",
      bright: "#F2D79A",
      paper: "#FFFDF9",
      ink: "#14224A",
      action: "#1B2F66",
      onAction: "#FFFFFF",
    },
  },
  confetti: ["#C9A24A", "#F1E3C4", "#2B4488"],
  pattern: "none",
};
