// Avant chaque image : ne garder que les plantes, objets et invités dans le champ et assez gros pour se voir. Plus petits,
// ils sont déjà peints dans la vue réaliste. (Idée essayée et mesurée par l'agent « outils3d ».)
import * as THREE from "three";

/** Rayon à l'écran (pixels) sous lequel un objet n'est plus dessiné : la photo, dessous, le montre déjà. */
const SEUIL = 2.5;
/** Rayon à l'écran sous lequel la version simple suffit. */
export const SIMPLE = 9;

/** taille : échelle propre de l'exemplaire i ; unite : 0,1 si le modèle est en mètres, 1 s'il est déjà en unités du site. */
export type Suivre = (
  m: THREE.Mesh,
  taille?: (i: number) => number,
  unite?: number,
  /** Rayons à l'écran entre lesquels ce modèle sert. */
  entre?: [number, number],
) => void;
type Lot = {
  m: THREE.Mesh<THREE.InstancedBufferGeometry>;
  /** Par exemplaire : centre et rayon. */
  S: Float32Array;
  att: THREE.InstancedBufferAttribute[];
  tout: Float32Array[];
  n: number;
  entre: [number, number];
};

export function tri() {
  const lots: Lot[] = [];
  const F = new THREE.Frustum();
  const M = new THREE.Matrix4();
  const avant = new Float64Array(17);
  const suivre: Suivre = (mesh, taille = () => 1, unite = 0.1, entre = [SEUIL, Infinity]) => {
    const m = mesh as Lot["m"];
    const g = m.geometry;
    g.computeBoundingSphere();
    const s = g.boundingSphere!;
    const att = Object.values(g.attributes).filter(
      (a): a is THREE.InstancedBufferAttribute => a instanceof THREE.InstancedBufferAttribute,
    );
    for (const a of att) a.setUsage(THREE.DynamicDrawUsage);
    const O = g.attributes.aO.array;
    const n = g.instanceCount;
    const S = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const k = unite * taille(i);
      const r = (s.radius + Math.hypot(s.center.x, s.center.z)) * k;
      S.set([O[i * 4], O[i * 4 + 1] + s.center.y * k, O[i * 4 + 2], r], i * 4);
    }
    lots.push({ m, S, att, tout: att.map((a) => Float32Array.from(a.array)), n, entre });
    avant[16] = 0; // nouveau lot : à trier même si la caméra n'a pas bougé
  };
  return {
    suivre,
    /** ech : pixels pour une unité vue à une unité de distance. */
    trier(cam: THREE.Camera, ech: number) {
      M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      let pareil = avant[16] === ech;
      for (let i = 0; i < 16; i++) {
        if (Math.abs(avant[i] - M.elements[i]) > 1e-7) pareil = false;
        avant[i] = M.elements[i];
      }
      avant[16] = ech;
      if (pareil) return;
      F.setFromProjectionMatrix(M);
      const P = F.planes.flatMap((p) => [p.normal.x, p.normal.y, p.normal.z, p.constant]);
      const { x: cx, y: cy, z: cz } = cam.position;
      for (const { m, S, att, tout, n, entre } of lots) {
        const [petit, gros] = entre.map((v) => (ech / v) ** 2);
        let k = 0;
        boucle: for (let i = 0; i < n; i++) {
          const [x, y, z, r] = [S[i * 4], S[i * 4 + 1], S[i * 4 + 2], S[i * 4 + 3]];
          const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy) + (z - cz) * (z - cz);
          if (r * r * petit < d2 || r * r * gros >= d2) continue;
          for (let q = 0; q < 24; q += 4)
            if (P[q] * x + P[q + 1] * y + P[q + 2] * z + P[q + 3] < -r) continue boucle;
          for (let a = 0; a < att.length; a++) {
            const w = att[a].itemSize;
            for (let c = 0; c < w; c++) att[a].array[k * w + c] = tout[a][i * w + c];
          }
          k++;
        }
        m.geometry.instanceCount = k;
        m.visible = k > 0;
        for (const a of att) {
          a.clearUpdateRanges();
          a.addUpdateRange(0, k * a.itemSize);
          a.needsUpdate = true;
        }
      }
    },
  };
}
