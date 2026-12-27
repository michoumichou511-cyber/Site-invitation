// Bâtit la forme légère : façades et toits du vrai plan, relief, quais, mer, plantes, immeubles d'alentour.
import * as THREE from "three";
import { E } from "../casbah/outils";
import type { Donnees } from "./donnees";
import type { matieres } from "./matiere";
import { objets } from "./objets";
import { plantes } from "./plantes";
import type { Suivre } from "./tri";

type P2 = [number, number];
type P3 = [number, number, number];
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** Tableaux typés qui grandissent : deux cent mille sommets sans ramasse-miettes. */
function atelier(max: number) {
  const P = new Float32Array(max * 3);
  const N = new Int8Array(max * 3);
  const U = new Float32Array(max * 4);
  const C = new Uint8Array(max * 4);
  const I = new Uint32Array(max * 2);
  let v = 0;
  let k = 0;
  const pt = (p: P3, n: P3, u: number[], c: number[], sorte: number) => {
    P.set([p[0] * E, p[1] * E, p[2] * E], v * 3);
    N.set([n[0] * 127, n[1] * 127, n[2] * 127], v * 3);
    U.set(u, v * 4);
    C.set([c[0], c[1], c[2], sorte], v * 4);
    return v++;
  };
  const tri = (a: number, b: number, c: number) => {
    I[k++] = a;
    I[k++] = b;
    I[k++] = c;
  };
  return {
    pt,
    tri,
    /** Mur vertical de a vers b, dehors à droite du sens de marche vu du ciel (contour direct, z vers le sud). */
    mur(
      a: P2,
      b: P2,
      y0: number,
      y1: number,
      sol: number,
      nb: number,
      h: number,
      s: number,
      c: number[],
      sorte: number,
      retour = 1,
    ) {
      const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
      const l = Math.hypot(dx, dz) || 1;
      const n: P3 = [(-dz / l) * retour, 0, (dx / l) * retour];
      const q = [
        pt([a[0], y0, a[1]], n, [0, (y0 - sol) / h, y0 - sol, s], c, sorte),
        pt([b[0], y0, b[1]], n, [nb, (y0 - sol) / h, y0 - sol, s], c, sorte),
        pt([b[0], y1, b[1]], n, [nb, (y1 - sol) / h, y1 - sol, s], c, sorte),
        pt([a[0], y1, a[1]], n, [0, (y1 - sol) / h, y1 - sol, s], c, sorte),
      ];
      if (retour > 0) {
        tri(q[0], q[1], q[2]);
        tri(q[0], q[2], q[3]);
      } else {
        tri(q[0], q[2], q[1]);
        tri(q[0], q[3], q[2]);
      }
    },
    plat(p: P2[], y: number, s: number, c: number[], sorte: number) {
      const V = p.map((q) => new THREE.Vector2(q[0], -q[1]));
      const o = v;
      for (const q of p) pt([q[0], y, q[1]], [0, 1, 0], [0, -1, 20, s], c, sorte);
      for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(V, [])) tri(o + a, o + b, o + d);
    },
    fini() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(P.slice(0, v * 3), 3));
      g.setAttribute("normal", new THREE.BufferAttribute(N.slice(0, v * 3), 3, true));
      g.setAttribute("aU", new THREE.BufferAttribute(U.slice(0, v * 4), 4));
      g.setAttribute("aC", new THREE.BufferAttribute(C.slice(0, v * 4), 4, true));
      g.setIndex(new THREE.BufferAttribute(I.slice(0, k), 1));
      g.computeBoundingSphere();
      return g;
    },
  };
}

/** Contour rentré de d mètres (acrotère) ; null si le bâtiment est trop fin. Même calcul que ville_reelle.py. */
function rentrer(p: P2[], d: number): P2[] | null {
  const n = p.length;
  const aire = (q: P2[]) =>
    q.reduce((s, b, i) => {
      const a = q[(i + n - 1) % n];
      return s + (a[0] * -b[1] - b[0] * -a[1]) / 2;
    }, 0);
  const L = p.map((b, i): P2 => {
    const a = p[(i + n - 1) % n];
    const c = p[(i + 1) % n];
    const [u0, u1, v0, v1] = [b[0] - a[0], -(b[1] - a[1]), c[0] - b[0], -(c[1] - b[1])];
    const lu = Math.hypot(u0, u1) || 1;
    const lv = Math.hypot(v0, v1) || 1;
    const [n0, n1, m0, m1] = [-u1 / lu, u0 / lu, -v1 / lv, v0 / lv];
    const k = Math.max(0.35, 1 + n0 * m0 + n1 * m1);
    return [b[0] + ((n0 + m0) * d) / k, -(-b[1] + ((n1 + m1) * d) / k)];
  });
  return aire(L) > 0.35 * aire(p) ? L : null;
}

