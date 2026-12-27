import type { DeCasbah } from "../casbah/messages";

/** Du fil vers la page ; montre : la 3D est prête (ou non) à l'endroit où se trouve le visiteur. */
export type DeAlger = DeCasbah | { montre: boolean };

/**
 * Images fixes du voyage, prises par la caméra de la ville elle-même : elles suivent le défilement tant que la 3D
 * n'est pas prête, et la remplacent sur les appareils qui ne peuvent pas l'afficher. Une seule série pour tous les
 * écrans : la caméra montre la partie centrale de ce cadre, exactement comme « object-fit: cover ».
 */
export const ARRETS = [
  0, 0.08, 0.15, 0.27, 0.36, 0.45, 0.54, 0.62, 0.69, 0.76, 0.8, 0.82, 0.86,
].map((t) => ({
  t,
  // la première est la vue du départ, que la 3D charge aussi : un seul téléchargement
  src: t
    ? `/alger/arret-${String(Math.round(t * 100)).padStart(2, "0")}.webp`
    : "/alger/vue-00.webp",
}));
/** L'enveloppe ouverte dans la cour : la seule qui dépende de la langue et du sens de l'écran. */
export const FIN = 0.985;
/** Image unique de la version calme : la ville allumée. */
export const SOIR = "/alger/arret-69.webp";

const ss = (a: number, b: number, x: number) => {
  const q = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return q * q * (3 - 2 * q);
};

/**
 * Rythme du voyage : [part du défilement, moment du trajet]. La baie passe un peu plus vite ; au-dessus des tables du
 * dîner, on ralentit avant d'entrer dans la maison.
 */
const RYTHME = [
  [0, 0],
  [0.24, 0.33],
  [0.53, 0.7],
  [0.6, 0.772],
  [0.7, 0.803],
  [0.8, 0.832],
  [0.87, 0.89],
  [1, 1],
];
/** Pentes de Fritsch-Carlson : la courbe est lisse et n'avance que dans un sens. */
const PENTES = RYTHME.map((_, i) => {
  const d = (k: number) => (RYTHME[k + 1][1] - RYTHME[k][1]) / (RYTHME[k + 1][0] - RYTHME[k][0]);
  if (i === 0) return d(0);
  if (i === RYTHME.length - 1) return d(i - 1);
  return (2 * d(i - 1) * d(i)) / (d(i - 1) + d(i));
});
/** Moment du trajet pour cette part du défilement. */
export const rythme = (s: number) => {
  const i = Math.max(
    0,
    RYTHME.findLastIndex((r, k) => r[0] <= s && k < RYTHME.length - 1),
  );
  const [[a, u], [b, v]] = [RYTHME[i], RYTHME[i + 1]];
  const q = Math.min(1, Math.max(0, (s - a) / (b - a)));
  const [q2, q3] = [q * q, q * q * q];
  return (
    u * (2 * q3 - 3 * q2 + 1) +
    v * (3 * q2 - 2 * q3) +
    (b - a) * (PENTES[i] * (q3 - 2 * q2 + q) + PENTES[i + 1] * (q3 - q2))
  );
};

/** Charge les images dans l'ordre du trajet et montre celle de la position demandée, en fondu avec la suivante. */
export function arrets(boite: HTMLElement, langue: "fr" | "ar") {
  const L = [...boite.querySelectorAll<HTMLImageElement>("img[data-t]")].map((n) => ({
    n,
    t: Number(n.dataset.t),
    la: n.dataset.t === "0",
    vu: "",
  }));
  const enveloppe = boite.querySelector<HTMLElement>(".al-enveloppe")!;
  let x = 0;
  let fini = false;
  const montre = () => {
    const la = L.filter((a) => a.la);
    const i = Math.max(
      0,
      la.findLastIndex((a) => a.t <= x),
    );
    const [a, b] = [la[i], la[i + 1]];
    const f = b ? ss(0.36, 0.64, (x - a.t) / (b.t - a.t)) : 0;
    for (const q of L) {
      const v = q === a ? "1" : q === b && f > 0 ? f.toFixed(3) : "0";
      if (v === q.vu) continue;
      q.vu = v;
      q.n.style.opacity = v;
      q.n.style.visibility = v === "0" ? "hidden" : "visible";
    }
    // le même départ que l'enveloppe en 3D (scene.ts) : elle sort par le côté
    const vol = ss(0.035, 0.13, x);
    enveloppe.style.setProperty("--vol", vol.toFixed(4));
    enveloppe.style.visibility = vol > 0.98 ? "hidden" : "visible";
  };
  const charger = async () => {
    for (const q of L) {
      if (q.la) continue;
      if (fini) return;
      const sens = innerWidth > innerHeight ? "l" : "p";
      q.n.src = q.n.dataset.src ?? `/alger/fin-${langue}-${sens}.webp`;
      await q.n.decode().then(
        () => (q.la = true),
        () => {},
      );
      montre();
    }
  };
  return {
    charger: () => void charger(),
    va(v: number) {
      x = v;
      montre();
    },
    arrete: () => void (fini = true),
  };
}
