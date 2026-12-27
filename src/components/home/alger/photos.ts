// Vues réalistes calculées dans Blender, projetées sur la ville légère depuis l'endroit exact où elles ont été prises.
// Là où une vue couvre une surface, elle la peint ; ailleurs (coin caché, vue pas encore arrivée), la ville dessinée reste.
import * as THREE from "three";
import { commeEcran, preparation } from "./prepare";

/** Une vue : son moment dans le défilement, son fichier, si elle est prise au crépuscule, et la même prise la nuit s'il y en a une. */
export type Vue = { t: number; nom: string; soir: boolean; nuit?: string };
const PRES = 0.2;
const LOIN = 1800;

/** À mettre dans chaque matière : vrai(…) rend la couleur, déjà prête pour l'écran, et la part couverte. */
export const PHOTO = /* glsl */ `
// Toutes les vues dans une même texture, une couche chacune : un seul calcul écrit une fois, prêt bien plus vite.
// L'indice 0 est la vue d'avant, 1 la suivante ; cF, cZ, cD : leurs couches (photo, distances, alentours).
uniform mediump sampler2DArray tF, tD; uniform highp sampler2DArray tZ; uniform vec2 cF, cZ, cD; uniform float cN;
uniform highp mat4 mV[2]; uniform highp vec3 cV[2]; uniform int uDeux;
uniform vec4 poids; uniform vec2 aGris, aNuit; uniform float uSoir; uniform highp float uEch; uniform vec3 aV[4];
/** Pas du point visé d'un pixel au suivant : posé par vrai, pour pouvoir sauter une vue sans fausser les dérivées. */
highp vec3 gX, gY;
/** 1 : point vraiment photographié ; moins : un invité y a été effacé (prepare.ts), l'autre vue vaut mieux si elle le voit. */
float sur;
/** Lumière du couchant, au milieu du passage au soir : or d'abord, puis à peine rose. */
vec3 rose(vec3 c, float k){ return mix(c, c * mix(vec3(1.05, .95, .84), vec3(1.03, .88, .86), smoothstep(.15, .7, k)) + vec3(.012, .004, 0.), 3. * k * (1. - k)); }
/** Le soir tombe : rose, puis bleu et plus sombre ; les fenêtres prennent le relais. */
vec3 soirDe(vec3 c, float k){
  c = rose(c, k); k *= k * (3. - 2. * k);
  float l = dot(c, vec3(.3, .59, .11));
  return mix(c, mix(vec3(l), c, .72) * vec3(.50, .45, .62) * (.62 + .5 * l), k);
}
/** Une vue de jour à l'heure du soir : assombrie, ou remplacée par la photo de nuit prise du même endroit. */
vec3 heure(vec3 c, vec2 u, float gris, float kn){
  if (gris > 0.) c = soirDe(c, gris);
  return kn > 0. ? mix(c, textureLod(tF, vec3(u, cN), 0.).rgb, kn) : c;
}
/** La mer, vue très de biais : elle prend quand même la photo, en miroir elle aussi. */
vec4 merDe(int n, vec3 p, vec2 onde){
  highp vec4 q = mV[n] * vec4(p, 1.);
  if (q.w < ${PRES.toFixed(2)}) return vec4(0.);
  highp vec2 u = q.xy / q.w * .5 + .5;
  vec2 k = clamp(vec2(1. - abs(1. - mod(u.x, 2.)), u.y) + onde, .002, .998);
  return vec4(heure(textureLod(tF, vec3(k, cF[n]), 0.).rgb, k, aGris[n], aNuit[n]), step(0., u.y) * (1. - smoothstep(.15, .3, (q.w - textureLod(tZ, vec3(k, cZ[n]), 0.).r) / q.w)) * (1. - smoothstep(1.02, 1.7, abs(u.x - .5) * 2.)));
}
vec4 vueDe(int v, vec3 p, float part){
  highp mat4 m = mV[v]; highp vec3 c = cV[v]; float z = cZ[v];
  highp vec4 q = m * vec4(p, 1.); sur = 1.;
  if (q.w < ${PRES.toFixed(2)}) return vec4(0.);
  highp vec2 u = q.xy / q.w * .5 + .5; vec2 b = min(u, 1. - u);
  if (min(b.x, b.y) <= 0.) return vec4(0.);
  highp vec4 qx = q + m * vec4(gX, 0.), qy = q + m * vec4(gY, 0.);
  vec2 t = vec2(textureSize(tF, 0).xy), dx = (qx.xy / qx.w * .5 + .5 - u) * t, dy = (qy.xy / qy.w * .5 + .5 - u) * t;
  float pente = min((abs(qx.w - q.w) + abs(qy.w - q.w)) * 2.5, q.w * .02), a, grain = 0.;
  {
    a = smoothstep(0., .004 + .05 * (1. - part), min(b.x, b.y));
    // Un point caché dans la vue y montre l'objet posé devant. On mesure de combien cet objet se décalerait à l'écran :
    // rien depuis l'endroit de la prise (la vue est alors exacte), de plus en plus quand le visiteur s'éloigne.
    vec2 n = vec2(textureSize(tZ, 0).xy), i = u * n - .5, k = fract(i), o = (floor(i) + .5) / n, e = 1. / n;
    vec4 zs = vec4(textureLod(tZ, vec3(o, z), 0.).r, textureLod(tZ, vec3(o + vec2(e.x, 0.), z), 0.).r, textureLod(tZ, vec3(o + vec2(0., e.y), z), 0.).r, textureLod(tZ, vec3(o + e, z), 0.).r);
    vec4 saut = distance(uCam, c) * max(vec4(0.), q.w - zs - pente) / (zs * q.w) * uEch;
    vec4 vu = 1. - smoothstep(2., 7., saut);
    a *= mix(mix(vu.x, vu.y, k.x), mix(vu.z, vu.w, k.x), k.y);
    // combien de points de la photo pour un point d'écran, dans le sens où elle est le plus étirée (1 : comme à la prise).
    // Trop de biais ou de trop loin, elle bave : le dessin, net et teinté comme elle, vaut mieux.
    float fin = abs(dx.x * dy.y - dx.y * dy.x) / max(max(length(dx), length(dy)), .0001), gros = max(length(dx), length(dy));
    a *= smoothstep(.20, .42, fin * uEch / t.x * 1.25);
    grain = (1. - smoothstep(.25, .8, gros)) * .09;
    grain *= nn(vec2(dot(p.xz, vec2(31., 23.)), p.y * 34.)) + nn(vec2(dot(p.xz, vec2(83., -71.)), p.y * 97.)) - 1.;
  }
  vec2 k = clamp(u, .001, .999);
  vec4 c4 = textureLod(tF, vec3(k, cF[v]), 0.); sur = c4.a;
  return vec4(heure(c4.rgb, k, aGris[v], aNuit[v]) * (1. + grain), a);
}
/** Le soir gagne la ville du port (est) vers la colline (ouest) : 0 pour les premiers, 1 pour les derniers. */
float quartier(vec3 p, float h){
  vec2 c = floor(p.xz / 5.);
  return clamp((46. - p.x) / 92., 0., 1.) * .72 + fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5) * .16 + h * .12;
}
/** Une vue vaut surtout pour ce qu'elle regarde du même angle et d'aussi près que le visiteur. */
float juste(vec3 c, vec3 p){
  vec3 a = c - p, b = uCam - p; float la = length(a), lb = length(b);
  return pow(max(0., dot(a, b) / (la * lb)), 10.) * clamp(lb / la, .3, 1.) + .002;
}
/** Ce que les vues ne montrent pas prend leurs couleurs et leur contraste (mesurés dans ajoute) : gain et décalage de A puis de B. */
vec3 accorde(vec3 c, vec3 k[4]){
  return mix(c, clamp(mix(c * k[0] + k[1], c * k[2] + k[3], poids.y), 0., 1.), poids.z);
}
/** Place dans la vue, repliée en miroir hors du cadre, mais jamais jusqu'au ciel. */
vec2 replie(highp vec4 a){
  vec2 u = a.xy / max(a.w, .2) * .5 + .5;
  return clamp(vec2(1. - abs(1. - mod(u.x, 2.)), u.y < 0. ? min(-u.y, .28) : u.y), .02, .98);
}
/** Un mur ou un sol caché garde son dessin (fenêtres, joints) mais prend la teinte de ce qui l'entoure dans la photo. */
vec3 habille(vec3 c, vec3 p){
  if (poids.z < .004) return c;
  c = accorde(c, aV);
  vec3 g = vec3(0.); const vec3 L = vec3(.3, .59, .11);
  for (int i = 0; i < uDeux; i++) {
    vec3 a = textureLod(tD, vec3(replie(mV[i] * vec4(p, 1.)), cD[i]), 0.).rgb;
    if (aGris[i] > 0.) a = soirDe(a, aGris[i]);
    g += a * (i == 0 ? 1. - poids.y : poids.y);
  }
  return mix(c, g * clamp(dot(c, L) / max(dot(g, L), .06), .48, 1.55), .62 * poids.z);
}
// poids : part de A, part de B, force, et 1 si l'une est de jour et l'autre du soir
vec4 unit(vec4 a, vec4 b, vec2 w, vec2 s){
  return vec4((a.rgb * s.x + b.rgb * s.y) / max(s.x + s.y, .0001), max(a.a * min(1., w.x * 4.), b.a * min(1., w.y * 4.)) * poids.z);
}
vec4 vraiMer(vec3 p, vec2 onde){
  if (poids.z < .004) return vec4(0.);
  vec4 a[2];
  for (int i = 0; i < uDeux; i++) a[i] = merDe(i, p, onde);
  return unit(a[0], a[1], poids.xy, poids.xy * vec2(a[0].a, a[1].a));
}
vec4 vrai(vec3 p, float hasard){
  gX = dFdx(p); gY = dFdy(p);
  if (poids.z < .004) return vec4(0.);
  vec2 w = poids.xy;
  // les maisons passent au soir une par une, du port vers la colline
  if (poids.w > .5) {
    float q = clamp((46. - p.x) / 92., 0., 1.) * .42 + hasard * .20;
    w.y = smoothstep(q, q + .38, w.y); w.x = 1. - w.y;
  }
  // La vue qui voit le mieux ce point d'abord. Si elle le couvre et que l'autre n'y compterait presque pas, on s'arrête là.
  vec2 j = w * vec2(juste(cV[0], p), juste(cV[1], p)), st = vec2(1.);
  int un = j.x >= j.y ? 0 : 1; float r = min(j.x, j.y) / max(max(j.x, j.y), 1e-9);
  r *= r; r *= r;
  vec4 a[2]; a[0] = a[1] = vec4(0.);
  for (int i = 0; i < uDeux; i++) {
    int n = i == 0 ? un : 1 - un;
    if (w[n] <= 0.) continue;
    a[n] = vueDe(n, p, w[n]); st[n] = sur;
    if (i == 0 && sur > .9 && r < .02 && a[n].a > .985 && w[n] > .25) return vec4(a[n].rgb, a[n].a * poids.z);
  }
  vec2 s = w * vec2(a[0].a, a[1].a);
  if (s.x > 0. && s.y > 0.) {
    // chaque point montre surtout la vue qui le voit le mieux : pas de double contour des deux à moitié
    s = j * st * vec2(a[0].a, a[1].a); s /= max(s.x, s.y); s *= s; s *= s;
  }
  return unit(a[0], a[1], w, s);
}
`;

