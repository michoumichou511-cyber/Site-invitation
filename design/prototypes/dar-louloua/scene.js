// Le décor : la maison en 3D derrière le téléphone. Il arrive quand il est prêt ; la page n'en dépend pas.
import * as THREE from "three";
import { COTES, LAMPES, MURS, REP } from "./donnees.js";
import { calculer } from "./reflets.js";
import { peindreMatieres } from "./textures.js";
import { coupe, creerMatieres, halos, TRAITS, U } from "./matiere.js";
import { Chantier } from "./formes.js";
import { construireMaison, vantaux } from "./maison.js";
import { eau, meubler, planter } from "./mobilier.js";
import { TAILLE } from "./dessin.js";
import { controlerTrajet, Trajet } from "./camera.js";
import { calme, doux, entre, etat, milieu, ouverture } from "./temps.js";

const souffle = () => new Promise((f) => setTimeout(f)); // rend la main au défilement entre deux gros morceaux

const demanderReflets = () => new Promise((ok) => { // null si le Worker n'a pas de 3D : calcul dans la page
  try {
    const w = new Worker(new URL("./reflets.js", import.meta.url), { type: "module" });
    w.onerror = () => ok(null);
    w.onmessage = ({ data: { l, h, pixels } }) => ok(Object.assign(new THREE.DataTexture(pixels, l, h, THREE.RGBAFormat, THREE.HalfFloatType), { mapping: THREE.CubeUVReflectionMapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, needsUpdate: true }));
  } catch { ok(null); }
});

