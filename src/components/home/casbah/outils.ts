// La Casbah : contours et relief réels (OpenStreetMap) ; hauteurs et façades reconstituées d'après photos.
export const E = 0.1; // 1 unité = 10 m
export type Pt = [number, number];
export type V3 = [number, number, number];
/** Relief (grille n × n, rayon r en mètres) et bâtiments : genre, étages, contour et cours en décimètres. */
export type Plan = {
  n: number;
  r: number;
  h: number[];
  b: [number, number, number[], number[][]][];
};
/** Bâtiment posé : contour, cours, hauteurs, ordre de construction et moment où il s'allume. */
export type Bati = {
  p: Pt[];
  T: Pt[][];
  top: number;
  haut: number;
  bas: number;
  para: number;
  k: number;
  S: number;
  cx: number;
  cz: number;
  r: number;
  o: number;
  l: number;
  n: number;
};
export type Uniformes = Record<string, { value: unknown }>;
export const rnd = (s: number) => {
  const x = Math.sin(s * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const aire = (p: Pt[]) =>
  p.reduce((s, a, i) => {
    const b = p[(i + 1) % p.length];
    return s + a[0] * b[1] - b[0] * a[1];
  }, 0) / 2;
export const dansPoly = (x: number, z: number, p: Pt[]) => {
  let d = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (
      p[i][1] > z !== p[j][1] > z &&
      x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]
    )
      d = !d;
  return d;
};
export function sol(D: Plan) {
  const st = (2 * D.r) / (D.n - 1);
  return (x: number, z: number) => {
    const u = Math.min(D.n - 1.001, Math.max(0, (x + D.r) / st)),
      v = Math.min(D.n - 1.001, Math.max(0, (z + D.r) / st));
    const i = u | 0,
      j = v | 0,
      a = u - i,
      b = v - j,
      h = (p: number, q: number) => D.h[q * D.n + p] / 10;
    return (
      (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) +
      (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b
    );
  };
}
