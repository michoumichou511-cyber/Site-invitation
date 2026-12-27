/** Lance `fn` quand le navigateur est libre (repli : petit délai). Renvoie la fonction d'annulation. */
export function onIdle(fn: () => void, timeout = 2500): () => void {
  const w = globalThis as typeof globalThis & {
    requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (w.requestIdleCallback && w.cancelIdleCallback) {
    const id = w.requestIdleCallback(fn, { timeout });
    return () => w.cancelIdleCallback!(id);
  }
  const id = setTimeout(fn, 300);
  return () => clearTimeout(id);
}

const GESTURES = ["scroll", "wheel", "touchstart", "pointerdown", "keydown"] as const;

/** Travaux de démarrage des animations : exécutés un par un, chacun dans son propre créneau
 * libre, pour ne jamais former une seule longue tâche (une image à 1 s sur téléphone). */
type Job = { fn: () => void; done: boolean };
const jobs: Job[] = [];
let pumping = false;
function pump() {
  if (pumping) return;
  pumping = true;
  const next = () => {
    const job = jobs.shift();
    if (!job) {
      pumping = false;
      return;
    }
    if (!job.done) {
      job.done = true;
      job.fn();
    }
    onIdle(next, 400);
  };
  onIdle(next, 400);
}

/**
 * Lance `fn` au premier geste du visiteur (défilement, toucher, clavier) — ou, à défaut, 3 s
 * après le chargement, une fois la page calme — puis quand le navigateur est libre, un travail
 * à la fois. Les animations de scroll ne pèsent rien au chargement et ne bloquent pas le
 * premier défilement.
 */
export function onFirstInteraction(fn: () => void): () => void {
  const job: Job = { fn, done: false };
  let queued = false;
  const cleanup = () => {
    GESTURES.forEach((e) => removeEventListener(e, start));
    clearTimeout(timer);
  };
  function start() {
    if (queued) return;
    queued = true;
    cleanup();
    jobs.push(job);
    pump();
  }
  GESTURES.forEach((e) => addEventListener(e, start, { passive: true, once: true }));
  const timer = setTimeout(start, 3000);
  return () => {
    cleanup();
    job.done = true;
  };
}

/** Préparations lourdes (scènes 3D plus bas dans la page) : une à la fois, visiteur immobile. */
const PAUSE = 1000;
const ENTRE = 2500;
const lourds: (() => void)[] = [];
let veille = 0;
let bouge = 0;
let dernier = -Infinity;
const defile = () => (bouge = performance.now());

/**
 * Lance `fn` quand le visiteur ne défile plus depuis une seconde, et jamais deux à la fois :
 * préparer une scène arrête la page un instant, ce qui se voit si la caméra avance au même moment.
 * Renvoie la fonction d'annulation.
 */
export function auCalme(fn: () => void): () => void {
  lourds.push(fn);
  if (!veille) {
    bouge = performance.now();
    addEventListener("scroll", defile, { passive: true });
    veille = window.setInterval(() => {
      const t = performance.now();
      if (lourds.length && (t - bouge < PAUSE || t - dernier < ENTRE)) return;
      const suivant = lourds.shift();
      if (suivant) {
        dernier = t;
        suivant();
        return;
      }
      clearInterval(veille);
      veille = 0;
      removeEventListener("scroll", defile);
    }, 200);
  }
  return () => {
    const i = lourds.indexOf(fn);
    if (i >= 0) lourds.splice(i, 1);
  };
}
