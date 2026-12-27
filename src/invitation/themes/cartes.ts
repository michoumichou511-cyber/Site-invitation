import type { CarteArt, CarteSheet } from "../engine/theme";

/**
 * Décors « carte » faits dans Canva : public/canva/<nom>/carte.webp (premier écran) et page.webp
 * (pages intérieures), 1080×1920, centre vide. Le texte n'est jamais dans l'image. Marges et
 * bandes mesurées sur chaque image ; `ground` = teinte du papier la moins favorable au contraste.
 *
 * Passer un modèle sur un décor, dans son theme.ts :
 *   layout: "carte",
 *   carte: CARTES.henne,
 *
 * Répartition proposée (premier modèle de chaque ligne : déjà passé) :
 *   mariage      : bordeaux-soie
 *   zellige      : zellige-tlemcen (mariage)
 *   fiancailles  : ecrin-velours
 *   henne        : fanous-henne, puis nuit-lanternes et henne-safran
 *   naissance    : berceau-nuages, puis baie-alger
 *   velours      : emeraude-arche (mariage)
 *   circoncision : costume-brode
 *   anniversaire : univers-fete, puis ciel et rose-pivoines
 *   reussite     : pop-diplome
 */
const LIGHT_ERROR = "#8F1F1C";
const DARK_ERROR = "#FFC9C0";

/** Encres du velours émeraude quand le texte est posé sur le papier ivoire. */
const VELOURS_PAPIER = {
  ground: "#DDD2C2",
  groundDeep: "#F6F0E4",
  accent: "#6B4A12",
  soft: "#12352A",
  bright: "#0B3B2D",
};
const VELOURS = (
  nom: string,
  ratio: number,
  zone: CarteSheet["zone"],
  band: CarteSheet["band"],
): CarteSheet => ({ src: `/themes/emeraude-arche/${nom}.webp`, ratio, zone, band });

/** Encres bleu nuit quand le texte est posé sur l'ivoire. */
const GILET_PAPIER = {
  ground: "#DCCDB4",
  groundDeep: "#F8F1E2",
  accent: "#6B4A12",
  soft: "#1B2A52",
  bright: "#14224A",
};
const GILET = (
  nom: string,
  ratio: number,
  zone: CarteSheet["zone"],
  band: CarteSheet["band"],
  papier = false,
): CarteSheet => ({
  src: `/themes/costume-brode/${nom}.webp`,
  ratio,
  zone,
  band,
  ...(papier ? { colors: GILET_PAPIER, error: LIGHT_ERROR } : {}),
});