function batiments(D: Donnees) {
  const A = atelier(190000);
  const murs = D.meta.murs.map(rgb);
  const toits = D.meta.toits.map(rgb);
  D.batiments.forEach((b, k) => {
    const s = Math.abs(Math.sin(k * 127.1 + 311.7) * 43758.5453) % 1;
    const c = (b.genre === 1 ? [247, 244, 236] : murs[b.mur]).map((q) => Math.min(255, q * b.ton));
    const n = b.p.length;
    const grand = b.genre === 2;
    const sorte = b.genre === 1 ? 4 : 0;
    for (let i = 0; i < n; i++) {
      const [p, q] = [b.p[i], b.p[(i + 1) % n]];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (l < 0.05) continue;
      const sol = Math.max(D.haut(p[0], p[1]), D.haut(q[0], q[1]));
      const et = Math.max(1, Math.round((b.top - (grand ? 1 : 0.9) - sol) / (grand ? 3.3 : 3)));
      const h = Math.max(grand ? 2 : 2.4, (b.top - (grand ? 1 : 0.9) - sol) / et);
      const nb = b.genre === 3 ? 0 : Math.floor(l / (grand ? 2.9 : 3.2));
      A.mur(p, q, b.bas, b.top, sol, nb, h, s, c, sorte);
    }
    const t = toits[b.toit];
    if (b.genre === 4) {
      // toit de tuiles à quatre pans : même faîtage que dans Blender
      const m = b.p.map((p, i): P2 => {
        const q = b.p[(i + 1) % 4];
        return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      });
      const dd = (i: number, j: number) => Math.hypot(b.p[i][0] - b.p[j][0], b.p[i][1] - b.p[j][1]);
      const j = dd(0, 1) > dd(1, 2) ? 0 : 1;
      const [a, e] = [m[(j + 1) % 4], m[(j + 3) % 4]];
      const h = Math.min(3, dd((j + 1) % 4, (j + 2) % 4) * 0.26);
      const f = (g: number): P3 => [a[0] + (e[0] - a[0]) * g, b.top + h, a[1] + (e[1] - a[1]) * g];
      const [r1, r0] = [f(0.24), f(0.76)];
      const B = (i: number): P3 => [b.p[i % 4][0], b.top, b.p[i % 4][1]];
      for (const F of [
        [B(j), B(j + 1), r1, r0],
        [B(j + 2), B(j + 3), r0, r1],
        [B(j + 1), B(j + 2), r1],
        [B(j + 3), B(j), r0],
      ]) {
        const [u, v, w] = F.map((q) => new THREE.Vector3(...q));
        const nn = v.clone().sub(u).cross(w.clone().sub(u)).normalize();
        const id = F.map((q) =>
          A.pt(q as P3, [nn.x, nn.y, nn.z], [0, -1, 20, s], [165, 84, 50], 1),
        );
        A.tri(id[0], id[1], id[2]);
        if (id.length > 3) A.tri(id[0], id[2], id[3]);
      }
      return;
    }
    const r = rentrer(b.p, 0.28);
    if (!r) return A.plat(b.p, b.top, s, t, 1);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const o = [b.p[i], b.p[j], r[j], r[i]].map((q) =>
        A.pt([q[0], b.top, q[1]], [0, 1, 0], [0, -1, 20, s], c, sorte),
      );
      A.tri(o[0], o[1], o[2]);
      A.tri(o[0], o[2], o[3]);
      A.mur(r[i], r[j], b.top - 0.95, b.top, b.top + 9, 0, 3, s, c, 1, -1);
    }
    A.plat(r, b.top - 0.95, s, t, 1);
    if (b.genre === 1) {
      const c0 = r.reduce((q, p) => [q[0] + p[0] / n, q[1] + p[1] / n], [0, 0]);
      const aire = Math.abs(
        b.p.reduce((q, p, i) => {
          const w = b.p[(i + 1) % n];
          return q + (p[0] * w[1] - w[0] * p[1]) / 2;
        }, 0),
      );
      const loin = b.p.reduce((q, p) =>
        Math.hypot(p[0] - c0[0], p[1] - c0[1]) > Math.hypot(q[0] - c0[0], q[1] - c0[1]) ? p : q,
      );
      const boite = (x: number, z: number, l: number, y0: number, y1: number, w = c) => {
        const q: P2[] = [
          [x - l, z + l],
          [x + l, z + l],
          [x + l, z - l],
          [x - l, z - l],
        ];
        q.forEach((p, i) => A.mur(p, q[(i + 1) % 4], y0, y1, y1 + 9, 0, 3, s, w, 4));
        A.plat(q, y1, s, w, 4);
      };
      const [x, z] = [loin[0] * 0.88 + c0[0] * 0.12, loin[1] * 0.88 + c0[1] * 0.12];
      boite(x, z, 1.7, b.bas, b.top + 9);
      boite(x, z, 1.75, b.top + 6.6, b.top + 8, [47, 127, 140]);
      boite(x, z, 0.85, b.top + 9, b.top + 12.6);
      const R = Math.min(6.5, Math.sqrt(aire) * 0.24);
      const coupole = (i: number, j: number) => {
        const [a, e] = [(i / 20) * 6.28318, (j / 6) * 1.5];
        const m: P3 = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)];
        return A.pt(
          [c0[0] + m[0] * R, b.top + 0.65 + m[1] * R * 0.95, c0[1] + m[2] * R],
          m,
          [0, -1, 20, s],
          c,
          4,
        );
      };
      for (let i = 0; i < 20; i++)
        for (let j = 0; j < 6; j++) {
          const q = [coupole(i, j), coupole(i + 1, j), coupole(i + 1, j + 1), coupole(i, j + 1)];
          A.tri(q[0], q[2], q[1]);
          A.tri(q[0], q[3], q[2]);
        }
    }
  });
  // quais de pierre, le long du vrai trait de côte
  for (const p of D.quais)
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b] = [p[i], p[i + 1]];
      // les vues Blender s'arrêtent là : plus loin, elles montrent la mer et la jetée flottait comme un trait sombre
      if (Math.hypot(...a) > 733 || Math.hypot(...b) > 733) continue;
      const y = Math.max(D.haut(a[0], a[1]), D.haut(b[0], b[1])) + 0.28;
      for (const r of [1, -1]) A.mur(a, b, -3, y, y + 9, 0, 3, 0.4, [141, 129, 112], 2, r);
    }
  return A.fini();
}

