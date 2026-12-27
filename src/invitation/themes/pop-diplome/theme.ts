import { svgPattern, type ThemeDefinition } from "../../engine/theme";
import { CARTES } from "../cartes";

/**
 * Pop diplôme : photo d'une enveloppe cachetée à l'ouverture (scene.webp).
 * Contrastes mesurés sur la palette (≥ 4,5:1).
 * Mise en page « carte » : décor Canva « reussite » (themes/cartes.ts).
 */
export const popDiplomeTheme: ThemeDefinition = {
  slug: "pop-diplome",
  opener: "photo",
  layout: "carte",
  art: "pop-diplome",
  carte: CARTES.reussite,
  galleryStyle: "polaroid",
  tone: "party",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#FFF8E7",
      groundDeep: "#FFE8B0",
      accent: "#B0124F",
      soft: "#4A2A3A",
      bright: "#2B1250",
      paper: "#FFFFFF",
      ink: "#2B1250",
      action: "#C2185B",
      onAction: "#FFFFFF",
      dark: "#2B1250",
      darkDeep: "#1B0B36",
      onDark: "#FFF4D6",
      gold: "#FFB300",
      goldSoft: "#FFD54F",
    },
  },
  confetti: ["#C2185B", "#FFB300", "#00A3A3", "#7C4DFF", "#FFFFFF"],
  // Confettis et étoiles.
  pattern: svgPattern(
    `<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'><g><circle cx='12' cy='18' r='3' fill='#C2185B'/><circle cx='70' cy='12' r='2.5' fill='#00A3A3'/><rect x='40' y='40' width='6' height='6' rx='1' fill='#FFB300' transform='rotate(25 43 43)'/><path d='M82 62l2 5 5 .5-4 3.5 1.2 5-4.2-2.8-4.2 2.8 1.2-5-4-3.5 5-.5z' fill='#7C4DFF'/><circle cx='20' cy='80' r='2.5' fill='#FFB300'/></g></svg>`,
  ),
};
