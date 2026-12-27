import type { ThemeDefinition } from "../../engine/theme";
import { CARTES } from "../cartes";

/**
 * Univers de fête : photo d'une enveloppe cachetée à l'ouverture (scene.webp).
 * Décors générés avec Canva dans public/themes/univers-fete/. Contrastes mesurés sur la palette (≥ 4,5:1).
 * Mise en page « carte » : décor Canva « anniversaire » (themes/cartes.ts).
 */
export const universFeteTheme: ThemeDefinition = {
  slug: "univers-fete",
  opener: "photo",
  layout: "carte",
  candle: true,
  carte: CARTES.anniversaire,
  art: "univers-fete",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#F7F1FF",
      groundDeep: "#E9DDFB",
      accent: "#6B3FB3",
      soft: "#4A3A66",
      bright: "#2A1B4D",
      paper: "#FFFFFF",
      ink: "#241640",
      action: "#6B3FB3",
      onAction: "#FFFFFF",
      dark: "#2A1B4D",
      darkDeep: "#1A1030",
      onDark: "#FFFFFF",
      gold: "#CDB8F5",
      goldSoft: "#E6D9FF",
    },
  },
  confetti: ["#CDB8F5", "#FFD6C4", "#CDEFE0", "#FFF0B8"],
  pattern: 'url("/themes/univers-fete/soie-claire.webp")',
};
