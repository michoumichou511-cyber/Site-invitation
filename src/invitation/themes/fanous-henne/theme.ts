import type { ThemeDefinition } from "../../engine/theme";
import { CARTES } from "../cartes";

/**
 * Fanous du henné : photo du modèle (public/themes/fanous-henne/scene.webp) animée par
 * openers/PhotoScene.tsx. Contrastes du texte ≥ 4,5:1.
 * Mise en page « carte » : décor Canva « henne » (themes/cartes.ts).
 */
export const fanousHenneTheme: ThemeDefinition = {
  slug: "fanous-henne",
  opener: "photo",
  layout: "carte",
  carte: CARTES.henne,
  art: "fanous-henne",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#0A1430",
      groundDeep: "#050B1F",
      accent: "#EFC270",
      soft: "#CDD6F2",
      bright: "#F7F1E2",
      paper: "#F4EEDF",
      ink: "#0C1434",
      action: "#1D2F6B",
      onAction: "#FFFFFF",
    },
  },
  confetti: ["#EFC270", "#CDD6F2", "#1D2F6B", "#F4EEDF"],
  pattern: "none",
};
