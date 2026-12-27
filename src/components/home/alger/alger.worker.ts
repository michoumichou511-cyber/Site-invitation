import type { StyleCarte, VersCasbah } from "../casbah/messages";
import type { DeAlger } from "./arrets";
import { lireFete } from "./fete";
import { lire, lireReflet } from "./donnees";
import { imageLieu, type Maison, type Sens } from "../maison/donnees";
import { PORTE, type Images } from "./facade";
import { VUES } from "./monde";
import { creerAlger, type Alger } from "./scene";

/** La vraie ville est bâtie et dessinée dans ce fil séparé : la préparation ne bloque jamais la page. */
const fil = self as unknown as {
  onmessage: ((e: MessageEvent<VersCasbah>) => void) | null;
  postMessage(m: DeAlger, z?: Transferable[]): void;
  requestAnimationFrame(f: (t: number) => void): number;
  fonts: FontFaceSet;
};

let ville: Alger | null = null;
/** De quoi compléter la ville, une fois bâtie : photos, dîner, cour. */
let monde: Alger["monde"] | null = null;
let taille: { w: number; h: number; dpr: number } | null = null;
let carte: { nom: string; style: StyleCarte } = { nom: "", style: "alger" };
let cible = 0;
let x = 0;
let visible = true;
let raf = 0;
let avant = 0;
let actif = 0;
let aPartager = true;
/** La 3D est-elle à l'écran ? Sinon la page montre ses images fixes. */
let montree = false;
let premiere = true;
/** Toutes les vues sont-elles posées ? */
let complete = false;
let images = 0;
let finir = () => {};

const ETAPES = 15;
let faites = 0;
const avance = (n: number) => fil.postMessage({ part: Math.min(1, (faites += n) / ETAPES) });
const charge = async (url: string) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url);
  return r;
};
const image = async (url: string, options?: ImageBitmapOptions) =>
  createImageBitmap(await (await charge(url)).blob(), options);
const police = async (nom: string, fichier: string, descripteurs?: FontFaceDescriptors) =>
  fil.fonts.add(await new FontFace(nom, `url(/casbah/${fichier}.woff2)`, descripteurs).load());

/** Une vue absente ou refusée : la ville dessinée reste, sans rien casser. */
const vue = (nom: string, telephone: boolean) => {
  const options: ImageBitmapOptions = { imageOrientation: "flipY", premultiplyAlpha: "none" };
  const memoire = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if (telephone && memoire <= 4)
    Object.assign(options, { resizeWidth: 1100, resizeQuality: "high" });
  return image(`/alger/${nom}.webp`, options).catch(() => null);
};

/** La cour où finit le voyage : celle de la maison des fêtes, au format de l'écran. */
let maison: Promise<Maison> | undefined;
let sensCour: Sens | null = null;
/** Images de la porte ; s'il en manque une, l'ouverture se fait dans le mur dessiné. */
let porte: Promise<Images | null> | undefined;
const poserCour = async () => {
  if (!monde || !taille) return;
  const s: Sens = taille.w > taille.h ? "l" : "p";
  if (s === sensCour) return;
  sensCour = s;
  maison ??= charge("/maison/maison.json").then((r) => r.json() as Promise<Maison>);
  porte ??= Promise.all(
    PORTE.map((n) =>
      image(`/alger/${n}.webp`, { imageOrientation: "flipY", premultiplyAlpha: "none" }),
    ),
  )
    .then((L) => Object.fromEntries(PORTE.map((n, i) => [n, L[i]])) as Images)
    .catch(() => null);
  const [m, p, im] = await Promise.all([
    maison,
    porte,
    image(imageLieu("cour", s), { imageOrientation: "flipY", premultiplyAlpha: "none" }),
  ]);
  if (s === sensCour) await monde?.cour(m, s, im, p);
};

/** Vues posées (ou introuvables) et maison prête : là où il en manque, la page garde ses images fixes. */
const posees = new Set<number>();
let maisonPrete = false;
const couvert = (t: number) => {
  if (t > 0.72 && !maisonPrete) return false;
  const i = VUES.findLastIndex((q) => q.t <= t);
  const entre = [VUES[i], t > VUES[i].t + 0.004 ? VUES[i + 1] : undefined];
  return entre.every((q) => !q || posees.has(q.t));
};
/** Prête aussi autour de cette position ? */
const prete = (t: number, marge: number) =>
  [-marge, 0, marge].every((e) => couvert(Math.min(1, Math.max(0, t + e))));
/** Attend que le visiteur ne défile plus (au plus « ms ») : ce travail-là peut bien patienter. */
const calme = async (ms: number) => {
  const fin = performance.now() + ms;
  while (performance.now() < fin && performance.now() - actif < 500)
    await new Promise((ok) => setTimeout(ok, 80));
};