type Prise = Omit<Vue, "nuit"> & {
  /** Accord des couleurs de la ville : gain, décalage. */
  accord: THREE.Vector3[];
  comparer: () => Promise<THREE.Vector3[]>;
  c: THREE.Vector3;
  m: THREE.Matrix4;
  /** Couches de la photo et des distances, sans le dîner : pour la ville. */
  f: number;
  z: number;
  /** Les mêmes avec le dîner : pour les tables et les invités. */
  fi: number;
  zi: number;
  /** Couche des couleurs des alentours. */
  d: number;
  /** Couche de la même prise la nuit. */
  nuit?: number;
  vie: number;
};

/** Envoie une image à la carte graphique et libère sa copie en mémoire. */
export function envoyer(r: THREE.WebGLRenderer, im: ImageBitmap) {
  const f = new THREE.Texture(im);
  f.userData = { l: im.width, h: im.height };
  f.flipY = false; // déjà retournée par createImageBitmap
  f.generateMipmaps = false;
  f.minFilter = THREE.LinearFilter;
  f.needsUpdate = true;
  r.initTexture(f);
  im.close();
  return f;
}

export function photos(r: THREE.WebGLRenderer, vues: Vue[]) {
  const u = {
    tF: { value: null as THREE.Texture | null },
    tZ: { value: null as THREE.Texture | null },
    tD: { value: null as THREE.Texture | null },
    cF: { value: new THREE.Vector2() },
    cZ: { value: new THREE.Vector2() },
    cD: { value: new THREE.Vector2() },
    cN: { value: 0 },
    mV: { value: [new THREE.Matrix4(), new THREE.Matrix4()] },
    cV: { value: [new THREE.Vector3(), new THREE.Vector3()] },
    /** Toujours 2 : écrit en variable, le compilateur ne recopie pas le calcul deux fois. */
    uDeux: { value: 2 },
    aNuit: { value: new THREE.Vector2() },
    poids: { value: new THREE.Vector4() },
    aGris: { value: new THREE.Vector2() },
    aV: { value: [1, 0, 1, 0].map((v) => new THREE.Vector3(v, v, v)) },
    /** 1 : chaque surface écrit sa distance au lieu de sa couleur (voir ajoute). */
    uProf: { value: 0 },
  };
  /** Les invités et les tables lisent la photo entière ; la ville, celle où ils ont été effacés. */
  const invites = { cF: { value: new THREE.Vector2() }, cZ: { value: new THREE.Vector2() } };
  const prep = preparation(r);
  let piles: ReturnType<typeof prep.piles> | null = null;
  const prises: Prise[] = [];
  const texture = (im: ImageBitmap) => envoyer(r, im);
  let avant = 0;
  let dejaVu = false;
  /** Accords de couleurs en cours : un à la fois. */
  let accords: Promise<void> = Promise.resolve();
  return {
    u,
    invites,
    /** Fin des accords en cours : à attendre avant de placer la caméra pour une nouvelle vue. */
    libre: () => accords,
    /** Enregistre une vue et la profondeur de la ville vue du même endroit. cachees : ce qui n'est pas dans la vue. */
    async ajoute(
      v: Vue,
      im: ImageBitmap | THREE.Texture,
      cam: THREE.PerspectiveCamera,
      sc: THREE.Scene,
      cachees: THREE.Object3D[],
      diner: THREE.Object3D | null,
      reglerSoir: (soir: number) => void,
    ) {
      const f = im instanceof THREE.Texture ? im : texture(im);
      const { l, h } = f.userData as { l: number; h: number };
      const g = Math.min(1, 1600 / Math.max(l, h));
      if (!piles) {
        // une couche par vue, une de plus pour celles du dîner et pour chaque photo de nuit
        const plus = vues.filter((q) => q.t > 0.7).length;
        const nuits = vues.filter((q) => q.nuit).length;
        const [L, H] = [Math.round(l * g), Math.round(h * g)];
        piles = prep.piles(L, H, vues.length + plus + nuits, vues.length + plus, vues.length);
        u.tF.value = piles.f.texture;
        u.tZ.value = piles.z.texture;
        u.tD.value = piles.d.texture;
      }
      const { width: L, height: H } = piles.f;
      const k = cam.clone();
      k.near = PRES;
      k.far = LOIN;
      k.updateProjectionMatrix();
      k.updateMatrixWorld(true);
      const vus = cachees.map((o) => o.visible);
      for (const o of cachees) o.visible = false;
      const fond = sc.background;
      sc.background = null;
      const couleur = r.getClearColor(new THREE.Color());
      const alpha = r.getClearAlpha();
      // setClearColor passe la valeur en sRVB : on lui donne l'inverse, sinon le ciel vaut 24 et non LOIN
      const vide = Math.pow((LOIN + 0.055) / 1.055, 2.4);
      r.setClearColor(new THREE.Color().setRGB(vide, 0, 0, THREE.LinearSRGBColorSpace), 1);
      const distances = () => {
        const c = commeEcran(
          new THREE.WebGLRenderTarget(L, H, {
            format: THREE.RedFormat,
            type: THREE.HalfFloatType,
            minFilter: THREE.NearestFilter,
            magFilter: THREE.NearestFilter,
          }),
        );
        u.uProf.value = 1;
        r.setRenderTarget(c);
        r.clear();
        r.render(sc, k);
        r.setRenderTarget(null);
        u.uProf.value = 0;
        return c;
      };
      const avec = diner?.visible ? distances() : null;
      if (diner) diner.visible = false;
      const seule = distances();
      const z = piles.pose("z", "copie", { f: seule.texture });
      let [cf, fi, zi] = [0, 0, z];
      if (avec) {
        const lu = { a: avec.texture, z: seule.texture };
        const m = prep.masque(lu.a, lu.z, L, H);
        cf = piles.pose("f", "efface", { f, m: m.texture, z: lu.z });
        fi = piles.pose("f", "copie", { f });
        zi = piles.pose("z", "contours", lu);
        m.dispose();
        avec.dispose();
      } else fi = cf = piles.pose("f", "copie", { f });
      const d = piles.pose("d", "flou", { f, z: seule.texture });
      r.setClearColor(couleur, alpha);
      sc.background = fond;
      cachees.forEach((o, i) => (o.visible = vus[i]));
      const lecture = prep.vue(f);
      /** Mêmes places dans la vue et dans le dessin : on compare leurs couleurs. */
      const comparer = async () => {
        const vus = cachees.map((o) => o.visible);
        const etait = diner?.visible;
        for (const o of cachees) o.visible = false;
        if (diner) diner.visible = false;
        const couleur = r.getClearColor(new THREE.Color());
        const alpha = r.getClearAlpha();
        u.poids.value.set(0, 0, 0, 0);
        reglerSoir(v.soir ? 1 : 0);
        r.setClearColor(0x000000, 0);
        const lecture = prep.lirePetit(sc, k);
        r.setClearColor(couleur, alpha);
        cachees.forEach((o, i) => (o.visible = vus[i]));
        if (diner) diner.visible = !!etait;
        const bati = await lecture;
        return prep.accorder(bati, await lecture, (i) => bati[i + 3] > 200);
      };
      const p: Prise = {
        ...v,
        c: k.position.clone(),
        accord: [1, 0].map((v) => new THREE.Vector3(v, v, v)),
        comparer,
        m: new THREE.Matrix4().multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse),
        f: cf,
        z,
        fi,
        zi,
        d,
        nuit: undefined,
        vie: 0,
      };
      const poser = () => {
        prises.push(p);
        prises.sort((a, b) => a.t - b.t);
      };
      // la toute première couvre presque tout l'écran : on la montre sans attendre l'accord du peu qu'elle ne montre pas
      const seul = !prises.length;
      if (seul) poser();
      // la carte répond quand elle a fini : attendre ici sans bloquer laisse l'enveloppe bouger
      const fin = lecture.then(async () => {
        seule.dispose();
        f.dispose();
        p.accord = await comparer();
        if (!seul) poser();
      });
      accords = accords.then(() => fin);
      if (!seul) await accords;
    },
    /** À refaire quand les matières de la ville changent. */
    async raccorde() {
      await accords;
      for (const p of prises) p.accord = await p.comparer();
    },
    /** La photo de nuit d'une vue déjà posée (bouton jour/nuit). */
    ajouteNuit(t: number, im: ImageBitmap) {
      const p = prises.find((q) => q.t === t);
      if (!p || !piles) return im.close();
      const f = texture(im);
      p.nuit = piles.pose("f", "copie", { f });
      f.dispose();
    },
    /** Avant chaque image : les deux vues les plus proches du moment t. Rend la part déjà prise par une vue du soir. */
    regle(t: number, force: number, soir: number, T: number) {
      const dt = Math.min(0.1, Math.max(0, T - avant));
      avant = T;
      const n = prises.length;
      u.poids.value.set(0, 0, 0, 0);
      if (!n) return 0;
      let i = 0;
      while (i < n - 1 && prises[i + 1].t <= t) i++;
      let a = prises[i];
      const b = prises[Math.min(n - 1, i + 1)];
      let e = a === b ? 0 : Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
      let z = force;
      // une vue arrivée pendant que le visiteur est là apparaît en fondu, jamais d'un coup
      // (les vues déjà là quand on commence sont entières : une image isolée est juste elle aussi)
      const pas = dejaVu ? dt * 1.8 : 1;
      dejaVu = true;
      b.vie = Math.min(1, b.vie + pas);
      a.vie = Math.min(1, a.vie + pas);
      if (a !== b) {
        e = e * b.vie;
        z *= a.vie;
      } else if (b.vie < 1 && i > 0) {
        a = prises[i - 1];
        e = b.vie;
      } else z *= b.vie;
      u.cF.value.set(a.f, b.f);
      u.cZ.value.set(a.z, b.z);
      u.cD.value.set(a.d, b.d);
      invites.cF.value.set(a.fi, b.fi);
      invites.cZ.value.set(a.zi, b.zi);
      u.mV.value = [a.m, b.m];
      u.cV.value = [a.c, b.c];
      u.aV.value = [a.accord[0], a.accord[1], b.accord[0], b.accord[1]];
      u.poids.value.set(1 - e, e, z, a.soir === b.soir ? 0 : 1);
      u.aGris.value.set(a.soir ? 0 : soir, b.soir ? 0 : soir);
      const n1 = a.nuit ?? b.nuit;
      if (n1 !== undefined) u.cN.value = n1;
      const kn = Math.min(1, Math.max(0, (soir - 0.2) / 0.7));
      u.aNuit.value.set(a.nuit ? kn : 0, b.nuit && !a.nuit ? kn : 0);
      if (a === b) u.aNuit.value.y = u.aNuit.value.x;
      return (a.soir ? 1 - e : 0) + (b.soir ? e : 0);
    },
  };
}
