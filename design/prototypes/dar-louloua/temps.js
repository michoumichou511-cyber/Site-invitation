// Du défilement à l'étape : fonctions pures, partagées par le téléphone et par la 3D.
import { ARRETS } from "./donnees.js";

export const doux = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
export const entre = (a, b, t) => Math.min(1, Math.max(0, (t - a) / (b - a)));
export const TOTAL = ARRETS.reduce((s, a) => s + a.arret + a.trajet, 0);
const DEBUTS = ARRETS.reduce((L, a) => [...L, L.at(-1) + a.arret + a.trajet], [0]);

// p de 0 à 1 → arrêt i, avancée q de l'arrêt, avancée k du trajet suivant, e = i + k
export function situer(p) {
  const u = Math.min(TOTAL - 1e-6, Math.max(0, p) * TOTAL);
  let i = 0;
  while (i < ARRETS.length - 1 && DEBUTS[i + 1] <= u) i++;
  const a = ARRETS[i], v = u - DEBUTS[i], q = Math.min(1, v / a.arret), k = a.trajet ? Math.max(0, (v - a.arret) / a.trajet) : 0;
  return { i, q, k, e: i + k };
}
export const milieu = (i) => (DEBUTS[i] + ARRETS[i].arret * 0.72) / TOTAL;

export const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
export function etat(p) { // mouvement réduit : images fixes
  const s = situer(p);
  if (!calme) return s;
  const i = s.k > 0.5 ? s.i + 1 : s.i;
  return { i, q: 1, k: 0, e: i };
}
export const ouverture = ({ i, q, k, e }) => (i === 3 ? 0.5 * doux(entre(0.35, 1, q)) + 0.5 * doux(entre(0, 0.4, k)) : e > 3 ? 1 : 0); // porte et carte ensemble
export const reel = (e) => entre(2.62, 2.9, e); // 0 = papier, 1 = matière
