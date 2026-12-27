// Les lieux de la maison : la photo de chaque lieu est projetée sur sa forme simple, depuis sa propre caméra.
import * as THREE from "three";
import type { Forme, Lieu, Porte, Vue } from "./donnees";

/** Valeurs partagées par toutes les matières : temps, lumière mobile, porte ouverte. */
export const communs = () => ({
  te: { value: 0 },
  sou: { value: new THREE.Vector2() },
  /** Lumière qui sort de la porte : milieu du seuil et force. */
  lueur: { value: new THREE.Vector4() },
  /** Côté cour de cette porte. */
  face: { value: new THREE.Vector3(0, 0, 1) },
  /** Le mur s'efface autour du seuil quand la caméra le traverse : centre et rayon. */
  trou: { value: new THREE.Vector4() },
});
export type Communs = ReturnType<typeof communs>;

const SOMMETS = /* glsl */ `
uniform mat4 m; uniform float te, voile; varying vec4 q; varying vec3 w;
void main(){
  q = m * vec4(position, 1.);
  vec3 p = position;
  // voilages : la photo suit le tissu, plus libre en bas qu'en haut
  float f = voile * smoothstep(2.6, .2, position.y);
  p.z += f * (.05 * sin(te * .9 + position.x * 3.1) + .025 * sin(te * 1.7 + position.x * 7.));
  p.x += f * .02 * sin(te * .7 + position.y * 2.);
  vec4 g = modelMatrix * vec4(p, 1.);
  w = g.xyz;
  gl_Position = projectionMatrix * viewMatrix * g;
}`;

const PIXELS = /* glsl */ `
uniform sampler2D t; uniform float k, te, eau, relief; uniform vec2 sou, pas;
uniform vec4 lueur, trou; uniform vec3 face;
varying vec4 q; varying vec3 w;
float lu(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
void main(){
  float bord = distance(w, trou.xyz) - trou.w;
  if (bord < 0.) discard;
  vec2 u = q.xy / q.w * .5 + .5;
  u += eau * .0021 * vec2(sin(w.x * 23. + te * 2.1) + sin(w.z * 31. - te * 1.7), sin(w.z * 27. + te * 2.6) + sin(w.x * 19. - te * 1.3));
  vec2 h = max(-u, u - 1.);
  float o = 1. - .82 * smoothstep(0., .14, max(h.x, h.y));
  vec3 c = texture2D(t, u).rgb;
  float l = lu(c);
  // bougies et lanternes de la photo : chacune tremble à son rythme
  float feu = smoothstep(.4, .9, c.r) * smoothstep(.12, .4, c.r - c.b);
  float f = u.x * 41. + u.y * 57.;
  c *= 1. + feu * .14 * (sin(te * 6.3 + f) * sin(te * 3.9 + f * 1.7) + .35 * sin(te * 13. + f * 2.3));
  // lumière qui glisse à peine sur les matières : plus fort, la photo prend un faux relief de plastique
  vec2 g = vec2(lu(texture2D(t, u + vec2(pas.x, 0.)).rgb), lu(texture2D(t, u + vec2(0., pas.y)).rgb)) - l;
  vec3 n = normalize(vec3(-g * 1.4, 1.));
  vec3 d = normalize(vec3(sou.x * .8 + sin(w.y * .7 + te * .3) * .5, .55 + sou.y * .4, .8) + vec3(0., 0., 1.));
  float s = pow(max(dot(n, d), 0.), 26.) - pow(max(d.z, 0.), 26.);
  c += relief * (c * s * .6 + vec3(1., .74, .42) * max(s, 0.) * .03 * (.3 + l));
  c += eau * vec3(.7, .95, 1.) * pow(.5 + .5 * sin(w.x * 21. + te * 2.4) * sin(w.z * 26. - te * 1.9), 9.) * .3;
  c = max(c, 0.) * k;
  // la porte s'ouvre : sa lumière se pose sur le sol et les murs devant elle
  vec3 v = w - lueur.xyz;
  float devant = smoothstep(-.02, .6, dot(v, face)) + .25;
  c += lueur.w * vec3(1., .7, .38) * (c * 1.5 + .025) * devant / (.55 + dot(v, v) * .75);
  c += trou.w * vec3(1., .72, .4) * .35 * smoothstep(.16, 0., bord);
  gl_FragColor = vec4(c * o, 1.);
  #include <colorspace_fragment>
}`;

export function camera(v: Vue) {
  const c = new THREE.PerspectiveCamera(v.fov, v.aspect, 0.05, 200);
  c.position.set(...v.pos);
  c.lookAt(...v.vers);
  c.updateMatrixWorld(true);
  c.updateProjectionMatrix();
  return c;
}

/** Chaque point prend la couleur que la photo montre à cet endroit, vue de sa propre caméra. */
function matiere(
  t: THREE.Texture,
  v: Vue,
  c: Communs,
  { place = new THREE.Matrix4(), eau = 0, voile = 0, relief = 1 } = {},
) {
  const cam = camera(v);
  const im = t.image as ImageBitmap;
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: SOMMETS,
    fragmentShader: PIXELS,
    uniforms: {
      ...c,
      t: { value: t },
      m: {
        value: new THREE.Matrix4()
          .multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
          .multiply(place),
      },
      k: { value: 1 },
      eau: { value: eau },
      voile: { value: voile },
      relief: { value: relief },
      pas: { value: new THREE.Vector2(1.6 / im.width, 1.6 / im.height) },
    },
  });
}

