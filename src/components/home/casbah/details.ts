// Vie des terrasses : paraboles, citernes, linge, plantes ; palmiers des places. Tout est instancié.
import * as THREE from "three";
import { parQuartier } from "./decoupe";
import { POUSSE } from "./matiere";
import { dansPoly, E, rnd, sol, type Bati, type Plan, type Uniformes, type V3 } from "./outils";

/** Distance (unités de scène) au-delà de laquelle les petits détails ne sont plus dessinés. */
export const VUE = 26;

type Piece = [THREE.BufferGeometry, string];
const fusion = (L: Piece[]) => {
  const P: number[] = [],
    N: number[] = [],
    C: number[] = [];
  for (const [g, c] of L) {
    const q = g.index ? g.toNonIndexed() : g,
      k = new THREE.Color(c);
    P.push(...q.attributes.position.array);
    N.push(...q.attributes.normal.array);
    for (let i = 0; i < q.attributes.position.count; i++) C.push(k.r, k.g, k.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  return g;
};
const cyl = (r: number, R: number, h: number, n: number, x = 0, y = 0, z = 0) =>
    new THREE.CylinderGeometry(r, R, h, n).translate(x, y + h / 2, z),
  bte = (x: number, y: number, z: number, a: number, b: number, c: number) =>
    new THREE.BoxGeometry(a, b, c).translate(x, y, z);
function parabole() {
  const s = new THREE.SphereGeometry(0.85, 9, 2, 0, 6.283, 0, 0.62)
    .translate(0, -0.85, 0)
    .rotateX(-2.0)
    .translate(0, 1.2, 0.05);
  return fusion([
    [s, "#b9b6ae"],
    [cyl(0.03, 0.03, 1.1, 5), "#4a4a4a"],
    [bte(0, 1.32, 0.33, 0.03, 0.03, 0.62), "#444"],
    [bte(0, 1.36, 0.62, 0.1, 0.1, 0.12), "#222"],
  ]);
}
function citerne() {
  return fusion([
    [cyl(0.55, 0.55, 1.25, 10, 0, 0.45), "#d8d8d4"],
    [cyl(0.2, 0.55, 0.16, 10, 0, 1.7), "#cfcfca"],
    [cyl(0.57, 0.57, 0.05, 10, 0, 0.8), "#bdbdb8"],
    [bte(0, 0.22, 0, 1, 0.44, 1), "#8d877c"],
  ]);
}
function linge() {
  const L: Piece[] = [
      [cyl(0.03, 0.03, 1.9, 5, -2, 0), "#5a4634"],
      [cyl(0.03, 0.03, 1.9, 5, 2, 0), "#5a4634"],
      [bte(0, 1.82, 0, 4, 0.012, 0.012), "#ddd"],
    ],
    K = ["#e9e4d8", "#8e2a2c", "#e4ddcb", "#2d5c86", "#d9a441", "#f0ece2", "#39685a"];
  let x = -1.75;
  K.forEach((c, i) => {
    const w = 0.38 + ((i * 37) % 5) * 0.05,
      h = 0.7 + ((i * 53) % 7) * 0.09,
      g = new THREE.PlaneGeometry(w, h, 2, 2),
      p = g.attributes.position;
    for (let j = 0; j < p.count; j++)
      p.setZ(
        j,
        Math.sin(p.getX(j) * 11 + i) * 0.05 * (0.5 - p.getY(j) / h) + 0.05 * (0.5 - p.getY(j) / h),
      );
    g.computeVertexNormals();
    const b = g.clone().rotateY(Math.PI);
    for (const q of [g, b]) L.push([q.translate(x + w / 2, 1.82 - h / 2, 0), c]);
    x += w + 0.06;
  });
  return fusion(L);
}
function plante() {
  const L: Piece[] = [[cyl(0.26, 0.18, 0.4, 9), "#8f4a2c"]];
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4,
      r = 0.1 + (i % 5) * 0.07,
      g = new THREE.PlaneGeometry(0.24, 0.5)
        .translate(0, 0.21, 0)
        .rotateX(0.35 + (i % 4) * 0.25)
        .rotateY(a)
        .translate(Math.sin(a) * r * 0.4, 0.38 + (i % 7) * 0.09, Math.cos(a) * r * 0.4);
    L.push([g, ["#3f6b2f", "#2f5527", "#557f37"][i % 3]]);
    if (i % 6 === 0)
      L.push([
        new THREE.OctahedronGeometry(0.08).translate(
          Math.sin(a) * 0.3,
          0.8 + (i % 7) * 0.05,
          Math.cos(a) * 0.3,
        ),
        "#c23a5e",
      ]);
  }
  return fusion(L);
}
function palmier() {
  const L: Piece[] = [];
  for (let i = 0; i < 9; i++)
    L.push([
      cyl(0.24 - i * 0.006, 0.29 - i * 0.006, 0.8, 9, Math.sin(i * 0.3) * 0.12, i * 0.78, 0),
      i % 2 ? "#6d543b" : "#5b4530",
    ]);
  for (let i = 0; i < 30; i++) {
    const a = i * 2.39996,
      inc = 0.15 + (i / 30) * 1.25,
      l = 3 + (i % 3) * 0.35,
      n = 8,
      P: number[] = [],
      q = (t: number, s: number): V3 => {
        const u = t * l,
          y = Math.sin(1.35 - inc) * u - t * t * (1 + inc) * 0.95,
          x = Math.cos(1.35 - inc) * u + t * t * 0.4,
          w = Math.sin(Math.min(1, t * 1.15 + 0.08) * Math.PI) * 0.52;
        return [
          Math.cos(a) * x - Math.sin(a) * s * w,
          7.1 + y - Math.abs(s) * w * 0.55,
          Math.sin(a) * x + Math.cos(a) * s * w,
        ];
      };
    for (let j = 0; j < n; j++)
      for (const s of [-1, 1])
        for (let e = 0; e < 2; e++) {
          const t = (j + e * 0.5) / n,
            t2 = t + 0.36 / n,
            A = q(t, 0),
            B = q(t2, 0),
            C = q(Math.min(1, t2 + 0.13), s);
          P.push(...A, ...B, ...C, ...A, ...C, ...B);
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.computeVertexNormals();
    L.push([g, i > 23 ? "#7a6a38" : i % 2 ? "#3c5c2a" : "#47692f"]);
  }
  return fusion(L);
}
export function details(D: Plan, meta: Bati[], u: Uniformes, habillees: ReadonlySet<number>) {
  const G = new THREE.Group(),
    alt = sol(D),
    lots: Record<string, number[][]> = {
      parabole: [],
      citerne: [],
      linge: [],
      plante: [],
      palmier: [],
    },
    dans = (b: Bati, x: number, z: number) =>
      dansPoly(x, z, b.p) && !b.T.some((t) => dansPoly(x, z, t));
  for (const b of meta) {
    if (b.k !== 0 || b.S < 28 || habillees.has(b.n)) continue;
    const X = b.p.map((q) => q[0]),
      Z = b.p.map((q) => q[1]),
      x0 = Math.min(...X),
      x1 = Math.max(...X),
      z0 = Math.min(...Z),
      z1 = Math.max(...Z);
    let s = b.n * 7;
    const met = (l: number[][], marge: number, ech = 1, rot: number | null = null) => {
      for (let i = 0; i < 7; i++) {
        const x = x0 + rnd(++s) * (x1 - x0),
          z = z0 + rnd(++s) * (z1 - z0);
        if (
          [
            [marge, 0],
            [-marge, 0],
            [0, marge],
            [0, -marge],
          ].every(([a, c]) => dans(b, x + a, z + c))
        ) {
          l.push([x, b.top, z, rot ?? rnd(++s) * 6.28, ech, b.o, b.l]);
          return;
        }
      }
    };
    const q = Math.min(4, 1 + Math.floor(b.S / 140));
    for (let i = 0; i < q; i++) {
      if (rnd(++s) < 0.55) met(lots.parabole, 1.1, 1, 0.7 + rnd(s) * 0.3);
      if (rnd(++s) < 0.42) met(lots.citerne, 1);
      if (rnd(++s) < 0.62) met(lots.plante, 0.8, 0.9 + rnd(s) * 0.9);
    }
    if (b.S > 60 && rnd(++s) < 0.34) met(lots.linge, 2.3);
  }
  const libre = (x: number, z: number) =>
      !meta.some((b) => Math.abs(b.cx - x) < 60 && Math.abs(b.cz - z) < 60 && dansPoly(x, z, b.p)),
    arb = [
      [101, 6],
      [104, -7],
      [99, 15],
      [118, 22],
      [122, 6],
    ];
  for (let i = 0; i < 46; i++) arb.push([150 + rnd(i + 70) * 110, -150 + rnd(i + 170) * 190]);
  for (const [x, z] of arb)
    if (
      alt(x, z) > 2 &&
      [
        [2, 0],
        [-2, 0],
        [0, 2],
        [0, -2],
      ].every(([a, c]) => libre(x + a, z + c))
    )
      lots.palmier.push([x, alt(x, z) - 0.1, z, rnd(x) * 6.28, 0.85 + rnd(z) * 0.4, 0.3, 0.3]);
  const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.75,
      side: THREE.DoubleSide,
    }),
    prof = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      side: THREE.DoubleSide,
    }),
    sub = (m: THREE.Material, loin: string) => {
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, u);
        s.vertexShader = s.vertexShader
          .replace(
            "#include <common>",
            "#include <common>\nattribute vec4 aI;uniform float uPousse;",
          )
          .replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>\n${POUSSE}q=clamp(q*3.-2.,0.,1.);transformed*=q${loin};`,
          );
      };
    };
  // Au loin (plus de 260 m), ces détails font moins de 3 points : ils s'effacent en rétrécissant.
  sub(
    mat,
    `*smoothstep(${VUE.toFixed(1)},${(VUE * 0.8).toFixed(1)},distance(cameraPosition,instanceMatrix[3].xyz))`,
  );
  sub(prof, "");
  const geo: Record<string, () => THREE.BufferGeometry> = {
      parabole,
      citerne,
      linge,
      plante,
      palmier,
    },
    O = new THREE.Object3D();
  for (const k in lots) {
    if (!lots[k].length) continue;
    const base = geo[k]();
    for (const l of parQuartier(lots[k])) {
      const g = new THREE.BufferGeometry(),
        a = new Float32Array(l.length * 4),
        m = new THREE.InstancedMesh(g, mat, l.length);
      for (const nom in base.attributes) g.setAttribute(nom, base.attributes[nom]);
      l.forEach(([x, y, z, r, e, o, t], i) => {
        O.position.set(x * E, y * E, z * E);
        O.rotation.y = r;
        O.scale.setScalar(e * E);
        O.updateMatrix();
        m.setMatrixAt(i, O.matrix);
        a.set([o, 0, t, 0], i * 4);
      });
      g.setAttribute("aI", new THREE.InstancedBufferAttribute(a, 4));
      m.computeBoundingSphere();
      m.customDepthMaterial = prof;
      m.castShadow = k !== "plante";
      m.receiveShadow = true;
      G.add(m);
    }
  }
  return G;
}
