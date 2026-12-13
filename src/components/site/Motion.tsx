"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { usePathname } from "@/i18n/navigation";

const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Compte de 0 jusqu'au nombre écrit dans l'élément (« 2 500 DA » reste mis en forme). */
function countUp(el: HTMLElement) {
  const text = el.textContent ?? "";
  const m = text.match(/\d[\d\s  ]*/);
  if (!m) return;
  const raw = m[0].trimEnd();
  const value = Number(raw.replace(/\D/g, ""));
  const sep = raw.match(/\D/)?.[0] ?? "";
  if (!value) return;
  const format = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  const start = performance.now();
  const step = (now: number) => {
    const k = Math.min(1, (now - start) / 900);
    el.textContent = text.replace(raw, format(Math.round(value * (1 - Math.pow(1 - k, 3)))));
    if (k < 1) requestAnimationFrame(step);
    else el.textContent = text;
  };
  requestAnimationFrame(step);
}

/**
 * Micro-animations de tout le site, avec un seul écouteur de chaque sorte :
 * boutons aimantés (souris), halo qui suit le curseur ou le doigt sur les cartes, compteurs,
 * pastille de filtre qui glisse et cartes du catalogue qui se réordonnent. Tout est en
 * transitions ou WAAPI (interrompable) et coupé en « moins de mouvement ».
 */
export function Motion() {
  const path = usePathname();
  const query = useSearchParams().toString();
  const before = useRef(new Map<string, DOMRect>());

  // Boutons aimantés + halo
  useEffect(() => {
    if (calm()) return;
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    let magnet: HTMLElement | null = null;
    const release = () => {
      magnet?.style.removeProperty("translate");
      magnet = null;
    };
    const light = (e: PointerEvent) => {
      const card = (e.target as Element).closest?.<HTMLElement>(".frame, .occ-card, .spot");
      if (!card) return null;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--sx", `${e.clientX - r.left}px`);
      card.style.setProperty("--sy", `${e.clientY - r.top}px`);
      return card;
    };
    const move = (e: PointerEvent) => {
      light(e);
      if (!fine) return;
      const btn = (e.target as Element).closest?.<HTMLElement>(".btn") ?? null;
      if (btn !== magnet) release();
      magnet = btn;
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width - 0.5) * 12;
      const y = ((e.clientY - r.top) / r.height - 0.5) * 8;
      btn.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    };
    // Au doigt : le halo s'allume sous le doigt, puis s'éteint.
    const down = (e: PointerEvent) => {
      const card = light(e);
      if (!card || e.pointerType === "mouse") return;
      card.classList.add("lit");
      window.setTimeout(() => card.classList.remove("lit"), 700);
    };
    // Clic sur un filtre : on retient la place des cartes et des pastilles avant le changement.
    const click = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.("[data-pills] a")) return;
      before.current.clear();
      for (const el of document.querySelectorAll<HTMLElement>("[data-flip]")) {
        before.current.set(el.dataset.flip!, el.getBoundingClientRect());
      }
    };
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerdown", down, { passive: true });
    document.addEventListener("click", click, true);
    document.documentElement.addEventListener("pointerleave", release);
    return () => {
      release();
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("click", click, true);
      document.documentElement.removeEventListener("pointerleave", release);
    };
  }, []);

  // Après un changement de filtre : la pastille glisse, les cartes rejoignent leur place.
  useLayoutEffect(() => {
    const old = before.current;
    if (!old.size || calm()) return;
    for (const el of document.querySelectorAll<HTMLElement>("[data-flip]")) {
      const from = old.get(el.dataset.flip!);
      const to = el.getBoundingClientRect();
      const pill = el.dataset.flip!.startsWith("pill-");
      if (from) {
        const dx = from.left - to.left;
        const dy = from.top - to.top;
        const sx = pill ? from.width / to.width : 1;
        if (dx || dy || sx !== 1) {
          el.animate(
            [
              { transform: `translate(${dx}px, ${dy}px) scaleX(${sx})`, transformOrigin: "0 0" },
              { transform: "none", transformOrigin: "0 0" },
            ],
            { duration: 320, easing: EASE },
          );
        }
      } else {
        el.animate(
          [
            { opacity: 0, transform: "scale(0.94)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 260, easing: EASE },
        );
      }
    }
    old.clear();
  }, [path, query]);

  // Compteurs
  useEffect(() => {
    if (calm()) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          io.unobserve(e.target);
          countUp(e.target as HTMLElement);
        }
      },
      { threshold: 0.6 },
    );
    for (const el of document.querySelectorAll("[data-count]")) io.observe(el);
    return () => io.disconnect();
  }, [path, query]);

  return null;
}
