"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Met le mur en marche seulement quand il est à l'écran (économise la batterie).
 * Il accélère avec la vitesse du défilement, puis revient à son rythme tranquille.
 */
export function WallRunner({ children, className }: { children: ReactNode; className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-run", e.isIntersecting));
    io.observe(el);

    let cleanup: (() => void) | undefined;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      let last = scrollY;
      let speed = 0;
      let rate = 1;
      let raf = 0;
      const apply = (r: number) =>
        el.getAnimations({ subtree: true }).forEach((a) => {
          if ((a as CSSAnimation).animationName === "wall") a.playbackRate = r;
        });
      const step = () => {
        raf = 0;
        speed *= 0.92;
        rate += (1 + Math.min(speed, 50) * 0.1 - rate) * 0.18;
        const settled = speed < 0.5 && Math.abs(rate - 1) < 0.02;
        apply(settled ? 1 : rate);
        if (!settled) raf = requestAnimationFrame(step);
      };
      const onScroll = () => {
        const y = scrollY;
        // Seulement quand le mur est à l'écran : ailleurs, rien à accélérer.
        if (el.hasAttribute("data-run")) speed = Math.max(speed, Math.abs(y - last));
        last = y;
        if (!raf && speed > 0.5) raf = requestAnimationFrame(step);
      };
      addEventListener("scroll", onScroll, { passive: true });
      cleanup = () => {
        removeEventListener("scroll", onScroll);
        cancelAnimationFrame(raf);
      };
    }
    return () => {
      io.disconnect();
      cleanup?.();
    };
  }, []);
  return (
    <div ref={ref} className={className} data-run="">
      {children}
    </div>
  );
}

/** Carte du mur : sur ordinateur, la vraie démo se lance au survol (chargée à ce moment-là). */
export function WallVideo({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    const card = video?.closest("a");
    if (!video || !card) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const play = () => {
      if (!video.src) video.src = src;
      video.play().catch(() => {});
    };
    const stop = () => video.pause();
    // Téléphone : pas de survol, la démo se joue dès que la carte est bien visible.
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) {
      const io = new IntersectionObserver(([e]) => (e.isIntersecting ? play() : stop()), {
        threshold: 0.8,
      });
      io.observe(card);
      return () => io.disconnect();
    }
    card.addEventListener("pointerenter", play);
    card.addEventListener("pointerleave", stop);
    return () => {
      card.removeEventListener("pointerenter", play);
      card.removeEventListener("pointerleave", stop);
    };
  }, [src]);
  return (
    <video
      ref={ref}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
    />
  );
}
