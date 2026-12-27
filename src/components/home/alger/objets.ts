// Mobilier vu d'en haut : citernes, édicules, paraboles, linge, tables à parasol, pergolas, pots, caissons, bancs,
// passants et voitures rangées. Mêmes places que dans Blender (design/blender/ville-alger/cotes.py, objets).
import * as THREE from "three";
import { E } from "../casbah/outils";
import type { Donnees } from "./donnees";
import type { Suivre } from "./tri";

type C3 = [number, number, number];
/** Couleur propre à chaque exemplaire (voir TEINTES). */
const PROPRE: C3 = [-1, 0, 0];
const hexa = (h: string): C3 => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as C3;
const [CLAIR, BOIS, FER, SOMBRE] = ["#ded8ca", "#6b4a30", "#55585a", "#23282c"].map(hexa);
const BLEU = hexa("#2f6f9f");

/** Maillage fait de boîtes et de cônes, en mètres ; y vers le haut. */
function forme(f: (b: Outils) => void) {
  const [P, N, C, V]: number[][] = [[], [], [], []];
  const ajoute = (g0: THREE.BufferGeometry, c: C3, attache = 0) => {
    // le dessous d'une boîte posée ne se voit jamais
    if (g0 instanceof THREE.BoxGeometry)
      g0.setIndex([...g0.index!.array].filter((_, i) => i < 18 || i >= 24));
    const g = g0.toNonIndexed();
    g.computeVertexNormals();
    P.push(...g.attributes.position.array);
    N.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) {
      C.push(...c);
      V.push(attache ? attache - g.attributes.position.getY(i) : 0);
    }
  };
  f({
    /** Boîte posée : centre x, z ; largeur, profondeur ; bas et haut. */
    boite: (x, z, l, p, y0, y1, c) =>
      ajoute(new THREE.BoxGeometry(l, y1 - y0, p).translate(x, (y0 + y1) / 2, z), c),
    tour: (x, z, r0, r1, y0, y1, n, c) =>
      ajoute(
        new THREE.CylinderGeometry(r1, r0, y1 - y0, n, 1, true).translate(x, (y0 + y1) / 2, z),
        c,
      ),
    pan: (x, z, l, y0, y1, c) =>
      ajoute(new THREE.PlaneGeometry(l, y1 - y0).translate(x, (y0 + y1) / 2, z), c, y1),
  });
  return { P, N, C, V };
}
type Outils = {
  boite(x: number, z: number, l: number, p: number, y0: number, y1: number, c: C3): void;
  tour(
    x: number,
    z: number,
    r0: number,
    r1: number,
    y0: number,
    y1: number,
    n: number,
    c: C3,
  ): void;
  pan(x: number, z: number, l: number, y0: number, y1: number, c: C3): void;
};