export const CARTES = {
  mariage: {
    // Le texte commence sous l'arc ; des roses montent en bas à droite : date et lieu plus étroits.
    cover: {
      src: "/canva/mariage/carte.webp",
      zone: { top: 0.24, side: 0.14, bottom: 0.17 },
      band: [0.37, 0.66],
      footWidth: 0.52,
    },
    page: {
      src: "/canva/mariage/page.webp",
      zone: { top: 0.13, side: 0.12, bottom: 0.375 },
      band: [0.1, 0.58],
    },
    colors: {
      ground: "#DFD6C3",
      groundDeep: "#F5EEE0",
      accent: "#6E500C",
      soft: "#6B1224",
      bright: "#6B1224",
      paper: "#FFFDF9",
      ink: "#2A0A12",
      action: "#6B1224",
      onAction: "#FFFFFF",
    },
    surround: "#24060E",
    error: LIGHT_ERROR,
  },
  // Arc de zellige et jasmin : le texte commence sous les épaules de l'arc.
  zellige: {
    cover: {
      src: "/canva/zellige/carte.webp",
      zone: { top: 0.2, side: 0.15, bottom: 0.25 },
      band: [0.3, 0.62],
      footWidth: 0.54,
    },
    page: {
      src: "/canva/zellige/page.webp",
      zone: { top: 0.13, side: 0.12, bottom: 0.31 },
      band: [0.1, 0.68],
    },
    colors: {
      ground: "#D4C4B0",
      groundDeep: "#F4EADB",
      accent: "#67410C",
      soft: "#123F3A",
      bright: "#0F4A43",
      paper: "#FFFDF9",
      ink: "#14302C",
      action: "#0F4A43",
      onAction: "#FFFFFF",
    },
    surround: "#0B2E2A",
    error: LIGHT_ERROR,
  },
  // Velours brodé d'or, écrin et dragées ; `ground` = l'ombre qui traverse le papier.
  fiancailles: {
    cover: {
      src: "/canva/fiancailles/carte.webp",
      zone: { top: 0.165, side: 0.17, bottom: 0.32 },
      band: [0.42, 0.62],
      footWidth: 0.6,
    },
    page: {
      src: "/canva/fiancailles/page.webp",
      zone: { top: 0.12, side: 0.13, bottom: 0.27 },
      band: [0.12, 0.72],
    },
    colors: {
      ground: "#C0AA98",
      groundDeep: "#FAEFE3",
      accent: "#553708",
      soft: "#4A0D1C",
      bright: "#6B1224",
      paper: "#FFFDF9",
      ink: "#2A0A10",
      action: "#6B1224",
      onAction: "#FFFFFF",
    },
    surround: "#2A070D",
    error: "#7F1514",
  },
  // Pochette de velours brodée d'or : un décor par écran (public/themes/emeraude-arche/).
  velours: {
    cover: {
      src: "/themes/emeraude-arche/carte.webp",
      ratio: 2.1667,
      zone: { top: 0.214, side: 0.155, bottom: 0.155 },
      band: [0.33, 0.72],
      footWidth: 0.6,
      basmala: 9.6,
      colors: VELOURS_PAPIER,
      error: LIGHT_ERROR,
    },
    page: VELOURS("verset", 1.1574, { top: 0.215, side: 0.1, bottom: 0.28 }, [0.28, 0.68]),
    pages: {
      compte: VELOURS("plateau", 1.3889, { top: 0.09, side: 0.08, bottom: 0.52 }, [0.05, 0.36]),
      programme: VELOURS("table", 1.8731, { top: 0.06, side: 0.1, bottom: 0.555 }, [0.08, 0.28]),
      lieu: VELOURS("patio", 1.575, { top: 0.6, side: 0.09, bottom: 0.06 }, [0.72, 0.95]),
      reponse: {
        src: "/themes/emeraude-arche/reponse.webp",
        ratio: 1.7593,
        min: 1.2,
        zone: { top: 0.16, side: 0.15, bottom: 0.17 },
        band: [0.3, 0.68],
        colors: VELOURS_PAPIER,
        error: LIGHT_ERROR,
      },
      youyou: VELOURS("youyou", 1.6204, { top: 0.15, side: 0.1, bottom: 0.5 }, [0.16, 0.42]),
      fin: VELOURS("fin", 1.574, { top: 0.3, side: 0.1, bottom: 0.21 }, [0.4, 0.8]),
    },
    colors: {
      ground: "#062A20",
      groundDeep: "#04160F",
      accent: "#E6C987",
      soft: "#F3E7C9",
      bright: "#F0D797",
      paper: "#FFFDF9",
      ink: "#0F2A22",
      action: "#0F5A45",
      onAction: "#FFFFFF",
    },
    surround: "#03130D",
    error: DARK_ERROR,
  },
  henne: {
    cover: {
      src: "/canva/henne/carte.webp",
      zone: { top: 0.167, side: 0.176, bottom: 0.36 },
      band: [0.3, 0.6],
    },
    page: {
      src: "/canva/henne/page.webp",
      zone: { top: 0.2, side: 0.15, bottom: 0.375 },
      band: [0.3, 0.64],
    },
    colors: {
      ground: "#255430",
      groundDeep: "#0A2E17",
      accent: "#F6E7C1",
      soft: "#F6E7C1",
      bright: "#E3C47A",
      paper: "#FFFDF9",
      ink: "#0A2E17",
      action: "#14502A",
      onAction: "#FFFFFF",
    },
    surround: "#14150B",
    error: DARK_ERROR,
  },
  naissance: {
    cover: {
      src: "/canva/naissance/carte.webp",
      zone: { top: 0.12, side: 0.176, bottom: 0.323 },
      band: [0.15, 0.66],
    },
    page: {
      src: "/canva/naissance/page.webp",
      zone: { top: 0.12, side: 0.15, bottom: 0.375 },
      band: [0.15, 0.7],
    },
    colors: {
      ground: "#EBE8DE",
      groundDeep: "#F8F6F0",
      accent: "#75540F",
      soft: "#27465F",
      bright: "#27465F",
      paper: "#FFFDF9",
      ink: "#1B3246",
      action: "#27465F",
      onAction: "#FFFFFF",
    },
    surround: "#B9CBD8",
    error: LIGHT_ERROR,
  },
  // Petit gilet de velours bleu nuit brodé d'or : un décor par écran (public/themes/costume-brode/).
  circoncision: {
    cover: {
      ...GILET("carte", 2.1667, { top: 0.1, side: 0.155, bottom: 0.27 }, [0.24, 0.6], true),
      footWidth: 0.69,
      basmala: 8,
    },
    page: {
      ...GILET("brandebourgs", 1.7593, { top: 0.17, side: 0.13, bottom: 0.17 }, [0.2, 0.8]),
      min: 1.3,
    },
    pages: {
      compte: GILET("palmettes", 1.3444, { top: 0.09, side: 0.08, bottom: 0.57 }, [0.03, 0.36]),
      programme: GILET(
        "programme",
        1.8,
        { top: 0.17, side: 0.12, bottom: 0.26 },
        [0.2, 0.68],
        true,
      ),
      lieu: GILET("chemin", 1.9, { top: 0.58, side: 0.09, bottom: 0.05 }, [0.8, 0.97]),
      reponse: {
        ...GILET("reponse", 1.8, { top: 0.13, side: 0.16, bottom: 0.13 }, [0.25, 0.75], true),
        min: 1.2,
      },
      youyou: GILET("musiciens", 1.9, { top: 0.07, side: 0.1, bottom: 0.43 }, [0.05, 0.45]),
    },
    colors: {
      ground: "#142346",
      groundDeep: "#060C1E",
      accent: "#E6C987",
      soft: "#F1E8D6",
      bright: "#F2D79A",
      paper: "#FFFDF9",
      ink: "#14224A",
      action: "#1B2F66",
      onAction: "#FFFFFF",
    },
    surround: "#060C1E",
    error: DARK_ERROR,
  },
  anniversaire: {
    cover: {
      src: "/canva/anniversaire/carte.webp",
      zone: { top: 0.203, side: 0.157, bottom: 0.307 },
      band: [0.22, 0.68],
    },
    page: {
      src: "/canva/anniversaire/page.webp",
      zone: { top: 0.12, side: 0.14, bottom: 0.375 },
      band: [0.1, 0.7],
    },
    colors: {
      ground: "#EBCFB9",
      groundDeep: "#FBF0E6",
      accent: "#6F4A10",
      soft: "#8A2F3A",
      bright: "#8A2F3A",
      paper: "#FFFDF9",
      ink: "#3A141A",
      action: "#8A2F3A",
      onAction: "#FFFFFF",
    },
    surround: "#DDBBA6",
    error: LIGHT_ERROR,
  },
  reussite: {
    cover: {
      src: "/canva/reussite/carte.webp",
      zone: { top: 0.12, side: 0.148, bottom: 0.375 },
      band: [0.1, 0.6],
    },
    page: {
      src: "/canva/reussite/page.webp",
      zone: { top: 0.13, side: 0.12, bottom: 0.375 },
      band: [0.1, 0.66],
    },
    colors: {
      ground: "#0D2141",
      groundDeep: "#071630",
      accent: "#F7EFD9",
      soft: "#F7EFD9",
      bright: "#E6C987",
      paper: "#FFFDF9",
      ink: "#0B1E3E",
      action: "#1B3768",
      onAction: "#FFFFFF",
    },
    surround: "#040E20",
    error: DARK_ERROR,
  },
} satisfies Record<string, CarteArt>;
