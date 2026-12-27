// Le monde derrière l'enveloppe : la vraie ville, ses vues réalistes, le dîner et la porte de la maison.
import * as THREE from "three";
import type { Maison, Sens } from "../maison/donnees";
import type { programmes } from "../casbah/programmes";
import { trajet, type Donnees } from "./donnees";
import type { Images } from "./facade";
import { fete, type Fete } from "./fete";
import { carteLampes } from "./lumieres";
import { bruit, matieres } from "./matiere";
import { FRANCHI, passage } from "./passage";
import { photos, type Vue } from "./photos";
import { commeEcran } from "./prepare";
import { feuillage } from "./plantes";
import { tri } from "./tri";
import { ville } from "./ville";
import { vivant } from "./vivant";

/** Vues réalistes, dans l'ordre du vol (design/blender/ville-alger/rendre.py). */
export const VUES: Vue[] = [
  { t: 0, nom: "vue-00", soir: false },
  { t: 0.15, nom: "vue-15", soir: false },
  { t: 0.27, nom: "vue-27", soir: false },
  { t: 0.33, nom: "vue-33", soir: false },
  { t: 0.36, nom: "vue-36", soir: false, nuit: "vue-36-nuit" },
  { t: 0.42, nom: "vue-42", soir: false },
  { t: 0.47, nom: "vue-47", soir: false },
  { t: 0.51, nom: "vue-51", soir: false },
  { t: 0.54, nom: "vue-54", soir: false },
  { t: 0.57, nom: "vue-57", soir: true },
  { t: 0.6, nom: "vue-60", soir: true },
  { t: 0.64, nom: "vue-64", soir: true },
  { t: 0.69, nom: "vue-69", soir: true },
  { t: 0.75, nom: "vue-75", soir: true },
  { t: 0.8, nom: "vue-80", soir: true },
  { t: 0.815, nom: "vue-82", soir: true },
  { t: 0.835, nom: "vue-84", soir: true },
];
/** Champ (degrés) des vues : cotes.py. L'écran en montre la partie centrale, comme « object-fit: cover ». */
const CHAMP = [64, 57];
export const [TH, TV] = CHAMP.map((c) => Math.tan(THREE.MathUtils.degToRad(c / 2)));

/** Le soleil descend avec le défilement : [moment, hauteur en degrés], les mêmes que dans cotes.py (SOLEILS). */
const SOLEILS = [
  [0, 33],
  [0.18, 24],
  [0.36, 17],
  [0.53, 8],
  [0.62, 2],
];
/** Et il tourne : le matin, il éclaire de face la ville vue du large (AZIMUTS). */
const AZIMUTS = [
  [0, 122],
  [0.1, 132],
  [0.27, 166],
  [0.36, 184],
];
const suit = (K: number[][], x: number) => {
  const i = K.findIndex(([t]) => x < t);
  if (i < 1) return K[i ? K.length - 1 : 0][1];
  const [[a, p], [b, q]] = [K[i - 1], K[i]];
  return p + ((q - p) * (x - a)) / (b - a);
};

export const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ss = (a: number, b: number, x: number) => {
  const q = cl((x - a) / (b - a));
  return q * q * (3 - 2 * q);
};
export const mel = THREE.MathUtils.lerp;
/** Rend la main un instant : l'enveloppe se dessine, les fichiers en route se décodent. */
export const souffle = () => new Promise((ok) => setTimeout(ok));

export type Lire = {
  donnees: Promise<Donnees>;
  sol: Promise<ImageBitmap>;
  ciel: Promise<ImageBitmap>;
};

