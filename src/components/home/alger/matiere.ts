// Matières de la ville : une seule lumière calculée à la main (soleil de la baie, ciel, fenêtres du soir), très légère,
// puis la vue réaliste par-dessus partout où elle couvre.
import * as THREE from "three";
import { FACADE } from "./facades.glsl";
import { PHOTO } from "./photos";

export type Reglages = Record<string, THREE.IUniform>;

// Le bruit est lu dans une petite image plutôt que recalculé : chaque programme se fabrique deux fois plus vite.
const BRUIT = /* glsl */ `
uniform sampler2D tBruit;
float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float nn(highp vec2 p){highp vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return textureLod(tBruit,(i+f+.5)/256.,0.).r;}
float fb(vec2 p){return nn(p)*.5+nn(p*2.1+3.)*.27+nn(p*4.3+9.)*.15+nn(p*8.7)*.08;}
`;
/** Lumière du jour et du soir, brume, puis passage à l'écran. */
const LUMIERE = /* glsl */ `
uniform vec3 uSoleil, uBrume, uBrumeSoir; uniform sampler2D tLampes;
/** Lumière chaude des lampadaires et de la porte, au point xz, h mètres au-dessus de la rue (lumieres.ts). */
vec3 lampes(vec2 xz, float h){ return vec3(1., .50, .19) * textureLod(tLampes, xz / 104. + .5, 0.).r * exp(-h * .17) * uSoir * uSoir * 1.25; }
vec3 eclaire(vec3 c, vec3 n, float ombre, float creux){
  float s = max(0., dot(n, uSoleil)) * ombre;
  vec3 jour = vec3(2.75, 1.98, 1.18) * s + mix(vec3(.40, .33, .28), vec3(.42, .52, .72), n.y * .5 + .5) * creux;
  return c * mix(jour, mix(vec3(.150, .112, .115), vec3(.205, .180, .255), n.y * .5 + .5) * creux, uSoir);
}
uniform sampler2D tCiel;
/** Le ciel dans la direction n : un seul panorama (cielphoto), jour en haut, soir en bas, le même que dans les vues. */
vec3 cielVers(vec3 n, float glisse){
  // il couvre de -1,9 à 61,9 degrés de hauteur
  vec2 q = vec2(atan(n.x, -n.z) / 6.2831853 + .5 + glisse, clamp((61.9 - degrees(asin(n.y))) / 63.8, .004, .996) * .5);
  return rose(mix(textureLod(tCiel, q, 0.).rgb, textureLod(tCiel, q + vec2(0., .5), 0.).rgb, uSoir), uSoir);
}
vec3 ecran(vec3 c, float d){
  c = mix(c, mix(uBrume, uBrumeSoir, uSoir), 1. - exp(-d * d * .0000035 - d * .0006));
  c = rose(1. - exp(-c * 1.05), uSoir);
  return pow(c, vec3(1. / 2.2));
}`;
const TETE = /* glsl */ `varying highp vec3 vP; varying vec3 vN; uniform vec3 uCam; uniform float uT, uProf; ${BRUIT}`;
/** Après le calcul de c (couleur à l'écran) : profondeur demandée, ou vue réaliste. */
const DEBUT = (hasard: string) => /* glsl */ `
  if (uProf > .5) { gl_FragColor = vec4(vProf, 0., 0., 1.); return; }
  vec4 v = vrai(vP, ${hasard});
  vec3 lueur = vec3(0.);`;
