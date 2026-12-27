import type { DeCasbah, StyleCarte, VersCasbah } from "./messages";
import type { Pieces } from "./habillage";
import type { Plan } from "./outils";
import type { Routes } from "./routes";
import { PRISES } from "./photos";
import { creerCasbah, type Casbah, type Images, type Plans } from "./scene";

/**
 * La ville est construite et dessinée dans ce fil séparé : la préparation (géométrie, matières,
 * programmes graphiques) ne bloque jamais la page, même sur un petit téléphone.
 */
const fil = self as unknown as {
  onmessage: ((e: MessageEvent<VersCasbah>) => void) | null;
  postMessage(m: DeCasbah, z?: Transferable[]): void;
  requestAnimationFrame(f: (t: number) => void): number;
  fonts: FontFaceSet;
};

let ville: Casbah | null = null;
let taille: { w: number; h: number; dpr: number } | null = null;
let carte: { nom: string; style: StyleCarte } = { nom: "", style: "alger" };
let cible = 0;
let x = 0;
let visible = true;
let raf = 0;
let avant = 0;
let actif = 0;
let aPartager = true;
/** Images fines à montrer avant de retirer l'image d'attente : sinon l'écran reste noir un instant. */
let avantPret = 0;
/** Attend que la carte graphique ait vraiment fini de dessiner (lire un pixel l'y oblige). */
let finir = () => {};

/** Avancement réel, pour la porte d'accueil : plans, ville bâtie, images, programmes, premiers dessins. */
const ETAPES = 15;
let faites = 0;
const avance = (n = 1) => fil.postMessage({ part: Math.min(1, (faites += n) / ETAPES) });
const charge = async (url: string) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url);
  return r;
};
const image = async (url: string, options?: ImageBitmapOptions) =>
  createImageBitmap(await (await charge(url)).blob(), options);
const police = async (nom: string, fichier: string, descripteurs?: FontFaceDescriptors) =>
  fil.fonts.add(await new FontFace(nom, `url(/casbah/${fichier}.woff2)`, descripteurs).load());

const lirePlans = async (): Promise<Plans> => {
  const json = async <T>(nom: string) => (await charge(`/casbah/${nom}.json`)).json() as Promise<T>;
  const [plan, pieces, routes, lanternes] = await Promise.all([
    json<Plan>("ville"),
    json<Pieces>("pieces"),
    json<Routes>("routes"),
    json<number[]>("lanternes"),
  ]);
  return { plan, pieces, routes, lanternes };
};
const lireImages = async (telephone: boolean, paysage: boolean): Promise<Images> => {
  const t = telephone ? "-s" : "";
  const [l1, l2, cour, ...matieres] = await Promise.all([
    image(`/casbah/l1${t}.webp`),
    image(`/casbah/l2${t}.webp`),
    image(`/casbah/cour-${paysage ? "l" : "p"}.webp`, { imageOrientation: "flipY" }),
    ...[0, 1, 2, 3, 4, 5].map((i) => image(`/casbah/m${i}.webp`)),
  ]);
  return { l1, l2, cour, matieres };
};

/**
 * Vraies photos de la ville, dans l'ordre du vol. Elles ne servent qu'en plein vol : elles se téléchargent
 * après le reste et se posent une fois la ville montrée. Une photo absente : la ville dessinée reste.
 */
function telecharger(paysage: boolean) {
  const memoire = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const options: ImageBitmapOptions = { imageOrientation: "flipY" };
  if (!paysage && memoire <= 4)
    Object.assign(options, { resizeWidth: 1080, resizeQuality: "high" });
  return PRISES.map((t) =>
    image(`/casbah/vue-${paysage ? "l" : "p"}-${Math.round(t * 100)}.webp`, options).catch(
      () => null,
    ),
  );
}
async function finirEnPaix(v: Casbah, vues: Promise<ImageBitmap | null>[]) {
  await v.suite();
  // Chaque décor est dessiné une fois d'avance : aucun arrêt au moment où il apparaît.
  for (const p of [0.5, 0.87, 0.95]) {
    if (ville !== v) return;
    v.dessine(p, avant / 1000);
    v.dessine(x, avant / 1000);
    await new Promise((ok) => setTimeout(ok, 60));
  }
  for (const [i, vue] of vues.entries()) {
    const im = await vue;
    if (ville !== v) return;
    if (im) v.photo(PRISES[i], im);
    await new Promise((ok) => setTimeout(ok, 60));
  }
}

const boucle = (t: number) => {
  raf = 0;
  if (!ville || !visible) return;
  raf = fil.requestAnimationFrame(boucle);
  const dt = avant ? t - avant : 16;
  if (cible !== x) actif = t;
  // À l'arrêt : image très fine et rendu « film » ; les voitures, elles, continuent de rouler.
  const calme = t - actif > 350;
  ville.repos(calme);
  ville.mesure(dt);
  avant = t;
  x += (cible - x) * (1 - Math.exp(-dt / 110));
  if (Math.abs(cible - x) < 0.00005) x = cible;
  ville.dessine(x, t / 1000);
  fil.postMessage({ x });
  if (avantPret) {
    finir();
    if (!--avantPret) fil.postMessage("pret");
  }
  // Une fois par prénom : le téléphone de la section suivante reçoit la carte du visiteur.
  if (aPartager && x > 0.3) {
    aPartager = false;
    const a = ville.apercu();
    fil.postMessage(a, [a.carte, a.ecran]);
  }
};
const relancer = () => {
  if (raf || !ville || !visible) return;
  avant = 0;
  raf = fil.requestAnimationFrame(boucle);
};

fil.onmessage = async ({ data }) => {
  if ("canvas" in data) {
    const { canvas, telephone, paysage, textes } = data;
    canvas.addEventListener("webglcontextlost", () => {
      ville = null;
      fil.postMessage("perdu");
    });
    carte = { nom: data.nom, style: data.style };
    try {
      const plans = lirePlans();
      const images = lireImages(telephone, paysage);
      const polices = Promise.all([
        police("Marcellus", "marcellus"),
        police("Pinyon Script", "pinyon"),
        police("Aref Ruqaa", "aref", { weight: "400 700" }),
      ]);
      const vues = Promise.all([plans, images]).then(() => telecharger(paysage));
      const v = await creerCasbah(
        canvas,
        { plans, images, polices },
        { telephone, paysage, textes },
        avance,
      );
      const gl = canvas.getContext("webgl2");
      const pixel = new Uint8Array(4);
      finir = () => gl?.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      if (taille) v.taille(taille.w, taille.h, taille.dpr);
      v.carte(carte.nom, carte.style);
      x = cible;
      v.repos(true);
      v.dessine(x, 0);
      finir();
      avance(3);
      ville = v;
      void vues.then((l) => finirEnPaix(v, l));
      if (visible) avantPret = 2;
      else fil.postMessage("pret");
      relancer();
    } catch {
      fil.postMessage("perdu");
    }
  } else if ("w" in data) {
    taille = data;
    ville?.taille(data.w, data.h, data.dpr);
  } else if ("nom" in data) {
    carte = data;
    aPartager = true;
    ville?.carte(data.nom, data.style);
    actif = performance.now();
  } else if ("tourne" in data) ville?.tourne(data.tourne);
  else if ("touche" in data) ville?.touche(...data.touche, performance.now() / 1000);
  else if ("nuit" in data) ville?.nuit(data.nuit);
  else {
    cible = data.cible;
    visible = data.visible;
    if (data.saut) x = cible;
    relancer();
  }
};
