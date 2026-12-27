// Ce qui vit dans la maison : flammes, poussière dorée, pétales. Tout bouge dans la carte graphique.
import * as THREE from "three";
import { halo } from "../patio/matiere";
import type { Lieu } from "./donnees";
import type { Communs } from "./lieux";

const alea = (i: number, k: number) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5;
  return s - Math.floor(s);
};
/** Pixels par mètre à un mètre : taille juste des points à toute netteté. */
export type Echelle = { value: number };

const points = (n: number, noms: Record<string, [number, (i: number) => number[]]>) => {
  const g = new THREE.BufferGeometry();
  for (const [nom, [t, f]] of Object.entries(noms)) {
    const a = new Float32Array(n * t);
    for (let i = 0; i < n; i++) a.set(f(i), i * t);
    g.setAttribute(nom, new THREE.BufferAttribute(a, t));
  }
  return g;
};

/** Une flamme vivante sur chaque bougie, avec son halo. */
export function flammes(liste: Lieu["flammes"], c: Communs, px: Echelle) {
  const g = points(liste.length, {
    position: [3, (i) => liste[i].slice(0, 3)],
    d: [2, (i) => [liste[i][3], alea(i, 1) * 40]],
  });
  const o = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { te: c.te, px, a: { value: 1 } },
      vertexShader: `attribute vec2 d; uniform float te, px; varying float s; void main(){
        s = d.y;
        vec4 v = modelViewMatrix * vec4(position, 1.);
        gl_PointSize = min(d.x * 7. * px / max(.2, -v.z), 256.);
        gl_Position = projectionMatrix * v;
        // la bougie touche sa flamme : la forme simple ne doit pas la couper
        vec4 a = projectionMatrix * (v + vec4(0., 0., .12, 0.));
        gl_Position.z = a.z / a.w * gl_Position.w; }`,
      fragmentShader: `uniform float te, a; varying float s; void main(){
        vec2 p = (gl_PointCoord - .5) * vec2(7., -7.);
        float v = .5 + .5 * sin(te * 7.1 + s) * sin(te * 4.3 + s * 1.7);
        float y = p.y + .5;
        float x = p.x - .1 * y * y * sin(te * 5.3 + s) ;
        float l = .3 * sqrt(max(0., y)) * (1. - y * (.86 - .1 * v));
        float f = smoothstep(0., .13, l - abs(x)) * step(0., y);
        vec3 c = mix(vec3(1., .42, .08), vec3(1., .9, .62), smoothstep(.02, .2, l - abs(x)));
        float r = length(p) / 3.5;
        float h = pow(max(0., 1. - r), 3.) * (.26 + .1 * v);
        gl_FragColor = vec4((c * f * 1.1 + vec3(1., .55, .2) * h) * a, 1.); }`,
    }),
  );
  o.frustumCulled = false;
  return o;
}

/** Poussière dans la lumière : lente, presque rien, jamais devant le téléphone. */
export function poussiere(
  n: number,
  bas: THREE.Vector3,
  haut: THREE.Vector3,
  c: Communs,
  px: Echelle,
) {
  const g = points(n, { position: [3, (i) => [alea(i, 1), alea(i, 2), alea(i, 3)]] });
  const o = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        te: c.te,
        px,
        a: { value: 1 },
        bas: { value: bas },
        haut: { value: haut },
        t: { value: halo() },
      },
      vertexShader: `uniform float te, px; uniform vec3 bas, haut; varying float b; void main(){
        vec3 s = position;
        s.y = fract(s.y + te * .012 * (.4 + s.x));
        vec3 p = mix(bas, haut, s) + .14 * vec3(sin(te * .31 + s.z * 40.), 0., cos(te * .27 + s.x * 50.));
        b = sin(s.y * 3.1416) * (.35 + .65 * pow(.5 + .5 * sin(te * .8 + s.z * 90.), 3.));
        vec4 v = modelViewMatrix * vec4(p, 1.);
        gl_PointSize = clamp((.018 + .03 * s.x) * px / max(.2, -v.z), 1., 40.);
        gl_Position = projectionMatrix * v; }`,
      fragmentShader: `uniform sampler2D t; uniform float a; varying float b; void main(){
        gl_FragColor = vec4(vec3(1., .86, .62) * texture2D(t, gl_PointCoord).a * b * .55 * a, 1.); }`,
    }),
  );
  o.frustumCulled = false;
  return o;
}

/** Pétales courbes qui tournent en tombant, teintés comme la fête. */
export function petales(n: number, bas: THREE.Vector3, haut: THREE.Vector3, c: Communs) {
  const f = new THREE.Shape();
  f.moveTo(0, -0.05);
  f.bezierCurveTo(0.045, -0.03, 0.04, 0.045, 0, 0.055);
  f.bezierCurveTo(-0.04, 0.045, -0.045, -0.03, 0, -0.05);
  const base = new THREE.ShapeGeometry(f, 6);
  const p = base.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getX(i) ** 2 * 9 + p.getY(i) ** 2 * 3);
  base.computeVertexNormals();
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  g.setAttribute("position", p);
  g.setAttribute("normal", base.attributes.normal);
  const s = new Float32Array(n * 4);
  for (let i = 0; i < n * 4; i++) s[i] = alea(i, 7);
  g.setAttribute("s", new THREE.InstancedBufferAttribute(s, 4));
  const teinte = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  g.setAttribute("teinte", teinte);
  g.instanceCount = n;
  const uniforms = { te: c.te, bas: { value: bas }, haut: { value: haut }, a: { value: 1 } };
  const o = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: `attribute vec4 s; attribute vec3 teinte; uniform float te; uniform vec3 bas, haut;
      varying vec3 c; varying float b;
      mat3 tourne(vec3 r){ vec3 a = sin(r), o = cos(r);
        return mat3(o.z, a.z, 0., -a.z, o.z, 0., 0., 0., 1.) * mat3(o.y, 0., -a.y, 0., 1., 0., a.y, 0., o.y) * mat3(1., 0., 0., 0., o.x, a.x, 0., -a.x, o.x); }
      void main(){
        float v = .1 + s.w * .12, H = haut.y - bas.y;
        float y = fract(s.y - te * v / H);
        vec3 p = mix(bas, haut, vec3(s.x, y, s.z));
        p.x += .22 * sin(te * .6 + s.x * 40.);
        mat3 R = tourne(vec3(te * v * 6. + s.x * 30., te * v * 4. + s.z * 30., sin(te * .8 + s.w * 30.)));
        vec3 n = R * normal;
        c = teinte * (.42 + .58 * abs(n.y * .6 + n.z * .6));
        b = smoothstep(0., .08, y) * smoothstep(1., .9, y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p + R * position * (.55 + s.w * .35), 1.); }`,
      fragmentShader: `uniform float a; varying vec3 c; varying float b; void main(){
        gl_FragColor = vec4(c, b * a);
        #include <colorspace_fragment>
      }`,
    }),
  );
  o.frustumCulled = false;
  const k = new THREE.Color();
  return {
    o,
    uniforms,
    teinte(t: readonly string[]) {
      for (let i = 0; i < n; i++) k.set(t[i % t.length]).toArray(teinte.array, i * 3);
      teinte.needsUpdate = true;
    },
  };
}
