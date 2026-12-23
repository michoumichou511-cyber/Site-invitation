import * as THREE from "three";

/** Quartiers de la grille (côté, en unités de scène) : la carte graphique ne reçoit que ceux que la caméra voit. */
const COTE = 7;
const N = 10;
const case_ = (x: number, z: number) => {
  const c = (v: number) => Math.min(N - 1, Math.max(0, Math.floor(v / COTE) + N / 2));
  return c(z) * N + c(x);
};

/** Réunit les sommets identiques des triangles voisins (deux par rectangle) : un tiers de calcul en moins, même image. */
export function indexe(g: THREE.BufferGeometry) {
  const A = Object.values(g.attributes) as THREE.BufferAttribute[];
  const n = A[0].count;
  const I = new Uint32Array(n);
  let m = 0;
  for (let i = 0; i < n; i++) {
    let j = -1;
    // les sommets utiles sont ceux du même triangle double : on ne regarde que les derniers gardés
    for (let k = m - 1; k >= 0 && k >= m - 6 && j < 0; k--) {
      let pareil = true;
      for (const { array: v, itemSize: t } of A) {
        for (let c = 0; c < t && pareil; c++) pareil = v[i * t + c] === v[k * t + c];
        if (!pareil) break;
      }
      if (pareil) j = k;
    }
    if (j < 0) {
      j = m++;
      if (j !== i)
        for (const { array: v, itemSize: t } of A) v.copyWithin(j * t, i * t, (i + 1) * t);
    }
    I[i] = j;
  }
  for (const nom in g.attributes) {
    const a = g.attributes[nom] as THREE.BufferAttribute;
    g.setAttribute(
      nom,
      new THREE.BufferAttribute(a.array.slice(0, m * a.itemSize), a.itemSize, a.normalized),
    );
  }
  g.setIndex(new THREE.BufferAttribute(m < 65536 ? Uint16Array.from(I) : I, 1));
}

/** Range les triangles par quartier et rend un maillage par quartier (mêmes tampons, une plage chacun). */
export function quartiers(g: THREE.BufferGeometry, materiel: THREE.Material): THREE.Mesh[] {
  const P = g.attributes.position.array;
  const nt = g.attributes.position.count / 3;
  const cle = new Uint8Array(nt);
  const combien = new Uint32Array(N * N + 1);
  for (let i = 0; i < nt; i++) {
    const o = i * 9;
    cle[i] = case_((P[o] + P[o + 3] + P[o + 6]) / 3, (P[o + 2] + P[o + 5] + P[o + 8]) / 3);
    combien[cle[i] + 1]++;
  }
  for (let i = 0; i < N * N; i++) combien[i + 1] += combien[i];
  const place = combien.slice();
  const ordre = new Uint32Array(nt);
  for (let i = 0; i < nt; i++) ordre[place[cle[i]]++] = i;
  for (const nom in g.attributes) {
    const a = g.attributes[nom] as THREE.BufferAttribute;
    const pas = a.itemSize * 3;
    const avant = a.array.slice();
    for (let i = 0; i < nt; i++)
      a.array.set(avant.subarray(ordre[i] * pas, (ordre[i] + 1) * pas), i * pas);
  }
  indexe(g);
  const I = g.index!;
  const L: THREE.Mesh[] = [];
  const v = new THREE.Vector3();
  for (let c = 0; c < N * N; c++) {
    const [a, b] = [combien[c] * 3, combien[c + 1] * 3];
    if (a === b) continue;
    const q = new THREE.BufferGeometry();
    for (const nom in g.attributes) q.setAttribute(nom, g.attributes[nom]);
    q.setIndex(I);
    q.setDrawRange(a, b - a);
    const boite = new THREE.Box3();
    for (let i = a; i < b; i++)
      boite.expandByPoint(v.fromBufferAttribute(q.attributes.position, I.getX(i)));
    q.boundingBox = boite;
    q.boundingSphere = boite.getBoundingSphere(new THREE.Sphere());
    L.push(new THREE.Mesh(q, materiel));
  }
  return L;
}

/** Regroupe des objets répétés (x, y, z en mètres) par quartier. */
export function parQuartier(l: number[][]): number[][][] {
  const M = new Map<number, number[][]>();
  for (const o of l) {
    const c = case_(o[0] / 10, o[2] / 10);
    const t = M.get(c);
    if (t) t.push(o);
    else M.set(c, [o]);
  }
  return [...M.values()];
}
