import type { ThemeDefinition } from "../../engine/theme";
import { CARTES } from "../cartes";

/**
 * Émeraude arche : velours émeraude, arche islamique dorée, jasmin et sceau khatam.
 * Pochette de velours brodée d'or, cachetée (PhotoScene, `layers`), puis un décor par écran
 * (layouts/Carte.tsx, `velours` de themes/cartes.ts). Contrastes mesurés (≥ 4,5:1).
 */
export const emeraudeArcheTheme: ThemeDefinition = {
  slug: "emeraude-arche",
  opener: "photo",
  layout: "carte",
  carte: CARTES.velours,
  art: "emeraude-arche",
  tone: "love",
  defaultPalette: "classique",
  palettes: {
    classique: {
      ground: "#F4F0E4",
      groundDeep: "#E6DFC9",
      accent: "#0F5A45",
      soft: "#34473F",
      bright: "#0B3B2D",
      paper: "#FFFFFF",
      ink: "#0F2A22",
      action: "#0F5A45",
      onAction: "#FFFFFF",
      dark: "#0B3B2D",
      darkDeep: "#062418",
      envelope: "#0F4A39",
      flap: "#155A46",
      lace: "#F1E6C8",
      onEnvelope: "#F5E9C9",
      onDark: "#F5ECD0",
      gold: "#D4AF5A",
      goldSoft: "#E6CF8E",
    },
  },
  confetti: ["#D4AF5A", "#0F5A45", "#F1E6C8", "#E6CF8E"],
  pattern: 'url("/themes/emeraude-arche/soie-claire.webp")',
};
