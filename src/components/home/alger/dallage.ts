// Le sol de la cour tout près de la porte et le bas du bassin : ce que la photo de la cour, prise de plus loin, ne montre pas.
import * as THREE from "three";
import type { Maison } from "../maison/donnees";

/** Zellige de la maison (même calcul que dans Blender) : étoiles à huit branches, croisillons, joints. */
export const ZELLIGE = /* glsl */ `
float hz(vec2 q){ return fract(sin(dot(q, vec2(12.9, 78.2))) * 43758.5); }
float etoile(vec2 q){ vec2 f = abs(fract(q) - .5); return min(max(f.x, f.y), (f.x + f.y) * .7071); }
vec3 zellige(vec2 q, vec3 fond, vec3 et, vec3 croix){
  float w = max(fwidth(q.x), fwidth(q.y)) * .7, a = etoile(q), b = etoile(q + .5);
  float n = hz(floor(q)), m = hz(floor(q + .5) + 7.);
  vec3 c = mix(fond, et * (.72 + .6 * n), 1. - smoothstep(.27 - w, .27 + w, a));
  c = mix(c, croix * (.72 + .5 * m), 1. - smoothstep(.15 - w, .15 + w, b));
  float joint = min(abs(a - .27), abs(b - .15));
  return c * mix(1., .74, (1. - smoothstep(.006, .016 + w, joint)) * (1. - smoothstep(.05, .2, w)));
}`;

/** Bas de la photo en hauteur (bassin.webp : ses 16 derniers centièmes), prise du même endroit que celle en largeur. */
const BAS = 0.16;
const LU = (m: Maison) => {
  const v = m.cour.vues.p;
  const h = Math.tan(THREE.MathUtils.degToRad(v.fov / 2));
  const n = (x: number) => x.toFixed(4);
  return /* glsl */ `uniform sampler2D t; uniform float large, bas;
/** Couleur de la photo au point p, et 1 là où elle le montre. */
vec4 photo(vec3 p){
  float d = ${n(v.pos[2])} - p.z; vec2 k = vec2(p.x, p.y - ${n(v.pos[1])}) / d;
  vec2 u = vec2(k.x / ${n(h * v.aspect)}, k.y / ${n(h)}) * .5 + .5;
  float a = smoothstep(0., .07, min(u.x, 1. - u.x)) * smoothstep(0., .02, u.y) * step(u.y, ${BAS.toFixed(2)});
  // en largeur, la bande prend le relais juste sous le bord de la photo
  float v = .5 + .5 * k.y / bas;
  return vec4(texture2D(t, vec2(u.x, u.y / ${BAS.toFixed(2)})).rgb, a * large * (1. - smoothstep(.0, .035, v)));
}`;
};

export function dallage(m: Maison, large: boolean, bande: THREE.Texture | null) {
  const vue = m.cour.vues[large ? "l" : "p"];
  const h = Math.tan(THREE.MathUtils.degToRad(vue.fov / 2));
  /** Où la photo cesse de montrer le sol. */
  const bord = vue.pos[2] - vue.pos[1] / h + 0.25;
  const uniforms = {
    t: { value: bande },
    large: { value: large && bande ? 1 : 0 },
    bas: { value: h },
    b: { value: bord },
  };
  const FOND = 7.5;
  const long = FOND - bord + 0.6;
  const sol = new THREE.Mesh(
    new THREE.PlaneGeometry(16, long)
      .rotateX(-Math.PI / 2)
      .translate(0, 0.012, bord - 0.6 + long / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      toneMapped: false,
      uniforms,
      vertexShader:
        "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `uniform float b; varying vec3 p; ${ZELLIGE} ${LU(m)}
void main(){
  // deux tapis de carreaux, comme dans la cour : 30 cm autour du bassin, 52 cm ailleurs
  float centre = step(abs(p.x), 2.3) * step(p.z, -.4);
  vec3 blanc = vec3(.72, .65, .65);
  vec3 c = mix(zellige(vec2(p.x, .4 - p.z) / .52, blanc, vec3(.19, .24, .28), vec3(.50, .23, .14)),
    zellige(vec2(p.x, -2.7 - p.z) / .3, blanc, vec3(.14, .24, .35), vec3(.64, .41, .15)), centre);
  // la lumière vient de la cour, le seuil reste dans l'ombre
  c *= mix(1., .46, smoothstep(b, 7., p.z)) * (1. - .25 * smoothstep(1.5, 5., abs(p.x)));
  vec4 f = photo(vec3(p.x, 0., p.z));
  gl_FragColor = vec4(mix(c, f.rgb, f.a), smoothstep(b - .6, b + .1, p.z));
}`,
    }),
  );
  sol.renderOrder = 2;
  if (!uniforms.large.value) return [sol];
  // le bassin, coupé par le bas de la photo en largeur : sa vraie margelle vient de la bande
  const P: number[] = [];
  for (const f of m.cour.formes) {
    const loin = f.p.some((v, i) =>
      i % 3 === 1 ? v > 0.7 : i % 3 === 0 ? Math.abs(v) > 1.4 : Math.abs(v + 2.7) > 1.4,
    );
    if (!loin) for (const i of f.i) P.push(f.p[i * 3], f.p[i * 3 + 1], f.p[i * 3 + 2]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  const bassin = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      toneMapped: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
      uniforms,
      vertexShader:
        "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `varying vec3 p; ${LU(m)}
void main(){ vec4 f = photo(p); if (f.a < .01) discard; gl_FragColor = f; }`,
    }),
  );
  bassin.renderOrder = 3;
  return [sol, bassin];
}
