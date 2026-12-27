import * as THREE from "three";
import { film } from "./film";
import { ciel, etoiles, lanternes, lueur } from "./decor";
import { quartiers } from "./decoupe";
import { details, VUE } from "./details";
import { habillage, type Pieces } from "./habillage";
import type { CartePartagee } from "./cartePartagee";
import { lettre, type TextesCarte } from "./lettre";
import { studio } from "./ornements";
import { matiereVille, textures } from "./matiere";
import type { StyleCarte } from "./messages";
import type { Plan } from "./outils";
import { photos } from "./photos";
import { plateau } from "./plateau";
import { programmes } from "./programmes";
import type { Routes } from "./routes";
import { batiments } from "./ville";
import { vivant } from "./vivant";

/** Le plan de la ville : très léger, il arrive en premier et suffit pour bâtir. */
export type Plans = { plan: Plan; pieces: Pieces; routes: Routes; lanternes: number[] };
export type Images = {
  matieres: ImageBitmap[];
  l1: ImageBitmap;
  l2: ImageBitmap;
  cour: ImageBitmap;
};
export type Casbah = {
  taille(w: number, h: number, dpr: number): void;
  apercu(): CartePartagee;
  carte(nom: string, style: StyleCarte): void;
  /** Vraie image de la ville prise au moment t du vol : elle habille les maisons. */
  photo(t: number, im: ImageBitmap): void;
  /** À appeler une fois la ville montrée : les programmes de la cour finale, sans retenir l'arrivée. */
  suite(): Promise<void>;
  /** Dessine la position x (0 → 1) du défilement au temps T (secondes). */
  dessine(x: number, T: number): void;
  /** Mesure une image ; baisse la définition si l'appareil ne suit pas. */
  /** Vrai quand le défilement est arrêté : image plus fine. */
  repos(oui: boolean): void;
  mesure(dt: number): void;
  /** Gestes du visiteur (voir vivant.ts). */
  tourne(angle: number): void;
  touche(x: number, y: number, T: number): void;
  nuit(oui: boolean): void;
};

