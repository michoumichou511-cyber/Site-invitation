// La ville qui vit et qui répond au visiteur : rues, voitures, arbres, ciel, et ce qu'il déclenche avec ses doigts.
import * as THREE from "three";
import { feux } from "./gestes";
import { arbres, voute } from "./nature";
import type { Bati, Plan, Uniformes } from "./outils";
import { relief, rues, type Routes } from "./routes";
import { voitures } from "./voitures";

/** Durée (secondes) pendant laquelle les maisons touchées restent allumées. */
const TENUE = 7;
const ss = (a: number, b: number, x: number) => {
  const q = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return q * q * (3 - 2 * q);
};

export function vivant(
  D: Plan,
  R: Routes,
  meta: Bati[],
  u: Uniformes,
  quand: (x: number, z: number) => number,
  passage: THREE.Vector3[],
  telephone: boolean,
) {
  const haut = relief(D);
  const G = new THREE.Group();
  const autos = voitures(R, haut, u, telephone);
  const artifice = feux();
  const ciel = voute(u);
  // Sous le vol de l'enveloppe, la ville est déjà habillée de vraies images : pas d'arbre ajouté devant.
  const loin = (x: number, z: number) =>
    passage.every((p) => Math.hypot(p.x * 10 - x, p.z * 10 - z) > 42);
  G.add(rues(R, haut, u, quand), arbres(R, meta, haut, D.r, loin), autos.G, artifice.m, ciel.m);

  const onde = u.uOnde.value as THREE.Vector4;
  const rayon = new THREE.Raycaster();
  const p = new THREE.Vector3();
  let touche = -99;
  let tour = 0;
  let elan = 0;
  let nuitVoulue = 0;
  let nuit = 0;
  let avant = 0;
  return {
    G,
    ciel: ciel.c,
    /** Angle ajouté par le visiteur, et nuit demandée (0 → 1). */
    get tour() {
      return tour;
    },
    get nuit() {
      return nuit;
    },
    tourne(dx: number) {
      tour += dx;
      elan = dx * 0.55 + elan * 0.45;
    },
    veutNuit(oui: boolean) {
      nuitVoulue = oui ? 1 : 0;
    },
    /** Point touché (−1 → 1) : les maisons s'allument en onde, un feu d'artifice part, la voiture klaxonne. */
    touche(x: number, y: number, cam: THREE.Camera, T: number) {
      rayon.setFromCamera(new THREE.Vector2(x, y), cam);
      const { origin: o, direction: d } = rayon.ray;
      for (let s = 0.5; s < 170; s += 0.25) {
        p.copy(o).addScaledVector(d, s);
        const r = Math.hypot(p.x, p.z) * 10;
        if (r > D.r) continue;
        if (p.y > (haut(p.x * 10, p.z * 10) + 4) / 10) continue;
        const auto = autos.klaxonne(p, Math.min(2, s * 0.03), T);
        if (auto) p.copy(auto);
        onde.set(p.x, p.z, 0, 1);
        touche = T;
        artifice.lance(p, T);
        return;
      }
    },
    anime(T: number, t: number, soir: number, uEch: number) {
      const dt = Math.min(0.1, Math.max(0, T - avant));
      avant = T;
      tour += elan * dt * 14;
      elan *= Math.exp(-dt * 4.2);
      nuit += (nuitVoulue - nuit) * (1 - Math.exp(-dt * 2.6));
      const b = T - touche;
      onde.z = b * 7.5;
      onde.w = b < 0 || b > TENUE ? 0 : 1 - ss(TENUE * 0.55, TENUE, b);
      autos.roule(T, 2.1 - 0.85 * ss(0.27, 0.4, t), soir);
      artifice.anime(T, uEch);
    },
  };
}