/** Un seul objet à dessiner par sorte de forme. */
function reunit(formes: Forme[]) {
  const p = new Float32Array(formes.reduce((n, f) => n + f.p.length, 0));
  const i = new Uint32Array(formes.reduce((n, f) => n + f.i.length, 0));
  let a = 0;
  let b = 0;
  for (const f of formes) {
    p.set(f.p, a);
    for (const x of f.i) i[b++] = x + a / 3;
    a += f.p.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  g.setIndex(new THREE.BufferAttribute(i, 1));
  g.computeBoundingSphere();
  return g;
}

/**
 * Boîte un peu plus grande que la chambre, sans face côté porte : par une fenêtre percée dans le mur,
 * on voit ce que la photo montre à cet endroit, et non un trou noir.
 */
function dehors(formes: Forme[]): Forme {
  const b = new THREE.Box3();
  const v = new THREE.Vector3();
  for (const f of formes)
    for (let j = 0; j < f.p.length; j += 3) b.expandByPoint(v.fromArray(f.p, j));
  b.expandByScalar(0.3);
  b.max.z -= 0.35;
  const t = b.getSize(new THREE.Vector3());
  const c = b.getCenter(new THREE.Vector3());
  const g = new THREE.BoxGeometry(t.x, t.y, t.z).translate(c.x, c.y, c.z);
  const i = Array.from(g.index!.array);
  i.splice(24, 6);
  return { p: Array.from(g.attributes.position.array), i } as Forme;
}

/** Forme d'un lieu, habillée de sa photo. `k` règle la lumière du lieu. */
export function monteLieu(
  lieu: Lieu,
  vue: Vue,
  t: THREE.Texture,
  c: Communs,
  { relief = 1, chambre = false } = {},
) {
  const g = new THREE.Group();
  const k = { value: 1 };
  for (const nom of ["", "eau", "voile"]) {
    const l = lieu.formes.filter(
      (f) => (f.nom === "eau" || f.nom === "voile" ? f.nom : "") === nom,
    );
    if (!l.length) continue;
    if (chambre && !nom) l.push(dehors(lieu.formes));
    const m = matiere(t, vue, c, {
      eau: nom === "eau" ? 1 : 0,
      voile: nom === "voile" ? 1 : 0,
      relief: nom ? 0 : relief,
    });
    m.uniforms.k = k;
    g.add(new THREE.Mesh(reunit(l), m));
  }
  return { g, k };
}

/** Repère d'une porte dans la cour : milieu du seuil, la chambre vers −z. */
export const repere = (p: Porte) =>
  new THREE.Matrix4().makeRotationY(p.cap).setPosition(new THREE.Vector3(...p.pos));

const RECUL = -0.12;
/** Deux battants, charnières au bord, la photo collée au bois ; derrière eux, la lumière de la chambre. */
export function battants(p: Porte, vue: Vue, t: THREE.Texture, c: Communs, k: { value: number }) {
  const g = new THREE.Group();
  const M = repere(p);
  M.decompose(g.position, g.quaternion, g.scale);
  // un peu plus grands que l'ouverture : le mur cache le bord, aucun jour autour du bois
  const r = p.l / 2 + 0.04;
  const top = p.h + 0.06;
  const droit = p.arc ?? top;
  const vantaux = [-1, 1].map((cote) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(cote * r, 0);
    s.lineTo(cote * r, droit);
    for (let i = 1; i <= 16; i++) {
      const a = (i / 16) * (Math.PI / 2);
      s.lineTo(cote * r * Math.cos(a), droit + (top - droit) * Math.sin(a));
    }
    s.lineTo(0, 0);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
    geo.translate(-cote * r, 0, 0);
    const place = M.clone().multiply(new THREE.Matrix4().makeTranslation(cote * r, 0, RECUL));
    const m = matiere(t, vue, c, { place, relief: 1.6 });
    m.uniforms.k = k;
    const o = new THREE.Mesh(geo, m);
    o.position.set(cote * r, 0, RECUL);
    g.add(o);
    return { o, cote };
  });
  const fond = new THREE.Mesh(
    new THREE.PlaneGeometry(p.l * 1.5, p.h * 1.1).translate(0, p.h * 0.55, RECUL - 0.5),
    new THREE.MeshBasicMaterial({ color: "#ffc27a", side: THREE.DoubleSide }),
  );
  g.add(fond);
  return {
    g,
    /** `o` de 0 (fermée) à 1 (ouverte) ; `chambre` : la vraie chambre est visible derrière. */
    ouvre(o: number, chambre: boolean) {
      vantaux.forEach((v) => (v.o.rotation.y = -v.cote * o * 1.62));
      fond.visible = !chambre && o > 0.001;
    },
  };
}

/** Passage sombre par lequel la caméra entre dans la cour. */
export function porche(demi: number, haut: number) {
  const s = new THREE.Shape();
  s.moveTo(-14, -9);
  s.lineTo(14, -9);
  s.lineTo(14, 16);
  s.lineTo(-14, 16);
  const R = demi * 1.06;
  const a = Math.acos(demi / R);
  const h = new THREE.Path();
  h.moveTo(-demi, -8);
  h.lineTo(demi, -8);
  h.lineTo(demi, haut);
  h.absarc(0, haut + R * Math.sin(a), R, -a, Math.PI + a, false);
  s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.55, bevelEnabled: false, curveSegments: 40 });
  return new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      uniforms: { a: { value: 1 } },
      vertexShader: `varying vec3 p; varying vec3 n; void main(){ p = position; n = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      // presque noir côté passage ; la lumière de la cour glisse sur l'épaisseur du mur
      fragmentShader: `uniform float a; varying vec3 p; varying vec3 n; void main(){
        float cote = 1. - abs(n.z);
        vec3 c = mix(vec3(.0022, .0026, .0075), vec3(.2, .1, .042), cote * pow(1. - p.z / .55, 2.2));
        c += vec3(.5, .3, .12) * cote * smoothstep(.05, .0, p.z);
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
    }),
  );
}
