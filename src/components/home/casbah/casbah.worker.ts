import type { DeCasbah, StyleCarte, VersCasbah } from "./messages";
import type { Pieces } from "./habillage";
import type { Plan } from "./outils";
import { PRISES } from "./photos";
import { creerCasbah, type Casbah, type Fichiers } from "./scene";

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
let paire = false;
let aPartager = true;

/** Avancement réel, pour la porte d'accueil : 13 fichiers, la construction, puis trois photos. */
const ETAPES = 18;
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

async function fichiers(telephone: boolean, paysage: boolean): Promise<Fichiers> {
  const t = telephone ? "-s" : "";
  const [plan, pieces, lanternes, l1, l2, cour, ...matieres] = await Promise.all([
    charge("/casbah/ville.json").then((r) => r.json() as Promise<Plan>),
    charge("/casbah/pieces.json").then((r) => r.json() as Promise<Pieces>),
    charge("/casbah/lanternes.json").then((r) => r.json() as Promise<number[]>),
    image(`/casbah/l1${t}.webp`),
    image(`/casbah/l2${t}.webp`),
    image(`/casbah/cour-${paysage ? "l" : "p"}.webp`, { imageOrientation: "flipY" }),
    ...[0, 1, 2, 3, 4, 5].map((i) => image(`/casbah/m${i}.webp`)),
  ]);
  avance(6);
  return { plan, pieces, lanternes, l1, l2, cour, matieres };
}

/** Vraies photos de la ville, dans l'ordre du vol. Une photo absente : la ville dessinée reste. */
async function photographier(v: Casbah, paysage: boolean) {
  const memoire = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const options: ImageBitmapOptions = { imageOrientation: "flipY" };
  if (!paysage && memoire <= 4)
    Object.assign(options, { resizeWidth: 1080, resizeQuality: "high" });
  const vues = PRISES.map((t) =>
    image(`/casbah/vue-${paysage ? "l" : "p"}-${Math.round(t * 100)}.webp`, options).catch(
      () => null,
    ),
  );
  const pose = async (i: number) => {
    const im = await vues[i];
    if (im) v.photo(PRISES[i], im);
  };
  for (const i of [0, 1, 2]) {
    await pose(i);
    avance();
  }
  // Les suivantes arrivent pendant que le visiteur lit et écrit son prénom.
  void (async () => {
    for (let i = 3; i < PRISES.length; i++) {
      await pose(i);
      await new Promise((ok) => setTimeout(ok, 60));
    }
  })();
}

const boucle = (t: number) => {
  raf = 0;
  if (!ville || !visible) return;
  raf = fil.requestAnimationFrame(boucle);
  const dt = avant ? t - avant : 16;
  if (cible !== x) actif = t;
  // À l'arrêt : image très fine, et une image sur deux suffit pour la respiration lente.
  const calme = t - actif > 350;
  if (calme) {
    paire = !paire;
    if (paire) return;
  }
  ville.repos(calme);
  ville.mesure(dt);
  avant = t;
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
    const { canvas, telephone, paysage, textes } = data;
    canvas.addEventListener("webglcontextlost", () => {
      ville = null;
      fil.postMessage("perdu");
    });
    carte = { nom: data.nom, style: data.style };
    try {
      const [F] = await Promise.all([
        fichiers(telephone, paysage),
        police("Marcellus", "marcellus"),
        police("Pinyon Script", "pinyon"),
        police("Aref Ruqaa", "aref", { weight: "400 700" }),
      ]);
      const v = creerCasbah(canvas, F, { telephone, paysage, textes });
      avance(3);
      if (taille) v.taille(taille.w, taille.h, taille.dpr);
      v.carte(carte.nom, carte.style);
      await v.prepare();
      avance(3);
      // Chaque décor est dessiné une fois d'avance : aucun arrêt au moment où il apparaît.
      for (const p of [0.5, 0.87, 0.95]) {
        v.dessine(p, 0);
        avance();
      }
      await photographier(v, paysage);
      x = cible;
      v.dessine(x, 0);
      ville = v;
      fil.postMessage("pret");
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
  } else {
    cible = data.cible;
    visible = data.visible;
    if (data.saut) x = cible;
    relancer();
  }
};
