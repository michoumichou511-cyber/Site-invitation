"use client";

import { useEffect } from "react";
import { usePathname } from "@/i18n/navigation";
import { AURORA_HUES } from "./Aurora";

/** Teinte disponible la plus proche (écart circulaire sur 360°). */
const nearest = (h: number) =>
  AURORA_HUES.reduce((best, c) =>
    Math.min(Math.abs(c - h), 360 - Math.abs(c - h)) <
    Math.min(Math.abs(best - h), 360 - Math.abs(best - h))
      ? c
      : best,
  );

/**
 * Couleur du fond animé : chaque section qui porte data-hue donne sa teinte quand elle passe
 * au milieu de l'écran, et le fond glisse vers elle (fondu d'opacité entre calques, voir Aurora).
 * Sur un appareil modeste ou en économie de données, on garde un fond plus simple (data-lite).
 */
export function AuroraHue() {
  const pathname = usePathname();
  useEffect(() => {
    const root = document.documentElement;
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    const lite =
      nav.connection?.saveData || (nav.deviceMemory ?? 4) < 4 || (nav.hardwareConcurrency ?? 4) < 4;
    if (lite) root.dataset.lite = "1";

    const sections = [...document.querySelectorAll<HTMLElement>("[data-hue]")];
    let io: IntersectionObserver | undefined;
    if (
      sections.length &&
      "IntersectionObserver" in window &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            const hue = (e.target as HTMLElement).dataset.hue;
            if (e.isIntersecting && hue) root.dataset.hue = String(nearest(Number(hue)));
          }
        },
        { rootMargin: "-45% 0px -45% 0px" },
      );
      sections.forEach((el) => io!.observe(el));
    }
    return () => {
      io?.disconnect();
      delete root.dataset.hue;
      delete root.dataset.lite;
    };
  }, [pathname]);
  return null;
}
