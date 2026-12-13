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

export type ThemeDefinition = {
  slug: string;
  /** Ouverture : enveloppe à sceau, porte de la Casbah, cadeau, lettre en dentelle. */
  opener: "envelope" | "doors" | "gift" | "letter" | "book" | "disc" | "lantern" | "cloud" | "photo";
  /** Après l'ouverture : sections à la suite (défaut) ou table d'objets cliquables. */
  layout?: "scrapbook" | "book" | "folders" | "deck";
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
