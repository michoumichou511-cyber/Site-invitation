// De la ville à la cour : une vraie ouverture. La cour de la maison (public/maison) est dessinée derrière l'arche, à sa
// place et à sa taille ; la caméra franchit le seuil sans fondu, dans les deux sens.
import * as THREE from "three";
import { couvre } from "../maison/cadre";
import type { Maison, Sens } from "../maison/donnees";
import { battants as fermees, camera, communs, monteLieu } from "../maison/lieux";
import { E } from "../casbah/outils";
import { dallage, ZELLIGE } from "./dallage";
import { angle, arche, facade, texture, vantaux, type Images } from "./facade";

/** Milieu du seuil (m, repère du site), cap du dehors, largeur et hauteur de l'arche : cotes.py (PORTE). */
export type Seuil = { p: [number, number, number]; cap: number; l: number; h: number };
/** Place du même seuil dans la cour : hauteur du sol et profondeur (m). */
const [SOL, FOND] = [1.3, 7.5];
/** Moment où la caméra touche le seuil, puis celui où elle s'arrête face à la cour. */
export const FRANCHI = 0.87;
const ARRET = 0.925;
/** Plus près que cela (m), l'ouverture remplit l'écran : la ville n'est plus dessinée. */
const RAS = 0.7;
const MUR = 0.55;

const doux = (a: number, b: number, x: number) => {
  const q = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return q * q * (3 - 2 * q);
};