function autour(D: Donnees) {
  const T = D.autour;
  const n = T.length / 8;
  const A = atelier(n * 20);
  const teintes = D.meta.murs.map(rgb);
  for (let i = 0; i < n; i++) {
    const v = (k: number) => T[k * n + i];
    const [x, z] = [(v(0) - 32768) / 5, -(v(1) - 32768) / 5];
    const a = -v(2) / 1000;
    const [l, p] = [v(3) / 20, v(4) / 20];
    const [y0, y1, s] = [(v(5) - 200) / 10, v(6) / 10, v(7) / 1000];
    const q = [
      [-l, p],
      [l, p],
      [l, -p],
      [-l, -p],
    ].map(([u, w]): P2 => [
      x + u * Math.cos(a) - w * Math.sin(a),
      z + u * Math.sin(a) + w * Math.cos(a),
    ]);
    const c = teintes[Math.floor(s * 97) % 8];
    q.forEach((b, j) =>
      A.mur(b, q[(j + 1) % 4], y0, y1, y0 + 3, Math.floor((j % 2 ? p : l) / 1.5), 3.2, s, c, 3),
    );
    A.plat(q, y1, s, s > 0.5 ? [183, 171, 152] : [156, 130, 105], 1);
  }
  return A.fini();
}

/** Relief vrai (4 m entre deux points), avec un bord qui plonge pour ne laisser aucun jour. */
function relief(D: Donnees) {
  const { n, r } = D.meta;
  const pas = (2 * r) / (n - 1);
  const m = n + 2;
  const P = new Float32Array(m * m * 3);
  const I = new Uint32Array((m - 1) * (m - 1) * 6);
  let k = 0;
  for (let j = 0; j < m; j++)
    for (let i = 0; i < m; i++) {
      const [a, b] = [Math.min(n - 1, Math.max(0, i - 1)), Math.min(n - 1, Math.max(0, j - 1))];
      const bord = a !== i - 1 || b !== j - 1;
      const h = D.relief[b * n + a] - (bord ? 9 : 0);
      P.set([(a * pas - r) * E, h * E, (r - b * pas) * E], (j * m + i) * 3);
      if (i < m - 1 && j < m - 1) {
        const o = j * m + i;
        I.set([o, o + 1, o + m, o + 1, o + m + 1, o + m], k);
        k += 6;
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  g.computeVertexNormals();
  return g;
}
function lointain(D: Donnees) {
  const [n, L] = D.meta.loin;
  const g = new THREE.BufferGeometry();
  const P = new Float32Array(n * n * 3);
  const I: number[] = [];
  const h = D.loin;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const o = j * n + i;
      P.set([((i / (n - 1)) * 2 * L - L) * E, h[o] * E, (L - (j / (n - 1)) * 2 * L) * E], o * 3);
      if (i === n - 1 || j === n - 1) continue;
      const q = [o, o + 1, o + n, o + n + 1];
      if (q.every((a) => h[a] < 0)) continue;
      I.push(q[0], q[1], q[2], q[1], q[3], q[2]);
    }
  g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

/**
 * Coupe une grande forme en carreaux : ceux que la caméra ne voit pas ne sont plus dessinés. Les sommets restent communs,
 * seul l'ordre des triangles change.
 */
function carreaux(g: THREE.BufferGeometry, cote: number) {
  const P = g.attributes.position.array;
  const I = g.index!.array;
  const b = new THREE.Box3().setFromBufferAttribute(g.attributes.position as THREE.BufferAttribute);
  const pas = [(b.max.x - b.min.x) / cote || 1, (b.max.z - b.min.z) / cote || 1];
  const n = I.length / 3;
  const C = new Uint16Array(n);
  const debut = new Uint32Array(cote * cote + 1);
  const bornes = Array.from({ length: cote * cote }, () => new THREE.Box3());
  const p = new THREE.Vector3();
  const rang = (v: number) => Math.min(cote - 1, Math.max(0, v | 0));
  for (let t = 0; t < n; t++) {
    const a = I[t * 3] * 3;
    const c = rang((P[a] - b.min.x) / pas[0]) + cote * rang((P[a + 2] - b.min.z) / pas[1]);
    C[t] = c;
    debut[c + 1]++;
    for (let q = 0; q < 3; q++) bornes[c].expandByPoint(p.fromArray(P, I[t * 3 + q] * 3));
  }
  for (let c = 0; c < cote * cote; c++) debut[c + 1] += debut[c];
  const place = debut.slice();
  const J = new Uint32Array(I.length);
  for (let t = 0; t < n; t++) {
    const k = place[C[t]]++ * 3;
    for (let q = 0; q < 3; q++) J[k + q] = I[t * 3 + q];
  }
  const index = new THREE.BufferAttribute(J, 1);
  return bornes.flatMap((boite, c) => {
    if (debut[c + 1] === debut[c]) return [];
    const m = new THREE.BufferGeometry();
    for (const [nom, a] of Object.entries(g.attributes)) m.setAttribute(nom, a);
    m.setIndex(index);
    m.setDrawRange(debut[c] * 3, (debut[c + 1] - debut[c]) * 3);
    m.boundingBox = boite;
    m.boundingSphere = boite.getBoundingSphere(new THREE.Sphere());
    return [m];
  });
}

/** souffle : rend la main entre deux morceaux, pour que l'enveloppe continue de bouger pendant la construction. */
export async function ville(
  D: Donnees,
  M: Omit<ReturnType<typeof matieres>, "detail">,
  suivre: Suivre,
  souffle: () => Promise<unknown>,
) {
  const G = new THREE.Group();
  const pose = (g: THREE.BufferGeometry, m: THREE.Material, ordre: number, entier = false) => {
    const o = new THREE.Mesh(g, m);
    o.renderOrder = ordre;
    o.frustumCulled = !entier;
    G.add(o);
    return o;
  };
  const pres = carreaux(batiments(D), 8);
  await souffle();
  const loin = carreaux(autour(D), 8);
  for (const [L, rang] of [
    [pres, 0],
    [loin, 1],
  ] as const)
    for (const g of L) {
      pose(g, M.fond, rang - 2);
      pose(g, M.bati, rang);
    }
  await souffle();
  for (const g of carreaux(relief(D), 6)) pose(g, M.sol, 2);
  await souffle();
  for (const g of carreaux(lointain(D), 6)) pose(g, M.loin, 3);
  await souffle();
  G.add(plantes(D, M.plante, suivre));
  await souffle();
  G.add(objets(D, M.objet, suivre));
  const mer = pose(new THREE.PlaneGeometry(2800, 2800, 1, 1).rotateX(-Math.PI / 2), M.mer, 5, true);
  const ciel = pose(new THREE.SphereGeometry(900, 24, 12), M.ciel, 9, true);
  return { G, mer, ciel };
}
