// La façade de la maison où finit le vol : le rendu détaillé de Blender (facade_porte.py) posé sur un relief simple,
// depuis la caméra qui l'a pris. Lanternes et vantaux sont à part, pour bouger juste quand on s'approche.
import * as THREE from "three";
import { E } from "../casbah/outils";
import type { Seuil } from "./passage";

/** Images de la porte : façade le soir et le jour, vantaux fermés, une lanterne détourée, bas de la photo de la cour. */
export const PORTE = ["porte-soir", "porte-jour", "porte-bois", "lanterne", "bassin"] as const;
export type Images = Record<(typeof PORTE)[number], ImageBitmap>;

/** Prise de vue et cadre des images (m), les mêmes que dans facade_porte.py : hauteur, recul, puis x0, x1, y0, y1. */
const [OEIL, RECUL] = [4.4, 12];
const CADRE = [-5.3, 5.3, -1.1, 10.9];
const BOIS = [-1.75, 1.75, -0.2, 4.8];
const FER = [2.55, 3.55, 2.55, 4.05];
const SAILLIE = 0.45;
const f = (x: number) => x.toFixed(4);
/** Place dans l'image du point p (z vers la rue). */
const place = (c: number[]) => /* glsl */ `
vec2 place(vec3 p){ float k = ${f(RECUL)} / (${f(RECUL)} - p.z);
  return vec2((p.x * k - ${f(c[0])}) / ${f(c[1] - c[0])}, (${f(OEIL)} + (p.y - ${f(OEIL)}) * k - ${f(c[2])}) / ${f(c[3] - c[2])}); }`;

/** Arche outrepassée, posée sur y = 0. */
export function arche<T extends THREE.Path>(s: T, l: number, h: number): T {
  const r = l / 2;
  const R = r * 1.07;
  const a = Math.acos(r / R);
  const y = h - R;
  s.moveTo(-r, 0);
  s.lineTo(r, 0);
  s.lineTo(r, y - R * Math.sin(a));
  s.absarc(0, y, R, -a, Math.PI + a, false);
  s.lineTo(-r, 0);
  return s;
}
/** L'axe z local regarde le dehors. */
export const angle = (S: Seuil) => {
  const a = THREE.MathUtils.degToRad(S.cap);
  return Math.atan2(Math.cos(a), -Math.sin(a));
};

export const texture = (im: ImageBitmap, melange = false) => {
  const t = new THREE.Texture(im);
  t.flipY = false; // déjà retournée par createImageBitmap
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.premultiplyAlpha = false;
  t.wrapS = t.wrapT = melange ? THREE.ClampToEdgeWrapping : THREE.MirroredRepeatWrapping;
  t.needsUpdate = true;
  return t;
};

const rect = (x: number, y0: number, y1: number) =>
  new THREE.Shape([
    new THREE.Vector2(-x, y0),
    new THREE.Vector2(x, y0),
    new THREE.Vector2(x, y1),
    new THREE.Vector2(-x, y1),
  ]);

/** Le mur, le cadre, l'arc, l'auvent, le moucharabieh, la corniche et les marches : assez pour que le relief tourne juste. */
function relief(S: Seuil) {
  const P: number[] = [];
  const N: number[] = [];
  const ajoute = (g0: THREE.BufferGeometry) => {
    const g = g0.index ? g0.toNonIndexed() : g0;
    g.computeVertexNormals();
    P.push(...g.attributes.position.array);
    N.push(...g.attributes.normal.array);
  };
  const plaque = (s: THREE.Shape, trou: [number, number], depth: number) => {
    s.holes.push(arche(new THREE.Path(), ...trou));
    ajoute(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 28 }));
  };
  plaque(rect(5.02, -2.2, 10.68), [S.l, S.h], 0.03);
  plaque(rect(2.56, 0, 5.68), [S.l + 0.58, S.h + 0.29], 0.13);
  plaque(arche(new THREE.Shape(), S.l + 0.58, S.h + 0.29), [S.l, S.h], 0.18);
  /** Profil (saillie, hauteur) étiré en largeur. */
  const profil = (l: number, Q: [number, number][]) =>
    ajoute(
      new THREE.ExtrudeGeometry(new THREE.Shape(Q.map(([z, y]) => new THREE.Vector2(z, y))), {
        depth: l,
        bevelEnabled: false,
      })
        .rotateY(-Math.PI / 2)
        .translate(l / 2, 0, 0),
    );
  profil(5.9, [
    [0.03, 5.8],
    [0.9, 5.9],
    [1, 5.98],
    [1, 6.1],
    [0.03, 6.52],
  ]);
  profil(2.1, [
    [0.03, 7.02],
    [0.48, 7.02],
    [0.48, 9.08],
    [0.62, 9.12],
    [0.62, 9.2],
    [0.03, 9.52],
  ]);
  profil(10.06, [
    [0.03, 9.8],
    [0.2, 9.86],
    [0.28, 9.97],
    [0.28, 10.05],
    [0.03, 10.2],
  ]);
  ajoute(new THREE.BoxGeometry(5.2, 0.16, 1.32).translate(0, -0.08, 0.66));
  ajoute(new THREE.BoxGeometry(5.9, 2.2, 1.8).translate(0, -1.26, 0.9));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  return g;
}

