import * as THREE from "three";
import { lueur } from "../casbah/decor";
import type { CartePartagee } from "../casbah/cartePartagee";
import { lettre, type TextesCarte } from "../casbah/lettre";
import type { StyleCarte } from "../casbah/messages";
import { programmes } from "../casbah/programmes";
import { creerMonde, mel, ss, cl, TH, TV, type Lire } from "./monde";

type Monde = Awaited<ReturnType<typeof creerMonde>>;
export type Alger = {
  taille(w: number, h: number, dpr: number): void;
  carte(nom: string, style: StyleCarte): void;
  apercu(): CartePartagee;
  /** De quoi compléter la ville : photos, dîner, cour, vie. */
  monde: Pick<Monde, "photo" | "photoNuit" | "cour" | "fete" | "detailler" | "vivre">;
  /** Dessine la position x (0 → 1) du défilement au temps T (secondes). */
  dessine(x: number, T: number): void;
  /** Vrai quand le défilement est arrêté : image plus fine. */
  repos(oui: boolean): void;
  /** Mesure une image ; baisse la définition si l'appareil ne suit pas. */
  mesure(dt: number): void;
  tourne(angle: number): void;
  touche(x: number, y: number, T: number): void;
  nuit(oui: boolean): void;
};

const sansVoile: THREE.Material["onBeforeCompile"] = (sh) => {
  sh.fragmentShader = sh.fragmentShader.replace(
    "#include <lights_physical_fragment>",
    `#include <lights_physical_fragment>
    material.specularColor *= metalnessFactor;
    material.specularColorBlended *= metalnessFactor;
    material.specularF90 *= metalnessFactor;`,
  );
};

/**
 * La vraie ville d'Alger : on en fait le tour, par le large, le front de mer, le sud puis la colline ; le soir tombe, les
 * fenêtres s'allument, on descend entre les terrasses et on entre dans une maison. L'enveloppe s'ouvre dans sa cour.
 * En attendant, la page montre des images fixes prises par cette même caméra (arrets.ts).
 */