const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a: number, b: number, x: number) => {
  const q = cl((x - a) / (b - a));
  return q * q * (3 - 2 * q);
};
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Passage de la ville à la cour (caché par l'éclat doré de la page). */
const COUPE = 0.865;

/**
 * « Votre nom est sur l'enveloppe » : la Casbah se construit sur un plateau de cuivre, l'enveloppe survole
 * les toits, les maisons s'allument, elle descend dans la cour de Dar Aziza et la carte s'ouvre.
 */
export async function creerCasbah(
  canvas: OffscreenCanvas,
  lire: { plans: Promise<Plans>; images: Promise<Images>; polices: Promise<unknown> },
  o: { telephone: boolean; paysage: boolean; textes: { fr: TextesCarte; ar: TextesCarte } },
  avance: (n: number) => void,
): Promise<Casbah> {
  const r = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.12;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  r.shadowMap.autoUpdate = false;
  const NUIT = new THREE.Color(0x060a1a);
  const CREP = new THREE.Color(0xb48a68); // horizon doré du jour
  const fondCiel = new THREE.Color();
  const brume = new THREE.Fog(0x060a1a, 46, 175);
  const sc = new THREE.Scene();
  sc.fog = brume;
  sc.background = fondCiel;
  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 400);
  const u = {
    uPousse: { value: 0 },
    uLum: { value: 0 },
    uT: { value: 0 },
    uPalais: { value: 0 },
    uEch: { value: 1 },
    uOnde: { value: new THREE.Vector4() },
    tMat: { value: null as THREE.Texture | null },
    tL1: { value: null as THREE.Texture | null },
    tL2: { value: null as THREE.Texture | null },
  };
  // La carte graphique fabrique ses programmes (le plus long) pendant que ce fil bâtit la ville : chaque
  // matière lui est donc confiée dès qu'elle existe, une fois les lumières en place.
  const { prepare, prepareOmbres, pretes } = programmes(r, cam);

  const lune = new THREE.DirectionalLight(0xffffff, 2);
  lune.position.set(38, 46, -30);
  lune.castShadow = true;
  lune.shadow.mapSize.setScalar(o.telephone ? 2048 : 3072);
  Object.assign(lune.shadow.camera, {
    left: -48,
    right: 48,
    top: 48,
    bottom: -48,
    near: 5,
    far: 150,
  });
  lune.shadow.bias = -0.0008;
  lune.shadow.normalBias = 0.05;
  lune.shadow.radius = 2.2; // bord d'ombre adouci, comme un vrai soleil
  const jour = new THREE.HemisphereLight(0x7d92c8, 0x6b4a34, 1);
  const et = etoiles();
  // Reflets : longs à calculer. Une image vide de même forme tient leur place pendant que les programmes se font.
  const reflets = new THREE.PMREMGenerator(r); // un seul pour les deux décors : ses programmes ne sont faits qu'une fois
  const attente = new THREE.Texture({ width: 768, height: 1024 });
  attente.mapping = THREE.CubeUVReflectionMapping;
  sc.environment = attente;
  const lampe = new THREE.PointLight(0xffb866, 0, 9, 1.6);
  const face = new THREE.DirectionalLight(0xffe9cc, 0);
  sc.add(lune, jour, et, lampe, face, face.target);
  const { m, d } = matiereVille(u);
  const vraies = photos(r);
  // Le plus lourd est confié en premier, sur un triangle : la vraie ville reprendra le même programme.
  const patron = new THREE.Mesh(new THREE.BufferGeometry(), m);
  patron.geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3));
  patron.geometry.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(9), 3));
  vraies.habille(patron);
  prepare(patron, sc);
  await lire.polices;
  const L = lettre(o.textes, attente);
  sc.add(L.G);
  prepare(L.G, sc);

  const F = await lire.plans;
  avance(3);
  const D = F.plan;
  const habillees = new Set(F.pieces.maisons);
  // Trajet : des hauteurs de la Casbah jusqu'à Dar Aziza, juste au-dessus des toits.
  const { g, palais, meta } = batiments(D, habillees);
  const B = palais[3];
  const toit = (x: number, z: number, R: number) => {
    let m = 0;
    for (const b of meta)
      if (Math.hypot(b.cx - x * 10, b.cz - z * 10) < R + Math.sqrt(b.S) * 0.6)
        m = Math.max(m, b.para / 10);
    return m;
  };
  const etapes = [
    [-29, 13],
    [-22, 3],
    [-15, -6],
    [-7, -11],
    [2, -13],
    [10, -12],
    [17, -7],
    [18, -0.5],
    [13, 0.4],
  ];
  const pts = etapes.map(([x, z], i) => V(x, toit(x, z, 22) + (i < 2 ? 1.6 : 1), z));
  pts[6].y = B.top + 1.5;
  pts[7].y = B.top + 0.9;
  pts[8].y = B.top + 1.1;
  pts.push(V(B.x, B.top + 0.5, B.z));
  const vol = new THREE.CatmullRomCurve3(pts);
  const passage = vol.getSpacedPoints(60);
  /** Moment (0 → 1) où l'enveloppe passe au plus près d'un point. */
  const quand = (x: number, z: number) => {
    let m = 1e9;
    let k = 0;
    passage.forEach((p, j) => {
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < m) {
        m = d;
        k = j;
      }
    });
    return cl((k / 60) * 0.74 - 0.31 + m * 0.012, 0.01, 0.94);
  };
  // aI = (ordre, base, allumage, sorte) : toutes les faces d'une maison partagent le même hasard, donc le même instant.
  const ai = g.attributes.aI;
  const au = g.attributes.aU;
  const instant = new Map(
    meta.map((b) => [Math.fround(b.r), b.k === 3 ? 0.9 : quand(b.cx / 10, b.cz / 10)]),
  );
  for (let i = 0; i < ai.count; i++) ai.setZ(i, instant.get(au.getW(i)) ?? 0.5);

  const ville = quartiers(g, m);
  for (const q of ville) {
    q.customDepthMaterial = d;
    q.castShadow = q.receiveShadow = true;
  }
  const vie = details(D, meta, u, habillees);
  vie.add(...habillage(F.pieces, meta, u, (b) => quand(b.cx / 10, b.cz / 10)));
  const socle = plateau(D, u, (x, z) => quand(x / 10, z / 10));
  sc.add(...ville, socle, vie);
  const vit = vivant(D, F.routes, meta, u, (x, z) => quand(x / 10, z / 10), passage, o.telephone);
  sc.add(vit.G);
  for (const x of [socle, vie]) vraies.habille(x);
  for (const x of [socle, vit.G]) prepare(x, sc);
  /** Quartiers proches d'abord (les façades cachées ne sont pas calculées), petits détails lointains ignorés. */
  const trier = (toutes: boolean) => {
    for (const q of ville)
      q.renderOrder = q.geometry.boundingSphere!.center.distanceTo(cam.position) - 1000;
    for (const o of vie.children as THREE.InstancedMesh[]) {
      const s = o.boundingSphere!;
      o.visible =
        toutes || s.center.distanceTo(cam.position) - s.radius < (o.userData.portee ?? VUE);
    }
  };

  const feux = lanternes(F.lanternes, D, u, quand);
  sc.add(feux);

  const rond = lueur();
  const halo = (couleur: number, t: number) => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: rond,
        color: couleur,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: 0,
      }),
    );
    s.scale.setScalar(t);
    return s;
  };
  const aura = halo(0xffb060, 3.4);
  const porte = halo(0xffa445, 5);
  porte.position.set(B.x, B.y + 0.6, B.z);
  sc.add(aura, porte);

  // Traînée dorée
  const NT = o.telephone ? 260 : 420;
  const tp = new Float32Array(NT * 3);
  const ts = Float32Array.from({ length: NT * 2 }, () => Math.random());
  const tg = new THREE.BufferGeometry();
  tg.setAttribute("position", new THREE.BufferAttribute(tp, 3));
  const tm = new THREE.PointsMaterial({
    color: 0xffc874,
    size: o.telephone ? 0.075 : 0.055,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    map: rond,
  });
  const traine = new THREE.Points(tg, tm);
  traine.frustumCulled = false;
  sc.add(traine);

  // Scène finale : la cour en fête (calculée dans Blender d'après Dar Aziza), l'enveloppe s'ouvre.
  const s2 = new THREE.Scene();
  const c2 = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
  c2.position.z = 10;
  s2.environmentIntensity = 0.5;
  const image = new THREE.Texture();
  image.flipY = false; // l'image est déjà retournée par createImageBitmap
  image.colorSpace = THREE.SRGBColorSpace;
  const fm = new THREE.MeshBasicMaterial({ toneMapped: false, map: image });
  const fond = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fm);
  fond.position.z = -6;
  const p1 = new THREE.DirectionalLight(0xfff0dc, 1.5);
  p1.position.set(-3, 5, 8);
  const p2 = new THREE.PointLight(0xffa850, 12, 14);
  p2.position.set(3, -2.5, 3);
  s2.add(fond, p1, p2, new THREE.AmbientLight(0xffe6cc, 0.55));
  const pellicule = film(r);
  // Les petits détails ne se voient que de près, en plein vol : leurs programmes attendront (voir suite).
  sc.remove(vie);
  prepare(sc, sc);
  prepareOmbres(sc, sc);
  sc.add(vie);
  prepare(pellicule.scene, pellicule.scene);
  avance(3);
  sc.environment = s2.environment = ciel(reflets);
  const eclat = studio(reflets);
  reflets.dispose();
  L.G.traverse((x) => {
    const m = (x as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (m?.envMap === attente) m.envMap = eclat;
  });
  const Im = await lire.images;
  textures(u, Im);
  image.image = Im.cour;
  image.needsUpdate = true;
  avance(3);

  // Définition : une en mouvement (elle baisse jusqu'à tenir 60 images/s), une très fine à l'arrêt.
  let W0 = 1;
  let H0 = 1;
  let ecran = 1;
  let ar = 1;
  let fin = false;
  let qVille = o.telephone ? 1.6 : 1;
  let qCarte = 2;
  let qRepos = 2;
  let calme = false;
  let ombre = true;
  const poser = () => {
    r.setPixelRatio(Math.min(ecran, calme ? qRepos : fin ? qCarte : qVille));
    r.setSize(W0, H0, false);
    ar = W0 / H0;
    cam.aspect = c2.aspect = ar;
    cam.fov = ar < 1 ? 50 : 38;
    u.uEch.value = (H0 * r.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)));
    cam.updateProjectionMatrix();
    c2.updateProjectionMatrix();
    const H = 32 * Math.tan(THREE.MathUtils.degToRad(17.5));
    const im = Im.cour.width / Im.cour.height;
    const k = Math.max(H * ar, H * im) * 1.04;
    fond.scale.set(k, k / im, 1);
  };

  // Hauteur des toits en grille, pour que la caméra ne traverse jamais une maison.
  const N = 71;
  const gt = Float32Array.from({ length: N * N }, (_, i) =>
    toit((i % N) - 35, Math.floor(i / N) - 35, 9),
  );
  const toits = (x: number, z: number) => {
    const a = cl(x + 35, 0, N - 1.01);
    const b = cl(z + 35, 0, N - 1.01);
    const i = a | 0;
    const j = b | 0;
    const h = (p: number, q: number) => gt[q * N + p];
    const e = a - i;
    return (
      (h(i, j) * (1 - e) + h(i + 1, j) * e) * (1 - b + j) +
      (h(i, j + 1) * (1 - e) + h(i + 1, j + 1) * e) * (b - j)
    );
  };

  const JOUR = new THREE.Color().setHSL(0.08, 0.75, 0.68);
  const LUNE = new THREE.Color().setHSL(0.6, 0.4, 0.68);
  const HAUT = V(0, 1, 0);
  const camF = new THREE.PerspectiveCamera();
  const [o1, o2, dir, loc, locF, f, h, pres] = Array.from({ length: 8 }, () => V());
  const [q1, q2, qe] = Array.from({ length: 3 }, () => new THREE.Quaternion());
  const M4 = new THREE.Matrix4();
  const inv = new THREE.Matrix4();
  const eu = new THREE.Euler();
  let dernier = -1;
  let compte = 0;

  /** Place la caméra au moment t, pour un écran de ce format. */
  const placer = (t: number, format: number) => {
    const portrait = format < 1 ? 1.42 : 1;
    const aube = ss(0.05, 0.2, t);
    const v = ss(0.36, 0.8, t);
    // Caméra : face à l'enveloppe, grue autour du plateau, suivi du vol, plongée dans la cour.
    const b = ss(0.27, 0.4, t);
    const c = ss(0.72, 0.8, t);
    const e = ss(0.79, COUPE, t);
    const ang = 0.12 + ss(0.05, 0.42, t) + vit.tour * (1 - ss(0.25, 0.335, t));
    const large = V(Math.sin(ang) * 58, 40 - aube * 8, Math.cos(ang) * 58).multiplyScalar(
      portrait * (1 - aube * 0.16),
    );
    vol.getPointAt(v, o1);
    vol.getTangentAt(cl(v, 0.001, 0.999), dir);
    const cap = Math.atan2(dir.x, dir.z) - 0.35;
    const recul = 3.3 * portrait;
    const suivi = o1
      .clone()
      .add(V(-Math.sin(cap) * recul, 1.95 * portrait, -Math.cos(cap) * recul));
    suivi.y = Math.max(suivi.y, toits(suivi.x, suivi.z) + 0.8);
    const vise = o1
      .clone()
      .add(dir)
      .add(V(0, format < 1 ? -0.75 : -0.5, 0));
    const plonge = V(B.x - 0.02, B.top + 4.6 - e * 5.35, B.z + 1.7 * (1 - e) + 0.34 * e);
    const plongeV = V(B.x - 0.02, B.y + 0.25 + e * 0.35, B.z - e * 3);
    cam.position.copy(large).lerp(suivi, b).lerp(plonge, c);
    cam.lookAt(V().lerp(vise, b).lerp(plongeV, c));
    return { suivi, vise, b, c, v };
  };

  // Rendu « film » : il monte doucement à l'arrêt et s'efface dès que ça bouge.
  let force = 0;
  let suit = true;
  let avant = 0;
  const rend = (s: THREE.Scene, c: THREE.PerspectiveCamera, net: number, T: number) => {
    const dt = Math.min(0.1, Math.max(0, T - avant));
    avant = T;
    force = Math.min(1, Math.max(0, force + (calme && suit ? dt * 1.6 : -dt * 7)));
    if (force > 0) pellicule.rend(s, c, force, net, s === sc ? 1 : 0, T);
    else r.render(s, c);
  };

  const dansLaVille = (t: number, T: number) => {
    if (L.G.parent !== sc || t < 0.02) {
      sc.add(L.G);
      L.ouvre(0);
    }
    // au départ, le tour de la ville est déjà bâti : l'enveloppe est posée au milieu
    const pousse = 0.46 + 0.54 * (1 - Math.pow(1 - cl((t - 0.035) / 0.29), 1.5));
    const aube = ss(0.05, 0.2, t);
    const nuit = Math.max(ss(0.22, 0.4, t), vit.nuit);
    u.uPousse.value = pousse;
    // au départ la ville dort, lumières allumées ; elles s'éteignent à l'aube et reviennent avec l'enveloppe
    u.uLum.value = Math.max(
      ss(0.36, 0.8, t),
      vit.nuit * (1 - ss(0.27, 0.34, t)),
      1 - ss(0.05, 0.13, t),
    );
    vit.anime(T, t, Math.max(nuit, 1 - aube), u.uEch.value);
    u.uPalais.value = ss(0.72, 0.84, t);
    feux.visible = u.uLum.value > 0; // éteintes, les lanternes ne coûtent rien
    // Pendant la construction, les ombres se recalculent une image sur trois.
    const bouge = Math.abs(pousse - dernier) > 0.004;
    if (ombre || (bouge && (++compte % 3 === 0 || pousse === 1 || t < 0.035))) {
      r.shadowMap.needsUpdate = true;
      dernier = pousse;
      ombre = false;
    }
    fondCiel.lerpColors(CREP, NUIT, Math.max(nuit, 1 - aube));
    brume.color.copy(fondCiel);
    vit.ciel.uFond.value.copy(fondCiel);
    vit.ciel.uJour.value = aube * (1 - nuit);
    lune.color.lerpColors(JOUR, LUNE, nuit);
    lune.intensity = (3.6 - nuit * 1.75) * (0.1 + 0.9 * aube);
    jour.intensity = (1.3 - nuit * 0.72) * (0.2 + 0.8 * aube);
    sc.environmentIntensity = 0.35 - nuit * 0.2;
    et.material.opacity = nuit * 0.8;

    const { suivi, vise, b, c, v } = placer(t, ar);
    const z = ss(0.25, 0.37, t);

    // Enveloppe : devant la caméra, puis sur son trajet ; elle ne quitte jamais l'image.
    f.set(0, 0, -1).applyQuaternion(cam.quaternion);
    h.set(0, 1, 0).applyQuaternion(cam.quaternion);
    const D0 = ar < 1 ? 5.47 / Math.max(0.55, ar * 1.25) : 6.6;
    const ec = ss(0.045, 0.15, t);
    pres
      .copy(cam.position)
      .addScaledVector(f, D0 * (1 + ec * 1.7))
      .addScaledVector(h, (ar < 1 ? 0.55 : 0.06) + ec * 4);
    if (b < 1) {
      camF.position.copy(suivi);
      camF.lookAt(vise);
      camF.updateMatrixWorld();
      cam.updateMatrixWorld();
      locF.copy(o1).applyMatrix4(inv.copy(camF.matrixWorld).invert());
      loc.copy(pres).applyMatrix4(inv.copy(cam.matrixWorld).invert()).lerp(locF, b);
      L.G.position.copy(loc).applyMatrix4(cam.matrixWorld);
    } else L.G.position.copy(o1);
    L.G.position.y += Math.sin(T * 1.3) * 0.02;
    L.G.scale.setScalar(1 - z * 0.66 - ss(0.76, 0.85, t) * 0.2);
    q1.copy(cam.quaternion);
    M4.lookAt(o2.copy(o1).sub(dir), o1, HAUT);
    qe.setFromEuler(eu.set(-1.15 + Math.sin(T * 1.1) * 0.08, 0, Math.sin(T * 0.8) * 0.16));
    q2.setFromRotationMatrix(M4).multiply(qe);
    L.G.quaternion.slerpQuaternions(q1, q2, z);
    L.flotte(T, z * (1 - c));
    if (z < 0.05) L.G.rotateY(Math.sin(T * 0.7) * 0.07);
    face.position.copy(cam.position).add(V(-4, 6, 0));
    face.target.position.copy(L.G.position);
    face.intensity = (0.25 + 0.5 * aube) * (1 - z) + 0.1;
    L.lueur((0.62 - 0.4 * aube) * (1 - z) + z * nuit * 0.26);
    lampe.position.copy(L.G.position).y -= 0.9;
    lampe.intensity = 4 * z * nuit;
    aura.position.copy(L.G.position);
    // derrière l'enveloppe : le halo ne doit jamais couper le papier
    aura.position.addScaledVector(cam.getWorldDirection(V(0, 0, 0)), 1.6 * L.G.scale.x);
    aura.material.opacity = 0.34 * z * nuit * (1 - c);
    porte.material.opacity = 0.35 * ss(0.68, 0.82, t);
    porte.scale.setScalar(3 + 3 * ss(0.74, 0.86, t));

    tm.opacity = 0.9 * ss(0.37, 0.42, t) * (1 - ss(0.78, 0.84, t));
    traine.visible = tm.opacity > 0.01;
    if (traine.visible) {
      for (let i = 0; i < NT; i++) {
        const k = ts[i * 2];
        const n = (ts[i * 2 + 1] + T * 0.12) % 1;
        const w = v - 0.012 - k * k * 0.2;
        const s = 0.05 + k * 0.3;
        vol.getPointAt(cl(w), o2);
        tp[i * 3] = o2.x + Math.sin(i * 7.1 + T) * s;
        tp[i * 3 + 1] = w < 0 ? -50 : o2.y - n * k * 0.9 + Math.cos(i * 3.3) * s * 0.6;
        tp[i * 3 + 2] = o2.z + Math.cos(i * 5.7 + T * 0.8) * s;
      }
      tg.attributes.position.needsUpdate = true;
    }
    trier(r.shadowMap.needsUpdate && pousse === 1);
    cam.updateMatrixWorld();
    vraies.regle(t, ss(0.3, 0.36, t) * (1 - ss(0.79, 0.84, t)), cam, T);
    rend(
      sc,
      cam,
      t < 0.06 || b > 0 ? cam.position.distanceTo(L.G.position) : cam.position.length(),
      T,
    );
  };

  const dansLaCour = (t: number, T: number) => {
    if (L.G.parent !== s2) s2.add(L.G);
    L.lueur(0);
    const ouvert = ss(0.9, 0.985, t);
    const entree = ss(COUPE, 0.905, t);
    const e = L.ouvre(ouvert);
    L.flotte(T, 0.12);
    const k = ar < 1 ? Math.min(1, ar * 1.62) : 0.98;
    L.G.scale.setScalar(k);
    L.G.rotation.set(
      Math.sin(T * 0.9) * 0.02,
      Math.PI * ss(0.872, 0.905, t) + Math.sin(T * 0.6) * 0.035,
      0,
    );
    L.G.position.set(0, (1 - entree) * 4.4 - 0.15 - e.m * 1.32 * k - e.d * 0.85 * k, e.d * 0.4);
    p2.intensity = 11 + Math.sin(T * 7) * 1.5 + Math.sin(T * 11.3) * 1.2;
    fm.color.setScalar(0.92 - ouvert * 0.42);
    fond.position.z = -6 + ss(COUPE, 1, t) * 0.7;
    rend(s2, c2, 10, T);
  };

  await pretes();
  avance(3);
  let images = 0;
  let duree = 0;
  return {
    taille(w, hh, dpr) {
      W0 = w;
      H0 = hh;
      ecran = dpr;
      ombre = true;
      poser();
    },
    carte: L.dessine,
    apercu: L.apercu,
    async suite() {
      // un par un, pour ne pas gêner l'ouverture de la porte
      const faits = new Set<unknown>();
      const lots: [THREE.Object3D, THREE.Scene][] = [];
      for (const x of vie.children) lots.push([x, sc]);
      for (const x of [fond, ...L.G.children]) lots.push([x, s2]);
      for (const [x, dans] of lots) {
        const cle = (x as THREE.Mesh).material ?? x;
        if (faits.has(cle)) continue;
        faits.add(cle);
        prepare(x, dans);
        await pretes();
      }
      prepareOmbres(vie, sc);
      await pretes();
    },
    photo(t, im) {
      const vu = [L.G, aura, traine, porte, et, feux, vit.G].map((x) => [x, x.visible] as const);
      for (const [x] of vu) x.visible = false;
      for (const x of vie.children) x.visible = true;
      const pousse = u.uPousse.value;
      u.uPousse.value = 1;
      const format = im.width / im.height;
      placer(t, format);
      const k = cam.clone();
      k.aspect = format;
      k.fov = format < 1 ? 50 : 38;
      r.shadowMap.needsUpdate = ombre = true;
      vraies.ajoute(t, im, k, sc);
      u.uPousse.value = pousse;
      for (const [x, y] of vu) x.visible = y;
    },
    dessine(x, T) {
      u.uT.value = T;
      const f2 = x > COUPE;
      if (f2 !== fin) {
        fin = f2;
        poser();
      }
      if (f2) dansLaCour(x, T);
      else dansLaVille(x, T);
    },
    tourne: vit.tourne,
    nuit: vit.veutNuit,
    touche: (x, y, T) => vit.touche(x, y, cam, T),
    repos(oui) {
      if (oui === calme) return;
      calme = oui;
      images = duree = 0;
      poser();
    },
    mesure(dt) {
      if (dt > 200) return;
      duree += dt;
      if (++images < (calme ? 8 : 20)) return;
      const moyenne = duree / images;
      images = duree = 0;
      if (moyenne < (calme ? 22 : 18.5)) return;
      const q = calme ? qRepos : fin ? qCarte : qVille;
      const n = Math.max(calme ? 0.9 : fin ? 0.8 : 0.66, Math.min(ecran, q) * 0.86);
      if (n >= q) {
        // même au plus léger, l'appareil peine à l'arrêt : on garde l'image simple
        if (calme) suit = false;
        return;
      }
      if (calme) qRepos = n;
      else if (fin) qCarte = n;
      else qVille = n;
      poser();
    },
  };
}
