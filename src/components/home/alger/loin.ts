// Les voitures vues de loin : celles hors champ ou trop petites ne sont pas dessinées, les petites ont une forme simple.
import * as THREE from "three";
import type { Voitures } from "../casbah/voitures";
import { SIMPLE } from "./tri";

/** Une voiture en trois volumes, aux mêmes couleurs et feux que la vraie (voir voitures.ts, fusion). */
function simple(minibus: boolean) {
  const [P, N, T, S]: number[][] = [[], [], [], []];
  const ajoute = (
    [x, y, z]: number[],
    [a, b, c]: number[],
    couleur: string,
    sorte: number,
    haut = 1,
  ) => {
    const g0 = new THREE.BoxGeometry(a, b, c);
    const p = g0.attributes.position;
    // le toit est plus étroit que le bas des vitres
    for (let i = 0; i < p.count; i++)
      if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * haut, p.getY(i), p.getZ(i) * haut);
    g0.setIndex([...g0.index!.array].filter((_, i) => i < 18 || i >= 24));
    const g = g0.toNonIndexed().translate(x, y, z);
    g.computeVertexNormals();
    const q = new THREE.Color(couleur);
    P.push(...g.attributes.position.array);
    N.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) {
      T.push(q.r, q.g, q.b);
      S.push(sorte);
    }
  };
  const [l, h, L] = minibus ? [1.96, 1.28, 5.2] : [1.78, 0.96, 4.12];
  ajoute([0, 0.16, 0], [l * 0.9, 0.32, L * 0.8], "#0d0d0f", 0);
  ajoute([0, h / 2 + 0.15, 0], [l, h - 0.3, L], "#fff", 1);
  if (minibus) {
    ajoute([0, 1.62, -0.3], [1.84, 0.76, 4.4], "#10161c", 5, 0.93);
    ajoute([0, 2.1, -0.4], [1.84, 0.2, 4.1], "#fff", 1);
  } else {
    ajoute([0, 1.18, -0.28], [1.6, 0.48, 2.6], "#10161c", 5, 0.72);
    ajoute([0, 1.46, -0.28], [1.3, 0.1, 1.6], "#fff", 1);
  }
  for (const c of [-0.66, 0.66]) {
    ajoute([c, 0.7, L / 2], [0.36, 0.16, 0.1], "#fff6e2", 2);
    ajoute([c, 0.75, -L / 2], [0.3, 0.2, 0.08], "#8c0f12", 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("teinte", new THREE.Float32BufferAttribute(T, 3));
  g.setAttribute("sorte", new THREE.Float32BufferAttribute(S, 1));
  return g;
}

/** À appeler après chaque roule() : range les voitures visibles, chacune dans la forme qui suffit. */
export function trierVoitures(autos: Voitures) {
  const [berline, minibus, noeuds, tapis] = autos.G.children as THREE.InstancedMesh[];
  const couleurs = (m: THREE.InstancedMesh) => {
    // voitures.ts garde son tableau ; la carte graphique reçoit une copie rangée comme les places
    const vrai = m.geometry.getAttribute("aV") as THREE.InstancedBufferAttribute;
    const range = vrai.clone().setUsage(THREE.DynamicDrawUsage);
    m.geometry.setAttribute("aV", range);
    return { vrai: vrai.array, range };
  };
  const L = [berline, minibus].map((m, k) => {
    const pres = couleurs(m);
    const g = simple(k === 1);
    const range = pres.range.clone();
    g.setAttribute("aV", range);
    const loin = new THREE.InstancedMesh(g, m.material, m.count);
    loin.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    loin.frustumCulled = false;
    autos.G.add(loin);
    return { m, loin, n: m.count, vrai: pres.vrai, range: [pres.range, range] };
  });
  const totaux = [noeuds.count, tapis.count];
  const F = new THREE.Frustum();
  const V = new THREE.Matrix4();
  const c = new THREE.Vector3();
  const pose = (
    de: ArrayLike<number>,
    i: number,
    vers: { [n: number]: number },
    k: number,
    w: number,
  ) => {
    for (let q = 0; q < w; q++) vers[k * w + q] = de[i * w + q];
  };
  return (cam: THREE.Camera, ech: number) => {
    F.setFromProjectionMatrix(V.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    /** Rayon à l'écran d'une voiture ; 0 hors du champ. marge : ce que sa forme dépasse, en rayons. */
    const rayon = (T: ArrayLike<number>, i: number, marge: number) => {
      c.set(T[i * 16 + 12], T[i * 16 + 13], T[i * 16 + 14]);
      const r = 2.3 * Math.hypot(T[i * 16], T[i * 16 + 1], T[i * 16 + 2]);
      for (const p of F.planes) if (p.distanceToPoint(c) < -r * marge) return 0;
      return (r * ech) / c.distanceTo(cam.position);
    };
    for (const { m, loin, n, vrai, range } of L) {
      const [T, U] = [m.instanceMatrix.array, loin.instanceMatrix.array];
      let [a, b] = [0, 0];
      for (let i = 0; i < n; i++) {
        const r = rayon(T, i, 1.2);
        if (r < 1.5) continue;
        if (r > SIMPLE) {
          pose(vrai, i, range[0].array, a, 4);
          pose(T, i, T, a++, 16);
        } else {
          pose(vrai, i, range[1].array, b, 4);
          pose(T, i, U, b++, 16);
        }
      }
      [m.count, loin.count] = [a, b];
      loin.instanceMatrix.needsUpdate = range[0].needsUpdate = range[1].needsUpdate = true;
    }
    for (const [k, m] of [noeuds, tapis].entries()) {
      const T = m.instanceMatrix.array;
      let a = 0;
      for (let i = 0; i < totaux[k]; i++) {
        const r = rayon(T, i, k ? 6 : 1.2);
        if (r > (k ? 1.5 : 4)) pose(T, i, T, a++, 16);
      }
      m.count = a;
    }
    for (const o of autos.G.children) o.visible = (o as THREE.InstancedMesh).count > 0;
  };
}
