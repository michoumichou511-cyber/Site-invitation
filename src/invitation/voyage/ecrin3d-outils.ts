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
export function contour(w: number, d: number, rc: number, r: number, t: number): P2 {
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
  const g = grille(
    52,
    pts.length - 1,
    (t, v) => {
      const [r, z] = pts[Math.round(v * (pts.length - 1))];
      const [x, y] = contour(w, d, rc, r, t);
      return [x, y, z];
    },
    true,
  );
  // uv à la longueur réelle : la lumière cuite se répartit bien sur les grandes faces
  const cumul = (n: number, l: (i: number) => number) => {
    const c = [0];
    for (let i = 0; i < n; i++) c.push(c[i] + l(i));
    return c.map((x) => x / c[n]);
  };
  const bord = Array.from({ length: 53 }, (_, i) => contour(w, d, rc, 0, i / 52));
  const us = cumul(52, (i) => Math.hypot(bord[i + 1][0] - bord[i][0], bord[i + 1][1] - bord[i][1]));
  const vs = cumul(pts.length - 1, (i) =>
    Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]),
  );
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i <= 52; i++)
    for (let j = 0; j < pts.length; j++) uv.setXY(i * pts.length + j, us[i], vs[j]);
  return g;
}

/** Range les uv d'une surface dans sa case (0 à 7) de l'image de lumière calculée par Blender. */
export function cuire(m: THREE.Mesh, c: number) {
  const uv = m.geometry.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(
      i,
      ((c % 4) + 0.02 + uv.getX(i) * 0.96) / 4,
      (Math.floor(c / 4) + 0.02 + uv.getY(i) * 0.96) / 4,
    );
  m.userData.cuisson = c;
  return m;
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

/** Bruit rangé dans une petite texture 3D : une lecture au lieu de huit calculs par point. */
export function textureBruit() {
  const n = 64,
    px = new Uint8Array(n * n * n * 4),
    hz = alea(4242);
  for (let i = 0; i < px.length; i++) px[i] = hz() * 256;
  const t = new THREE.Data3DTexture(px, n, n, n);
  t.format = THREE.RGBAFormat;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

const BRUIT = `
uniform highp sampler3D bruit;
vec3 vn3(vec3 x){vec3 i=floor(x),f=x-i;return texture(bruit,(i+f*f*(3.-2.*f)+.5)/64.).rgb;}
float vn(vec3 x){return vn3(x).r;}
const mat3 TR=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6);
float fbm(vec3 p){p=TR*p;float a=vn(p)*.5;p=TR*p*2.1+3.;a+=vn(p)*.27;p=TR*p*2.05+7.;a+=vn(p)*.15;return a+vn(TR*p*2.1)*.08;}`;

/** Valeurs communes à toutes les matières : bruit, lumière cuite, ouverture du couvercle. */
export type Commun = Record<"bruit" | "cuisson" | "ouvert", THREE.IUniform>;

/**
 * Ajoute à une matière standard la position locale (vO), le bruit, et deux morceaux de code.
 * `cuite` : la lumière d'ambiance est multipliée par celle que Blender a calculée (rebonds, ombres de contact).
 */
export function greffe<T extends THREE.Material>(
  m: T,
  commun: Commun,
  couleur: string,
  normale = "",
  uniforms: Record<string, THREE.IUniform> = {},
  cuite = false,
) {
  const decl = Object.entries(uniforms)
    .map(([k, { value: v }]) => {
      const type =
        v instanceof THREE.Color ? "vec3" : typeof v === "number" ? "float" : "sampler2D";
      return `uniform ${type} ${k};`;
    })
    .join("");
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, commun, uniforms);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vO;varying vec2 vC;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvO=position;vC=uv;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vO;varying vec2 vC;uniform sampler2D cuisson;uniform float ouvert;${decl}${BRUIT}`,
      )
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${couleur}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${normale}`);
    if (cuite)
      s.fragmentShader = s.fragmentShader.replace(
        "#include <aomap_fragment>",
        `vec3 cu=min(mix(texture2D(cuisson,vC).rgb,texture2D(cuisson,vC+vec2(0.,.5)).rgb,ouvert)*1.45,vec3(1.2));
         float cg=dot(cu,vec3(.3,.5,.2));
         reflectedLight.indirectDiffuse*=cu;reflectedLight.indirectSpecular*=mix(vec3(cg),cu,.6);
         #ifdef USE_SHEEN
         sheenSpecularIndirect*=cg;
         #endif`,
      );
  };
  m.customProgramCacheKey = () => couleur + normale + decl + cuite;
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
  commun: Commun;
};