const boucle = (t: number) => {
  raf = 0;
  if (!ville || !visible) return;
  raf = fil.requestAnimationFrame(boucle);
  const dt = avant ? t - avant : 16;
  if (cible !== x) actif = t;
  avant = t;
  // pour revenir à l'écran, la 3D doit être prête un peu avant et un peu après : pas de va-et-vient avec les images fixes
  const la = couvert(cible) && couvert(x) && (montree || prete(cible, 0.07));
  if (montree && !la) {
    montree = false;
    fil.postMessage({ montre: false });
  }
  if (!montree) {
    // la page défile sur ses images fixes : on se tient prêt au même endroit
    x = cible;
    if (!la) return void (images = 0);
    ville.dessine(x, t / 1000);
    // dessinée pour de vrai avant de se montrer
    finir();
    if (++images < 3) return;
    montree = true;
    if (premiere) fil.postMessage("pret");
    premiere = false;
    fil.postMessage({ x });
    fil.postMessage({ montre: true });
    return;
  }
  const calme = t - actif > 350;
  ville.repos(calme);
  // à l'arrêt, les à-coups du chargement ne disent rien de l'appareil : ils ne font pas baisser la définition
  if (complete || !calme) ville.mesure(dt);
  x += (cible - x) * (1 - Math.exp(-dt / 110));
  if (Math.abs(cible - x) < 0.00005) x = cible;
  ville.dessine(x, t / 1000);
  fil.postMessage({ x });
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
    const { canvas, telephone, textes } = data;
    canvas.addEventListener("webglcontextlost", () => {
      ville = null;
      fil.postMessage("perdu");
    });
    carte = { nom: data.nom, style: data.style };
    try {
      const donnees = lire(charge);
      const sol = image("/alger/sol.webp", {
        premultiplyAlpha: "none",
        colorSpaceConversion: "none",
      });
      const ciel = image("/alger/ciel.webp", { colorSpaceConversion: "none" });
      const reflet = lireReflet(charge);
      const polices = Promise.all([
        police("Marcellus", "marcellus"),
        police("Pinyon Script", "pinyon"),
        police("Aref Ruqaa", "aref", { weight: "400 700" }),
      ]);
      // la première vue est aussi l'image d'attente de la page : le passage à la 3D ne se voit pas
      const depart = vue(VUES[0].nom, telephone);
      const v = await creerAlger(
        canvas,
        { donnees, sol, ciel, reflet, polices },
        { telephone, textes },
        avance,
      );
      const m = (monde = v.monde);
      if (taille) v.taille(taille.w, taille.h, taille.dpr);
      v.carte(carte.nom, carte.style);
      v.repos(true);
      const gl = canvas.getContext("webgl2");
      const pixel = new Uint8Array(4);
      finir = () => gl?.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      ville = v;
      let faite = false;
      /** La maison et son dîner : avant les vues de l'arrivée, qui les montrent. Sans dîner, la placette reste vide. */
      const maisonnee = async () => {
        if (faite) return;
        faite = true;
        await poserCour();
        const diner = await lireFete(charge).catch(() => null);
        if (diner && ville === v) await m.fete(diner);
        maisonPrete = true;
      };
      // d'abord les vues les plus proches de l'endroit où se trouve le visiteur (page rechargée au milieu, défilement rapide)
      const reste = [...VUES];
      while (reste.length) {
        // devant lui plutôt que derrière
        const loin = (i: number) => Math.max(reste[i].t - cible, 1.6 * (cible - reste[i].t));
        const i = reste.reduce((m, _, j) => (loin(j) < loin(m) ? j : m), 0);
        const [q] = reste.splice(i, 1);
        const lue = q === VUES[0] ? depart : vue(q.nom, telephone);
        if (q.t > 0.7) await maisonnee();
        const im = await lue;
        if (prete(cible, 0.2)) await calme(2500);
        if (ville !== v) return;
        if (im) await m.photo(q, im);
        posees.add(q.t);
        if (reste.length === VUES.length - 1) {
          avance(3);
          relancer();
        }
        if (reste.length === VUES.length - 2) await m.vivre(telephone);
        // le début du vol est couvert de photos : les fenêtres peintes dessous peuvent venir maintenant
        if (reste.length === VUES.length - 5) {
          await calme(2500);
          await m.detailler();
        }
        await new Promise((ok) => setTimeout(ok, 60));
      }
      complete = true;
      // en dernier : ne sert qu'au bouton jour/nuit
      for (const q of VUES) {
        const nuit = q.nuit && (await vue(q.nuit, telephone));
        if (ville !== v) return;
        if (nuit) m.photoNuit(q, nuit);
      }
    } catch (e) {
      console.warn("alger", e);
      fil.postMessage("perdu");
    }
  } else if ("w" in data) {
    taille = data;
    ville?.taille(data.w, data.h, data.dpr);
    poserCour().catch(() => {});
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