/** soir : 0 le jour, 1 quand les lanternes brûlent. */
export function facade(S: Seuil, soir: { value: number }, im: Images) {
  const G = new THREE.Group();
  G.position.set(S.p[0] * E, S.p[1] * E, S.p[2] * E);
  G.rotation.y = angle(S);
  G.scale.setScalar(E);
  const SOMMETS =
    "varying vec3 p, n; void main(){ p = position; n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }";
  const mur = new THREE.Mesh(
    relief(S),
    new THREE.ShaderMaterial({
      toneMapped: false,
      side: THREE.DoubleSide,
      transparent: true, // ses bords se fondent dans le mur de l’immeuble
      uniforms: {
        soir,
        nuit: { value: texture(im["porte-soir"]) },
        jour: { value: texture(im["porte-jour"]) },
      },
      vertexShader: SOMMETS,
      fragmentShader: `uniform sampler2D nuit, jour; uniform float soir; varying vec3 p, n; ${place(CADRE)}
void main(){
  vec2 u = place(p);
  vec3 c = mix(texture2D(jour, u).rgb, texture2D(nuit, u).rgb, soir);
  // le chant des reliefs, que la prise de vue ne montre pas, reste dans l'ombre
  c *= mix(.62, 1., smoothstep(.0, .3, dot(normalize(n), normalize(vec3(0., ${f(OEIL)}, ${f(RECUL)}) - p))));
  // les guirlandes et les lanternes de la fête réchauffent le mur : même blanc que l'immeuble voisin, zelliges et bois inchangés
  float clair = smoothstep(.16, .46, dot(c, vec3(.3, .59, .11))) * soir;
  c = mix(c, 1. - pow(max(vec3(0.), 1. - c), vec3(2.55, 2.10, 1.95) * mix(1., .80, smoothstep(6., 10.5, p.y))), clair);
  gl_FragColor = vec4(c, p.z < .2 ? smoothstep(5.02, 4.35, abs(p.x)) : 1.);
}`,
    }),
  );
  G.add(mur);
  // une lanterne détourée de chaque côté, à sa vraie saillie, et son halo
  const k = RECUL / (RECUL - SAILLIE);
  const [x0, x1] = [FER[0] / k, FER[1] / k];
  const [y0, y1] = [OEIL + (FER[2] - OEIL) / k, OEIL + (FER[3] - OEIL) / k];
  const fer = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
    uniforms: { soir, t: { value: texture(im.lanterne, true) } },
    vertexShader:
      "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader:
      "uniform sampler2D t; uniform float soir; varying vec2 u; void main(){ vec4 c = texture2D(t, u); if (c.a < .02) discard; gl_FragColor = vec4(c.rgb * mix(vec3(.62, .60, .58), vec3(1.), soir), c.a); }",
  });
  const halo = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.AdditiveBlending,
    uniforms: { soir },
    vertexShader:
      "varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader:
      "uniform float soir; varying vec2 u; void main(){ float d = max(0., 1. - length(u)); gl_FragColor = vec4(vec3(1., .60, .28) * d * d * d * .42 * soir, 1.); }",
  });
  for (const c of [-1, 1]) {
    const q = new THREE.PlaneGeometry(x1 - x0, y1 - y0);
    if (c < 0) q.attributes.uv.array.forEach((_, i, a) => i % 2 || (a[i] = 1 - a[i]));
    const l = new THREE.Mesh(q, fer);
    l.position.set((c * (x0 + x1)) / 2, (y0 + y1) / 2, SAILLIE);
    l.renderOrder = 4;
    const h = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), halo);
    h.position.set(c * 3.05, 3.02, SAILLIE + 0.12);
    h.renderOrder = 5;
    G.add(l, h);
  }
  return G;
}

/** Deux vantaux de cèdre cloutés de laiton, charnières au bord ; z est la face vers la rue. */
export function vantaux(S: Seuil, soir: { value: number }, im: ImageBitmap) {
  const t = texture(im);
  return [-1, 1].map((cote) => {
    const g = new THREE.ShapeGeometry(arche(new THREE.Shape(), S.l + 0.02, S.h + 0.02), 28);
    g.translate((-cote * S.l) / 2, 0, 0);
    const o = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        toneMapped: false,
        uniforms: { t: { value: t }, soir, cote: { value: cote }, l: { value: S.l / 2 } },
        vertexShader:
          "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
        fragmentShader: `uniform sampler2D t; uniform float soir, cote, l; varying vec3 p; ${place(BOIS)}
void main(){
  if (-p.x * cote > l) discard;
  gl_FragColor = vec4(texture2D(t, place(vec3(p.x + cote * l, p.y, -.3))).rgb * mix(1.5, 1., soir), 1.);
}`,
      }),
    );
    o.userData.cote = cote;
    return o;
  });
}
