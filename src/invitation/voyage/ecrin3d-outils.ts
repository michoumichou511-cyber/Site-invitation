import * as THREE from "three";

/** Outils de l'écrin 3D : surfaces par le code, gravure du plateau, bruit pour les matières. */
export type P2 = [number, number];
export const rad = (d: number) => (d * Math.PI) / 180;

export function alea(graine: number) {
  let s = graine;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Surface en grille : f(u, v) avec u, v entre 0 et 1. */
export function grille(
  nu: number,
  nv: number,
  f: (u: number, v: number) => number[],
  ferme = false,
) {
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  for (let i = 0; i <= nu; i++)
    for (let j = 0; j <= nv; j++) {
      const p = f(i / nu, j / nv);
      pos.push(p[0], p[1], p[2]);
      uv.push(i / nu, j / nv);
    }
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j,
        b = a + nv + 1;
      idx.push(a, b, b + 1, a, b + 1, a + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (ferme) {
    // couture : mêmes normales au premier et au dernier rang
    const n = g.getAttribute("normal") as THREE.BufferAttribute;
    for (let j = 0; j <= nv; j++) {
      const a = j,
        b = nu * (nv + 1) + j;
      const v = new THREE.Vector3(
        n.getX(a) + n.getX(b),
        n.getY(a) + n.getY(b),
        n.getZ(a) + n.getZ(b),
      ).normalize();
      n.setXYZ(a, v.x, v.y, v.z);
      n.setXYZ(b, v.x, v.y, v.z);
    }
  }
  return g;
}

/** Contour rectangulaire à angles ronds, rentré de `r` ; t fait le tour de 0 à 1. */
function contour(w: number, d: number, rc: number, r: number, t: number): P2 {
  const seg = 12,
    n = 4 * (seg + 1),
    k = Math.round(t * n) % n;
  const coin = Math.floor(k / (seg + 1)),
    a = rad(90 * coin + (90 * (k % (seg + 1))) / seg);
  const sx = coin === 0 || coin === 3 ? 1 : -1,
    sy = coin < 2 ? 1 : -1,
    rr = Math.max(0, rc - r);
  const cx = Math.max(0, w / 2 - Math.max(rc, r)),
    cy = Math.max(0, d / 2 - Math.max(rc, r));
  return [sx * cx + rr * Math.cos(a), sy * cy + rr * Math.sin(a)];
}

/** Profil (retrait, hauteur) promené autour du contour. Les angles du profil sont arrondis de `b`. */
export function balayage(w: number, d: number, rc: number, prof: P2[], b: number) {
  const pts: P2[] = [];
  prof.forEach((p, i) => {
    if (i === 0 || i === prof.length - 1) return void pts.push(p);
    const [q, s] = [prof[i - 1], prof[i + 1]];
    const la = Math.hypot(q[0] - p[0], q[1] - p[1]),
      lb = Math.hypot(s[0] - p[0], s[1] - p[1]);
    const c = Math.min(b, la * 0.45, lb * 0.45);
    const A: P2 = [p[0] + ((q[0] - p[0]) / la) * c, p[1] + ((q[1] - p[1]) / la) * c];
    const B: P2 = [p[0] + ((s[0] - p[0]) / lb) * c, p[1] + ((s[1] - p[1]) / lb) * c];
    // rang de maintien : garde les grandes faces bien plates
    pts.push([A[0] + ((q[0] - p[0]) / la) * 0.001, A[1] + ((q[1] - p[1]) / la) * 0.001]);
    for (let k = 0; k <= 5; k++) {
      const t = k / 5,
        u = 1 - t;
      pts.push([
        u * u * A[0] + 2 * u * t * p[0] + t * t * B[0],
        u * u * A[1] + 2 * u * t * p[1] + t * t * B[1],
      ]);
    }
    pts.push([B[0] + ((s[0] - p[0]) / lb) * 0.001, B[1] + ((s[1] - p[1]) / lb) * 0.001]);
  });
  return grille(
    52,
    pts.length - 1,
    (t, v) => {
      const [r, z] = pts[Math.round(v * (pts.length - 1))];
      const [x, y] = contour(w, d, rc, r, t);
      return [x, y, z];
    },
    true,
  );
}

export const tour = (prof: P2[], seg = 64) =>
  grille(
    seg,
    prof.length - 1,
    (t, v) => {
      const [r, z] = prof[Math.round(v * (prof.length - 1))];
      return [r * Math.cos(t * 2 * Math.PI), r * Math.sin(t * 2 * Math.PI), z];
    },
    true,
  );

/** Rend la main au navigateur entre deux étapes : le défilement ne se bloque pas. */
export const pause = () => new Promise<void>((r) => setTimeout(r, 0));

/** Relief gravé du plateau → carte de normales (rouge, vert) + creux (bleu). */
export async function gravure(n: number) {
  const h = new Float32Array(n * n);
  const trait = (d: number, w: number) => Math.max(0, 1 - Math.abs(d) / w) ** 0.6;
  const lignes: number[][] = [];
  for (const [rc, rmax, k, w] of [
    [0.115, 0.3, 16, 0.0055],
    [0.205, 0.3, 16, 0.0045],
    [0.36, 0.505, 32, 0.004],
  ])
    for (let i = 0; i < k; i++) {
      const t = (2 * Math.PI * i) / k;
      lignes.push([Math.cos(t), Math.sin(t), rc, rmax, w]);
    }
  const cercles = [0.05, 0.3, 0.315, 0.345, 0.505, 0.52, 0.705, 0.72, 0.865, 0.885, 0.965];
  for (let j = 0; j < n; j++) {
    if (j % 48 === 0) await pause();
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1) - 0.5) * 2,
        y = (j / (n - 1) - 0.5) * 2,
        r = Math.hypot(x, y);
      if (r > 1) continue;
      const a = Math.atan2(y, x);
      let g = 0;
      if (r < 0.51)
        for (const l of lignes)
          if (r < l[3]) g = Math.max(g, trait(x * l[0] + y * l[1] - l[2], l[4]));
      for (const c of cercles) g = Math.max(g, trait(r - c, 0.005));
      if (r > 0.52 && r < 0.705) {
        const c = Math.abs(Math.cos(a * 12)) ** 0.7;
        g = Math.max(g, trait(r - 0.53 - 0.165 * c, 0.0055), trait(r - 0.53 - 0.12 * c, 0.0055));
        g = Math.max(g, trait(r - 0.53 - 0.06 * Math.abs(Math.cos(a * 24)) ** 0.7, 0.005));
      }
      if (r > 0.88) {
        const s = 0.022 * Math.sin(a * 40);
        g = Math.max(g, trait(r - 0.925 - s, 0.005), trait(r - 0.925 + s, 0.005));
      }
      h[j * n + i] = -g;
    }
  }
  const px = new Uint8Array(n * n * 4);
  await pause();
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const at = (a: number, b: number) =>
        h[Math.min(n - 1, Math.max(0, b)) * n + Math.min(n - 1, Math.max(0, a))];
      const dx = (at(i - 1, j) - at(i + 1, j)) * 0.7,
        dy = (at(i, j - 1) - at(i, j + 1)) * 0.7,
        l = Math.hypot(dx, dy, 1),
        k = (j * n + i) * 4;
      px[k] = (dx / l) * 127.5 + 127.5;
      px[k + 1] = (dy / l) * 127.5 + 127.5;
      px[k + 2] = 255 + at(i, j) * 200;
      px[k + 3] = 255;
    }
  const t = new THREE.DataTexture(px, n, n);
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

