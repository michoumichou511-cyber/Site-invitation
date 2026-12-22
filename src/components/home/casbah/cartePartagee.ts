/**
 * La carte au prénom du visiteur passe de la ville 3D au téléphone de la section suivante.
 * Images déjà retournées verticalement : three.js les envoie telles quelles à la carte graphique.
 */
export type CartePartagee = { carte: ImageBitmap; ecran: ImageBitmap };

let courante: CartePartagee | null = null;
const abonnes = new Set<() => void>();

export const lireCarte = () => courante;
export function partagerCarte(c: CartePartagee) {
  courante = c;
  abonnes.forEach((f) => f());
}
export function suivreCarte(f: () => void) {
  abonnes.add(f);
  return () => {
    abonnes.delete(f);
  };
}