const FORMES: ((b: Outils) => void)[] = [
  (b) => {
    b.boite(0, 0, 1.3, 1.3, 0, 0.3, CLAIR);
    b.tour(0, 0, 0.6, 0.58, 0.3, 1.55, 9, PROPRE);
    b.tour(0, 0, 0.58, 0.05, 1.55, 1.85, 9, PROPRE);
  },
  (b) => {
    b.boite(0, 0, 2.4, 2.6, 0, 2.3, PROPRE);
    b.boite(0, 0, 2.8, 3, 2.3, 2.45, PROPRE);
    b.boite(0, 1.32, 0.9, 0.05, 0, 2, BLEU);
  },
  (b) => {
    b.boite(0, 0, 0.06, 0.06, 0, 1, FER);
    b.tour(0.1, 0, 0.12, 0.5, 0.9, 1.25, 8, PROPRE);
  },
  (b) => {
    for (const [i, c] of ["#f4f2ec", "#b8433a", "#f4f2ec", "#2f6f9f", "#e2b64a"].entries())
      b.pan(-1.3 + i * 0.64, i % 2 ? 0.2 : -0.2, 0.55, 0.7 + (i % 3) * 0.18, 1.88, hexa(c));
  },
  (b) => {
    b.tour(0, 0, 1.4, 0.02, 2.05, 2.62, 10, PROPRE);
    b.boite(0, 0, 0.06, 0.06, 0, 2.2, BOIS);
    b.boite(0, 0, 0.95, 0.95, 0.7, 0.76, CLAIR);
  },
  (b) => {
    b.boite(0, 0, 3.4, 2.6, 2.26, 2.33, PROPRE);
    for (const x of [-1.5, 1.5])
      for (const z of [-1.1, 1.1]) b.boite(x, z, 0.1, 0.1, 0, 2.26, BOIS);
    b.boite(0, -0.85, 2.6, 0.6, 0, 0.45, hexa("#c9705a"));
  },
  (b) => {
    for (const [x, z] of [
      [-0.35, -0.35],
      [0.35, -0.35],
      [-0.35, 0.35],
      [0.35, 0.35],
    ]) {
      b.tour(x, z, 0.15, 0.22, 0, 0.42, 6, hexa("#a8623f"));
      b.tour(x, z, 0.32, 0.12, 0.45, 1.05, 6, PROPRE);
    }
  },
  (b) => {
    b.boite(0, 0, 1.7, 1.1, 0.15, 1.15, hexa("#c4c2ba"));
    b.boite(0, 0, 0.8, 0.8, 1.15, 1.2, SOMBRE);
  },
  (b) => {
    b.boite(0, 0, 1.7, 0.5, 0.4, 0.47, BOIS);
    b.boite(0, -0.28, 1.7, 0.06, 0.5, 0.95, BOIS);
  },
  (b) => {
    b.boite(0, 0, 0.26, 0.36, 0, 0.85, SOMBRE);
    b.boite(0, 0, 0.28, 0.46, 0.85, 1.45, PROPRE);
    b.boite(0, 0, 0.2, 0.2, 1.48, 1.74, hexa("#8c6248"));
  },
  (b) => {
    b.boite(0, 0, 4.1, 1.7, 0.3, 0.85, PROPRE);
    b.boite(-0.15, 0, 2.2, 1.5, 0.85, 1.35, hexa("#1d2226"));
    b.boite(-0.15, 0, 1.7, 1.42, 1.35, 1.42, PROPRE);
  },
];
const palette = (...c: string[]) => c.map(hexa);
const TEINTES = (murs: string[]): C3[][] => [
  palette("#2d5f8a", "#dcdcd6", "#4a4d50"),
  murs.map(hexa),
  palette("#d6d6d0", "#b4b2a8"),
  palette("#ffffff"),
  palette("#dfe2dc", "#d8745c", "#e6c372", "#ece4d2"),
  palette("#5c7034", "#a3a19a", "#66783a", "#8a5a3c"),
  palette("#5b7a35", "#49692c", "#6d8a48"),
  palette("#c4c2ba"),
  palette("#6b4a30"),
  palette("#e8e2d4", "#7a2f38", "#2f4f6f", "#3d5a4a", "#c8a165", "#8a8f94", "#f1ede4", "#a85a62"),
  palette("#e9e8e4", "#e9e8e4", "#c9cbcc", "#8e9294", "#2b2d30", "#7d1f1d", "#27466b", "#b9b2a0"),
];

export function objets(D: Donnees, m: THREE.Material, suivre: Suivre) {
  const T = D.objets;
  const n = T.length / 5;
  const G = new THREE.Group();
  const lots: number[][] = FORMES.map(() => []);
  for (let i = 0; i < n; i++) lots[T[3 * n + i] >> 4].push(i);
  const teintes = TEINTES(D.meta.murs);
  lots.forEach((lot, genre) => {
    if (!lot.length) return;
    const f = forme(FORMES[genre]);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(f.P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(f.N, 3));
    g.setAttribute("aV", new THREE.Float32BufferAttribute(f.V, 1)); // ce qui pend bouge au vent
    g.setAttribute("aB", new THREE.Float32BufferAttribute(f.C, 3));
    const O = new Float32Array(lot.length * 4);
    const C = new Float32Array(lot.length * 3);
    lot.forEach((i, k) => {
      O.set(
        [
          (T[i] / 20 - 600) * E,
          (T[2 * n + i] / 10) * E,
          -(T[n + i] / 20 - 600) * E,
          T[4 * n + i] / 100,
        ],
        k * 4,
      );
      C.set(teintes[genre][(T[3 * n + i] & 15) % teintes[genre].length], k * 3);
    });
    g.setAttribute("aO", new THREE.InstancedBufferAttribute(O, 4));
    g.setAttribute("aT", new THREE.InstancedBufferAttribute(C, 3));
    g.instanceCount = lot.length;
    const q = new THREE.Mesh(g, m);
    q.frustumCulled = false;
    suivre(q);
    G.add(q);
  });
  return G;
}