const BRUIT = `
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
const mat3 TR=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6);
float fbm(vec3 p){p=TR*p;float a=vn(p)*.5;p=TR*p*2.1+3.;a+=vn(p)*.27;p=TR*p*2.05+7.;a+=vn(p)*.15;return a+vn(TR*p*2.1)*.08;}`;

/** Ajoute à un matériau standard la position locale (vO), le bruit, et deux morceaux de code. */
export function greffe<T extends THREE.Material>(
  m: T,
  couleur: string,
  normale = "",
  uniforms: Record<string, THREE.IUniform> = {},
) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vO;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvO=position;");
    const decl = Object.keys(uniforms)
      .map((k) => `uniform sampler2D ${k};`)
      .join("");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vO;${decl}${BRUIT}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${couleur}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${normale}`);
  };
  m.customProgramCacheKey = () => couleur + normale;
  return m;
}

/** Ce que les deux constructeurs (boîte, décor) partagent avec la scène. */
export type Atelier = {
  garde: <T extends { dispose(): void }>(x: T) => T;
  pose: (
    parent: THREE.Object3D,
    g: THREE.BufferGeometry,
    m: THREE.Material,
    p?: number[],
    r?: number[],
    ombre?: boolean,
  ) => THREE.Mesh;
  /** net (devant) et flou (derrière) */
  racine: THREE.Group;
  arriere: THREE.Group;
  ciel: THREE.CubeTexture;
};
