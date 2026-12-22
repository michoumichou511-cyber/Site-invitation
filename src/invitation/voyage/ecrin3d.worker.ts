import { creerEcrin, type Ecrin, type Vue } from "./ecrin3d";

/**
 * L'écrin est construit et dessiné dans ce fil séparé : la préparation des matières (plus d'une
 * seconde sur un petit appareil) ne bloque jamais le défilement de la page.
 */
export type VersFil =
  { canvas: OffscreenCanvas; w: number; h: number } | { w: number; h: number; vue: Vue };
export type DuFil = "pret" | "perdu";

const fil = self as unknown as {
  onmessage: ((e: MessageEvent<VersFil>) => void) | null;
  postMessage(m: DuFil): void;
  requestAnimationFrame(f: (t: number) => void): number;
};

let ecrin: Ecrin | null = null;
let recu: { w: number; h: number; vue: Vue } | null = null;
let raf = 0;
let taille = "";
// Définition propre à l'écrin : elle baisse si l'appareil ne tient pas 60 images par seconde.
let q = 1;
const mesure = { n: 0, somme: 0, avant: 0 };

const dessiner = (t: number) => {
  raf = 0;
  if (!ecrin || !recu) return;
  const dt = t - mesure.avant;
  mesure.avant = t;
  if (dt < 150) {
    mesure.n++;
    mesure.somme += dt;
    if (mesure.n >= 20) {
      if (mesure.somme / mesure.n > 18.5 && q > 0.55) q -= 0.12;
      mesure.n = mesure.somme = 0;
    }
  }
  const w = Math.round(recu.w * q),
    h = Math.round(recu.h * q);
  if (taille !== `${w}x${h}`) {
    taille = `${w}x${h}`;
    ecrin.size(w, h, 1);
  }
  ecrin.draw(...recu.vue);
  recu = null;
};

fil.onmessage = async ({ data }) => {
  if ("canvas" in data) {
    data.canvas.addEventListener("webglcontextlost", () => {
      ecrin = null;
      fil.postMessage("perdu");
    });
    try {
      const e = await creerEcrin(data.canvas);
      // Dessiné une fois d'avance (fermé, ouvert, départ) : aucun arrêt quand il apparaît.
      taille = `${data.w}x${data.h}`;
      e.size(data.w, data.h, 1);
      for (const k of [0, 0.5, 1]) e.draw(k, 0.24 - 0.42 * k, 0.12 - 0.35 * k, 0, 1);
      ecrin = e;
      fil.postMessage("pret");
    } catch {
      fil.postMessage("perdu");
    }
    return;
  }
  recu = data; // seule la dernière vue demandée compte
  if (!raf) raf = fil.requestAnimationFrame(dessiner);
};
