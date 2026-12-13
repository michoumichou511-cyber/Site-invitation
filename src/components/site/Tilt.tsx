"use client";

import { useEffect } from "react";

/**
 * Inclinaison 3D vers le pointeur pour tout élément `[data-tilt]` (un seul écouteur pour la
 * page, souris seulement, rien en « moins de mouvement »). Le reflet suit `--mx` / `--my`.
 */
export function Tilt() {
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let el: HTMLElement | null = null;
    let raf = 0;
    const reset = () => {
      el?.style.removeProperty("--rx");
      el?.style.removeProperty("--ry");
      el = null;
    };
    const move = (e: PointerEvent) => {
      const next = (e.target as Element).closest?.<HTMLElement>("[data-tilt]") ?? null;
      if (next !== el) reset();
      el = next;
      if (!el) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--rx", `${((0.5 - y) * 10).toFixed(2)}deg`);
        el.style.setProperty("--ry", `${((x - 0.5) * 12).toFixed(2)}deg`);
        el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
        el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
      });
    };
    document.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", reset);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", reset);
    };
  }, []);
  return null;
}
