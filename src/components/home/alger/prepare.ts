// Calculs faits une seule fois à l'arrivée d'une vue, pour que chaque image du défilement n'ait plus que quelques lectures.
import * as THREE from "three";

const SOMMET = "varying highp vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}";
/** Les couleurs des alentours, sans le ciel : de quoi habiller ce que la vue ne montre pas. */
const FLOU = /* glsl */ `varying highp vec2 q; uniform sampler2D f; uniform highp sampler2D z;
void main(){
  vec4 s = vec4(0.);
  for (int i = 0; i < 64; i++) {
    float t = float(i) * 2.4; vec2 k = clamp(q + vec2(cos(t), sin(t)) * .009 * sqrt(float(i)), .004, .996);
    float g = textureLod(z, k, 0.).r < 1000. ? 1. : .0005;
    s += vec4(textureLod(f, k, 0.).rgb, 1.) * g;
  }
  gl_FragColor = vec4(s.rgb / s.a, 1.);
}`;

/** Où sont les invités et les tables dans la photo (distance plus courte que la ville seule), un peu élargi. */
const MASQUE = /* glsl */ `varying highp vec2 q; uniform highp sampler2D a, z;
void main(){
  float m = 0.; vec2 e = 5. / vec2(textureSize(z, 0));
  for (int i = 0; i < 9; i++) { float t = float(i) * .7854; vec2 k = q + (i < 8 ? vec2(cos(t), sin(t)) * e : vec2(0.)); m = max(m, step(textureLod(a, k, 0.).r, textureLod(z, k, 0.).r * .996)); }
  gl_FragColor = vec4(m);
}`;
/** La photo sans eux : à leur place, le sol ou le mur d'à côté, à la même distance. */
const EFFACE = /* glsl */ `varying highp vec2 q; uniform sampler2D f, m; uniform highp sampler2D z;
void main(){
  vec3 c = textureLod(f, q, 0.).rgb; float sur = 1.;
  if (textureLod(m, q, 0.).r > .02) {
    vec2 e = 1. / vec2(textureSize(z, 0)); float ici = textureLod(z, q, 0.).r; vec4 s = vec4(0.);
    for (int i = 1; i < 140; i++) {
      float t = float(i) * 2.39996, r = 5. + 11. * sqrt(float(i)); vec2 k = q + vec2(cos(t), sin(t)) * r * e;
      if (min(min(k.x, k.y), min(1. - k.x, 1. - k.y)) < 0. || textureLod(m, k, 0.).r > .02) continue;
      s += vec4(textureLod(f, k, 0.).rgb, 1.) * (1. - smoothstep(.03, .08, abs(textureLod(z, k, 0.).r / ici - 1.))) / (r * r * r) * 1e4;
      if (s.a > 9.) break;
    }
    if (s.a > .0001) c = s.rgb / s.a;
    sur = .35;
  }
  gl_FragColor = vec4(c, sur);
}`;
/**
 * Distance des invités, raccourcie sur leur contour : formes simples et photo détaillée n'y tombent pas juste, et le sol
 * se peindrait sur eux dès qu'on s'éloigne de l'endroit de la prise.
 */
const CONTOURS = /* glsl */ `varying highp vec2 q; uniform highp sampler2D a, z;
void main(){
  float d = textureLod(a, q, 0.).r; vec2 e = 2.6 / vec2(textureSize(a, 0));
  float loin = max(max(textureLod(a, q + vec2(e.x, 0.), 0.).r, textureLod(a, q - vec2(e.x, 0.), 0.).r), max(textureLod(a, q + vec2(0., e.y), 0.).r, textureLod(a, q - vec2(0., e.y), 0.).r));
  bool bord = d < textureLod(z, q, 0.).r * .996 && loin - d > .05 + d * .01;
  gl_FragColor = vec4(bord ? d * .9 : d, 0., 0., 1.);
}`;

/**
 * Une image hors écran qui se dessine avec les programmes de l'écran : sans cela, three.js les refait tous pour elle
 * (près de 8 s d'arrêt à la première vue). Nos matières écrivent déjà la couleur finale, rien ne change à l'image.
 */
export function commeEcran<T extends THREE.WebGLRenderTarget>(c: T) {
  c.texture.colorSpace = THREE.SRGBColorSpace;
  return Object.assign(c, { isXRRenderTarget: true });
}

