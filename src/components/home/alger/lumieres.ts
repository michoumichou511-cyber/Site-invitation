// Lumière des rues le soir : une petite carte vue d'en haut, une tache par lampadaire, lue par le sol, les murs et les plantes.
import * as THREE from "three";
import type { Donnees } from "./donnees";

const N = 512;
/** Côté du carré vrai (m), le même que celui du sol peint. */
const COTE = 1040;

export function carteLampes(D: Donnees) {
  const T = new Float32Array(N * N);
  const pas = COTE / N;
  /** Tache de rayon r (m) et de force f au point x, y du plan (y au nord). */
  const tache = (x: number, y: number, r: number, f: number) => {
    const [cx, cy] = [(x + COTE / 2) / pas, (COTE / 2 - y) / pas];
    const k = Math.ceil(r / pas);
    for (let j = Math.max(0, Math.floor(cy - k)); j <= Math.min(N - 1, cy + k); j++)
      for (let i = Math.max(0, Math.floor(cx - k)); i <= Math.min(N - 1, cx + k); i++) {
        const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cy) / (r / pas);
        if (d < 1) T[j * N + i] += (f * (1 - d) * (1 - d)) / (1 + 5 * d * d);
      }
  };
  const L = D.lampes;
  const n = L.length / 4;
  for (let i = 0; i < n; i++)
    tache(L[i] / 20 - 600, L[n + i] / 20 - 600, 19, L[3 * n + i] === 65535 ? 0.75 : 1);
  // les deux lanternes et la cour éclairée, devant la maison
  const { p, cap } = D.meta.porte;
  const a = THREE.MathUtils.degToRad(cap);
  const [ca, sa] = [Math.cos(a), Math.sin(a)];
  const devant = (d: number, l: number, r: number, f: number) =>
    tache(p[0] + d * ca - l * sa, -p[2] + d * sa + l * ca, r, f);
  devant(3, 0, 26, 1.6);
  // la placette aussi : sans ces appliques, les murs voisins et le sol restaient des masses noires à l'arrivée
  for (const [d, l] of [
    [9, -9],
    [9, 9],
    [20, -10],
    [20, 10],
    [32, 0],
  ])
    devant(d, l, 24, 0.8);
  const t = new THREE.DataTexture(
    Uint8Array.from(T, (v) => 255 * (1 - Math.exp(-v * 0.9))),
    N,
    N,
    THREE.RedFormat,
  );
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
