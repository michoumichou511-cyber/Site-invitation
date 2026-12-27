import type { VersCasbah } from "./messages";

/**
 * Gestes sur la ville : glisser de côté la fait tourner (le défilement vertical reste celui de la page),
 * toucher un quartier l'allume. Les boutons et les champs gardent leur rôle.
 */
export function gestesVille(vue: HTMLElement, post: (m: VersCasbah) => void) {
  let depart: { x: number; y: number; id: number } | null = null;
  let avant = 0;
  let tire = false;
  const libere = () => {
    depart = null;
    tire = false;
    delete vue.dataset.tient;
  };
  const pose = (e: PointerEvent) => {
    if (depart || e.button > 0 || (e.target as Element).closest("a,button,input,label")) return;
    if (vue.dataset.etape === "fin") return;
    depart = { x: e.clientX, y: e.clientY, id: e.pointerId };
    avant = e.clientX;
  };
  const bouge = (e: PointerEvent) => {
    if (!depart || e.pointerId !== depart.id) return;
    const dx = e.clientX - depart.x;
    if (!tire) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - depart.y)) return;
      if (vue.dataset.ville !== "oui") return;
      tire = true;
      vue.dataset.tient = vue.dataset.essaye = "oui";
      vue.setPointerCapture(e.pointerId);
    }
    post({ tourne: (avant - e.clientX) * (2.6 / Math.max(360, vue.clientWidth)) });
    avant = e.clientX;
  };
  const leve = (e: PointerEvent) => {
    if (!depart || e.pointerId !== depart.id) return;
    const court = Math.hypot(e.clientX - depart.x, e.clientY - depart.y) < 8;
    if (!tire && court) {
      const r = vue.getBoundingClientRect();
      vue.dataset.essaye = "oui";
      post({
        touche: [
          ((e.clientX - r.left) / r.width) * 2 - 1,
          1 - ((e.clientY - r.top) / r.height) * 2,
        ],
      });
    }
    libere();
  };
  vue.addEventListener("pointerdown", pose);
  vue.addEventListener("pointermove", bouge);
  vue.addEventListener("pointerup", leve);
  vue.addEventListener("pointercancel", libere);
  return () => {
    vue.removeEventListener("pointerdown", pose);
    vue.removeEventListener("pointermove", bouge);
    vue.removeEventListener("pointerup", leve);
    vue.removeEventListener("pointercancel", libere);
  };
}