/** Ciel de la cour : ses vraies teintes, sans le toit que la photo projetée au loin répéterait vue d'en bas. */
function cielCour(t: THREE.Texture, vue: Maison["cour"]["vues"][Sens]) {
  const k = camera(vue);
  const m = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    toneMapped: false,
    uniforms: {
      t: { value: t },
      photo: { value: 0 },
      champ: { value: Math.tan(THREE.MathUtils.degToRad(vue.fov / 2)) },
      bas: { value: vue.aspect > 1 ? 0.905 : 0.815 },
      m: { value: k.projectionMatrix.clone().multiply(k.matrixWorldInverse) },
    },
    vertexShader:
      "uniform mat4 m; varying vec4 q; varying vec3 w; void main(){ q = m * vec4(position, 1.); w = position - cameraPosition; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform sampler2D t; uniform float photo, champ, bas; varying vec4 q; varying vec3 w;
void main(){
  // la couleur que la photo montre à cette hauteur dans le ciel, jamais plus bas que le bord du toit
  float h = clamp(.5 + .5 * w.y / max(-w.z, .01) / champ, bas, .996);
  vec3 c = texture2D(t, vec2(clamp(q.x / q.w * .5 + .5, .32, .68), h)).rgb;
  // seulement par l'ouverture du patio : ailleurs (entre les arcs), la photo reste
  vec3 a = cameraPosition + w * (8.05 - cameraPosition.y) / max(w.y, .001);
  float patio = step(.001, w.y) * step(abs(a.x), 5.6) * step(-7.1, a.z);
  c = mix(c, texture2D(t, q.xy / q.w * .5 + .5).rgb, max(photo, 1. - patio));
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`,
  });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(120, 90).translate(0, 15, -60), m);
  return { o, photo: m.uniforms.photo };
}

export function passage(S: Seuil) {
  const soir = { value: 0 };
  const cadre = new THREE.Group();
  // l'ouverture : ne se voit pas, marque seulement les points où dessiner la cour
  const sP = new THREE.Scene();
  const trou = new THREE.Mesh(
    new THREE.ShapeGeometry(arche(new THREE.Shape(), S.l, S.h), 24),
    new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      stencilWrite: true,
      stencilRef: 1,
      stencilZPass: THREE.ReplaceStencilOp,
      side: THREE.DoubleSide,
    }),
  );
  trou.position.set(S.p[0] * E, S.p[1] * E, S.p[2] * E);
  trou.rotation.y = angle(S);
  trou.scale.setScalar(E);
  trou.translateZ(0.19 * E);
  trou.updateMatrixWorld(true);
  sP.add(trou);

  const s3 = new THREE.Scene();
  s3.background = null;
  const c3 = new THREE.PerspectiveCamera(50, 1, 0.05, 200);
  const c = communs();
  // un Vector4 neuf a w = 1 : ce serait un trou d'un mètre dans le sol et une lumière en trop
  c.trou.value.set(0, -99, 0, 0);
  c.lueur.value.set(0, -99, 0, 0);
  const place = new THREE.Matrix4().makeTranslation(0, SOL, FOND);
  /** Du repère de la ville à celui de la cour. */
  const versCour = place.clone().multiply(trou.matrixWorld.clone().invert());

  // épaisseur du mur, vue en passant
  const paroi = new THREE.Shape([
    new THREE.Vector2(-9, -6),
    new THREE.Vector2(9, -6),
    new THREE.Vector2(9, 12),
    new THREE.Vector2(-9, 12),
  ]);
  paroi.holes.push(arche(new THREE.Path(), S.l, S.h));
  const mur = new THREE.Mesh(
    new THREE.ExtrudeGeometry(paroi, { depth: MUR, bevelEnabled: false, curveSegments: 24 }),
    new THREE.ShaderMaterial({
      toneMapped: false,
      vertexShader:
        "varying vec3 p, n; void main(){ p = position; n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `varying vec3 p, n; ${ZELLIGE}
float bruit(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(hz(i), hz(i + vec2(1., 0.)), f.x), mix(hz(i + vec2(0., 1.)), hz(i + vec2(1.)), f.x), f.y); }
void main(){
  float a = abs(n.x) > .5 ? p.z : p.x, bas = step(p.y, 1.32) * step(.5, 1. - abs(n.z));
  vec3 enduit = vec3(.80, .66, .50) * (.86 + .1 * bruit(vec2(a, p.y) * 5.) + .08 * bruit(vec2(a, p.y) * 31.));
  vec3 z = zellige(vec2(a, p.y) / .1571, vec3(.80, .72, .62), vec3(.07, .27, .40), vec3(.66, .42, .16));
  z = mix(z, vec3(.80, .73, .64) * (.9 + .1 * bruit(vec2(a * 3., p.y * 40.))), step(1.26, p.y)); // listel de marbre
  vec3 c = mix(enduit, z, bas);
  // dessus du seuil : une dalle de marbre usée
  if (n.y > .7 && p.y < 1.) c = vec3(.80, .73, .64) * (.84 + .12 * bruit(p.xz * 4.) + .1 * bruit(p.xz * 27.));
  c *= mix(1., .42, smoothstep(0., ${MUR.toFixed(2)}, p.z)) * (.75 + .25 * smoothstep(0., 3., p.y));
  gl_FragColor = vec4(c, 1.);
}`,
    }),
  );
  mur.applyMatrix4(new THREE.Matrix4().makeTranslation(0, SOL, FOND - MUR));
  const G = new THREE.Group();
  s3.add(G, mur);
  let battants: THREE.Object3D[] = [];
  let vue: {
    pos: [number, number, number];
    vers: [number, number, number];
    fov: number;
    aspect: number;
  };
  let lum = { value: 1 };
  let ciel: ReturnType<typeof cielCour> | null = null;
  let bande: THREE.Texture | null = null;
  let arrete = false;

  /** Pochoir : la cour ne se peint que dans l'ouverture, ou partout une fois le seuil passé. */
  const regle = (partout: boolean) =>
    s3.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (!m) return;
      m.stencilWrite = !partout;
      m.stencilRef = 1;
      m.stencilFunc = THREE.EqualStencilFunc;
    });

  return {
    cadre,
    s3,
    c3,
    /** Lanternes de la porte, de 0 (jour) à 1 (soir). */
    soir,
    pret: () => G.children.length > 0,
    /** Pose la photo de la cour (portrait ou paysage) sur ses formes. */
    monte(m: Maison, sens: Sens, im: ImageBitmap, porte: Images | null) {
      const t = new THREE.Texture(im);
      t.flipY = false;
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; // le carrelage continue au bord de la photo
      t.needsUpdate = true;
      vue = m.cour.vues[sens];
      // le fond de ciel (un seul plan, très loin) est remplacé par cielCour
      const formes = m.cour.formes.filter((f) => f.p.length !== 12 || f.p[2] > -50);
      const l = monteLieu({ ...m.cour, formes }, vue, t, c);
      ciel = cielCour(t, vue);
      const closes = m.portes.map((p) => fermees(p, vue, t, c, l.k).g);
      lum = l.k;
      if (porte && !cadre.children.length) {
        cadre.add(facade(S, soir, porte));
        battants = vantaux(S, soir, porte["porte-bois"]);
        for (const b of battants) b.position.set((b.userData.cote * S.l) / 2, SOL, FOND - MUR);
        bande = texture(porte.bassin);
      }
      G.clear();
      G.add(l.g, ciel.o, ...closes, ...dallage(m, sens === "l", bande), ...battants);
      arrete = false;
    },
    /** Dessine la cour par l'ouverture. Rend vrai quand la ville n'est plus à dessiner. */
    dedans(x: number, cam: THREE.PerspectiveCamera, T: number) {
      c.te.value = T;
      const ouvre = doux(0.755, 0.825, x);
      for (const b of battants) b.rotation.y = -b.userData.cote * ouvre * 2.65;
      lum.value = 0.8 + 0.2 * doux(0.8, ARRET, x);
      const suite = x >= FRANCHI;
      c3.matrix.multiplyMatrices(versCour, cam.matrixWorld);
      c3.matrix.decompose(c3.position, c3.quaternion, c3.scale);
      c3.scale.setScalar(1);
      c3.aspect = cam.aspect;
      const e = doux(FRANCHI - 0.012, ARRET, x);
      if (suite && vue) {
        const q = c3.quaternion.clone();
        const p = c3.position.clone();
        c3.position.set(...vue.pos);
        c3.lookAt(...vue.vers);
        c3.position.lerpVectors(p, c3.position, e);
        c3.quaternion.slerpQuaternions(q, c3.quaternion, e);
      }
      c3.fov = vue ? THREE.MathUtils.lerp(cam.fov, couvre(vue, cam.aspect), e) : cam.fov;
      if (ciel) ciel.photo.value = doux(0.9, 1, e);
      c3.updateProjectionMatrix();
      const plein = suite || c3.position.z - FOND < RAS;
      if (plein !== arrete) regle((arrete = plein));
      return plein;
    },
    dessine(r: THREE.WebGLRenderer, cam: THREE.Camera) {
      if (!arrete) {
        regle(false);
        r.render(sP, cam);
        r.clearDepth();
      }
      r.render(s3, c3);
    },
  };
}
