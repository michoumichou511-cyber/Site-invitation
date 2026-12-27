// Arbres, palmiers et massifs : feuillage en touffes d'images transparentes, jamais une boule. Tout est répété par la carte.
import * as THREE from "three";
import { E, rnd } from "../casbah/outils";
import type { Donnees } from "./donnees";
import { SIMPLE, type Suivre } from "./tri";

/** Image de feuillage, dessinée ici : à gauche un rameau d'arbre, à droite une palme. Rouge = clarté, vert = tiges. */
export function feuillage() {
  const t = 256;
  const c = new OffscreenCanvas(t * 2, t);
  const x = c.getContext("2d")!;
  let k = 1;
  const h = () => rnd(k++);
  const feuille = (px: number, py: number, a: number, l: number, w: number, clair: number) => {
    x.save();
    x.translate(px, py);
    x.rotate(a);
    x.fillStyle = `rgb(${Math.round(255 * clair)},0,0)`;
    x.beginPath();
    x.moveTo(0, 0);
    x.quadraticCurveTo(l * 0.45, -w, l, 0);
    x.quadraticCurveTo(l * 0.45, w, 0, 0);
    x.fill();
    x.restore();
  };
  x.lineCap = "round";
  for (let b = 0; b < 9; b++) {
    const a = (b / 9) * 6.283 + h() * 0.5;
    const L = 74 + h() * 38;
    x.strokeStyle = "rgb(90,255,0)";
    x.lineWidth = 2.2;
    x.beginPath();
    x.moveTo(t / 2, t / 2);
    x.lineTo(t / 2 + Math.cos(a) * L, t / 2 + Math.sin(a) * L);
    x.stroke();
  }
  for (let i = 0; i < 330; i++) {
    const a = h() * 6.283;
    const r = Math.sqrt(h()) * 104 * (0.8 + 0.2 * Math.sin(a * 5 + 1));
    const clair = 0.3 + 0.7 * (i / 330) * (0.6 + 0.4 * h());
    feuille(
      t / 2 + Math.cos(a) * r,
      t / 2 + Math.sin(a) * r,
      a + (h() - 0.5) * 2.2,
      15 + h() * 11,
      4 + h() * 2.4,
      clair,
    );
  }
  // palme : folioles serrées des deux côtés de la nervure, de bas en haut
  x.strokeStyle = "rgb(150,255,0)";
  x.lineWidth = 4;
  x.beginPath();
  x.moveTo(t * 1.5, t - 2);
  x.lineTo(t * 1.5, 8);
  x.stroke();
  for (let i = 0; i < 46; i++) {
    const q = i / 46;
    const l = 112 * Math.pow(Math.sin(Math.PI * Math.min(1, q * 0.82 + 0.16)), 0.7);
    for (const s of [-1, 1]) {
      const a = -Math.PI / 2 + s * (1.15 - q * 0.55 + (h() - 0.5) * 0.12);
      feuille(t * 1.5, t - 8 - q * (t - 22), a, l, 3.4, 0.5 + 0.5 * h());
    }
  }
  const T = new THREE.CanvasTexture(c);
  T.colorSpace = THREE.NoColorSpace;
  T.anisotropy = 4;
  return T;
}