export async function creerMonde(
  r: THREE.WebGLRenderer,
  cam: THREE.PerspectiveCamera,
  { prepare, pretes }: ReturnType<typeof programmes>,
  lire: Lire,
  avance: (n: number) => void,
) {
  const sc = new THREE.Scene();
  // La carte graphique fabrique ses programmes pendant que le fil bâtit la ville : on les lui confie en premier.
  const soleil = new THREE.Vector3(0, 1, 0);
  const vraies = photos(r, VUES);
  const tSol = new THREE.Texture();
  tSol.flipY = false;
  tSol.minFilter = THREE.LinearMipmapLinearFilter;
  tSol.anisotropy = 8;
  const tCiel = new THREE.Texture();
  tCiel.flipY = false;
  tCiel.generateMipmaps = false;
  tCiel.minFilter = THREE.LinearFilter;
  tCiel.wrapS = THREE.RepeatWrapping;
  const teinte = (a: number, b: number, c: number) => ({
    value: new THREE.Color().setRGB(a, b, c, THREE.LinearSRGBColorSpace),
  });
  const u = {
    ...vraies.u,
    uT: { value: 0 },
    uEch: { value: 1 },
    uSoir: { value: 0 },
    /** Les vivants grandissent en arrivant : 0 absents, 1 là. */
    uVie: { value: 0 },
    uCam: { value: new THREE.Vector3() },
    uSoleil: { value: soleil },
    uBrume: teinte(0.92, 0.76, 0.56),
    uBrumeSoir: teinte(0.23, 0.12, 0.1),
    tSol: { value: tSol },
    tCiel: { value: tCiel },
    tBruit: { value: bruit() },
    tFeuille: { value: feuillage() },
    tLampes: { value: null as THREE.Texture | null },
  };
  const jour = new THREE.HemisphereLight(0xbcd0f0, 0x8a6a48, 1.4);
  const astre = new THREE.DirectionalLight(0xffd9a0, 3);
  sc.add(jour, astre);
  // après les lumières : leur nombre fait partie de chaque programme, sinon tout serait refait au premier dessin
  /** Le programme de cette matière est-il fabriqué ? */
  const pret = (m: THREE.Material) =>
    (r.properties.get(m) as { currentProgram: { isReady(): boolean } }).currentProgram.isReady();
  // avec des normales, comme la vraie ville : sans elles, chaque programme était refait ensuite (10 s d’attente)
  const forme = new THREE.PlaneGeometry();
  /**
   * Confie des matières à la carte graphique. Le pilote finit chaque programme à son premier dessin (un quart de seconde) :
   * on le lui fait faire tout de suite, un par un et hors de l'écran, pendant que ce fil bâtit la ville.
   */
  const chauffer = async (L: THREE.Material[]) => {
    const reste = L.map((m) => new THREE.Mesh(forme, m));
    const G = new THREE.Group();
    G.add(...reste);
    prepare(G, sc);
    const c = commeEcran(new THREE.WebGLRenderTarget(4, 4));
    const oeil = new THREE.PerspectiveCamera();
    oeil.position.z = 2;
    while (reste.length) {
      const i = reste.findIndex((o) => pret(o.material));
      if (i < 0) {
        await new Promise((ok) => setTimeout(ok, 15));
        continue;
      }
      const [m] = reste.splice(i, 1);
      const caches = sc.children.filter((o) => o.visible && !(o instanceof THREE.Light));
      for (const o of caches) o.visible = false;
      sc.add(m);
      m.frustumCulled = false;
      r.setRenderTarget(c);
      r.render(sc, oeil);
      r.setRenderTarget(null);
      sc.remove(m);
      for (const o of caches) o.visible = true;
      await souffle();
    }
    c.dispose();
  };
  const { detail, ...M } = matieres(u);
  const chauffe = chauffer(Object.values(M));
  avance(2);
  await souffle();
  const D = await lire.donnees;
  const eclairer = (x: number) => {
    const el = THREE.MathUtils.degToRad(suit(SOLEILS, x));
    const az = THREE.MathUtils.degToRad(suit(AZIMUTS, x));
    soleil.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    astre.position.copy(soleil);
  };
  eclairer(0);
  /** Voitures, oiseaux, bateaux : ils arrivent une fois la ville à l'écran. */
  let vie: ReturnType<typeof vivant> | null = null;
  const vivants = new THREE.Group();
  sc.add(vivants);
  avance(2);
  await souffle();
  u.tLampes.value = carteLampes(D);
  const { suivre, trier } = tri();
  const V = await ville(D, M, suivre, souffle);
  const P = passage(D.meta.porte);
  sc.add(V.G, P.cadre);
  avance(3);
  await souffle();
  tSol.image = await lire.sol;
  tSol.needsUpdate = true;
  r.initTexture(tSol);
  await souffle();
  tCiel.image = await lire.ciel;
  tCiel.needsUpdate = true;
  await Promise.all([pretes(), chauffe]);
  avance(3);

  const chemin = trajet(D.meta.trajet);
  const vise = new THREE.Vector3();
  const ecart = new THREE.Vector3();
  const placer = (x: number, angle = 0) => {
    const v = chemin(Math.min(x, FRANCHI));
    cam.position.set(v[0], v[1], v[2]);
    vise.set(v[3], v[4], v[5]);
    if (angle) {
      ecart.subVectors(cam.position, vise).applyAxisAngle(THREE.Object3D.DEFAULT_UP, angle);
      cam.position.copy(vise).add(ecart);
    }
    cam.lookAt(vise);
    // devant la porte, on voit de très près : le plan de coupe s'approche avec la caméra
    const near = mel(0.4, 0.03, ss(0.76, 0.81, x));
    if (near !== cam.near) {
      cam.near = near;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();
  };

  let diner: ReturnType<typeof fete> | null = null;
  /** Le dîner n'existe que le soir, à la fin du vol : les vues de jour ne le montrent pas. */
  const dresse = (x: number) => {
    if (diner) diner.G.visible = diner.vie.visible = x > 0.7;
  };
  return {
    /** Pixels pour une unité vue à une unité de distance. */
    echelle(v: number) {
      u.uEch.value = v;
    },
    /** Les façades reçoivent leurs fenêtres peintes là où aucune photo ne couvre. */
    async detailler() {
      const m = detail();
      await chauffer([m]);
      V.G.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material === M.bati) o.material = m;
      });
      await vraies.raccorde();
    },
    async vivre(telephone: boolean) {
      const v = vivant(D, u, telephone);
      prepare(v.G, sc);
      await pretes();
      vivants.add(v.G);
      vie = v;
    },
    async cour(m: Maison, sens: Sens, im: ImageBitmap, porte: Images | null) {
      P.monte(m, sens, im, porte);
      prepare(P.cadre, sc);
      prepare(P.s3, P.s3);
      await pretes();
    },
    async fete(f: Fete) {
      // même programme que les objets, mais les invités lisent la photo où ils figurent
      const { vertexShader, fragmentShader, side, toneMapped } = M.objet;
      const uniforms = { ...u, ...vraies.invites };
      const m = new THREE.ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader,
        side,
        toneMapped,
      });
      diner = fete(f, m, u, suivre);
      sc.add(diner.G, diner.vie);
      prepare(diner.vie, sc);
      await pretes();
    },
    /** Pose une vue réaliste sur la ville. */
    async photo(v: Vue, im: ImageBitmap | THREE.Texture) {
      await vraies.libre();
      placer(v.t);
      dresse(v.t);
      const k = new THREE.PerspectiveCamera(CHAMP[1], TH / TV, 0.2, 1800);
      k.position.copy(cam.position);
      k.quaternion.copy(cam.quaternion);
      k.updateMatrixWorld(true);
      trier(k, 1390 / (2 * TV));
      // ni le ciel ni la vie en direct ne masquent la ville
      await vraies.ajoute(
        v,
        im,
        k,
        sc,
        [V.ciel, vivants, ...(diner ? [diner.vie] : [])],
        diner?.G ?? null,
        (s) => {
          trier(k, 1390 / (2 * TV));
          u.uSoir.value = s;
          u.uCam.value.copy(k.position);
          eclairer(v.t);
        },
      );
    },
    /** La même vue la nuit, pour le bouton jour/nuit. */
    photoNuit: (v: Vue, im: ImageBitmap) => vraies.ajouteNuit(v.t, im),
    dessine(x: number, T: number, soir: number, tour: number) {
      P.soir.value = soir;
      if (vie && u.uVie.value < 1)
        u.uVie.value = Math.min(1, u.uVie.value + cl(T - u.uT.value, 0, 0.1) / 1.2);
      u.uT.value = T;
      u.uSoir.value = soir;
      eclairer(x);
      placer(x, tour * ss(0.02, 0.08, x) * (1 - ss(0.6, 0.7, x)));
      u.uCam.value.copy(cam.position);
      dresse(x);
      vraies.regle(x, 1, soir, T);
      jour.intensity = 1.4 - 1.15 * soir;
      astre.intensity = 3 * (1 - soir);
      vie?.anime(T, soir, u.uEch.value, cam.position.distanceTo(vise), cam);
      const porte = P.pret() && x > 0.72; // de plus loin, elle flottait au-dessus des toits
      const dedans = porte && P.dedans(x, cam, T);
      if (!dedans) {
        trier(cam, u.uEch.value);
        r.render(sc, cam);
      }
      if (porte) P.dessine(r, cam);
    },
    touche: (x: number, y: number, T: number) => vie?.touche(x, y, cam, T),
  };
}
