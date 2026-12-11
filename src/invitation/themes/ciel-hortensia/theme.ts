import type { ThemeDefinition } from "../../engine/theme";

/**
 * Hortensias du ciel : table de scrapbook (voir layouts/Scrapbook.tsx) et ouverture en lettre.
 * Décors générés avec Canva dans public/themes/ciel-hortensia/. Contrastes mesurés sur la palette (≥ 4,5:1).
 */
export const cielHortensiaTheme: ThemeDefinition = {
  slug: "ciel-hortensia",
  opener: "letter",
  layout: "scrapbook",
  art: "ciel-hortensia",
  tone: "party",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#EAF2FA",
      groundDeep: "#D6E5F4",
      accent: "#3E6590",
      soft: "#3B536E",
      bright: "#1C2F46",
      paper: "#F8FBFF",
      ink: "#172538",
      action: "#2F5580",
      onAction: "#FFFFFF",
      dark: "#2B4366",
      darkDeep: "#182A44",
      envelope: "#4A6D98",
      flap: "#587BA6",
      lace: "#EAF2FA",
      onDark: "#F2F7FD",
      gold: "#B9CBE3",
      goldSoft: "#D2E0F0",
    },
  },
  confetti: ["#B9CBE3", "#F8FBFF", "#3E6590", "#D2E0F0"],
  pattern: 'url("/themes/ciel-hortensia/soie-claire.webp")',
};
