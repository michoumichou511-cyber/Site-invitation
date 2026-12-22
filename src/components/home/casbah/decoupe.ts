import * as THREE from "three";

/** Quartiers de la grille (côté, en unités de scène) : la carte graphique ne reçoit que ceux que la caméra voit. */
const COTE = 7;
const N = 10;
const case_ = (x: number, z: number) => {
  const c = (v: number) => Math.min(N - 1, Math.max(0, Math.floor(v / COTE) + N / 2));
  return c(z) * N + c(x);
};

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
  const L: THREE.Mesh[] = [];
  const v = new THREE.Vector3();
  for (let c = 0; c < N * N; c++) {
    const [a, b] = [combien[c] * 3, combien[c + 1] * 3];
    if (a === b) continue;
    const q = new THREE.BufferGeometry();
    for (const nom in g.attributes) q.setAttribute(nom, g.attributes[nom]);
    q.setDrawRange(a, b - a);
    const boite = new THREE.Box3();
    for (let i = a; i < b; i++)
      boite.expandByPoint(v.fromBufferAttribute(q.attributes.position, i));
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