type Sac = { p: number[]; n: number[]; q: number[] };
/** Carte à quatre coins posée au point o, axes a et b ; n : direction de la lumière reçue ; u0 : moitié de l'image. */
function carte(
  S: Sac,
  o: THREE.Vector3,
  a: THREE.Vector3,
  b: THREE.Vector3,
  n: THREE.Vector3,
  u0: number,
) {
  for (const [i, j] of [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 0],
    [1, 1],
    [0, 1],
  ]) {
    S.p.push(
      ...o
        .clone()
        .addScaledVector(a, i * 2 - 1)
        .addScaledVector(b, j * 2 - 1)
        .toArray(),
    );
    S.n.push(n.x, n.y, n.z);
    S.q.push(u0 + (0.01 + i * 0.98) * 0.5, 0.01 + j * 0.98);
  }
}
function tronc(S: Sac, g0: THREE.BufferGeometry) {
  const g = g0.toNonIndexed();
  S.p.push(...g.attributes.position.array);
  S.n.push(...g.attributes.normal.array);
  for (let i = 0; i < g.attributes.position.count; i++) S.q.push(-1, 0);
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** 0 arbre (6,2 m), 1 palmier (9 m), 2 massif. */
function modele(genre: number, simple = false): Sac {
  const S: Sac = { p: [], n: [], q: [] };
  const Y = V(0, 1, 0);
  if (genre === 1) {
    tronc(S, new THREE.CylinderGeometry(0.16, 0.24, 9, 6, 1, true).translate(0, 4.5, 0));
    for (let i = 0; i < (simple ? 9 : 15); i++) {
      const a = i * 2.4;
      const haut = [0.75, 0.25, -0.3][i % 3];
      const d = V(Math.cos(a), 0, Math.sin(a));
      const cote = V(-d.z, 0, d.x);
      let o = V(0, 9, 0);
      // la palme se casse en deux : elle monte, puis retombe
      for (const [pente, v0] of [
        [haut, 0],
        [haut - 1.05, 0.5],
      ]) {
        const u = d.clone().multiplyScalar(Math.cos(pente)).addScaledVector(Y, Math.sin(pente));
        const m = o.clone().addScaledVector(u, 0.85);
        const k = S.q.length;
        carte(
          S,
          m,
          cote.clone().multiplyScalar(0.78),
          u.clone().multiplyScalar(0.85),
          V(d.x * 0.4, 0.9, d.z * 0.4),
          0.5,
        );
        for (let j = k + 1; j < S.q.length; j += 2) S.q[j] = v0 + S.q[j] * 0.5;
        o = o.addScaledVector(u, 1.7);
      }
    }
    return S;
  }
  const arbre = genre === 0;
  const n = simple ? (arbre ? 11 : 4) : arbre ? 26 : 7;
  const [r, y, ap] = arbre ? [1.75, 4.6, 0.8] : [0.62, 0.5, 0.6];
  if (arbre) tronc(S, new THREE.CylinderGeometry(0.1, 0.18, 4.4, 5, 1, true).translate(0, 2.2, 0));
  for (let i = 0; i < n; i++) {
    const h = 1 - (2 * (i + 0.5)) / n;
    const a = i * 2.39996;
    const w = Math.sqrt(1 - h * h);
    const d = V(Math.cos(a) * w, h, Math.sin(a) * w);
    const o = d.clone().multiplyScalar(r * (0.55 + 0.4 * rnd(i + n)));
    o.y = o.y * ap + y;
    // chaque touffe regarde un peu dehors, un peu n'importe où : la silhouette reste découpée
    const f = d
      .clone()
      .add(V(rnd(i) - 0.5, rnd(i + 50) - 0.5, rnd(i + 90) - 0.5).multiplyScalar(1.5))
      .normalize();
    const A = V()
      .crossVectors(f, Math.abs(f.y) > 0.9 ? V(1, 0, 0) : Y)
      .normalize();
    const B = V().crossVectors(A, f);
    const k = (simple ? 1.3 : 1) * (arbre ? 1.12 : 0.62) * (0.8 + 0.4 * rnd(i + 7));
    carte(S, o, A.multiplyScalar(k), B.multiplyScalar(k), d, 0);
  }
  return S;
}

export function plantes(D: Donnees, m: THREE.Material, suivre: Suivre) {
  const T = D.plantes;
  const n = T.length / 6;
  const G = new THREE.Group();
  const lots: number[][] = [[], [], []];
  for (let i = 0; i < n; i++) lots[T[3 * n + i] >> 3].push(i);
  lots.forEach((lot, genre) => {
    if (!lot.length) return;
    const O = new Float32Array(lot.length * 4);
    const I = new Float32Array(lot.length);
    lot.forEach((i, k) => {
      const t = T[4 * n + i] / 100;
      const v = T[3 * n + i] & 7;
      // mêmes tailles que dans Blender : arbre 6,2 m + 0,7 m par sorte ; palmier 8 m + 1,3 m
      const e = genre === 0 ? (6.2 + v * 0.7) / 6.2 : genre === 1 ? (8 + v * 1.3) / 9 : 1;
      O.set(
        [(T[i] / 20 - 1200) * E, (T[2 * n + i] / 10) * E, -(T[n + i] / 20 - 1200) * E, t * e * E],
        k * 4,
      );
      I[k] = (k * 0.618) % 1;
    });
    // de loin, moins de touffes mais plus larges : la même silhouette, deux fois moins de triangles
    for (const simple of [false, true]) {
      const f = modele(genre, simple);
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(f.p, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(f.n, 3));
      g.setAttribute("aQ", new THREE.Float32BufferAttribute(f.q, 2));
      g.setAttribute("aO", new THREE.InstancedBufferAttribute(O.slice(), 4));
      g.setAttribute("aI", new THREE.InstancedBufferAttribute(I.slice(), 1));
      g.instanceCount = lot.length;
      const q = new THREE.Mesh(g, m);
      q.frustumCulled = false;
      suivre(q, (i) => O[i * 4 + 3], 1, simple ? [3, SIMPLE] : [SIMPLE, Infinity]);
      G.add(q);
    }
  });
  return G;
}