export async function monterScene({ vue, plan, miroir, petit, avance }) {
  const matieresPeintes = peindreMatieres((a) => avance(a * 0.6)), rendu = new THREE.WebGLRenderer({ canvas: vue, antialias: true, powerPreference: "high-performance" });
  matieresPeintes.catch(() => {});
  const reflets = demanderReflets();
  performance.mark("rendu"); await souffle();
  rendu.localClippingEnabled = true;
  rendu.toneMapping = THREE.ACESFilmicToneMapping; rendu.toneMappingExposure = 1.02;
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap; rendu.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene(), maison = new THREE.Group(), trajet = new Trajet(miroir);
  maison.scale.x = miroir;
  scene.add(maison);
  const t = new THREE.CanvasTexture(plan);
  t.premultiplyAlpha = true; t.anisotropy = 4;
  U.uPlan.value = t; U.uTaille.value = TAILLE;
  for (const f of U.uFoyer.value) f.x *= miroir;

  // Ciel : papier d'abord, puis fin d'après-midi, puis crépuscule
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ...U, uCiel: { value: 0 }, uAstre: { value: new THREE.Vector2(0.36 * miroir, -0.93) } },
    vertexShader: "varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }",
    fragmentShader: `varying vec3 d; uniform float uCiel,uSoir; uniform sampler2D uBruit; uniform vec2 uAstre; uniform vec3 uPapier;
float b(vec2 p){ return texture2D(uBruit,p*.00390625).r; }
void main(){ vec3 n=normalize(d); float y=max(n.y,0.);
 vec3 j=mix(vec3(.95,.87,.74),vec3(.42,.62,.80),pow(y,.45)), s=mix(vec3(.96,.62,.40),vec3(.23,.24,.42),pow(y,.5));
 vec2 q=n.xz/(y+.18)*1.6; float c=0.,a=.5; for(int i=0;i<5;i++){ c+=a*b(q*vec2(1.,2.1)); q*=2.03; a*=.5; }
 c=smoothstep(.5,.82,c)*smoothstep(.02,.3,y); vec3 k=mix(mix(j,vec3(1.,.97,.92),c*.7),mix(s,vec3(1.,.66,.5),c*.6),uSoir);
 float cap=max(dot(normalize(n.xz),uAstre),0.), bas=max(-n.y,.0015); // soleil bas et son chemin sur l'eau
 float s0=1.-dot(n,normalize(vec3(uAstre.x,.027,uAstre.y))); // écart au soleil : disque voilé, puis trois halos de plus en plus larges
 k+=uSoir*(vec3(1.,.42,.14)*pow(cap,10.)*exp(-y*6.)*.42+vec3(.95,.38,.16)*exp(-s0*34.)*.34+vec3(1.,.50,.20)*exp(-s0*230.)*.34);
 float fort=max(1.,k.r); k=k/fort+(fort-1.)*vec3(0.,.13,.06); // trop de lumière : reste orangé, ne vire pas au jaune
 k=mix(k,mix(vec3(1.,.74,.40),vec3(1.,.93,.74),smoothstep(-.0004,.034,n.y-.02)),uSoir*smoothstep(.00105,.00012,s0)*.96);
 // l'autre rive de la baie, dans la brume
 float az=atan(n.x,-n.z), crete=.006+.020*b(vec2(az*9.+3.,1.5))*smoothstep(.1,.5,abs(az-.36*sign(uAstre.x)))+.004*b(vec2(az*60.,7.));
 k=mix(k,mix(vec3(.62,.70,.76),vec3(.50,.32,.36),uSoir),smoothstep(crete+.0012,crete-.0012,n.y)*.72);
 vec2 e=n.xz/bas; float net=smoothstep(0.,.05,bas), o=b(e*vec2(1.1,2.6))*.5+b(e*vec2(2.7,6.1)+4.)*.32+b(e*.23)*.3;
 vec3 mer=mix(mix(vec3(.26,.44,.54),vec3(.42,.58,.64),o),mix(vec3(.13,.15,.27),vec3(.55,.36,.36),o*o),uSoir)*(.8+.4*mix(.5,o,net));
 mer+=uSoir*vec3(1.,.6,.3)*pow(cap,60.)*(.25+smoothstep(.45,.75,o)*.8)*(1.-.6*net); mer=mix(k,mer,smoothstep(0.,.02,bas));
 gl_FragColor=vec4(mix(uPapier,mix(k,mer,step(0.,bas)),uCiel),1.); }`,
  }));
  ciel.renderOrder = -10; ciel.frustumCulled = false;
  scene.add(ciel);

  scene.environmentIntensity = 0.55;

  const soleil = new THREE.DirectionalLight("#ffd9a8", 3.6), voute = new THREE.HemisphereLight("#cfe0ee", "#b08a5e", 0.85);
  soleil.position.set(-13.5 * miroir, 22, 15); soleil.castShadow = true;
  Object.assign(soleil.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 2, far: 60 });
  soleil.shadow.mapSize.set(petit ? 1536 : 2048, petit ? 1536 : 2048); soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.03; soleil.shadow.radius = 2.5;
  scene.add(soleil, voute);
  // Deux lumières seulement, qui passent de salle en salle quand elles sont éteintes : chaque lumière coûte à chaque pixel
  const salle = (k) => { const [x, y, z] = LAMPES.filter((l) => l[3])[k]; return [x, y - 0.55, z]; };
  const RELAIS = [[[4, ...salle(0), 9], [7, ...salle(1), 13], [9, ...salle(3), 13]], [[8, ...salle(2), 13], [10, 0, 1.9, 0, 26]]];
  const lampes = RELAIS.map(() => { const l = new THREE.PointLight("#ffc07e", 0, 10, 1.6); scene.add(l); return l; });

  const matieres = creerMatieres(await matieresPeintes);
  performance.mark("matieres");
  const c = new Chantier();
  await souffle(); construireMaison(c, petit); await souffle(); meubler(c); await souffle(); planter(c, matieres, maison, petit); eau(maison); await souffle();
  const bati = c.finir(matieres, TRAITS), Z = bati.zones, lueurs = halos(c.lueurs), arbres = maison.getObjectByName("arbres");
  maison.add(bati, lueurs);
  for (const o of [...Z.medinaS.children, ...(petit ? Z.medinaN.children : [])]) o.castShadow = false;
  const portes = vantaux(1.56, 2.58).map((v, i) => { const s = i ? 1 : -1, g = v.finir(matieres, TRAITS); g.position.set(s * 0.78, 0.04, REP.O - 0.05); maison.add(g); return [g, s]; });
  scene.environment = (await reflets) ?? calculer(rendu).texture;
  performance.mark("volumes"); avance(0.8); await souffle();

  const plein = Math.min(devicePixelRatio, 2);
  let net = false, bouge = 0, tour = 0, ratio = Math.min(plein, petit ? 1.6 : 1.5), L = 0, H = 0;
  const tailler = () => { L = vue.clientWidth; H = vue.clientHeight; rendu.setPixelRatio(ratio); rendu.setSize(L, H, false); lueurs.material.uniforms.uH.value = H * ratio; trajet.regler(L / H); sale = true; };
  let sale = true, vu = -1, ombre = "", mesures = [];

  function appliquer(p) {
    const s = etat(p), { i, q, e } = s, r = U.uFoyer.value, arrive = (a) => entre(a - 1, a, e);
    // plan de coupe : monte avec le défilement, redescend à la fin
    const monte = e < 2 ? 2.3 * doux(entre(1.08, 1.95, e)) : 2.3 + 5.4 * doux(entre(2.02, 2.52, e));
    coupe.constant = monte + 17 * entre(2.7, 3, e) - 0.04; // 17 m de plus pour le minaret
    // rayons de matière
    const loin = 105 * doux(entre(9.05, 9.8, e));
    r[0].w = (9 * doux(entre(2.55, 3, e)) + 0.8 * entre(3, 4, e));
    r[1].w = (3.1 * doux(entre(4.35, 5, e)) + (i === 5 ? 7.4 * doux(q * 1.45) : i > 5 ? 7.4 : 0) + loin);
    [[2, 7], [3, 8], [4, 9]].forEach(([j, a]) => { r[j].w = 9.5 * doux(entre(0.35, 1, arrive(a))); });
    const soir = doux(entre(9.1, 9.9, e)), jour = doux(entre(2.6, 3, e));
    U.uSoir.value = soir; ciel.material.uniforms.uCiel.value = jour;
    // le soleil de l'après-midi s'éteint, puis revient bas, du côté de la mer
    const bas = e > 9.3;
    soleil.intensity = bas ? 3 * doux(entre(9.34, 9.9, e)) : 3.6 * (1 - doux(entre(9.02, 9.3, e)));
    soleil.position.set((bas ? 13 : -13.5) * miroir, bas ? 13 : 22, bas ? -30 : 15); soleil.color.set(bas ? "#ff9a5a" : "#ffd9a8");
    const champ = bas ? 38 : 17;
    if (soleil.shadow.camera.right !== champ) { Object.assign(soleil.shadow.camera, { left: -champ, right: champ, top: champ, bottom: -champ, far: bas ? 110 : 60 }); soleil.shadow.camera.updateProjectionMatrix(); }
    voute.intensity = 0.85 + 0.5 * soir; voute.color.set("#cfe0ee").lerp(new THREE.Color("#a99ad0"), soir); voute.groundColor.set("#b08a5e").lerp(new THREE.Color("#c07a50"), soir);
    scene.environmentIntensity = 0.55 - 0.2 * soir;
    RELAIS.forEach((R, n) => { let f = 0; for (const [a, x, y, z, k] of R) { const v = doux(entre(a - 0.8, a - 0.15, e)) * (a === 10 ? 1 : 1 - doux(entre(a + 0.25, a + 0.85, e))); if (v > 0) { f = v * k; lampes[n].position.set(x * miroir, y, z); } } lampes[n].intensity = f; });
    // ce que la caméra ne peut pas voir n'est pas dessiné
    const coupePlan = e > 1.06 && e < 2.7, dehors = (e > 1.06 && e < 4.35) || e > 9.03;
    Z.murs.visible = Z.patio.visible = e > 1.06; // avant, la feuille est plate : rien que le papier et le plan
    Z.medinaN.visible = Z.medinaS.visible = arbres.visible = dehors; Z.reserve.visible = coupePlan; Z.toit.visible = dehors;
    for (const k of ["maries", "henne", "the"]) Z[k].visible = coupePlan || (e > 4.2 && e < 9.7);
    matieres.lampe.emissiveIntensity = 1.5 + 1.1 * soir; matieres.vitreAllumee.emissiveIntensity = 0.1 + 0.95 * soir;
    const ouvre = ouverture(s);
    for (const [g, k] of portes) g.rotation.y = -k * ouvre * 1.75;

    // ombres figées : recalculées seulement quand la porte bouge ou quand le soleil change de côté
    const cle = e < 2.52 ? "encre" : `${bas}|${Math.round(ouvre * 6)}|${dehors}`;
    if (cle !== ombre) { if (cle !== "encre" || ombre === "") rendu.shadowMap.needsUpdate = true; ombre = cle; }
    trajet.placer(s);
    rendu.render(scene, trajet.cam);
  }

  function image(ms, dt, ici) {
    const e = etat(ici).e, vit = !calme && ((e > 4.2 && e < 6.7) || (e > 9.05 && e < 10.5)); // l'eau coule
    if (vit) U.uTemps.value = ms / 1000;
    if (!sale && ici === vu) { // à l'arrêt : netteté maximale, l'eau à demi-cadence
      mesures = [];
      if (ratio < plein && !net && ms - bouge > 220) { net = true; rendu.setPixelRatio(plein); lueurs.material.uniforms.uH.value = H * plein; appliquer(ici); }
      else if (vit && (tour ^= 1)) appliquer(ici);
      return;
    }
    bouge = ms;
    if (net) { net = false; rendu.setPixelRatio(ratio); lueurs.material.uniforms.uH.value = H * ratio; }
    sale = false;
    appliquer(ici); vu = ici;
    // netteté adaptée à l'appareil
    mesures.push(dt);
    if (mesures.length === 24) { const m = mesures.sort((a, b) => a - b)[14]; mesures = []; if (m > 22 && ratio > 0.62) { ratio = Math.max(0.62, ratio * 0.85); tailler(); } }
  }
  tailler();
  // les textures et les ombres partent vers la carte graphique une à une, avant le premier affichage
  for (const m of Object.values(matieres).flat()) for (const t of [m.map, m.bumpMap]) if (t?.image && !t.pret) { t.pret = true; rendu.initTexture(t); await souffle(); }
  performance.mark("envoi"); avance(0.9);
  trajet.placer(etat(0)); await rendu.compileAsync(scene, trajet.cam);
  performance.mark("programmes");
  // premier dessin d'une matière = compilation par le pilote : une par image, sinon la page se fige plusieurs secondes
  const pieces = new Map(), etats = [];
  scene.traverse((o) => { etats.push([o, o.visible, o.frustumCulled]); if (o.material) { if (!pieces.has(o.material)) pieces.set(o.material, o); o.visible = false; o.frustumCulled = false; } else o.visible = true; });
  for (const o of pieces.values()) { o.visible = true; rendu.shadowMap.needsUpdate = true; rendu.render(scene, trajet.cam); o.visible = false; await souffle(); }
  for (const [o, v, f] of etats) { o.visible = v; o.frustumCulled = f; }
  performance.mark("compile");
  for (const n of petit ? [3, 7, 10] : [2, 3, 5, 7, 8, 9, 10]) { ombre = ""; appliquer(milieu(n)); performance.mark("tour" + n); await souffle(); }
  ombre = ""; avance(1);
  return {
    image, tailler,
    voir: (p) => { vu = -1; appliquer(p); }, infos: () => ({ ...rendu.info.render, ratio, textures: rendu.info.memory.textures }),
    murs: () => { const l = controlerTrajet(trajet, MURS, COTES); sale = true; return l; },
  };
}
