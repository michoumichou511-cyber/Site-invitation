// Le téléphone, son écran qui réagit au doigt, et le geste complet : toucher, ouvrir, faire défiler.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { photo } from "../patio/matiere";
import { borne, doux, souffle } from "./donnees";
import { main, type Doigt } from "./main";

/** Écran, boîtier et échelle : 14,7 cm de haut dans la vraie vie. */
const ECRAN = [1.2, 2.56] as const;
export const BOITIER = [1.34, 2.72] as const;
export const ECHELLE = 0.147 / BOITIER[1];
const VERRE = 0.0765;

/**
 * Métal et verre du boîtier : trois lampes chaudes reflétées par le calcul. Une vraie carte de reflets
 * (PMREM) demandait de gros programmes graphiques, compilés d'un seul bloc : la page s'arrêtait.
 */
function matiere(couleur: string, metal: number, flou: number) {
  return new THREE.ShaderMaterial({
    uniforms: {
      c: { value: new THREE.Color(couleur) },
      metal: { value: metal },
      flou: { value: flou },
    },
    vertexShader: `varying vec3 n; varying vec3 w; void main(){
      vec4 g = modelMatrix * vec4(position, 1.); w = g.xyz; n = mat3(modelMatrix) * normal;
      gl_Position = projectionMatrix * viewMatrix * g; }`,
    fragmentShader: `uniform vec3 c; uniform float metal, flou; varying vec3 n; varying vec3 w;
      float lampe(vec3 r, vec3 d){ return smoothstep(.93 - flou * .75, .985 - flou * .1, dot(r, normalize(d))); }
      void main(){
        vec3 v = normalize(cameraPosition - w); vec3 m = normalize(n);
        if (dot(m, v) < 0.) m = -m;
        vec3 r = reflect(-v, m);
        vec3 e = vec3(.05, .032, .02) + vec3(1., .88, .7) * .16 * (.5 + .5 * r.y);
        e += vec3(1., .88, .72) * 4. * lampe(r, vec3(0., 6., 3.));
        e += vec3(1., .44, .12) * 3. * lampe(r, vec3(-6., 0., 2.));
        e += vec3(1., .74, .44) * 2.4 * lampe(r, vec3(6., 1., 1.));
        float bord = .04 + .5 * pow(1. - max(dot(m, v), 0.), 5.);
        gl_FragColor = vec4(c * e * metal + c * .3 * (1. - metal) + e * bord * (1. - metal), 1.);
        #include <colorspace_fragment>
      }`,
  });
}

const PIXELS = /* glsl */ `
uniform sampler2D a, b; uniform vec4 zone; uniform vec2 p, demi, sou; uniform float r, appui, onde;
varying vec2 u; varying vec2 w;
void main(){
  vec2 q = abs(w) - demi + .17;
  float bord = length(max(q, 0.)) - .17;
  if (bord > .006) discard;
  vec2 v = w - p; float d = length(v);
  // le verre répond là où le doigt se pose : creux léger, puis onde qui ouvre l'invitation
  float ring = onde * exp(-pow((d - r) / .13, 2.));
  vec2 k = u - normalize(v + 1e-4) * (ring * .022 + appui * .006 * exp(-d * d / .05));
  vec3 A = texture2D(a, vec2(k.x, zone.x + k.y * zone.y)).rgb;
  vec3 B = texture2D(b, vec2(k.x, zone.z + k.y * zone.w)).rgb;
  vec3 c = mix(A, B, smoothstep(r + .02, r - .2, d));
  c += vec3(1., .8, .48) * ring * .42;
  c += vec3(1., .85, .6) * appui * .3 * exp(-pow((d - .13) / .05, 2.));
  // reflet de la pièce sur le verre
  c += vec3(1., .9, .76) * .035 * smoothstep(.5, 0., abs(w.x * .8 + w.y * .35 + sou.x * .5 - .2));
  gl_FragColor = vec4(c, smoothstep(.006, -.004, bord));
  #include <colorspace_fragment>
}`;

/** Où poser le doigt : le sceau de l'enveloppe, au milieu, sauf quand la carte est sur le côté. */
const POINTS: Record<string, readonly [number, number]> = { henne: [0.26, 0.05] };
/** Moments du geste, en secondes. */
const T = { contact: 0.95, leve: 1.14, glisse: 2.55, lache: 3.15, parti: 4.1 };

const sortie = (x: number) => 1 - Math.pow(1 - borne(x), 3);