export function preparation(r: THREE.WebGLRenderer) {
  const passe = (fragmentShader: string) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: {
          f: { value: null as THREE.Texture | null },
          z: { value: null as THREE.Texture | null },
          a: { value: null as THREE.Texture | null },
          m: { value: null as THREE.Texture | null },
        },
        vertexShader: SOMMET,
        fragmentShader,
        depthTest: false,
        toneMapped: false,
      }),
    );
    m.frustumCulled = false;
    return m;
  };
  const copie = passe(
    "varying highp vec2 q;uniform sampler2D f;void main(){gl_FragColor=vec4(textureLod(f,q,0.).rgb,1.);}",
  );
  const flou = passe(FLOU);
  const [masque, effacer, contours] = [passe(MASQUE), passe(EFFACE), passe(CONTOURS)];
  const oeil = new THREE.Camera();
  for (const m of [copie, flou]) r.compile(m, oeil); // fabriqués d'avance, avec ceux de la ville
  const passes = { copie, flou, efface: effacer, contours };
  const lire = (m: typeof flou, v: Record<string, THREE.Texture>) => {
    for (const [n, t] of Object.entries(v)) m.material.uniforms[n].value = t;
  };
  /** Les vues rangées en couches : photos, distances, couleurs des alentours. */
  const piles = (l: number, h: number, nf: number, nz: number, nd: number) => {
    const pile = (a: number, b: number, n: number, o: THREE.RenderTargetOptions) =>
      commeEcran(new THREE.WebGLArrayRenderTarget(a, b, n, { depthBuffer: false, ...o }));
    const P = {
      f: pile(l, h, nf, {}),
      z: pile(l, h, nz, {
        format: THREE.RedFormat,
        type: THREE.HalfFloatType,
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
      }),
      d: pile(160, 140, nd, {}),
    };
    const libre = { f: 0, z: 0, d: 0 };
    return {
      ...P,
      /** Remplit la couche libre suivante d'une pile avec une passe ; rend son numéro. */
      pose(dans: keyof typeof P, nom: keyof typeof passes, v: Record<string, THREE.Texture>) {
        const n = libre[dans]++;
        lire(passes[nom], v);
        r.setRenderTarget(P[dans], n);
        r.render(passes[nom], oeil);
        r.setRenderTarget(null);
        return n;
      },
    };
  };
  // Petites copies de la ville et de la vue, le temps de mesurer leurs couleurs.
  const [LM, HM] = [96, 84];
  const lirePetit = async (s: THREE.Object3D, k: THREE.Camera) => {
    const petit = commeEcran(new THREE.WebGLRenderTarget(LM, HM));
    r.setRenderTarget(petit);
    r.clear();
    r.render(s, k);
    r.setRenderTarget(null);
    const T = new Uint8Array(LM * HM * 4);
    await r.readRenderTargetPixelsAsync(petit, 0, 0, LM, HM, T);
    petit.dispose();
    return T;
  };
  /** Gain et décalage par couleur pour que « dessin » ait la moyenne et le contraste de « vue » aux points retenus. */
  const accorder = (dessin: Uint8Array, vue: Uint8Array, garde: (i: number) => boolean) => {
    const [gain, plus] = [new THREE.Vector3(1, 1, 1), new THREE.Vector3()];
    for (let c = 0; c < 3; c++) {
      let [n, a, b, aa, bb] = [0, 0, 0, 0, 0];
      for (let i = 0; i < LM * HM * 4; i += 4) {
        if (!garde(i)) continue;
        const [d, v] = [dessin[i + c] / 255, vue[i + c] / 255];
        n++;
        a += d;
        b += v;
        aa += d * d;
        bb += v * v;
      }
      if (n < 60) break;
      a /= n;
      b /= n;
      const g = Math.sqrt(Math.max(1e-5, bb / n - b * b) / Math.max(1e-5, aa / n - a * a));
      gain.setComponent(c, Math.min(1.5, Math.max(0.6, g)));
      plus.setComponent(c, b - a * gain.getComponent(c));
    }
    return [gain, plus];
  };
  return {
    piles,
    vue(f: THREE.Texture) {
      copie.material.uniforms.f.value = f;
      return lirePetit(copie, oeil);
    },
    lirePetit,
    accorder,
    masque(a: THREE.Texture, z: THREE.Texture, l: number, h: number) {
      const c = commeEcran(new THREE.WebGLRenderTarget(l >> 1, h >> 1, { depthBuffer: false }));
      lire(masque, { a, z });
      r.setRenderTarget(c);
      r.render(masque, oeil);
      r.setRenderTarget(null);
      return c;
    },
  };
}
