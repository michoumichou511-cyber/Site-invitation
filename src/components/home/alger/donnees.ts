// La vraie ville d'Alger, compacte (design/blender/ville-alger/exporter.py). Unités du site : 1 = 10 m, x à l'est, z au sud.
import type { Seuil } from "./passage";
import { E } from "../casbah/outils";

export type Meta = {
  /** Points du relief par côté, demi-côté du carré vrai (m). */
  n: number;
  r: number;
  /** Place de chaque bloc dans ville.bin : [octet, nombre de valeurs]. */
  blocs: Record<string, [number, number]>;
  loin: [number, number];
  murs: string[];
  toits: string[];
  soleil: [number, number];
  routes: [number, number[]][];
  /** moment, position x y z, point visé x y z (mètres, repère du site). */
  trajet: number[][];
  /** La maison où finit le voyage (passage.ts). */
  porte: Seuil;
};
export type Batiment = {
  p: [number, number][];
  /** 0 maison, 1 mosquée, 2 immeuble, 3 petit bâtiment, 4 toit de tuiles */
  genre: number;
  mur: number;
  toit: number;
  bas: number;
  top: number;
  ton: number;
};
export type Donnees = {
  meta: Meta;
  relief: Float32Array;
  loin: Float32Array;
  batiments: Batiment[];
  plantes: Uint16Array;
  autour: Uint16Array;
  objets: Uint16Array;
  lampes: Uint16Array;
  quais: [number, number][][];
  /** Altitude (m) au point x, z du site (m). */
  haut: (x: number, z: number) => number;
};

export const degonfle = async (r: Response) => {
  const b = await r.arrayBuffer();
  const o = new Uint8Array(b, 0, 2);
  // certains serveurs décompressent déjà le fichier
  if (o[0] !== 0x1f || o[1] !== 0x8b) return b;
  const s = new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Response(s).arrayBuffer();
};

/** Reflets de studio pour l'or et la cire : demi-flottants, octets bas puis octets hauts, rouge, vert, bleu. */
export async function lireReflet(charge: (url: string) => Promise<Response>) {
  const o = new Uint8Array(await degonfle(await charge("/alger/reflet.bin.gz")));
  const n = o.length / 6;
  const v = new Uint16Array(n * 4).fill(0x3c00);
  for (let c = 0; c < 3; c++)
    for (let i = 0; i < n; i++) v[i * 4 + c] = o[c * n + i] | (o[(c + 3) * n + i] << 8);
  return v;
}

export async function lire(charge: (url: string) => Promise<Response>): Promise<Donnees> {
  const [meta, brut] = await Promise.all([
    charge("/alger/ville.json").then((r) => r.json() as Promise<Meta>),
    charge("/alger/ville.bin.gz").then(degonfle),
  ]);
  const o = new Uint8Array(brut);
  const bloc = (nom: string) => {
    const [d, n] = meta.blocs[nom];
    const v = new Uint16Array(n);
    for (let i = 0; i < n; i++) v[i] = o[d + i] | (o[d + n + i] << 8);
    return v;
  };
  const signe = (v: number) => (v & 1 ? -(v + 1) / 2 : v / 2);

  const n = meta.n;
  const R = bloc("relief");
  const relief = new Float32Array(n * n);
  for (let j = 0; j < n; j++) {
    // chaque ligne repart du premier point de la précédente
    let v = j ? Math.round(relief[(j - 1) * n] * 10) : 0;
    for (let i = 0; i < n; i++) relief[j * n + i] = (v += signe(R[j * n + i])) / 10;
  }
  let somme = 0;
  const loin = Float32Array.from(bloc("loin"), (v) => (somme += signe(v)) / 10);

  const tete = bloc("bati");
  const xy = bloc("contours");
  const batiments: Batiment[] = [];
  for (let i = 0, k = 0; i < tete.length; i += 5) {
    let [x, y] = [0, 0];
    const p: [number, number][] = [];
    for (let q = 0; q < tete[i]; q++, k += 2) {
      x += signe(xy[k]);
      y += signe(xy[k + 1]);
      p.push([x / 10, -y / 10]);
    }
    const f = tete[i + 1];
    batiments.push({
      p,
      genre: f & 7,
      mur: (f >> 3) & 7,
      toit: f >> 6,
      bas: (tete[i + 2] - 100) / 10,
      top: tete[i + 3] / 10,
      ton: tete[i + 4] / 100,
    });
  }
  const q = bloc("quais");
  const quais: [number, number][][] = [];
  for (let i = 0; i < q.length;) {
    const L = q[i++];
    const p: [number, number][] = [];
    for (let k = 0; k < L; k++, i += 2) p.push([(q[i] - 32768) / 10, -(q[i + 1] - 32768) / 10]);
    quais.push(p);
  }
  const pas = (2 * meta.r) / (n - 1);
  const haut = (x: number, z: number) => {
    const u = Math.min(n - 1.001, Math.max(0, (x + meta.r) / pas));
    const v = Math.min(n - 1.001, Math.max(0, (meta.r - z) / pas));
    const i = u | 0;
    const j = v | 0;
    const [a, b] = [u - i, v - j];
    const h = (c: number, d: number) => relief[d * n + c];
    return (
      (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) +
      (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b
    );
  };
  return {
    meta,
    relief,
    loin,
    batiments,
    plantes: bloc("plantes"),
    autour: bloc("autour"),
    objets: bloc("objets"),
    lampes: bloc("lampes"),
    quais,
    haut,
  };
}

/** Trajet de la caméra : courbe lisse qui passe par chaque étape (même calcul que cotes.py). Rend 6 valeurs en unités. */
export function trajet(K: number[][]) {
  const pente = (j: number, k: number) =>
    j === 0 || j === K.length - 1 ? 0 : (K[j + 1][k] - K[j - 1][k]) / (K[j + 1][0] - K[j - 1][0]);
  const v = new Float64Array(6);
  return (t: number) => {
    let i = 0;
    while (i < K.length - 2 && K[i + 1][0] <= t) i++;
    const h = K[i + 1][0] - K[i][0];
    const s = Math.min(1, Math.max(0, (t - K[i][0]) / h));
    const [s2, s3] = [s * s, s * s * s];
    for (let k = 1; k < 7; k++)
      v[k - 1] =
        E *
        ((2 * s3 - 3 * s2 + 1) * K[i][k] +
          (s3 - 2 * s2 + s) * h * pente(i, k) +
          (3 * s2 - 2 * s3) * K[i + 1][k] +
          (s3 - s2) * h * pente(i + 1, k));
    return v;
  };
}
