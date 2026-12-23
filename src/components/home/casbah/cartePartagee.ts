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

/** Le prénom écrit sur l'enveloppe : repris par le patio et par l'assistant de commande. */
const CLE = "louloua-prenom";
let prenom = "";
const suiveurs = new Set<() => void>();
export function lirePrenom() {
  if (prenom) return prenom;
  try {
    prenom = sessionStorage.getItem(CLE) ?? "";
  } catch {} // stockage refusé : on garde la valeur en mémoire
  return prenom;
}
export function partagerPrenom(n: string) {
  prenom = n;
  try {
    if (n) sessionStorage.setItem(CLE, n);
    else sessionStorage.removeItem(CLE);
  } catch {}
  suiveurs.forEach((f) => f());
}
export function suivrePrenom(f: () => void) {
  suiveurs.add(f);
  return () => {
    suiveurs.delete(f);
  };
}
