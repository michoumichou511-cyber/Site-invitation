// La main au henné : une vraie photo, à laquelle on donne du volume. L'index se plie, appuie et se relève.
import * as THREE from "three";

/** Côté de la photo, dans l'unité du téléphone (écran de 1,2 × 2,56). */
const TM = 3.9;
/** Bout de l'index dans la photo (de gauche à droite, de haut en bas). */
const BOUT = [0.153, 0.079] as const;
/** Du bout de l'index vers le poignet. */
const AXE = new THREE.Vector2(0.688, -0.726);

/** Épaisseur de la main, déduite de sa silhouette : pleine au milieu, nulle au bord. */
function volume(photo: THREE.Texture) {
  const N = 128;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(photo.image as ImageBitmap, 0, 0, N, N);
  const px = x.getImageData(0, 0, N, N).data;
  const a = new Float32Array(N * N);
  for (let i = 0; i < a.length; i++) a[i] = px[i * 4 + 3] / 255;
  const flou = (s: Float32Array, r: number) => {
    let e = s;
    for (const pas of [1, N, 1, N, 1, N]) {
      const d = new Float32Array(N * N);
      for (let v = 0; v < N; v++) {
        for (let u = 0; u < N; u++) {
          const i = pas === 1 ? v * N + u : u * N + v;
          let t = 0;
          for (let k = -r; k <= r; k++) {
            const q = u + k;
            // hors de la photo, le bras continue : pas de bord aminci
            const w = Math.min(N - 1, Math.max(0, q));
            t += e[i + (w - u) * pas];
          }
          d[i] = t / (2 * r + 1);
        }
      }
      e = d;
    }
    return e;
  };
  const fin = flou(a, 2);
  const gros = flou(a, 7);
  const o = new Uint8Array(N * N * 4);
  const creux = (v: number) => Math.sqrt(Math.max(0, v * 2 - 1));
  for (let i = 0; i < a.length; i++) {
    o[i * 4] = 255 * a[i] * (0.35 * creux(fin[i]) + 0.65 * creux(gros[i]));
    o[i * 4 + 1] = 255 * fin[i];
    o[i * 4 + 2] = 255 * gros[i];
    o[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(o, N, N);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Le même mouvement pour la main et pour son ombre. `z` : hauteur au-dessus de l'écran. */
const GESTE = /* glsl */ `
uniform sampler2D v; uniform float haut, flex, penche, tour, ech; uniform vec2 bout, axe;
varying vec2 u; varying float z;
vec3 pose(vec3 p0){
  u = uv;
  float e = texture2D(v, uv).r;
  float s = dot(p0.xy, axe);
  // l'index se plie à la première articulation
  float d = max(0., 1.02 - s); d = d * d / (d + .22);
  vec2 xy = p0.xy + axe * d * (1. - cos(flex));
  float l = d * sin(flex);
  // le bras monte vers le visiteur
  l += max(0., s) * sin(penche);
  xy -= axe * max(0., s) * (1. - cos(penche));
  z = (haut + l + e * .2 * smoothstep(0., .25, s)) * ech;
  float c = cos(tour), n = sin(tour);
  return vec3(mat2(c, n, -n, c) * xy * ech + bout, z);
}`;

export type Doigt = {
  /** Point de l'écran sous le doigt. */
  x: number;
  y: number;
  /** Hauteur du bout du doigt au-dessus du verre. */
  haut: number;
  /** Index relevé (0 : posé). */
  flex: number;
  /** 0 : au-dessus du téléphone ; 1 : hors du cadre. */
  loin: number;
  appui: number;
};

export function main(photo: THREE.Texture, surface: number, demi: readonly [number, number]) {
  const vol = volume(photo);
  const geo = new THREE.PlaneGeometry(TM, TM, 72, 72);
  geo.translate(TM * (0.5 - BOUT[0]), -TM * (0.5 - BOUT[1]), 0);
  const u = {
    t: { value: photo },
    v: { value: vol },
    haut: { value: 1 },
    flex: { value: 0 },
    penche: { value: 0.2 },
    tour: { value: 0 },
    ech: { value: 1 },
    bout: { value: new THREE.Vector2() },
    axe: { value: AXE },
    surface: { value: surface },
    demi: { value: new THREE.Vector2(...demi) },
    lum: { value: new THREE.Color("#ffffff") },
  };
  const peau = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      // rien ne passe devant la main : ni la table, ni un coussin
      depthTest: false,
      depthWrite: false,
      vertexShader: `${GESTE} uniform float surface; void main(){
        vec3 p = pose(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p + vec3(0., 0., surface), 1.); }`,
      fragmentShader: `uniform sampler2D t, v; uniform vec3 lum; uniform float tour; varying vec2 u; varying float z;
      void main(){
        vec4 c = texture2D(t, u);
        if (c.a < .01) discard;
        // la lumière tourne sur le volume quand la main bouge
        float e = 1. / 96.;
        vec2 g = vec2(texture2D(v, u + vec2(e, 0.)).r - texture2D(v, u - vec2(e, 0.)).r, texture2D(v, u + vec2(0., e)).r - texture2D(v, u - vec2(0., e)).r);
        vec3 n = normalize(vec3(-g * 1.6, 1.));
        float l = dot(n, normalize(vec3(-.35 + tour * .8, .7, .75)));
        c.rgb *= lum * (.74 + .36 * l);
        // près du verre, l'écran éclaire le dessous du doigt et l'ombre se referme
        c.rgb *= .84 + .16 * smoothstep(0., .22, z);
        gl_FragColor = c;
        #include <colorspace_fragment>
      }`,
    }),
  );
  peau.renderOrder = 9;
  const ombre = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: `${GESTE} uniform float surface; varying vec2 w; void main(){
        vec3 p = pose(position);
        w = p.xy + vec2(-.3, -.42) * z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(w, surface + .002, 1.); }`,
      // nette et sombre au contact, large et légère quand la main est haute ; jamais hors du verre
      fragmentShader: `uniform sampler2D t, v; uniform vec2 demi; varying vec2 u, w; varying float z;
      void main(){
        vec2 q = abs(w) - demi + .17;
        float bord = length(max(q, 0.)) - .17;
        float net = texture2D(t, u).a;
        vec4 f = texture2D(v, u);
        float s = mix(net, f.g, smoothstep(0., .12, z));
        s = mix(s, f.b, smoothstep(.12, .7, z));
        float a = s * mix(.66, .3, smoothstep(0., 1.1, z)) * smoothstep(.008, -.008, bord);
        gl_FragColor = vec4(.02, .008, .004, a); }`,
    }),
  );
  ombre.renderOrder = 8;
  const g = new THREE.Group();
  g.add(ombre, peau);
  g.visible = false;
  peau.frustumCulled = ombre.frustumCulled = false;
  return {
    g,
    place(d: Doigt, large: boolean) {
      u.bout.value.set(d.x + d.loin * 1.5, d.y - d.loin * 2.7);
      u.haut.value = d.haut + d.loin * 0.75;
      u.flex.value = d.flex;
      u.penche.value = 0.2 + d.loin * 0.1 - d.appui * 0.025;
      u.tour.value = (large ? -0.4 : -0.24) - d.loin * 0.22 + d.flex * 0.05;
      u.ech.value = 1;
    },
  };
}
export type Main = ReturnType<typeof main>;