/** Points au hasard, 256 de côté, qui se répètent. */
export function bruit() {
  const T = new Uint8Array(256 * 256);
  for (let i = 0, v = 7; i < T.length; i++) {
    v = (Math.imul(v, 1664525) + 1013904223) >>> 0;
    T[i] = v >>> 24;
  }
  const t = new THREE.DataTexture(T, 256, 256, THREE.RedFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
const SOMMET = (attributs: string, corps: string) => /* glsl */ `
varying highp vec3 vP; varying vec3 vN; varying float vProf; ${attributs}
invariant gl_Position;
void main(){ vec3 p = position, n = normal; ${corps} vP = p; vN = n; vec4 q = viewMatrix * vec4(p, 1.); vProf = -q.z; gl_Position = projectionMatrix * q; }`;

export function matieres(u: Reglages) {
  const faire = (vertexShader: string, fragmentShader: string, o = {}) =>
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader,
      fragmentShader,
      toneMapped: false,
      ...o,
    });
  const tete = `varying float vProf;${TETE}${PHOTO}${LUMIERE}`;

  /** Façades et toits. aU : travée, étage, hauteur (m), hasard ; aC : teinte et sorte (0 mur 1 toit 2 quai 3 lointain 4 mosquée). */
  const batir = (detail: boolean) =>
    faire(
      SOMMET(
        "attribute vec4 aU, aC; varying vec4 vU, vC;",
        "vU = aU; vC = vec4(aC.rgb, floor(aC.a * 255. + .5));",
      ),
      `${tete} varying vec4 vU, vC; ${detail ? FACADE : "vec2 gF, gI;"}
void main(){
  gF = fwidth(vU.xy); gI = .5 / (gF * .6 + .002);
  ${DEBUT("vU.w")}
  if (v.a > .995 && aGris.x * poids.x < .001) { gl_FragColor = vec4(v.rgb, 1.); return; } // la photo couvre tout : rien à calculer dessous
  float d = length(vP - uCam);
  vec3 n = normalize(vN), c = pow(vC.rgb, vec3(2.2)), gl = vec3(0.);
  float mur = step(vC.a, .5) + step(2.5, vC.a) * step(vC.a, 3.5), lum = 0.;
  ${detail ? "if (mur > .5 && abs(n.y) < .5 && vU.y > 0.) c = facade(c, vU, 1. - smoothstep(.22, .7, max(gF.x, gF.y)), lum, gl); else" : ""}
  if (n.y > .5 && vC.a < 1.5) {
    // terrasse : étanchéité tachée, joints, flaques sèches
    vec2 p = vP.xz * 10.; float t = nn(p * .35 + vU.w * 40.);
    c = mix(c, vec3(.56, .53, .48), .35 + .4 * t) * (.72 + .5 * nn(p * 1.3)) * (1. - .22 * step(.94, max(fract(p.x / 2.4), fract(p.y / 2.4))));
  } else c *= .8 + .3 * nn(vec2(dot(vP.xz, vec2(3.1, 2.3)), vP.y * 1.3) * 3.);
  // coulures de pluie et enduit usé : jamais un aplat
  if (mur > .5) c *= .80 + .30 * nn(vec2(dot(vP.xz, vec2(31., 23.)), vP.y * 2.)) * nn(vP.xz * 4. + vP.y);
  float creux = mix(1., .5 + .5 * smoothstep(0., 9., vU.z), step(abs(n.y), .5));
  c = eclaire(c, n, 1., creux) + c * lampes(vP.xz + n.xz * .12, vU.z) + gl * (1. - uSoir);
  float tour = quartier(vP, vU.w), allume = smoothstep(tour * .60 - .02, tour * .60 + .24, uSoir); // du port vers la colline
  // teintes variées : ampoules chaudes, lampes claires
  float tt = hh(floor(vU.xy) + vU.w * 71.);
  vec3 lampe = tt < .55 ? vec3(1., .52, .18) : tt < .82 ? vec3(1., .70, .38) : tt < .94 ? vec3(.95, .88, .72) : vec3(1., .74, .42);
  lueur = (lampe * lum * 1.9 + vec3(1., .56, .2) * .06 * exp(-vU.z * .28) * mur) * allume;
  vec3 e = habille(ecran(c, d), vP) + lueur * .62;
  // sur une vue de jour assombrie, les fenêtres s'allument aussi
  v.rgb += pow(lampe, vec3(.7)) * lum * allume * aGris.x * poids.x * .75 * (1. - aNuit.x);
  gl_FragColor = vec4(mix(e, v.rgb, v.a), 1.);
}`,
    );

  /** Les murs d'abord, sans couleur : ensuite, la carte graphique ne peint que ce qui se voit. */
  const fond = new THREE.ShaderMaterial({
    vertexShader: SOMMET("", ""),
    fragmentShader: "void main(){ gl_FragColor = vec4(1.); }",
    colorWrite: false,
  });

  /** Sol peint du plan, ombres du matin comprises ; hors du carré, terre et jardins. */
  const sol = (loin: boolean) =>
    faire(
      SOMMET("", ""),
      `${tete} uniform sampler2D tSol;
void main(){
  ${loin ? "" : "vec4 s = texture2D(tSol, vP.xz / 104. + .5); if (s.a < .5) discard;"}
  float fpx = fwidth(vP.x * 10.) + fwidth(vP.z * 10.);
  vec2 fq = vec2(fwidth((vP.x + sin(vP.z * .024) * 2.6) / 8.1), fwidth((vP.z + cos(vP.x * .019) * 2.6) / 6.4));
  ${DEBUT(".4")}
  if (v.a > .995) { gl_FragColor = vec4(v.rgb, 1.); return; }
  float d = length(vP - uCam); vec3 n = normalize(vN);
  ${
    loin
      ? `float g = fb(vP.xz * 1.3), k = fb(vP.xz * .32 + 7.);
  // rues de la trame, trottoirs clairs, cours et jardins : pas de terrain nu
  vec2 w = vP.xz + vec2(sin(vP.z * .024), cos(vP.x * .019)) * 2.6, q = abs(fract(w / vec2(8.1, 6.4)) - .5);
  float bord = .5 - max(q.x, q.y), fin = 1. - smoothstep(.02, .12, max(fq.x, fq.y));
  vec3 c = mix(vec3(.36, .335, .29), vec3(.075, .115, .035), smoothstep(.46, .54, k)) * (.55 + .9 * g);
  c = mix(c, vec3(.075, .075, .08) * (.8 + .4 * g), (1. - smoothstep(.035, .05, bord)) * mix(.35, 1., fin));
  c = mix(c, vec3(.42, .39, .34), smoothstep(.045, .055, bord) * (1. - smoothstep(.07, .08, bord)) * fin);
  if (vP.y < .25) c = vec3(.36, .345, .32) * (.7 + .6 * g);
  c = eclaire(c, n, 1., 1.);`
      : `vec3 c = pow(s.rgb, vec3(2.2)); vec2 p = vP.xz * 10.;
  float net = 1. - smoothstep(.15, .6, fpx), l = dot(s.rgb, vec3(.3, .59, .11));
  float herbe = smoothstep(.02, .10, s.g - max(s.r, s.b)), dalle = smoothstep(.36, .5, l) * (1. - herbe);
  vec2 q = fract(p * mat2(.955, .296, -.296, .955) / vec2(1.2, .8));
  c *= mix(.78 + .44 * fb(vP.xz * 9.), .55 + .9 * nn(p * 5.) * nn(p * 1.7 + 4.) + .25 * nn(p * 11.), herbe);
  // rue poussiéreuse au soleil bas, jamais un aplat noir
  c = mix(c, vec3(.165, .140, .122) * (.62 + .76 * nn(p * .8) * nn(p * 2.9 + 3.)), .8 * (1. - herbe) * (1. - smoothstep(.10, .36, l)));
  c *= 1. - .30 * dalle * net * step(.94, max(q.x, q.y));
  c *= 1. + .16 * dalle * net * (hh(floor(p * mat2(.955, .296, -.296, .955) / vec2(1.2, .8))) - .5);
  c = mix(c * 1.25, c * (vec3(.155, .150, .215) + lampes(vP.xz, 0.)), uSoir);`
  }
  gl_FragColor = vec4(mix(habille(ecran(c, d), vP), v.rgb, v.a), 1.);
}`,
      { side: loin ? THREE.FrontSide : THREE.DoubleSide },
    );

  /** Feuillage : cartes découpées dans une image (plantes.ts). aO : place et taille ; aI : hasard ; aQ : point de l'image. */
  const plante = faire(
    `varying highp vec3 vP; varying vec3 vN; varying vec2 vQ; varying float vProf, vS; attribute vec4 aO; attribute float aI; attribute vec2 aQ; uniform float uT;
void main(){
  float ca = cos(aI * 6.283), sa = sin(aI * 6.283); vec3 p = position * aO.w;
  p = vec3(p.x * ca - p.z * sa, p.y, p.x * sa + p.z * ca); vQ = aQ; vS = aI;
  vN = vec3(normal.x * ca - normal.z * sa, normal.y, normal.x * sa + normal.z * ca);
  p += aO.xyz; vP = p; // la photo suit la feuille : le point visé reste celui du feuillage au repos
  p.xz += vec2(sin(uT * 1.1 + aI * 40. + position.y), cos(uT * .9 + aI * 23. + position.y * 1.3) * .5) * .05 * aO.w * step(0., aQ.x); // brise
  vec4 q = viewMatrix * vec4(p, 1.); vProf = -q.z; gl_Position = projectionMatrix * q;
}`,
    `${tete} varying vec2 vQ; varying float vS; uniform sampler2D tFeuille;
void main(){
  bool bois = vQ.x < -.5;
  vec4 f = bois ? vec4(0., 1., 0., 1.) : texture2D(tFeuille, vQ);
  if (f.a < .42) discard;
  ${DEBUT(".5")}
  float d = length(vP - uCam), clair = f.r / max(f.a, .01);
  vec3 c = mix(mix(vec3(.030, .052, .016), vec3(.115, .150, .045), clair), vec3(.16, .13, .09), bois ? 1. : f.g * .7) * (.75 + .5 * vS);
  c = eclaire(c, normalize(vN + vec3(0., .25, 0.)), bois ? .6 : .55 + .45 * clair, .5 + .5 * clair);
  c += c * lampes(vP.xz, 3.);
  // le soleil traverse les feuilles
  c += vec3(.05, .075, .012) * (1. - uSoir) * clair * max(0., dot(normalize(vP - uCam), uSoleil));
  vec3 hp = habille(ecran(c, d), vP); const vec3 L = vec3(.3, .59, .11); float lh = dot(hp, L);
  // de l'endroit de la prise, la photo est juste ; en s'éloignant, un bout de ciel ou de mur clair sur une feuille devient du feuillage dans la même lumière
  float loin = smoothstep(.4, 5., mix(distance(uCam, cV[0]), distance(uCam, cV[1]), step(.5, poids.y)));
  vec3 vert = max(hp, v.rgb * mix(vec3(.34, .40, .20), vec3(.36, .33, .30), uSoir) * (.7 + .6 * clair));
  gl_FragColor = vec4(mix(hp, mix(v.rgb, vert, loin * smoothstep(lh + .10, lh + .24, dot(v.rgb, L))), v.a), 1.);
}`,
    { side: THREE.DoubleSide },
  );

  /** Mer vivante : la vue ondule doucement, le soleil y scintille. */
  const mer = faire(
    SOMMET("", ""),
    `${tete}
void main(){
  if (uProf > .5) { gl_FragColor = vec4(vProf, 0., 0., 1.); return; }
  vec3 o = vP - uCam; float d = length(o); vec3 e = -o / d; vec2 p = vP.xz;
  float fin = 1. - smoothstep(20., 160., d), loin = 1. - .9 * smoothstep(50., 300., d), t = uT * .55;
  vec2 g = vec2(nn(p * .9 + vec2(t, -t * .6)) - nn(p * .9 + vec2(-t * .7, t) + 5.), nn(p * 1.1 + vec2(-t, t * .5) + 9.) - nn(p * 1.1 + vec2(t * .6, t) + 2.));
  g *= loin * (1. - .72 * uSoir); // au crépuscule, la mer se calme
  vec2 f = vec2(nn(p * 5. + t * 2.2) - .5, nn(p * 5.3 - t * 2.) - .5);
  vec4 v = vraiMer(vP, (g * .0022 + f * .0014) * (.25 + .75 * fin));
  vec3 n = normalize(vec3(g.x * .045 + f.x * .11 * fin, 1., g.y * .045 + f.y * .11 * fin));
  float fr = .03 + .97 * pow(1. - max(0., dot(n, e)), 5.);
  vec3 r = reflect(-e, n); float hr = max(0., r.y);
  vec3 ciel = mix(mix(vec3(.80, .70, .58), vec3(.24, .42, .70), smoothstep(0., .4, hr)), mix(vec3(.40, .17, .12), vec3(.035, .05, .13), smoothstep(0., .42, hr)), uSoir);
  vec3 c = mix(mix(vec3(.010, .085, .11), vec3(.004, .012, .025), uSoir), ciel, fr);
  // éclats du soleil, là où une ride le renvoie vers l'œil
  float ec = pow(max(0., dot(r, normalize(uSoleil + vec3(0., .02, 0.)))), 220.) * (1. - uSoir);
  float brille = step(.93, hh(floor(p * 7.) + floor(uT * 2.5))) * fin * (1. - uSoir);
  c += vec3(1., .85, .6) * ec * 3.;
  // cachée dans la photo, la mer renvoie le ciel de la photo
  vec3 cp = cielVers(vec3(-e.x, max(.02, hr) + .03, -e.z) / length(vec3(e.x, max(.02, hr) + .03, e.z)), 0.);
  vec3 q = mix(ecran(c, d), cp * mix(mix(vec3(.34, .50, .62), vec3(.70, .79, .86), smoothstep(25., 130., d)), vec3(.62, .62, .74), uSoir), .85);
  q = mix(q, v.rgb * (1. + (g.x + f.x) * .22 * fin) + brille * .10 * v.rgb, v.a);
  // au loin, la mer se perd dans la brume du ciel : pas de trait à l'horizon
  float br = 1. - smoothstep(.004, .062, e.y);
  if (br > 0.) q = mix(q, cielVers(normalize(vec3(-e.x, e.y * .5 + .001, -e.z)), 0.), br * br * .94);
  gl_FragColor = vec4(q, 1.);
}`,
  );

  /** Mobilier des terrasses et de la promenade (objets.ts). aO : place et angle ; aB, aT : couleurs. */
  const objet = faire(
    `varying highp vec3 vP; varying vec3 vN, vT; varying float vProf, vE, vF; attribute vec4 aO; attribute vec3 aB, aT; attribute float aV; uniform float uT;
void main(){
  float c = cos(aO.w), s = sin(aO.w); vec3 p = position * .1;
  vF = aT.y == 0. && aT.z == 0. ? 1. : 0.; if (vF > .5) p *= aT.x; // le dîner (fete.ts) : aT.x est la taille
  vP = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c) + aO.xyz; vN = vec3(normal.x * c + normal.z * s, normal.y, -normal.x * s + normal.z * c);
  vT = aB.r < 0. ? aT : aB; vE = aV < 0. ? 1. : 0.; vec3 e = vP; // linge au vent, pincé en haut
  e.xz += vec2(s, c) * max(aV, 0.) * .028 * (sin(uT * 1.7 + aO.x * 9. + position.x * 2.) + .5 * sin(uT * 3.1 + position.x * 5.));
  vec4 q = viewMatrix * vec4(e, 1.); vProf = -q.z; gl_Position = projectionMatrix * q;
}`,
    `${tete} varying vec3 vT; varying float vE, vF;
void main(){
  bool convive = vF > .5;
  ${DEBUT(".5")}
  if (v.a > .995) { gl_FragColor = vec4(v.rgb, 1.); return; }
  float d = length(vP - uCam);
  vec3 b = pow(vT, vec3(2.2)) * (.85 + .3 * nn(vP.xz * 30. + vP.y * 20.)), c = eclaire(b, normalize(vN) * (gl_FrontFacing ? 1. : -1.), 1., .85) + b * lampes(vP.xz, 2.) + b * vE * uSoir * 2.2;
  if (convive) {
    // sous les guirlandes : chacun garde la couleur de sa tenue, éclairée d'en haut par les ampoules
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
    c = b * mix(vec3(.9), vec3(1.45, .90, .52) * (.42 + .38 * n.y + .30 * abs(n.x * .8 + n.z * .6)), uSoir) + b * vE * uSoir * 2.2;
  }
  vec3 k = ecran(c, d);
  gl_FragColor = vec4(mix(convive ? k : habille(k, vP), v.rgb, v.a), 1.);
}`,
    { side: THREE.DoubleSide },
  );

  /** Ciel : le panorama calculé dans Blender (ciel.webp, jour en haut, soir en bas), le même que dans les vues. */
  const ciel = faire(
    `varying highp vec3 vP; varying float vProf; void main(){ vP = position + cameraPosition; vec4 q = viewMatrix * vec4(vP, 1.); vProf = 1.; gl_Position = projectionMatrix * q; gl_Position.z = gl_Position.w * .99999; }`,
    `${tete}
void main(){
  if (uProf > .5) discard;
  vec3 n = normalize(vP - uCam); float h = n.y;
  // nuages lents : deux glissements décalés qui se relaient, sans fin ni saut ; presque rien au ras des toits
  vec2 ph = fract(uT / 46. + vec2(0., .5)); float relais = abs(ph.x * 2. - 1.), glisse = .022 * smoothstep(.06, .36, h);
  vec3 c = mix(cielVers(n, (ph.x - .5) * glisse), cielVers(n, (ph.y - .5) * glisse), relais);
  float et = step(.9985, hh(floor(n.xz / (max(0., h) + .2) * 260.))) * uSoir * smoothstep(.16, .5, h);
  gl_FragColor = vec4(c + et * .6, 1.);
}`,
    { side: THREE.BackSide, depthWrite: false },
  );
  // la version sans fenêtres est prête bien plus tôt ; elle sert sous les photos, le temps que l'autre se fabrique
  return {
    bati: batir(false),
    detail: () => batir(true),
    fond,
    sol: sol(false),
    loin: sol(true),
    plante,
    objet,
    mer,
    ciel,
  };
}
