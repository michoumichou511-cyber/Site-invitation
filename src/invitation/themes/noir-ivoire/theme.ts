import type { ThemeDefinition } from "../../engine/theme";

/**
 * Noir et ivoire : table de scrapbook (voir layouts/Scrapbook.tsx) et ouverture en lettre.
 * Décors générés avec Canva dans public/themes/noir-ivoire/. Contrastes mesurés sur la palette (≥ 4,5:1).
 */
export const noirIvoireTheme: ThemeDefinition = {
  slug: "noir-ivoire",
  opener: "letter",
  layout: "scrapbook",
  art: "noir-ivoire",
  tone: "love",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#F1EFEC",
      groundDeep: "#E2DFDA",
      accent: "#5B5650",
      soft: "#45413C",
      bright: "#1B1A18",
      paper: "#FFFFFF",
      ink: "#141312",
      action: "#1F1E1C",
      onAction: "#FFFFFF",
      dark: "#1B1B1B",
      darkDeep: "#0D0D0D",
      envelope: "#222222",
      flap: "#2B2B2B",
      lace: "#EDE9E2",
      onDark: "#F5F3EF",
      gold: "#CBBFA6",
      goldSoft: "#DCD2BD",
    },
  },
  confetti: ["#CBBFA6", "#FFFFFF", "#5B5650", "#DCD2BD"],
  pattern: 'url("/themes/noir-ivoire/soie-claire.webp")',
};
