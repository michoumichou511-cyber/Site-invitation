import type { ThemeDefinition } from "../../engine/theme";

/**
 * Nuit et lanternes : ouverture « lantern » (sections à la suite, habillage nocturne).
 * Décors générés avec Canva dans public/themes/nuit-lanternes/. Contrastes mesurés sur la palette (≥ 4,5:1).
 */
export const nuitLanternesTheme: ThemeDefinition = {
  slug: "nuit-lanternes",
  opener: "lantern",
  art: "nuit-lanternes",
  fullBg: true,
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#0E1A33",
      groundDeep: "#081022",
      accent: "#E7C16B",
      soft: "#D5DCEB",
      bright: "#FFF6DC",
      paper: "#FBF6E9",
      ink: "#1E2433",
      action: "#8A5F12",
      onAction: "#FFFFFF",
      dark: "#081022",
      darkDeep: "#050A18",
      onDark: "#FFF6DC",
      gold: "#E7C16B",
      goldSoft: "#F3D894",
    },
  },
  confetti: ["#E7C16B", "#FFF6DC", "#D98E2B", "#9FB5E8"],
  pattern: 'url("/themes/nuit-lanternes/soie-claire.webp")',
};
