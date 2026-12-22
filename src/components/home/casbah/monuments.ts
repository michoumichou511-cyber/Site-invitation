// Monuments modélisés d'après leurs photos (fonds André Raymond, Licence Ouverte) ; indices = ordre dans ville.json
import type { Atelier, Fiche } from "./atelier";
import type { Pt, V3 } from "./outils";

type Contexte = {
  A: Atelier;
  p: Pt[];
  f: Fiche;
  haut: number;
  top: number;
  para: number;
  bas: number;
  alt: (x: number, z: number) => number;
};
type Monument = { H?: number; k?: number; plein?: boolean; f(c: Contexte): void };

const V = (o: Pt, ex: number, ez: number, u: number, w: number): Pt => [
  o[0] + ex * u - ez * w,
  o[1] + ez * u + ex * w,
]; // repère : u le long de la façade, w vers l'intérieur
const M: Record<number, Monument> = {
  // Ketchaoua : pierre dorée, porche à trois arcs, deux tours carrées et minarets octogonaux, fronton arrondi
  361: {
    H: 12.5,
    k: 1.2,
    plein: true,
    f({ A, f, haut, top, bas, alt }) {
      const l = Math.hypot(-3.4, 21.6),
        ex = -3.4 / l,
        ez = 21.6 / l,
        o: Pt = [52.6, 0.4],
        q = (u: number, w: number) => V(o, ex, ez, u, w),
        h = haut,
        F = { ...f, k: 1.2 };
      for (const s of [-1, 1]) {
        const [x, z] = q(s * 8.3, 3.4),
          t = h + 14.5,
          c = A.boite(x, z, ex, ez, 3.7, 3.7, bas - 2, t, { ...F, ht: t - bas }, 0);
        A.boite(x, z, ex, ez, 4, 4, t, t + 0.45, F);
        A.creneaux(c, t + 0.45, F, 1.3, 1.1);
        const a = Math.atan2(ez, ex) + 0.3927;
        A.prisme(x, z, 2.9, 8, t, t + 7.2, F, 8, 2.75, a);
        A.prisme(x, z, 2.75, 8, t + 7.2, t + 8, F, 8, 3.7, a);
        A.prisme(x, z, 3.7, 8, t + 8, t + 9, F, 8, 3.7, a);
        const e = Array.from({ length: 8 }, (_, i): Pt => [
          x + Math.cos(a - (i / 8) * 6.28318) * 3.55,
          z + Math.sin(a - (i / 8) * 6.28318) * 3.55,
        ]);
        A.creneaux(e, t + 9, F, 0.85, 0.7);
        for (let i = 0; i < 8; i++) {
          const b = a + (i / 8) * 6.28318;
          A.prisme(x + Math.cos(b) * 2.1, z + Math.sin(b) * 2.1, 0.24, 6, t + 9, t + 12.4, F, 11);
        }
        A.prisme(x, z, 1.35, 8, t + 9, t + 12.4, F, 5, 1.35, a);
        A.prisme(x, z, 2.35, 8, t + 12.4, t + 13.4, F, 9, 2.35, a);
        A.prisme(x, z, 2.35, 8, t + 13.4, t + 13.9, F, 8, 2.8, a);
        A.prisme(x, z, 1.75, 12, t + 13.9, t + 15.4, F, 8, 1.7);
        A.dome(x, z, t + 15.4, 1.8, F, 8, 1.15, 16, 7);
        A.pointe(x, z, t + 17.3, 1.9, F);
      }
      const g = q(-4.75, 0.9),
        d = q(4.75, 0.9);
      A.arcade(d, g, 3, h + 4.4, h + 9.2, 1.32, 0.45, 1.1, F, 8, 9);
      for (let j = 0; j <= 3; j++) {
        const [x, z] = q(-4.75 + (9.5 * j) / 3, 1.35);
        A.prisme(x, z, 0.3, 10, h - 1, h + 3.9, F, 11, 0.24);
        A.prisme(x, z, 0.24, 8, h + 3.9, h + 4.45, F, 11, 0.5);
      }
      A.mur(q(4.7, 0.84), q(-4.7, 0.84), h + 7.5, h + 9, F, 9);
      const [bx, bz] = q(0, 1.2);
      A.boite(bx, bz, ex, ez, 4.7, 0.55, h + 9.2, h + 9.8, F);
      A.creneaux([q(4.6, 0.8), q(-4.6, 0.8)], h + 9.8, F, 1.1, 0.95);
      A.mur(q(4.7, 5.6), q(-4.7, 5.6), h - 1, h + 9.2, F, 5);
      A.plat([q(-4.7, 1), q(4.7, 1), q(4.7, 5.6), q(-4.7, 5.6)], [], h + 0.4, F, 11);
      for (let i = 0; i < 60; i++) {
        const [x, z] = q(0, -0.34 * i - 0.1),
          y = h + 0.35 - i * 0.2,
          g0 = alt(x, z);
        if (y < g0) break;
        A.boite(x, z, ex, ez, 4.6 + i * 0.07, 0.36, g0 - 1.5, y, F, 11, 11);
      }
      // fronton arrondi et longue nef voûtée
      const R = 5.6,
        n = 20,
        y = h + 10.6,
        cb = [-ez, ex];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI,
          b = ((i + 1) / n) * Math.PI,
          P = (t: number, w: number, r = R): V3 => {
            const [x, z] = q(Math.cos(t) * r, w);
            return [x, y + Math.sin(t) * r * 0.86, z];
          },
          c = (a + b) / 2;
        A.quad(
          P(a, 3.4, 0),
          P(a, 3.4),
          P(b, 3.4),
          P(b, 3.4, 0.001),
          [-cb[0], 0, -cb[1]],
          F,
          8,
          [0, 0],
          [0, 5],
          [1, 5],
          [1, 0],
        );
        A.quad(
          P(a, 3.4),
          P(b, 3.4),
          P(b, 46),
          P(a, 46),
          [ex * Math.cos(c), Math.sin(c), ez * Math.cos(c)],
          F,
          3,
          [i, 0],
          [i + 1, 0],
          [i + 1, 46],
          [i, 46],
        );
      }
      const [cx, cz] = q(0, 30);
      A.prisme(cx, cz, 6.4, 8, top, top + 4.6, F, 8, 6.4, 0.3927);
      A.prisme(cx, cz, 6.45, 8, top + 3.4, top + 4.3, F, 9, 6.45, 0.3927);
      A.dome(cx, cz, top + 4.6, 6, F, 8, 0.95, 32, 10);
      A.pointe(cx, cz, top + 10.2, 2.4, F);
      for (const s of [-1, 1])
        for (const w of [14, 22, 38]) {
          const [x, z] = q(s * 9, w);
          A.prisme(x, z, 2.5, 8, top, top + 1.5, F, 8, 2.5, 0.3927);
          A.dome(x, z, top + 1.5, 2.35, F, 8, 0.9, 16, 6);
        }
    },
  },
  // Djamaa El Djedid : grande coupole ovoïde blanche, voûtes en berceau, minaret carré à horloge
  3: {
    H: 8.5,
    k: 1,
    plein: true,
    f({ A, p, f, haut, top, para }) {
      const ex = 0.26,
        ez = 0.966,
        o: Pt = [229, 13],
        q = (u: number, w: number) => V(o, ex, ez, u, w),
        h = haut;
      A.creneaux([...p].reverse(), para, f, 1.3, 1);
      const voute = (u0: number, u1: number, w0: number, w1: number, R: number) => {
        const n = 14,
          long = Math.abs(u1 - u0) > Math.abs(w1 - w0),
          P = (t: number, s: number): V3 => {
            const c = Math.cos(t) * R,
              [x, z] = long
                ? q(u0 + (u1 - u0) * s, (w0 + w1) / 2 + c)
                : q((u0 + u1) / 2 + c, w0 + (w1 - w0) * s);
            return [x, top + Math.sin(t) * R * 0.95, z];
          };
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI,
            b = ((i + 1) / n) * Math.PI,
            c = (a + b) / 2,
            d = long ? [-ez, ex] : [ex, ez];
          A.quad(
            P(a, 0),
            P(b, 0),
            P(b, 1),
            P(a, 1),
            [d[0] * Math.cos(c), Math.sin(c), d[1] * Math.cos(c)],
            f,
            8,
            [i, 10],
            [i + 1, 10],
            [i + 1, 20],
            [i, 20],
          );
          for (const s of [0, 1]) {
            const m = P(Math.PI / 2, s);
            m[1] = top;
            const N: Pt = long ? [ex, ez] : [-ez, ex],
              g = s ? 1 : -1;
            A.quad(
              P(a, s),
              P(b, s),
              m,
              m,
              [N[0] * g, 0, N[1] * g],
              f,
              8,
              [0, 0],
              [1, 0],
              [1, 3],
              [0, 3],
            );
          }
        }
      };
      voute(-24, 18, -4.8, 4.8, 4.6);
      voute(-1.5, 9.5, -13, 13, 5.2);
      const [x, z] = q(4, 0);
      A.boite(x, z, ex, ez, 6.6, 6.6, top, top + 5.4, f);
      A.prisme(x, z, 6.5, 16, top + 5.4, top + 7.2, f, 8, 6.3);
      A.dome(x, z, top + 7.2, 6.2, f, 8, 1.08, 40, 14);
      A.pointe(x, z, top + 13.7, 2.8, f);
      for (const [u, w] of [
        [-5.5, -9],
        [-5.5, 9],
        [13.5, -9],
        [13.5, 9],
      ]) {
        const [a, b] = q(u, w);
        A.prisme(a, b, 3.1, 8, top, top + 1.6, f, 8, 3.1, 0.3927);
        A.dome(a, b, top + 1.6, 2.9, f, 8, 0.85, 20, 7);
      }
      const [mx, mz] = q(-17, 9.5),
        t = h + 24,
        c = A.boite(mx, mz, ex, ez, 2.9, 2.9, h, t, f);
      A.boite(mx, mz, ex, ez, 2.95, 2.95, t - 7.2, t - 2.2, { ...f, b: t - 25 }, 12);
      A.boite(mx, mz, ex, ez, 2.96, 2.96, t - 1.9, t - 0.3, f, 9);
      A.boite(mx, mz, ex, ez, 3.2, 3.2, t, t + 0.4, f);
      A.creneaux(c, t + 0.4, f, 1, 0.95);
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          A.prisme(...V([mx, mz], ex, ez, a * 1.1, b * 1.1), 0.22, 6, t, t + 3, f, 11);
      A.boite(mx, mz, ex, ez, 1.45, 1.45, t + 3, t + 3.9, f);
      A.dome(mx, mz, t + 3.9, 1.35, f, 8, 1.1, 16, 6);
      A.pointe(mx, mz, t + 5.3, 1.9, f);
    },
  },
  // Ali Betchine : grande coupole octogonale entourée de petites, minaret carré trapu
  359: {
    H: 9.5,
    k: 1,
    plein: true,
    f({ A, f, top, haut }) {
      const ex = 0.985,
        ez = -0.17,
        o: Pt = [126, -224],
        q = (u: number, w: number) => V(o, ex, ez, u, w),
        [x, z] = q(0, 0);
      A.prisme(x, z, 6.6, 8, top, top + 2.6, f, 8, 6.4, 0);
      A.dome(x, z, top + 2.6, 6.2, f, 8, 0.95, 8, 12);
      A.pointe(x, z, top + 8.4, 2, f);
      for (const u of [-9.5, 0, 9.5])
        for (const w of [-9, 9]) {
          const [a, b] = q(u, w);
          A.prisme(a, b, 2.5, 8, top, top + 1.1, f, 8, 2.5, 0);
          A.dome(a, b, top + 1.1, 2.35, f, 8, 0.85, 8, 6);
        }
      for (const u of [-9.5, 9.5]) {
        const [a, b] = q(u, 0);
        A.prisme(a, b, 2.5, 8, top, top + 1.1, f, 8, 2.5, 0);
        A.dome(a, b, top + 1.1, 2.35, f, 8, 0.85, 8, 6);
      }
      const [a, b] = q(11.5, -11.5),
        c = A.boite(a, b, ex, ez, 1.9, 1.9, haut, top + 8, f);
      A.boite(a, b, ex, ez, 1.95, 1.95, top + 6, top + 7.2, f, 9);
      A.creneaux(c, top + 8, f, 0.9, 0.8);
      A.boite(a, b, ex, ez, 0.9, 0.9, top + 8, top + 10.4, f);
      A.dome(a, b, top + 10.4, 1, f, 8, 1.1, 12, 5);
      A.pointe(a, b, top + 11.4, 1.3, f);
    },
  },
  // Grande Mosquée : nefs parallèles à toits de tuiles rouges, minaret carré à lanternon
  320: {
    H: 7,
    k: 1,
    f({ A, p, f, top, para, haut }) {
      A.creneaux([...p].reverse(), para, f, 1.4, 1);
      const ex = 0.88,
        ez = -0.47,
        q = (u: number, w: number) => V([322, -40], ex, ez, u, w);
      for (let i = -4; i <= 4; i++) {
        const u = i * 5,
          P = (d: number, w: number, y: number): V3 => {
            const [x, z] = q(u + d, w);
            return [x, top + y, z];
          };
        for (const s of [-1, 1])
          A.quad(
            P(s * 2.4, -9, 0),
            P(0, -9, 1.9),
            P(0, 12, 1.9),
            P(s * 2.4, 12, 0),
            [ex * s * 0.6, 0.8, ez * s * 0.6],
            f,
            3,
            [0, 0],
            [3, 0],
            [3, 21],
            [0, 21],
          );
        for (const w of [-9, 12])
          A.quad(
            P(-2.4, w, 0),
            P(2.4, w, 0),
            P(0, w, 1.9),
            P(0, w, 1.9),
            [-ez * Math.sign(w), 0, ex * Math.sign(w)],
            f,
            8,
          );
      }
      const [a, b] = [300, -34],
        c = A.boite(a, b, ex, ez, 2.4, 2.4, haut, top + 13, f);
      A.boite(a, b, ex, ez, 2.45, 2.45, top + 10.5, top + 12.3, f, 9);
      A.creneaux(c, top + 13, f, 1, 0.9);
      A.boite(a, b, ex, ez, 1.1, 1.1, top + 13, top + 16, f);
      A.dome(a, b, top + 16, 1.15, f, 8, 1.1, 12, 5);
      A.pointe(a, b, top + 17.2, 1.6, f);
    },
  },
};
export const monument = (n: number): Monument | undefined => M[n];
