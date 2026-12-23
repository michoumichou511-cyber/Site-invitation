import { atelier, type Fiche } from "./atelier";
import { monument } from "./monuments";
import { aire, dansPoly, E, rnd, sol, type Bati, type Plan, type Pt, type V3 } from "./outils";

export type Cour = { x: number; z: number; y: number; top: number; S: number };

/**
 * La Casbah d'Alger : contours et relief réels (© contributeurs OpenStreetMap, Terrain Tiles) ;
 * hauteurs et façades reconstituées, monuments d'après photos (monuments.ts).
 */
export function batiments(D: Plan, habillees: ReadonlySet<number> = new Set()) {
  const alt = sol(D),
    A = atelier(420000),
    palais: Record<number, Cour> = {},
    meta: Bati[] = [],
    { mur, plat, boite, quad, prisme, dome, arcade } = A;
  const paires = (a: number[]) => {
    const r: Pt[] = [];
    for (let i = 0; i < a.length; i += 2) r.push([a[i] / 10, a[i + 1] / 10]);
    return r;
  };
  D.b.forEach(([k, niv, pts, trous], n) => {
    const p = paires(pts);
    if (aire(p) < 0) p.reverse();
    let T = trous.map(paires).filter((h) => h.length > 2);
    T.forEach((h) => aire(h) > 0 && h.reverse());
    const S = Math.abs(aire(p)),
      cx = p.reduce((s, q) => s + q[0], 0) / p.length,
      cz = p.reduce((s, q) => s + q[1], 0) / p.length;
    const hs = p.map((q) => alt(q[0], q[1])),
      bas = Math.min(...hs) - 1,
      haut = Math.max(...hs),
      M = monument(n);
    const immeuble = k === 0 && (S > 260 || (cx > 45 && S > 110)),
      f: Fiche = { r: rnd(n + 1), o: 0, b: bas, l: 0, k: immeuble ? 0.5 : k };
    f.o = Math.min(
      1,
      Math.max(0, 1.02 - Math.hypot(cx, cz) / D.r + (f.r - 0.5) * 0.14), // du bord vers le cœur
    );
    let H = niv
      ? niv * 3.4
      : k === 1
        ? 9
        : k >= 2
          ? 11.5
          : S < 35
            ? 5.5 + f.r * 3
            : 7 + rnd(n + 9) * 5;
    if (immeuble) H = Math.max(H, 11.4 + 3.4 * Math.floor(rnd(n + 4) * 2.2));
    if (k === 3) H = 11.6;
    // maison habillée de pièces en relief : ses fenêtres peintes ne servent plus que de loin
    const nue = habillees.has(n);
    if (nue) f.k += 0.05;
    if (M?.H) {
      H = M.H;
      f.k = M.k ?? f.k;
    }
    const top = haut + H,
      para = top + (k === 1 ? 1.3 : 0.95);
    f.ht = para - bas;
    if (!T.length && S > 110 && k !== 1) {
      const c = p.map((q): Pt => [cx + (q[0] - cx) * 0.3, cz + (q[1] - cz) * 0.3]);
      if (dansPoly(cx, cz, p)) T = [c.reverse()];
    }
    if (M?.plein) T = [];
    meta.push({ p, T, top, haut, bas, para, k, S, cx, cz, r: f.r, o: f.o, l: f.l, n });
    let u = 0;
    for (let i = 0; i < p.length; i++) {
      const a = p[i],
        b = p[(i + 1) % p.length];
      mur(b, a, bas, para, f, 0, u);
      u += Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    // corniche en saillie et acrotère
    const m = p.length,
      decale = (e: number) =>
        p.map((q, i): Pt => {
          const a = p[(i + m - 1) % m],
            b = p[(i + 1) % m],
            ax = q[0] - a[0],
            az = q[1] - a[1],
            bx = b[0] - q[0],
            bz = b[1] - q[1],
            la = Math.hypot(ax, az) || 1,
            lb = Math.hypot(bx, bz) || 1,
            nx = -az / la - bz / lb,
            nz = ax / la + bx / lb,
            l = Math.hypot(nx, nz) || 1;
          return [q[0] + (nx / l) * e, q[1] + (nz / l) * e];
        });
    const int = decale(0.42);
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % m,
        w = (q: Pt): V3 => [q[0], para, q[1]];
      quad(w(p[i]), w(p[j]), w(int[j]), w(int[i]), [0, 1, 0], f, 6, p[i], p[j], int[j], int[i]);
      mur(int[i], int[j], top, para, f, 6);
    }
    if (immeuble) {
      const ex = decale(-0.38),
        y = para - 0.75;
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % m,
          w = (q: Pt, h: number): V3 => [q[0], h, q[1]];
        mur(ex[j], ex[i], y, y + 0.32, f, 8);
        quad(
          w(p[i], y + 0.32),
          w(p[j], y + 0.32),
          w(ex[j], y + 0.32),
          w(ex[i], y + 0.32),
          [0, 1, 0],
          f,
          8,
          p[i],
          p[j],
          ex[j],
          ex[i],
        );
        quad(
          w(p[i], y),
          w(p[j], y),
          w(ex[j], y),
          w(ex[i], y),
          [0, -1, 0],
          f,
          8,
          p[i],
          p[j],
          ex[j],
          ex[i],
        );
      }
    }
    plat(int, T, top, f);
    if (k >= 2 && T.length) {
      // palais : vraie galerie à deux étages autour de la cour
      const e = k === 3 ? 2.1 : 1.3;
      for (const h of T) {
        const hx = h.reduce((s, q) => s + q[0], 0) / h.length,
          hz = h.reduce((s, q) => s + q[1], 0) / h.length,
          X = h.map((q): Pt => {
            const d = Math.hypot(q[0] - hx, q[1] - hz);
            return [hx + ((q[0] - hx) * (d + e)) / d, hz + ((q[1] - hz) * (d + e)) / d];
          }),
          ec = H / 11.5;
        for (let i = 0; i < h.length; i++) {
          const a = h[i],
            b = h[(i + 1) % h.length],
            l = Math.hypot(b[0] - a[0], b[1] - a[1]);
          mur(X[(i + 1) % h.length], X[i], haut + 0.2, top, f, 5);
          if (l < 1.6) {
            mur(b, a, haut + 0.2, para, f, 8);
            continue;
          }
          const nb = Math.max(1, Math.round(l / 2.8)),
            r = Math.min(1.12, (l / nb) * 0.39);
          for (const [y0, yt, zc] of [
            [haut + 2.3 * ec, haut + 5 * ec, 0.6],
            [haut + 7 * ec, para, 0.5],
          ]) {
            arcade(b, a, nb, y0, yt, r, zc * (r / 1.12), 0.35, f);
            for (let j = 0; j <= nb; j++) {
              const x = b[0] + ((a[0] - b[0]) * j) / nb,
                z = b[1] + ((a[1] - b[1]) * j) / nb;
              prisme(
                x,
                z,
                0.17,
                8,
                y0 === haut + 2.3 * ec ? haut + 0.2 : haut + 5 * ec,
                y0 - 0.25,
                f,
                11,
                0.13,
              );
              prisme(x, z, 0.16, 8, y0 - 0.25, y0 + 0.05, f, 11, 0.27);
            }
          }
          const q = 0.04,
            nx = -(a[1] - b[1]) / l,
            nz = (a[0] - b[0]) / l,
            d = (o: Pt): Pt => [o[0] + nx * q, o[1] + nz * q];
          mur(d(b), d(a), haut + 4.45 * ec, haut + 4.95 * ec, f, 9);
          mur(d(b), d(a), para - 1.05, para - 0.45, f, 9);
          mur(d(b), d(a), haut + 5.05 * ec, haut + 6 * ec, f, 2);
          const t = 0.55,
            D1 = (o: Pt, y: number, g: number): V3 => [o[0] + nx * g, y, o[1] + nz * g];
          quad(
            D1(b, para + 0.3, -0.2),
            D1(a, para + 0.3, -0.2),
            D1(a, para - 0.05, t),
            D1(b, para - 0.05, t),
            [nx * 0.5, 0.86, nz * 0.5],
            f,
            10,
            [0, 0],
            [l, 0],
            [l, 1],
            [0, 1],
          );
        }
        plat([...X].reverse(), [], haut + 0.2, f, 7);
        try {
          plat([...X].reverse(), [h], haut + 5 * ec, f, 7);
        } catch {
          /* cour trop irrégulière */
        }
        const h0 = palais[k];
        if (!h0 || Math.abs(aire(h)) > h0.S)
          palais[k] = { x: hx * E, z: hz * E, y: haut * E, top: para * E, S: Math.abs(aire(h)) };
      }
    } else
      for (const h of T) {
        for (let i = 0; i < h.length; i++) mur(h[(i + 1) % h.length], h[i], haut + 0.2, para, f, 5);
        plat([...h].reverse(), [], haut + 0.2, f, 7);
      }
    let L = 0,
      e = 0;
    for (let i = 0; i < m; i++) {
      const l = Math.hypot(p[(i + 1) % m][0] - p[i][0], p[(i + 1) % m][1] - p[i][1]);
      if (l > L) {
        L = l;
        e = i;
      }
    }
    const a = p[e],
      b = p[(e + 1) % m],
      dx = (b[0] - a[0]) / L,
      dz = (b[1] - a[1]) / L,
      inx = -dz,
      inz = dx;
    if (k === 0 && S > 45 && !nue) {
      // édicule d'escalier et encorbellement sur rondins (kbou)
      const t = 0.2 + f.r * 0.6,
        x = a[0] + dx * L * t + inx * 2.4,
        z = a[1] + dz * L * t + inz * 2.4;
      if (dansPoly(x, z, p) && !T.some((h) => dansPoly(x, z, h))) {
        boite(x, z, dx, dz, 1.5, 1.3, top, top + 2.3, f);
        boite(x, z, dx, dz, 1.62, 1.42, top + 2.3, top + 2.45, f, 8);
        boite(x + inx * 1.31, z + inz * 1.31, dx, dz, 0.42, 0.03, top, top + 1.95, f, 2, 2);
      }
      if (!immeuble && rnd(n + 3) > 0.35 && L > 5) {
        const w = Math.min(2.3, L * 0.24),
          t2 = 0.3 + rnd(n + 5) * 0.4,
          X = a[0] + dx * L * t2 - inx * 0.5,
          Z = a[1] + dz * L * t2 - inz * 0.5,
          y = haut + 3;
        boite(X, Z, dx, dz, w, 0.62, y, Math.min(top - 0.6, y + 4.2), f, 0);
        for (let i = 0; i < 6; i++) {
          const q = (i / 2.5 - 1) * 0.9 * w;
          boite(X + dx * q, Z + dz * q, dx, dz, 0.09, 0.72, y - 0.26, y, f, 2, 2);
        }
      }
    }
    if (M) M.f({ A, p, f, haut, top, para, bas, alt });
    else if (k === 1) {
      const r = Math.min(5.6, Math.sqrt(S) * 0.17);
      prisme(cx, cz, r * 1.1, 8, top, top + r * 0.55, f, 8, r * 1.1, 0.3927);
      dome(cx, cz, top + r * 0.55, r, f);
      A.pointe(cx, cz, top + r * 1.6, 1.6, f);
      const X = a[0] + dx * 2.6 + inx * 2.6,
        Z = a[1] + dz * 2.6 + inz * 2.6,
        g = Math.min(1.8, Math.sqrt(S) * 0.09),
        hh = top + 9 + Math.sqrt(S) * 0.18,
        c = boite(X, Z, dx, dz, g, g, top - 2, hh, f);
      boite(X, Z, dx, dz, g * 1.06, g * 1.06, hh - 1.6, hh - 0.5, f, 9);
      boite(X, Z, dx, dz, g * 1.2, g * 1.2, hh, hh + 0.4, f);
      A.creneaux(c, hh + 0.4, f, 0.9, 0.7);
      boite(X, Z, dx, dz, g * 0.5, g * 0.5, hh, hh + 2.8, f);
      dome(X, Z, hh + 2.8, g * 0.56, f, 8, 1.1, 12, 5);
      A.pointe(X, Z, hh + 3.3, 1.3, f);
    }
  });
  return { g: A.fini(), palais, meta };
}