export async function telephone(
  gl: THREE.WebGLRenderer,
  urlMain: string,
  sou: { value: THREE.Vector2 },
) {
  const [gltf, tMain] = await Promise.all([
    new GLTFLoader().loadAsync("/models/iphone.glb"),
    photo(gl, urlMain, false),
  ]);
  const g = new THREE.Group();
  gltf.scene.updateWorldMatrix(true, true);
  const mats: Record<string, THREE.Material> = {
    frame: matiere("#8a7a66", 0.9, 0.35),
    keys: matiere("#8a7a66", 0.9, 0.35),
    front: matiere("#07070b", 0.2, 0.12),
    back: matiere("#3c3b42", 0.3, 0.35),
    island: new THREE.MeshBasicMaterial({ color: "#000" }),
  };
  let ile: THREE.Mesh | undefined;
  for (const n of Object.keys(mats)) {
    const o = gltf.scene.getObjectByName("iph_" + n);
    const m = [o, ...(o?.children ?? [])].find((c) => (c as THREE.Mesh)?.isMesh) as
      THREE.Mesh | undefined;
    if (!m) continue;
    await souffle(); // une pièce à la fois : la page reste libre
    const geo = toCreasedNormals(m.geometry, 0.698);
    geo.applyMatrix4(m.matrixWorld);
    geo.rotateX(Math.PI / 2);
    const piece = new THREE.Mesh(geo, mats[n]);
    if (n === "island") ile = piece;
    g.add(piece);
  }
  const vide = new THREE.DataTexture(new Uint8Array([10, 8, 12, 255]), 1, 1);
  vide.needsUpdate = true;
  const demi = [ECRAN[0] / 2, ECRAN[1] / 2] as const;
  const u = {
    a: { value: vide as THREE.Texture },
    b: { value: vide as THREE.Texture },
    /** Partie visible de chaque image : départ et hauteur. */
    zone: { value: new THREE.Vector4(0, 1, 0, 1) },
    p: { value: new THREE.Vector2() },
    demi: { value: new THREE.Vector2(...demi) },
    sou,
    r: { value: 0 },
    appui: { value: 0 },
    onde: { value: 0 },
  };
  const verre = new THREE.Mesh(
    new THREE.PlaneGeometry(...ECRAN),
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 u; varying vec2 w; void main(){ u = uv; w = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: PIXELS,
    }),
  );
  verre.position.z = VERRE;
  verre.renderOrder = 6;
  if (ile) {
    // la caméra du téléphone reste devant l'image
    ile.renderOrder = 7;
    (ile.material as THREE.Material).transparent = true;
    (ile.material as THREE.Material).depthTest = false;
  }
  g.add(verre);
  await souffle();
  const doigts = main(tMain, VERRE, demi);
  g.add(doigts.g);
  g.visible = false;

  const visible = (t: THREE.Texture) => {
    const im = t.image as { width: number; height: number };
    return Math.min(1, (im.width * (ECRAN[1] / ECRAN[0])) / Math.max(1, im.height));
  };
  const d: Doigt = { x: 0, y: 0, haut: 1, flex: 0, loin: 1, appui: 0 };
  return {
    g,
    vide,
    montre(paire: readonly [THREE.Texture, THREE.Texture] | undefined) {
      u.a.value = paire?.[0] ?? vide;
      u.b.value = paire?.[1] ?? vide;
    },
    /**
     * `s` : secondes depuis que le téléphone est en main ; `part` : 0 à 1, la main se retire parce que
     * le visiteur s'en va. Rend l'appui du doigt, pour que le téléphone cède un peu.
     */
    geste(s: number, part: number, id: string, large: boolean, coin: { x: number; y: number }) {
      const [px, py] = POINTS[id] ?? [0, 0.01];
      const za = visible(u.a.value);
      const zb = visible(u.b.value);
      const long = zb < 0.97;
      // 1. approche, index relevé ; 2. il se plie et touche ; 3. il se relève
      const vient = sortie(s / 0.8);
      const a1 = doux(0.78, T.contact, s) * (1 - doux(T.contact + 0.07, T.leve + 0.1, s));
      // 4. il se pose plus bas, pousse la page vers le haut et la lâche
      const a2 = long
        ? doux(T.glisse - 0.24, T.glisse, s) * (1 - doux(T.lache - 0.12, T.lache + 0.12, s))
        : 0;
      const va = long ? doux(1.5, T.glisse - 0.2, s) : 0;
      const pousse = long ? doux(T.glisse, T.lache + 0.1, s) : 0;
      const fuit = Math.max(part, long ? doux(T.lache + 0.1, T.parti, s) : doux(1.35, 2.3, s));
      d.appui = Math.max(a1, a2) * (1 - part);
      d.x = px + (0.2 - px) * va + 0.05 * pousse;
      d.y = py + (-0.72 - py) * va + 0.95 * pousse;
      d.loin = Math.min(1.25, 1 - vient + fuit * 1.15);
      d.haut = 0.17 * (1 - d.appui) + 0.12 * Math.sin(Math.PI * va) * (1 - pousse);
      d.flex = 0.34 * (1 - d.appui);
      doigts.g.visible = s > 0 && d.loin < 1.2;
      doigts.place(d, large);
      // l'écran répond au point touché, puis l'invitation s'ouvre depuis ce point
      const o = borne((s - T.contact) / 0.95);
      u.p.value.set(o < 1 ? px : d.x, o < 1 ? py : d.y);
      u.r.value = s > T.contact ? (1 - Math.pow(1 - o, 2.4)) * 2.3 : -0.3;
      u.onde.value = o > 0 && o < 1 ? 1 - o : 0;
      u.appui.value = d.appui;
      // la page suit le doigt, garde son élan, puis se lit toute seule
      const ecran = zb / Math.max(0.001, 1 - zb);
      const elan = 1 - Math.exp(-Math.max(0, s - T.lache) * 2.2);
      const depart = Math.min(0.5, long ? ((0.95 / ECRAN[1]) * pousse + 0.22 * elan) * ecran : 0);
      const lu = depart + (1 - depart) * (0.5 - 0.5 * Math.cos(Math.max(0, s - 5.4) / 3.6));
      u.zone.value.set(1 - za, za, (1 - zb) * (1 - (long ? lu : 0)), zb);
      coin.x = d.x;
      coin.y = d.y;
      return d.appui;
    },
  };
}
export type Tel = Awaited<ReturnType<typeof telephone>>;
