// Contrat entre le modèle Blender et le site : voir docs/MAISON_DES_FETES.md.
export type Vec = [number, number, number];
export type Vue = { pos: Vec; vers: Vec; fov: number; aspect: number };
/** `nom` : "eau" ondule, "voile" flotte ; le reste ne bouge pas. */
export type Forme = { p: number[]; i: number[]; nom?: string };
export type Lieu = {
  vues: { l: Vue; p: Vue };
  formes: Forme[];
  flammes: [number, number, number, number][];
  table?: Vec;
};
/** `cap` en radians ; `arc` : hauteur de la partie droite quand le haut de la porte est arrondi. */
export type Porte = { id: string; pos: Vec; cap: number; l: number; h: number; arc?: number };
export type Maison = { cour: Lieu; portes: Porte[]; chambres: Record<string, Lieu | undefined> };
export type Sens = "l" | "p";

export const DOSSIER = "/maison";
export const imageLieu = (id: string, sens: Sens) => `${DOSSIER}/${id}-${sens}.webp`;

/** Le fichier et les portes de la page doivent aller ensemble : sinon, photos et liens. */
export async function lireMaison(ids: readonly string[]): Promise<Maison> {
  const r = await fetch(`${DOSSIER}/maison.json`);
  if (!r.ok) throw new Error("maison.json introuvable");
  const m = (await r.json()) as Maison;
  if (!m.cour?.formes?.length) throw new Error("cour vide");
  for (const id of ids)
    if (!m.portes?.some((p) => p.id === id)) throw new Error(`porte absente : ${id}`);
  // une chambre pas encore construite garde sa porte : elle mène à la page de la fête
  if (!m.chambres?.[ids[0]]) throw new Error("aucune première chambre");
  return m;
}

/** Marche douce entre deux valeurs. */
export const doux = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const borne = (x: number) => Math.min(1, Math.max(0, x));

/** Rend la main à la page entre deux travaux : jamais plus d'un seul par image. */
export const souffle = () => new Promise<void>((ok) => setTimeout(ok, 34));
