"use client";

import { useEffect, useRef } from "react";

/**
 * Vidéo de la démo dans une carte du catalogue : chargée et jouée seulement quand la carte
 * est bien visible, en pause dès qu'elle sort. Rien en mode économie de données ou
 * « moins de mouvement » : l'image d'aperçu reste.
 */
export function CardVideo({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video || !("IntersectionObserver" in window)) return;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (nav.connection?.saveData || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (!video.src) video.src = src;
          video.play().catch(() => {});
        } else video.pause();
      },
      // Sur téléphone, une carte doit être presque entière à l'écran pour lancer sa vidéo.
      { threshold: matchMedia("(max-width: 767px)").matches ? 0.85 : 0.6 },
    );
    io.observe(video);
    return () => io.disconnect();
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
      className="absolute inset-0 size-full object-cover object-top"
    />
  );
}
