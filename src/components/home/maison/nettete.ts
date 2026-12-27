/** Netteté adaptée : on part de l'écran réel, on baisse par pas si la machine ne suit pas. */
export function nettete(change: () => void, perdu: () => void) {
  let max = Math.min(2, window.devicePixelRatio || 1);
  let dpr = max;
  const d: number[] = [];
  let avant = 0;
  let lent = 0;
  let bon = 0;
  let monte = false;
  return {
    dpr: () => dpr,
    mesure(ms: number) {
      const dt = ms - avant;
      avant = ms;
      if (dt > 400) return;
      d.push(dt);
      if (d.length < 40) return;
      // la médiane : une seule image en retard (chambre qui arrive) ne rend pas tout flou
      const m = d.sort((a, b) => a - b)[20];
      d.length = 0;
      if (m <= 20) {
        lent = 0;
        // tout va bien depuis un moment : on regagne en netteté
        if (dpr < max && ++bon >= 4) {
          bon = 0;
          monte = true;
          dpr = Math.min(max, dpr + 0.25);
          change();
        }
        return;
      }
      bon = 0;
      if (dpr > 0.8) {
        dpr = Math.max(0.8, dpr - 0.25);
        // ce cran est trop haut pour cette machine : on n'y revient plus
        if (monte) max = dpr;
        monte = false;
        change();
      } else if (m > 50 && ++lent >= 3) perdu();
    },
  };
}
