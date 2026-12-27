// Le téléphone à sa vraie taille : posé sur la table, puis tenu devant les yeux du visiteur.
import * as THREE from "three";
import type { Vec } from "./donnees";
import { BOITIER, ECHELLE } from "./telephone";

/** Écran en hauteur : place gardée en bas pour les boutons (maison.css) et en haut, en pixels. */
const BARRE = 138;
const HAUT = 14;
/** Distance entre les yeux et le téléphone tenu, en mètres. */
const PRES = 0.2;

export type Yeux = {
  cam: THREE.Camera;
  /** Champ de la caméra une fois dans la chambre. */
  fov: number;
  L: number;
  H: number;
  rtl: boolean;
};
export type Vivant = {
  temps: number;
  souris: THREE.Vector2;
  appui: number;
  doigt: { x: number; y: number };
};

export function tenue() {
  const X = new THREE.Vector3();
  const Y = new THREE.Vector3();
  const N = new THREE.Vector3();
  const P = new THREE.Vector3();
  const Q = new THREE.Vector3();
  const plat = new THREE.Quaternion();
  const tenu = new THREE.Quaternion();
  const tour = new THREE.Quaternion();
  const e = new THREE.Euler();
  /** `lv` : 0 sur la table, 1 dans la main. */
  return (
    g: THREE.Object3D,
    lv: number,
    y: Yeux,
    v: Vivant,
    chambre: THREE.Matrix4,
    table?: Vec,
  ) => {
    const { L, H } = y;
    const large = L > H;
    const pan = Math.tan((y.fov * Math.PI) / 360);
    const place = Math.max(120, large ? H - 44 : H - BARRE - HAUT);
    const h = Math.min(place, ((L - (large ? 420 : 104)) * BOITIER[1]) / BOITIER[0]);
    const ech = ((h / H) * 2 * pan * PRES) / BOITIER[1];
    const milieu = large ? 0.5 : (HAUT + place / 2) / H;
    tenu.copy(y.cam.quaternion);
    X.set(1, 0, 0).applyQuaternion(tenu);
    Y.set(0, 1, 0).applyQuaternion(tenu);
    N.set(0, 0, 1).applyQuaternion(tenu);
    // écran large : un peu de côté, la carte des boutons est en face
    const cote = large ? (y.rtl ? 0.12 : -0.12) * Math.min(1, L / H - 1) : 0;
    Q.copy(y.cam.position)
      .addScaledVector(N, -PRES - v.appui * 0.0016)
      .addScaledVector(X, cote * 2 * pan * PRES)
      .addScaledVector(Y, (1 - 2 * milieu) * pan * PRES + Math.sin(v.temps * 0.9) * 0.0008);
    if (table) P.set(table[0], table[1] + 0.008, table[2]).applyMatrix4(chambre);
    else P.copy(Q).addScaledVector(N, -1.2).addScaledVector(Y, -0.9);
    plat.setFromRotationMatrix(chambre).multiply(tour.setFromEuler(e.set(-Math.PI / 2, 0, 0.16)));
    const a = lv * lv * (3 - 2 * lv);
    g.position.lerpVectors(P, Q, a).addScaledVector(Y, Math.sin(a * Math.PI) * 0.05);
    g.scale.setScalar(ECHELLE + (ech - ECHELLE) * a);
    // le boîtier bascule un peu autour du point touché
    e.set(
      v.doigt.y * v.appui * 0.035 + v.souris.y * 0.05,
      Math.sin(v.temps * 0.53) * 0.05 + v.souris.x * 0.12 - v.doigt.x * v.appui * 0.05,
      0,
    );
    g.quaternion.slerpQuaternions(plat, tenu.multiply(tour.setFromEuler(e)), a);
  };
}
