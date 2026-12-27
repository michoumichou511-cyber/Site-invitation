import type { CartePartagee } from "./cartePartagee";
import type { TextesCarte } from "./lettre";

export const STYLES_CARTE = ["alger", "tlemcen", "constantine", "kabylie"] as const;
export type StyleCarte = (typeof STYLES_CARTE)[number];

/** De la page vers le fil de la ville. */
export type VersCasbah =
  | {
      canvas: OffscreenCanvas;
      telephone: boolean;
      paysage: boolean;
      textes: { fr: TextesCarte; ar: TextesCarte };
      nom: string;
      style: StyleCarte;
    }
  | { w: number; h: number; dpr: number }
  | { nom: string; style: StyleCarte }
  /** Ce que fait le visiteur : il tourne la ville, la touche (−1 → 1), demande la nuit ou le jour. */
  | { tourne: number }
  | { touche: [number, number] }
  | { nuit: boolean }
  /** saut : va tout de suite à la position, sans glisser. */
  | { cible: number; visible: boolean; saut?: boolean };

/** Du fil vers la page : x est la position réellement dessinée, elle pilote les textes. */
export type DeCasbah = "pret" | "perdu" | { x: number } | { part: number } | CartePartagee;
