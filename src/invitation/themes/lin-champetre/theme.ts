import type { ThemeDefinition } from "../../engine/theme";

/**
 * Lin champêtre : lin naturel, papier kraft déchiré, herbes sèches et sceau terracotta.
 * Table de scrapbook (layouts/Scrapbook.tsx) et ouverture en lettre ; décors générés avec Canva
 * dans public/themes/lin-champetre/. Contrastes mesurés sur la palette (≥ 4,5:1).
 */
export const linChampetreTheme: ThemeDefinition = {
  slug: "lin-champetre",
  opener: "letter",
  layout: "scrapbook",
  art: "lin-champetre",
  tone: "party",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#F3EADB",
      groundDeep: "#E5D6BD",
      accent: "#9A4A28",
      soft: "#5A4634",
      bright: "#4A2E1B",
      paper: "#FFFBF3",
      ink: "#3A2615",
      action: "#9A4A28",
      onAction: "#FFFFFF",
      dark: "#5B3A22",
      darkDeep: "#3A2312",
      envelope: "#C9AE86",
      flap: "#BE9F73",
      lace: "#F6EDDC",
      onEnvelope: "#3A2615",
      onDark: "#F6EDDC",
      gold: "#D9A66B",
      goldSoft: "#E8C79A",
    },
  },
  confetti: ["#D9A66B", "#9A4A28", "#F6EDDC", "#C9AE86"],
  pattern: 'url("/themes/lin-champetre/soie-claire.webp")',
};