export async function creerAlger(
  canvas: OffscreenCanvas,
  lire: Lire & {
    reflet: Promise<Uint16Array>;
    polices: Promise<unknown>;
  },
  o: { telephone: boolean; textes: { fr: TextesCarte; ar: TextesCarte } },
  avance: (n: number) => void,
): Promise<Alger> {
  const r = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    stencil: true,
    powerPreference: "high-performance",
  });
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  r.autoClear = false;
  const cam = new THREE.PerspectiveCamera(40, 1, 0.4, 1800);
  const outils = programmes(r, cam);
  avance(1);
  // la carte graphique met des secondes à fabriquer les programmes de la ville : ils passent avant ceux de l'enveloppe
  const bati = creerMonde(r, cam, outils, lire, avance);

  // L'enveloppe a sa propre scène, dessinée par-dessus : jamais coupée par une façade.
  const s2 = new THREE.Scene();
  const c2 = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
  c2.position.z = 10;
  const face = new THREE.DirectionalLight(0xfff0dc, 1.5);
  face.position.set(-3, 5, 8);
  const cote = new THREE.PointLight(0xffa850, 10, 14);
  cote.position.set(3, -2.5, 3);
  const ambiance = new THREE.AmbientLight(0xffe6cc, 0.6);
  s2.add(face, cote, ambiance);
  // reflets de studio calculés d'avance : les refaire ici coûtait plus de deux secondes d'attente
  const reflet = new THREE.DataTexture(
    await lire.reflet,
    336,
    256,
    THREE.RGBAFormat,
    THREE.HalfFloatType,
  );
  reflet.mapping = THREE.CubeUVReflectionMapping;
  reflet.magFilter = reflet.minFilter = THREE.LinearFilter;
  reflet.needsUpdate = true;
  // seule l’enveloppe les reçoit : les matières de la ville calculent leur propre lumière
  s2.environment = reflet;
  s2.environmentIntensity = 0.5;
  await lire.polices;
  const L = lettre(o.textes, reflet);
  // de biais, le papier prenait un voile blanc qui pâlissait l'encre : seule la dorure garde ses reflets
  L.G.traverse((q) => {
    const m = (q as THREE.Mesh).material;
    if (m instanceof THREE.MeshStandardMaterial && m.metalnessMap) m.onBeforeCompile = sansVoile;
  });
  const aura = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: lueur(),
      color: 0xffb060,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    }),
  );
  aura.renderOrder = -1;
  s2.add(aura, L.G);
  outils.prepare(s2, s2);
  avance(1);

  const monde = await bati;
  await outils.pretes();

  let [W0, H0, ecran, ar] = [1, 1, 1, 1];
  /** Définition en vol, à l'arrêt sur la ville, et devant la carte ouverte : sans la ville à dessiner, elle reste fine. */
  const Q = o.telephone ? { vol: 1.5, repos: 2, fin: 2 } : { vol: 1, repos: 1.5, fin: 1.5 };
  const PLANCHER = { vol: 0.62, repos: 0.9, fin: o.telephone ? 1.5 : 1 };
  let lieu: keyof typeof Q = "vol";
  let calme = false;
  let echelle = 1;
  const poser = () => {
    r.setPixelRatio(Math.min(ecran, Q[lieu]));
    r.setSize(W0, H0, false);
    ar = W0 / H0;
    cam.aspect = c2.aspect = ar;
    const th = Math.min(TV, TH / ar);
    cam.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(th));
    echelle = (H0 * r.getPixelRatio()) / (2 * th);
    monde.echelle(echelle);
    cam.updateProjectionMatrix();
    c2.updateProjectionMatrix();
  };

  let tour = 0;
  let veutTour = 0;
  let nuitVoulue = 0;
  let nuit = 0;
  let avant = 0;

  /** Enveloppe : présentée avec le prénom, partie pendant le vol, puis ouverte au-dessus de la ville allumée. */
  const enveloppe = (x: number, T: number, s: number) => {
    const etroit = ar < 1;
    const part = ss(0.035, 0.13, x);
    const arrive = ss(0.875, 0.925, x);
    const e = L.ouvre(ss(0.925, 0.99, x));
    const vol = part * (1 - arrive);
    const debut = etroit ? Math.min(0.92, ar * 1.55) : 0.8;
    const fin = etroit ? Math.min(1, ar * 1.62) : 0.98;
    const t = mel(mel(debut, etroit ? 0.3 : 0.34, vol), fin, arrive);
    L.G.scale.setScalar(t);
    const haut = mel(etroit ? 0.35 : 0.1, 0.35 + Math.sin(T * 1.3) * 0.05, vol);
    L.G.position.set(
      vol * vol * (3.15 * ar + 1.6), // sort par le côté : la ville reste seule à l'écran
      mel(haut, -0.15 - e.m * 1.32 * fin - e.d * 0.85 * fin, arrive),
      e.d * 0.4,
    );
    L.G.rotation.set(
      -0.95 * vol + Math.sin(T * 1.1) * (0.02 + 0.06 * vol),
      Math.PI * ss(0.885, 0.93, x) + Math.sin(T * 0.7) * 0.05,
      vol * (0.16 + Math.sin(T * 0.8) * 0.13),
    );
    L.G.visible = aura.visible = vol < 0.99;
    L.flotte(T, 0.12 + 0.85 * vol);
    L.lueur(0.2 + 0.25 * s * (1 - arrive));
    face.intensity = 1.9 - 0.5 * s;
    ambiance.intensity = 0.75 - 0.2 * s;
    cote.intensity = 6 + 6 * s;
    aura.position.copy(L.G.position).z -= 1;
    aura.scale.setScalar(7 * t);
    aura.material.opacity = 0.1 + 0.32 * s * (1 - 0.5 * arrive);
  };

  let images = 0;
  let duree = 0;
  return {
    taille(w, h, dpr) {
      [W0, H0, ecran] = [w, h, dpr];
      poser();
    },
    carte: L.dessine,
    apercu: L.apercu,
    monde,
    dessine(x, T) {
      const dt = Math.min(0.1, Math.max(0, T - avant));
      avant = T;
      nuit += (nuitVoulue - nuit) * (1 - Math.exp(-dt * 3));
      tour += (veutTour - tour) * (1 - Math.exp(-dt * 7));
      const soir = Math.max(ss(0.46, 0.68, x), nuit);
      const ici = !calme ? "vol" : x > 0.93 ? "fin" : "repos";
      if (ici !== lieu) {
        lieu = ici;
        images = duree = 0;
        poser();
      }
      enveloppe(x, T, soir);
      r.clear();
      monde.dessine(x, T, soir, tour);
      r.clearDepth();
      r.render(s2, c2);
    },
    tourne(a) {
      veutTour = cl(veutTour + a * 0.35, -0.4, 0.4);
    },
    nuit(oui) {
      nuitVoulue = oui ? 1 : 0;
    },
    touche: (x, y, T) => monde.touche(x, y, T),
    repos(oui) {
      calme = oui;
    },
    mesure(dt) {
      if (dt > 200) return;
      duree += dt;
      if (++images < (calme ? 8 : 12)) return;
      const moyenne = duree / images;
      images = duree = 0;
      if (moyenne < (calme ? 22 : 18.5)) return;
      const n = Math.max(PLANCHER[lieu], Math.min(ecran, Q[lieu]) * 0.86);
      if (n >= Q[lieu]) return;
      Q[lieu] = n;
      poser();
    },
  };
}
