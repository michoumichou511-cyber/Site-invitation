import * as THREE from "three";
import { E, type Pt, type V3 } from "./outils";

/** Réglages d'une pièce : hasard r, ordre o, base b, allumage l, sorte k, hauteur de mur ht. */
export type Fiche = { r: number; o: number; b: number; l: number; k: number; ht?: number };
export type Atelier = ReturnType<typeof atelier>;

// Outils de construction. aU = (longueur m, hauteur m, genre + 16 × hauteur du mur, hasard) ; aI = (ordre, base, allumage, sorte)
// genres : 0 façade 1 toit 2 bois 3 tuile rouge 4 or 5 mur de cour 6 acrotère 7 sol de cour 8 mur uni 9 faïence 10 tuile verte 11 marbre 12 horloge
export function atelier(max: number) {
  const P = new Float32Array(max * 9),
    N = new Int8Array(max * 9),
    U = new Float32Array(max * 12),
    I = new Float32Array(max * 12);
  let v = 0;
  const pt = (p: V3, n: V3, u: Pt, f: Fiche, g: number) => {
    // appelé un million de fois : écrit case par case, sans créer de tableau
    const a = v * 3,
      b = v * 4;
    P[a] = p[0] * E;
    P[a + 1] = p[1] * E;
    P[a + 2] = p[2] * E;
    N[a] = n[0] * 127;
    N[a + 1] = n[1] * 127;
    N[a + 2] = n[2] * 127;
    U[b] = u[0];
    U[b + 1] = u[1];
    U[b + 2] = g + 16 * Math.round(f.ht || 0);
    U[b + 3] = f.r;
    I[b] = f.o;
    I[b + 1] = f.b * E;
    I[b + 2] = f.l;
    I[b + 3] = f.k;
    v++;
  };
  const tri = (a: V3, b: V3, c: V3, n: V3, ua: Pt, ub: Pt, uc: Pt, f: Fiche, g: number) => {
    pt(a, n, ua, f, g);
    pt(b, n, ub, f, g);
    pt(c, n, uc, f, g);
  };
  // quadrilatère : l'ordre des sommets suit la normale
  const quad = (
    a: V3,
    b: V3,
    c: V3,
    d: V3,
    n: V3,
    f: Fiche,
    g: number,
    ua: Pt = [0, 0],
    ub: Pt = [1, 0],
    uc: Pt = [1, 1],
    ud: Pt = [0, 1],
  ) => {
    const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      y = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
      k =
        (x[1] * y[2] - x[2] * y[1]) * n[0] +
        (x[2] * y[0] - x[0] * y[2]) * n[1] +
        (x[0] * y[1] - x[1] * y[0]) * n[2];
    if (k >= 0) {
      tri(a, b, c, n, ua, ub, uc, f, g);
      tri(a, c, d, n, ua, uc, ud, f, g);
    } else {
      tri(a, c, b, n, ua, uc, ub, f, g);
      tri(a, d, c, n, ua, ud, uc, f, g);
    }
  };
  const mur = (a: Pt, b: Pt, y0: number, y1: number, f: Fiche, g = 0, u0 = 0) => {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      L = Math.hypot(dx, dz);
    if (L < 0.05) return;
    quad(
      [a[0], y0, a[1]],
      [b[0], y0, b[1]],
      [b[0], y1, b[1]],
      [a[0], y1, a[1]],
      [-dz / L, 0, dx / L],
      f,
      g,
      [u0, y0 - f.b],
      [u0 + L, y0 - f.b],
      [u0 + L, y1 - f.b],
      [u0, y1 - f.b],
    );
  };
  const plat = (p: Pt[], trous: Pt[][], y: number, f: Fiche, g = 1) => {
    const V = (q: Pt) => new THREE.Vector2(q[0], q[1]),
      tous = [...p, ...trous.flat()];
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(
      p.map(V),
      trous.map((h) => h.map(V)),
    )) {
      const A = tous[a],
        B = tous[b],
        C = tous[d];
      if (!A || !B || !C) continue;
      const q =
        (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0 ? [A, C, B] : [A, B, C];
      const [q0, q1, q2] = q,
        W = (w: Pt): V3 => [w[0], y, w[1]];
      tri(W(q0), W(q1), W(q2), [0, 1, 0], q0, q1, q2, f, g);
    }
  };
  const boite = (
    cx: number,
    cz: number,
    dx: number,
    dz: number,
    lx: number,
    lz: number,
    y0: number,
    y1: number,
    f: Fiche,
    g = 8,
    gt = 1,
  ) => {
    const c = [
      [-lx, -lz],
      [lx, -lz],
      [lx, lz],
      [-lx, lz],
    ].map(([a, b]): Pt => [cx + dx * a - dz * b, cz + dz * a + dx * b]);
    for (let i = 0; i < 4; i++) mur(c[(i + 1) % 4], c[i], y0, y1, f, g);
    plat(c, [], y1, f, gt);
    return c;
  };
  const prisme = (
    cx: number,
    cz: number,
    r: number,
    n: number,
    y0: number,
    y1: number,
    f: Fiche,
    g = 8,
    r2 = r,
    a0 = 0,
    gt = 1,
  ) => {
    const q = (i: number, k: number): Pt => {
        const a = a0 + (i / n) * 6.28318;
        return [cx + Math.cos(a) * k, cz + Math.sin(a) * k];
      },
      cote = 2 * r * Math.sin(Math.PI / n);
    for (let i = 0; i < n; i++) {
      const a = q(i, r),
        b = q(i + 1, r),
        c = q(i + 1, r2),
        d = q(i, r2),
        m = a0 + ((i + 0.5) / n) * 6.28318,
        s = (r - r2) / Math.max(0.1, y1 - y0),
        l = Math.hypot(1, s);
      quad(
        [a[0], y0, a[1]],
        [b[0], y0, b[1]],
        [c[0], y1, c[1]],
        [d[0], y1, d[1]],
        [Math.cos(m) / l, s / l, Math.sin(m) / l],
        f,
        g,
        [(i + 1) * cote, y0 - f.b],
        [i * cote, y0 - f.b],
        [i * cote, y1 - f.b],
        [(i + 1) * cote, y1 - f.b],
      );
    }
    if (r2 > 0.05)
      plat(
        Array.from({ length: n }, (_, i) => q(i, r2)),
        [],
        y1,
        f,
        gt,
      );
  };
  const dome = (
    cx: number,
    cz: number,
    y: number,
    r: number,
    f: Fiche,
    g = 8,
    e = 1.05,
    m = 24,
    k = 9,
  ) => {
    const p = (i: number, j: number): V3 => {
        const a = (i / m) * 6.28318,
          b = (j / k) * 1.5708;
        return [
          cx + Math.cos(a) * Math.cos(b) * r,
          y + Math.sin(b) * r * e,
          cz + Math.sin(a) * Math.cos(b) * r,
        ];
      },
      nn = (i: number, j: number): V3 => {
        const a = (i / m) * 6.28318,
          b = (j / k) * 1.5708;
        return [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)];
      };
    const w = (i: number, j: number): [V3, V3, Pt, Fiche, number] => [
      p(i, j),
      nn(i, j),
      [(i / m) * 6.28 * r, 20 + (j / k) * r * 1.57],
      f,
      g,
    ];
    for (let i = 0; i < m; i++)
      for (let j = 0; j < k; j++) {
        pt(...w(i, j));
        pt(...w(i + 1, j + 1));
        pt(...w(i + 1, j));
        if (j < k - 1) {
          pt(...w(i, j));
          pt(...w(i, j + 1));
          pt(...w(i + 1, j + 1));
        }
      }
  };
  const pointe = (x: number, z: number, y: number, h: number, f: Fiche) => {
    prisme(x, z, 0.07, 5, y, y + h, f, 4, 0.03);
    for (const [t, r] of [
      [0.2, 0.26],
      [0.48, 0.19],
      [0.7, 0.13],
    ]) {
      dome(x, z, y + h * t, r, f, 4, 1, 8, 3);
    }
  };
  // mur percé d'arcs outrepassés entre A et B, face vers la gauche de A->B
  const arcade = (
    A: Pt,
    B: Pt,
    nb: number,
    y0: number,
    yt: number,
    r: number,
    zc: number,
    ep: number,
    f: Fiche,
    g = 8,
    gi = 8,
  ) => {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]),
      ex = (B[0] - A[0]) / L,
      ez = (B[1] - A[1]) / L,
      n: V3 = [-ez, 0, ex],
      w = L / nb,
      zm = y0 + zc,
      a0 = Math.asin(-Math.min(0.95, zc / r)),
      K = 18,
      W = (u: number, y: number, p = 0): V3 => [
        A[0] + ex * u - n[0] * p,
        y,
        A[1] + ez * u - n[2] * p,
      ];
    for (let i = 0; i < nb; i++) {
      const c = w * (i + 0.5),
        co = Math.atan2(yt - zm, w / 2),
        an: number[] = [co, Math.PI - co];
      for (let k = 0; k <= K; k++) an.push(a0 + ((Math.PI - 2 * a0) * k) / K);
      an.sort((x, y) => x - y);
      const q = an.map((a, j): [Pt, Pt, number, number] => {
        const C = Math.cos(a),
          S = Math.sin(a),
          t = Math.min(
            Math.abs(C) > 1e-5 ? w / 2 / Math.abs(C) : 1e9,
            S > 1e-5 ? (yt - zm) / S : 1e9,
          ),
          ar: Pt = [c + r * C, Math.max(y0, zm + r * S)];
        return [
          ar,
          j === 0
            ? [c + w / 2, y0]
            : j === an.length - 1
              ? [c - w / 2, y0]
              : [c + C * t, Math.max(y0, zm + S * t)],
          C,
          S,
        ];
      });
      for (let j = 0; j < q.length - 1; j++) {
        const [a, b, C, S] = q[j],
          [d, e] = q[j + 1],
          uv = (o: Pt): Pt => [o[0], o[1] - f.b];
        quad(W(...a), W(...b), W(...e), W(...d), n, f, g, uv(a), uv(b), uv(e), uv(d));
        quad(
          W(...a),
          W(...d),
          W(...d, ep),
          W(...a, ep),
          [-ex * C, -S, -ez * C],
          f,
          gi,
          [0, j],
          [0, j + 1],
          [ep, j + 1],
          [ep, j],
        );
      }
    }
    return { W, w, n, ex, ez };
  };
  const creneaux = (p: Pt[], y: number, f: Fiche, pas = 1.25, h = 0.85) => {
    for (let i = 0; i < p.length; i++) {
      const a = p[i],
        b = p[(i + 1) % p.length],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        k = Math.floor(L / pas);
      for (let j = 0; j < k; j++) {
        const t = (j + 0.5) / k,
          x = a[0] + (b[0] - a[0]) * t,
          z = a[1] + (b[1] - a[1]) * t,
          dx = (b[0] - a[0]) / L,
          dz = (b[1] - a[1]) / L;
        boite(x, z, dx, dz, pas * 0.29, 0.17, y, y + h * 0.7, f);
        boite(x, z, dx, dz, pas * 0.15, 0.15, y + h * 0.7, y + h, f);
      }
    }
  };
  const fini = () => {
    const g = new THREE.BufferGeometry(),
      a = (T: Float32Array | Int8Array, k: number, n = false) =>
        new THREE.BufferAttribute(T.slice(0, v * k), k, n);
    g.setAttribute("position", a(P, 3));
    g.setAttribute("normal", a(N, 3, true));
    g.setAttribute("aU", a(U, 4));
    g.setAttribute("aI", a(I, 4));
    g.computeBoundingSphere();
    return g;
  };
  return {
    tri,
    quad,
    mur,
    plat,
    boite,
    prisme,
    dome,
    pointe,
    arcade,
    creneaux,
    fini,
    nb: () => v / 3,
  };
}
