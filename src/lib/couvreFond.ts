/**
 * Coupe le fond animé (aurore) tant qu'une scène plein écran le recouvre : il restait dessiné derrière,
 * invisible, et divisait par deux la fluidité de la 3D. Renvoie la fonction de nettoyage.
 */
export function couvreFond(scene: HTMLElement): () => void {
  const html = document.documentElement;
  const voir = () => {
    const r = scene.getBoundingClientRect();
    html.toggleAttribute("data-couvert", r.top <= 0 && r.bottom >= innerHeight);
  };
  voir();
  addEventListener("scroll", voir, { passive: true });
  addEventListener("resize", voir);
  return () => {
    removeEventListener("scroll", voir);
    removeEventListener("resize", voir);
    html.removeAttribute("data-couvert");
  };
}
