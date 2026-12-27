import type { ThemeDefinition } from "../../engine/theme";
import { CARTES } from "../cartes";

/**
 * Costume brodé (circoncision) : enveloppe en papier vue de près, sceau de cire et pompon de soie ;
 * le rabat se lève (openers/PhotoScene.tsx). Puis la carte « circoncision » (themes/cartes.ts) :
 * gilet de velours, chéchia, babouches et bougies. Décors Canva, contrastes ≥ 4,5:1.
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
      ground: "#EDE6D8",
      groundDeep: "#F7EBD3",
      accent: "#6B4C10",
      soft: "#6B1224",
      bright: "#6B1224",
      paper: "#FFFDF9",
      ink: "#2A0A12",
      action: "#6B1224",
      onAction: "#FFFFFF",
    },
  },
  confetti: ["#C9A24A", "#FFFFFF", "#6B1224", "#F1E3C4"],
  pattern: "none",
};
