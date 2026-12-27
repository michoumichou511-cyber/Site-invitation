/** Contrat d'un thème : palette, polices et ouverture. Le thème ne lit jamais la base. */
export type ThemePalette = {
  /** Fond de la page */
  ground: string;
  /** Fond plus profond (dégradés, cases) */
  groundDeep: string;
  /** Couleur des détails (filets, titres de section) */
  accent: string;
  /** Texte doux sur le fond */
  soft: string;
  /** Prénoms, dates, gros texte sur le fond */
  bright: string;
  /** Papier des cartes (RSVP, enveloppe) */
  paper: string;
  /** Texte sur le papier */
  ink: string;
  /** Boutons pleins sur le papier */
  action: string;
  /** Texte des boutons pleins */
  onAction: string;
  /** Thèmes « scrapbook » : surfaces sombres (carte des prénoms, pochette, fond de fin). */
  dark?: string;
  darkDeep?: string;
  /** Enveloppe de la table (corps, rabat, dentelle) et texte posé dessus. */
  envelope?: string;
  flap?: string;
  lace?: string;
  onEnvelope?: string;
  /** Texte clair, filet doré et doré doux sur les surfaces sombres. */
  onDark?: string;
  gold?: string;
  goldSoft?: string;
};

/** Une image de carte (Canva, 9:16) et l'endroit où le texte peut se poser. */
export type CarteSheet = {
  src: string;
  /** Marges du centre vide : haut et bas en part de la hauteur, côtés en part de la largeur. */
  zone: { top: number; side: number; bottom: number };
  /** Bande sans fleurs (début, fin, en part de la hauteur) : elle s'étire si le texte est long. */
  band: readonly [number, number];
  /** Largeur de la date et du lieu (part de la largeur) si des fleurs montent dans les coins. */
  footWidth?: number;
  /** Hauteur / largeur de l'image (1,7778 par défaut, soit 9:16). */
  ratio?: number;
  /** Hauteur minimale de l'écran, en part de la largeur (celle de l'image par défaut). */
  min?: number;
  /** Taille de la basmala, en % de la largeur de la carte (5,4 par défaut). */
  basmala?: number;
  /** Texte en haut ou en bas du centre vide (centré par défaut). */
  align?: "start" | "end";
  /** Couleurs du texte sur cette image, si elles changent (papier clair, velours sombre). */
  colors?: Partial<CarteColors>;
  error?: string;
};

type CarteColors = Pick<
  ThemePalette,
  "ground" | "groundDeep" | "accent" | "soft" | "bright" | "paper" | "ink" | "action" | "onAction"
>;

/** Écrans intérieurs d'une carte, dans l'ordre d'affichage. */
export type CartePage =
  | "verset"
  | "compte"
  | "infos"
  | "programme"
  | "lieu"
  | "bougie"
  | "photos"
  | "reponse"
  | "youyou"
  | "fin";

/** Décor « carte » : première image, image des pages intérieures et couleurs du texte dessus. */
export type CarteArt = {
  cover: CarteSheet;
  page: CarteSheet;
  /** Un décor différent par écran, chargé au défilement ; sinon `page`. */
  pages?: Partial<Record<CartePage, CarteSheet>>;
  /** Couleurs du texte, mesurées sur le papier de l'image : elles remplacent celles du thème. */
  colors: CarteColors;
  /** Autour de la carte sur grand écran. */
  surround: string;
  /** Messages d'erreur, lisibles sur le papier de l'image. */
  error: string;
};

export type ThemeDefinition = {
  slug: string;
  /** Ouverture : enveloppe à sceau, porte de la Casbah, cadeau, lettre en dentelle. */
  opener:
    "envelope" | "doors" | "gift" | "letter" | "book" | "disc" | "lantern" | "cloud" | "photo";
  /**
   * Après l'ouverture : sections à la suite (défaut), table d'objets, livre, dossiers, pile de
   * cartes, ou « carte » (image Canva plein écran, un écran par idée).
   */
  layout?: "scrapbook" | "book" | "folders" | "deck" | "carte";
  /** Décor de la mise en page « carte » (voir themes/cartes.ts). */
  carte?: CarteArt;
  /** Dossier des décors dans public/themes/ (fleurs, sceau, cadre, soie-claire, soie-fonce). */
  art?: string;
  /** Fond plein écran (image du thème) au lieu du petit motif répété. */
  fullBg?: boolean;
  /** Ton de l'ouverture : lettre d'amour (défaut) ou invitation de fête. */
  tone?: "love" | "party";
  /** Galerie : arches (défaut) ou polaroïds. */
  galleryStyle?: "arch" | "polaroid";
  /** Bougie à souffler (anniversaire). */
  candle?: boolean;
  palettes: Record<string, ThemePalette>;
  defaultPalette: string;
  /** Couleurs des pétales / paillettes à l'ouverture et au RSVP */
  confetti: string[];
  /** Motif SVG de fond (data URI), très léger */
  pattern: string;
};

export function paletteVars(p: ThemePalette): Record<string, string> {
  return {
    "--inv-ground": p.ground,
    "--inv-ground-deep": p.groundDeep,
    "--inv-accent": p.accent,
    "--inv-soft": p.soft,
    "--inv-bright": p.bright,
    "--inv-paper": p.paper,
    "--inv-ink": p.ink,
    "--inv-action": p.action,
    "--inv-on-action": p.onAction,
    ...(p.dark ? { "--inv-dark": p.dark } : {}),
    ...(p.darkDeep ? { "--inv-dark-deep": p.darkDeep } : {}),
    ...(p.envelope ? { "--inv-env": p.envelope } : {}),
    ...(p.flap ? { "--inv-flap": p.flap } : {}),
    ...(p.lace ? { "--inv-lace": p.lace } : {}),
    ...(p.onEnvelope ? { "--inv-on-env": p.onEnvelope } : {}),
    ...(p.onDark ? { "--inv-on-dark": p.onDark } : {}),
    ...(p.gold ? { "--inv-gold": p.gold } : {}),
    ...(p.goldSoft ? { "--inv-gold-soft": p.goldSoft } : {}),
  };
}

/** Motif SVG (data URI) pour le fond, coloré pour le thème. */
export const svgPattern = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
