/** Familles du filtre « Style » : cinq choix clairs au lieu d'un style par modèle. */
const FAMILIES = {
  traditionnel: [
    "karakou",
    "kabyle",
    "zellige",
    "casbah",
    "baie",
    "henne",
    "safran",
    "fanous",
    "costume",
  ],
  floral: ["tulipes", "sauge", "hortensia", "pivoines", "arums", "rose", "menthe", "jardin"],
  elegant: ["ecrin", "marbre", "noir", "bordeaux", "emeraude", "livre", "parchemin", "champetre"],
  feerique: ["nuit", "celeste", "ciel", "verre"],
  joyeux: ["univers", "pop", "berceau"],
} as const;

export type StyleFamily = keyof typeof FAMILIES;
export const STYLE_FAMILIES = Object.keys(FAMILIES) as StyleFamily[];

/** Famille d'un style ; un nom de famille se rend lui-même, un style inconnu est « élégant ». */
export function styleFamily(style: string): StyleFamily {
  return (
    STYLE_FAMILIES.find((f) => f === style || (FAMILIES[f] as readonly string[]).includes(style)) ??
    "elegant"
  );
}
