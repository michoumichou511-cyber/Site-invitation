import * as THREE from "three";
import { camera, type Pose } from "./decor";

/** Valeurs partagées par toutes les matières : le temps et l'endroit d'où vient la lumière. */
export type Commun = { te: { value: number }; sou: { value: THREE.Vector2 } };

/** Image décodée hors du fil de la page, puis envoyée à la carte graphique avant d'être montrée. */
export async function photo(gl: THREE.WebGLRenderer, url: string, bords = true) {
  const im = await createImageBitmap(await (await fetch(url)).blob(), {
    imageOrientation: "flipY",
    premultiplyAlpha: "none",
  });
  return texture(gl, im, bords);
}
export function texture(
  gl: THREE.WebGLRenderer,
  im: ImageBitmap | HTMLCanvasElement,
  bords = false,
) {
  const t = new THREE.Texture(im);
  t.flipY = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
  t.wrapS = t.wrapT = bords ? THREE.MirroredRepeatWrapping : THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  gl.initTexture(t);
  return t;
}

const SOMMETS = /* glsl */ `
uniform mat4 m; varying vec4 q; varying vec3 w;
void main(){
  q = m * vec4(position, 1.);
  vec4 p = modelMatrix * vec4(position, 1.);
  w = p.xyz;
  gl_Position = projectionMatrix * viewMatrix * p;
}`;

const PIXELS = /* glsl */ `
uniform sampler2D t; uniform float k, te, eau, relief; uniform vec2 sou, pas;
varying vec4 q; varying vec3 w;
float lu(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
void main(){
  vec2 u = q.xy / q.w * .5 + .5;
  // eau : la surface ondule
  u += eau * .0021 * vec2(sin(w.x * 23. + te * 2.1) + sin(w.z * 31. - te * 1.7), sin(w.z * 27. + te * 2.6) + sin(w.x * 19. - te * 1.3));
  vec2 h = max(-u, u - 1.);
  float o = 1. - .82 * smoothstep(0., .12, max(h.x, h.y));
  vec3 c = texture2D(t, u).rgb;
  float l = lu(c);
  // bougies et lanternes : chaque flamme tremble à son rythme
  float feu = smoothstep(.4, .9, c.r) * smoothstep(.12, .4, c.r - c.b);
  float f = u.x * 41. + u.y * 57.;
  c *= 1. + feu * .2 * (sin(te * 6.3 + f) * sin(te * 3.9 + f * 1.7) + .35 * sin(te * 13. + f * 2.3));
  // relief : le bois sculpté, le plâtre et le cuivre accrochent une lumière qui se déplace
  vec2 g = vec2(lu(texture2D(t, u + vec2(pas.x, 0.)).rgb), lu(texture2D(t, u + vec2(0., pas.y)).rgb)) - l;
  vec3 n = normalize(vec3(-g * 5., 1.));
  vec3 d = normalize(vec3(sou.x * .8 + sin(w.y * .7 + te * .3) * .5, .55 + sou.y * .4, .8) + vec3(0., 0., 1.));
  float s = pow(max(dot(n, d), 0.), 26.) - pow(max(d.z, 0.), 26.);
  c += relief * (c * s * 1.5 + vec3(1., .74, .42) * max(s, 0.) * .07 * (.3 + l));
  // reflets sur l'eau
  c += eau * vec3(.7, .95, 1.) * pow(.5 + .5 * sin(w.x * 21. + te * 2.4) * sin(w.z * 26. - te * 1.9), 9.) * .3;
  gl_FragColor = vec4(max(c, 0.) * k * o, 1.);
  #include <colorspace_fragment>
}`;

/** Chaque point prend la couleur que la photo montre à cet endroit, vue de sa propre caméra. */
export function projete(
  t: THREE.Texture,
  pose: Pose,
  aspect: number,
  commun: Commun,
  { place = new THREE.Matrix4(), eau = 0, relief = 1 } = {},
) {
  const c = camera(pose, aspect);
  const im = t.image as ImageBitmap;
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: SOMMETS,
    fragmentShader: PIXELS,
    uniforms: {
      t: { value: t },
      m: {
        value: new THREE.Matrix4()
          .multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)
          .multiply(place),
      },
      k: { value: 1 },
      eau: { value: eau },
      relief: { value: relief },
      pas: { value: new THREE.Vector2(1.6 / im.width, 1.6 / im.height) },
      te: commun.te,
      sou: commun.sou,
    },
  });
}

/** Halo rond et doux, pour les lueurs et la lumière qui sort des portes. */
export function halo(arrets: [number, string][] = LUEUR) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  arrets.forEach(([a, b]) => g.addColorStop(a, b));
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
const LUEUR: [number, string][] = [
  [0, "rgba(255,226,170,1)"],
  [0.3, "rgba(255,190,110,.5)"],
  [1, "rgba(255,170,80,0)"],
];

/** Contour arrondi de l'écran du téléphone. */
export function masqueEcran() {
  const a = document.createElement("canvas");
  a.width = 256;
  a.height = 546;
  const x = a.getContext("2d")!;
  x.fillStyle = "#000";
  x.fillRect(0, 0, 256, 546);
  x.fillStyle = "#fff";
  x.beginPath();
  x.roundRect(0, 0, 256, 546, 40);
  x.fill();
  return new THREE.CanvasTexture(a);
}
