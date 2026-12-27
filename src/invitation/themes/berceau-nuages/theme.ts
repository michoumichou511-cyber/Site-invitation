import type { ThemeDefinition } from "../../engine/theme";
import { CARTES } from "../cartes";

/**
 * Mobile du berceau : photo d'une enveloppe cachetée à l'ouverture (scene.webp).
 * Décors générés avec Canva dans public/themes/berceau-nuages/. Contrastes mesurés sur la palette (≥ 4,5:1).
 * Mise en page « carte » : décor Canva « naissance » (themes/cartes.ts).
 */
export const berceauNuagesTheme: ThemeDefinition = {
  slug: "berceau-nuages",
  opener: "photo",
  layout: "carte",
  carte: CARTES.naissance,
  art: "berceau-nuages",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#E8F3FC",
      groundDeep: "#D3E8F8",
      accent: "#2F6393",
      soft: "#3E5670",
      bright: "#1D3550",
      paper: "#FFFFFF",
      ink: "#1B2B3D",
      action: "#2F6393",
      onAction: "#FFFFFF",
      dark: "#2B4F73",
      darkDeep: "#1A3350",
      onDark: "#FFFFFF",
      gold: "#F7D774",
      goldSoft: "#FFE9A8",
    },
  },
  confetti: ["#F7D774", "#FFFFFF", "#9CC7EA", "#F4B6C2"],
  pattern: 'url("/themes/berceau-nuages/soie-claire.webp")',
};
