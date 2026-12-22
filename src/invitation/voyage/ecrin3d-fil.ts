import type { Vue } from "./ecrin3d";
import type { DuFil, VersFil } from "./ecrin3d.worker";

export type EcrinDistant = {
  pret: boolean;
  /** opacité 0 → 1 ; ne dessine que si l'écrin se voit. */
  montrer(vu: number, w: number, h: number, vue: Vue): void;
  arreter(): void;
};

/** Pose le canevas de l'écrin juste après `apres` et lance son fil. Renvoie null si l'appareil ne suit pas : l'image 07.webp reste. */
export function lancerEcrin(apres: HTMLCanvasElement, quandPret: () => void): EcrinDistant | null {
  const memoire = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  if (
    memoire < 3 ||
    !("transferControlToOffscreen" in HTMLCanvasElement.prototype) ||
    typeof Worker === "undefined"
  )
    return null;
  const cv = document.createElement("canvas");
  cv.className = "vy-canvas vy-ecrin";
  cv.setAttribute("aria-hidden", "true");
  apres.parentNode?.insertBefore(cv, apres.nextSibling);
  const fil = new Worker(new URL("./ecrin3d.worker.ts", import.meta.url), { type: "module" });
  const envoyer = (m: VersFil, t: Transferable[] = []) => fil.postMessage(m, t);
  const ecrin: EcrinDistant = {
    pret: false,
    montrer(vu, w, h, vue) {
      cv.style.opacity = vu.toFixed(3);
      if (vu > 0.002) envoyer({ w, h, vue });
    },
    arreter() {
      ecrin.pret = false;
      fil.terminate();
      cv.remove();
    },
  };
  fil.onmessage = ({ data }: MessageEvent<DuFil>) => {
    if (data === "perdu") return ecrin.arreter();
    ecrin.pret = true;
    quandPret();
  };
  fil.onerror = () => ecrin.arreter();
  const hors = cv.transferControlToOffscreen();
  envoyer({ canvas: hors, w: apres.width, h: apres.height }, [hors]);
  return ecrin;
}
