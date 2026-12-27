// De vraies images de la Casbah, projetées sur la ville 3D depuis l'endroit exact où elles ont été prises.
// Là où une image couvre une maison, le calcul de la façade est sauté ; ailleurs, la ville dessinée reste.
import * as THREE from "three";

/** Moments du vol où une image a été prise (part du défilement). */
export const PRISES = [0.34, 0.42, 0.48, 0.53, 0.58, 0.63, 0.68, 0.74];
const PRES = 0.4;
const LOIN = 170;

const DEBUT = /* glsl */ `
uniform sampler2D fA, fB; uniform highp sampler2D zA, zB; uniform mat4 mA, mB, mC; uniform vec3 poids;
vec4 vueDe(sampler2D f, highp sampler2D z, mat4 m, vec4 p, float part){
  vec4 q = m * p; vec2 u = q.xy / q.w * .5 + .5; vec2 b = min(u, 1. - u);
  vec2 dx = dFdx(u) * vec2(textureSize(f, 0)), dy = dFdy(u) * vec2(textureSize(f, 0));
  float pente = min(fwidth(q.w) * 2.5, q.w * .012);
  if (q.w < ${PRES.toFixed(2)} || min(b.x, b.y) <= 0.) return vec4(0.);
  // bord de l'image : net au moment exact de la prise, fondu large entre deux prises
  // autour d'un objet posé devant, l'image montre l'objet : on ne le peint pas sur le mur ou le toit derrière
  vec2 e = 2.2 / vec2(textureSize(z, 0));
  float pz = min(textureLod(z, u, 0.).r, min(textureLod(z, u + e, 0.).r, textureLod(z, u - e, 0.).r));
  float a = smoothstep(0., .004 + .3 * (1. - part), min(b.x, b.y)) * (1. - smoothstep(.008, .016, (q.w - pz - pente) / q.w));
  // surface vue trop de biais sur l'image : elle s'étirerait, la ville dessinée est plus nette
  float net = abs(dx.x * dy.y - dx.y * dy.x) / max(max(length(dx), length(dy)), .0001);
  return vec4(textureLod(f, u, 0.).rgb, a * smoothstep(.2, .45, net));
}
vec4 photoVraie(vec3 v){
  if (poids.z < .004) return vec4(0.);
  vec4 p = mC * vec4(v, 1.);
  vec4 a = poids.x > 0. ? vueDe(fA, zA, mA, p, poids.x) : vec4(0.), b = poids.y > 0. ? vueDe(fB, zB, mB, p, poids.y) : vec4(0.);
  float x = a.a * poids.x, y = b.a * poids.y;
  return vec4((a.rgb * x + b.rgb * y) / max(x + y, .0001), max(a.a * min(1., poids.x * 4.), b.a * min(1., poids.y * 4.)) * poids.z);
}
void main() {
  if (poids.x < 0.) { gl_FragColor = vec4(vViewPosition.z, 0., 0., 1.); return; }
  vec4 vraie = photoVraie(-vViewPosition);
  // seulement si les quatre pixels voisins sont couverts : sinon leur relief se calcule sur du vide (points noirs)
  if (vraie.a - fwidth(vraie.a) > .96) { gl_FragColor = vec4(vraie.rgb, 1.); return; }`;

type Prise = {
  t: number;
  m: THREE.Matrix4;
  z: THREE.WebGLRenderTarget;
  f: THREE.Texture;
  vie: number;
};

