/** Taille maximale des prénoms, en % de la largeur de la carte. */
const MAX_SIZE = 21;

/**
 * Taille des prénoms (en % de la largeur de la carte) pour que le mot le plus long tienne dans
 * le centre vide, large de `room` %. Calcul sur le nombre de lettres : pas de mesure, donc aucun
 * saut à l'affichage.
 */
export function nameSize(names: string[], room: number): number {
  const longestWord = Math.max(1, ...names.flatMap((n) => n.split(/\s+/)).map((w) => w.length));
  const longestName = Math.max(1, ...names.map((n) => n.length));
  // Largeur d'un mot dans Pinyon Script : majuscule ornée + ~0,45 em par lettre (mesuré).
  const fit = room / (0.45 * longestWord + 0.8);
  // Prénoms composés sur plusieurs lignes : plus petits, pour garder la date sur la carte.
  const cap = longestName > 14 ? 13 : MAX_SIZE;
  return Math.round(Math.max(7, Math.min(cap, fit)) * 10) / 10;
}
