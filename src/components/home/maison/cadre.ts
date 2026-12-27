// Où sont les portes : trajets de la caméra, cadrage de la cour, étiquettes et porte sous le doigt.
import * as THREE from "three";
import type { Porte, Vue } from "./donnees";
import { repere } from "./lieux";

/** Points d'un trajet, dans la cour : devant la porte, regard, milieu du seuil, côté cour. */
export type Trajet = {
  M: THREE.Matrix4;
  devant: THREE.Vector3;
  vise: THREE.Vector3;
  seuil: THREE.Vector3;
  face: THREE.Vector3;
};
export function trajet(p: Porte): Trajet {
  const M = repere(p);
  const la = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(M);
  return {
    M,
    // à hauteur d'yeux : au-dessus de la balustrade pour les portes de l'étage
    devant: la(0, 1.65, 2.1),
    vise: la(0, 1.5, -1),
    seuil: la(0, 1.2, 0),
    face: new THREE.Vector3(0, 0, 1).transformDirection(M),
  };
}

/** Courbe douce entre trois points, sans rien créer à chaque image. */
export const courbe = (
  o: THREE.Vector3,
  a: THREE.Vector3,
  b: THREE.Vector3,
  c: THREE.Vector3,
  t: number,
) => {
  const u = 1 - t;
  return o.set(
    u * u * a.x + 2 * u * t * b.x + t * t * c.x,
    u * u * a.y + 2 * u * t * b.y + t * t * c.y,
    u * u * a.z + 2 * u * t * b.z + t * t * c.z,
  );
};

const N = new THREE.Vector3();
const degres = (t: number) => (Math.atan(t) * 360) / Math.PI;
/** Champ qui couvre l'écran sans bord vide. */
export const couvre = (v: Vue, aspect: number) =>
  degres(Math.tan((v.fov * Math.PI) / 360) * Math.min(1, v.aspect / aspect));

/** Le même, élargi s'il le faut pour garder toutes les portes dans le cadre. */
export function cadreCour(v: Vue, aspect: number, portes: readonly Porte[]) {
  let t = Math.tan((couvre(v, aspect) * Math.PI) / 360);
  const cam = new THREE.PerspectiveCamera();
  cam.position.set(...v.pos);
  cam.lookAt(...v.vers);
  cam.updateMatrixWorld(true);
  for (const p of portes) {
    const M = repere(p).premultiply(cam.matrixWorldInverse);
    for (const [x, y] of [
      [-0.62, 0.2],
      [0.62, 0.2],
      [0, 1.02],
    ]) {
      N.set(x * p.l, y * p.h, 0).applyMatrix4(M);
      t = Math.max(t, Math.abs(N.y / N.z) * 1.03, Math.abs(N.x / N.z / aspect) * 1.03);
    }
  }
  return degres(t);
}

/** Distance entre le mur des portes et l'arcade qui les précède, en mètres. */
const ARCADE = 1.7;
/** Pose chaque étiquette comme une enseigne, dans la bande claire au-dessus de l'arc : la porte reste nue. */
export function etiquettes(
  noms: readonly (HTMLElement | null)[],
  portes: readonly Porte[],
  trajets: readonly Trajet[],
  cam: THREE.Camera,
  L: number,
  H: number,
) {
  for (let i = 0; i < portes.length; i++) {
    const b = noms[i];
    if (!b) continue;
    N.set(0, portes[i].h * 1.36, ARCADE)
      .applyMatrix4(trajets[i].M)
      .project(cam);
    const x = ((N.x + 1) / 2) * L;
    const y = ((1 - N.y) / 2) * H;
    b.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
  }
}

/** Porte sous ce point de la toile (en pixels), ou -1. */
export function porteSous(
  x: number,
  y: number,
  portes: readonly Porte[],
  trajets: readonly Trajet[],
  cam: THREE.Camera,
  L: number,
  H: number,
) {
  let mieux = -1;
  let d = 1.15;
  portes.forEach((p, i) => {
    const point = (a: number, b: number) => {
      N.set(a, b, 0).applyMatrix4(trajets[i].M).project(cam);
      return [((N.x + 1) / 2) * L, ((1 - N.y) / 2) * H];
    };
    const [cx, cy] = point(0, p.h / 2);
    const demiL = Math.max(24, Math.abs(cx - point(p.l / 2, p.h / 2)[0]));
    const demiH = Math.max(24, Math.abs(cy - point(0, p.h)[1]));
    const n = Math.max(Math.abs(x - cx) / demiL, Math.abs(y - cy) / demiH);
    if (n < d) {
      d = n;
      mieux = i;
    }
  });
  return mieux;
}