export function photos(r: THREE.WebGLRenderer) {
  const u = {
    fA: { value: null as THREE.Texture | null },
    fB: { value: null as THREE.Texture | null },
    zA: { value: null as THREE.Texture | null },
    zB: { value: null as THREE.Texture | null },
    mA: { value: new THREE.Matrix4() },
    mB: { value: new THREE.Matrix4() },
    mC: { value: new THREE.Matrix4() },
    poids: { value: new THREE.Vector3() },
  };
  const prises: Prise[] = [];
  let avant = 0;
  /** Ajoute la projection à une matière éclairée de three.js, sans toucher à son propre programme. */
  const pose = (m: THREE.Material) => {
    const avant = m.onBeforeCompile;
    const cle = m.customProgramCacheKey();
    m.onBeforeCompile = (s, gl) => {
      avant.call(m, s, gl);
      Object.assign(s.uniforms, u);
      s.fragmentShader = s.fragmentShader
        .replace("void main() {", DEBUT)
        .replace(
          "#include <dithering_fragment>",
          "#include <dithering_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,vraie.rgb,vraie.a);",
        );
    };
    m.customProgramCacheKey = () => `${cle}photo`;
  };
  return {
    /** Toutes les matières éclairées du décor (ville, sol, petits détails). */
    habille(o: THREE.Object3D) {
      const vues = new Set<THREE.Material>();
      o.traverse((q) => {
        const m = (q as THREE.Mesh).material as THREE.Material | undefined;
        if (!(m instanceof THREE.MeshStandardMaterial) || vues.has(m)) return;
        vues.add(m);
        pose(m);
      });
    },
    /** Enregistre une image : profondeur de la ville vue du même endroit, pour ne peindre que ce qui se voit. */
    ajoute(t: number, im: ImageBitmap, cam: THREE.PerspectiveCamera, sc: THREE.Scene) {
      const f = new THREE.Texture(im);
      f.flipY = false;
      f.generateMipmaps = false;
      f.minFilter = THREE.LinearFilter;
      f.needsUpdate = true;
      r.initTexture(f);
      im.close(); // envoyée : la copie en mémoire ne sert plus
      const k = cam.clone();
      k.near = PRES;
      k.far = LOIN;
      k.updateProjectionMatrix();
      k.updateMatrixWorld(true);
      const paysage = k.aspect > 1;
      const z = new THREE.WebGLRenderTarget(paysage ? 1280 : 720, paysage ? 720 : 1280, {
        format: THREE.RedFormat,
        type: THREE.HalfFloatType,
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
      });
      // Mêmes réglages de sortie que l'écran : three.js garde les mêmes programmes graphiques au lieu
      // de tous les refaire pour cette seule image (plusieurs secondes sur un petit appareil).
      Object.assign(z, { isXRRenderTarget: true });
      z.texture.colorSpace = r.outputColorSpace;
      // la même scène, mais chaque point écrit sa distance (très loin là où il n'y a rien)
      const fond = sc.background;
      sc.background = new THREE.Color().setRGB(LOIN, 0, 0, THREE.SRGBColorSpace);
      const p = u.poids.value.clone();
      u.poids.value.set(-1, 0, 0);
      r.setRenderTarget(z);
      r.render(sc, k);
      r.setRenderTarget(null);
      sc.background = fond;
      u.poids.value.copy(p);
      prises.push({
        t,
        m: new THREE.Matrix4().multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse),
        z,
        f,
        vie: 0,
      });
      prises.sort((a, b) => a.t - b.t);
    },
    /** Avant chaque image : les deux prises les plus proches du moment t, et leur part. */
    regle(t: number, force: number, cam: THREE.Camera, T: number) {
      const dt = Math.min(0.1, Math.max(0, T - avant));
      avant = T;
      u.mC.value.copy(cam.matrixWorld);
      const n = prises.length;
      u.poids.value.set(0, 0, n ? force : 0);
      if (!n) return;
      let i = 0;
      while (i < n - 1 && prises[i + 1].t <= t) i++;
      let a = prises[i];
      const b = prises[Math.min(n - 1, i + 1)];
      let e = a === b ? 0 : Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
      // Une image arrivée pendant que le visiteur est déjà là apparaît en fondu, jamais d'un coup.
      if (force > 0) b.vie = Math.min(1, b.vie + dt * 1.8);
      else for (const q of prises) q.vie = 1;
      if (a !== b) e *= b.vie;
      else if (b.vie < 1 && i > 0) {
        a = prises[i - 1];
        e = b.vie;
      } else u.poids.value.z = force * b.vie;
      u.fA.value = a.f;
      u.zA.value = a.z.texture;
      u.mA.value = a.m;
      u.fB.value = b.f;
      u.zB.value = b.z.texture;
      u.mB.value = b.m;
      u.poids.value.x = 1 - e;
      u.poids.value.y = e;
    },
  };
}
