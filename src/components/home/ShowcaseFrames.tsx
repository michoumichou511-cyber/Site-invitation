"use client";

import { useEffect, useRef } from "react";

/**
 * Repli sans WebGL de « Défile, le téléphone tourne » : la même animation 3D, pré-calculée en
 * images WebP (public/showcase/, rendues avec la vraie scène WebGL) et rejouée au défilement
 * sur un canvas 2D. Aucune 3D à calculer : fluide sur n'importe quel navigateur ou téléphone.
 * Les images se chargent par petits lots quand la section approche.
 */
export function ShowcaseFrames({
  progress,
  count,
  prefix,
  dir = "/showcase",
  active,
  near,
}: {
  progress: React.RefObject<number>;
  count: number;
  /** « d » (ordinateur, 16:9) ou « m » (téléphone, portrait). */
  prefix: "d" | "m";
  /** Dossier public des images (par défaut /showcase). */
  dir?: string;
  active: boolean;
  near: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const imgs = useRef<(HTMLImageElement | null)[]>([]);
  const started = useRef(false);

  useEffect(() => {
    if (!near || started.current) return;
    started.current = true;
    imgs.current = Array.from({ length: count }, () => null);
    // Ordre de chargement : une image sur quatre d'abord (aperçu complet), puis les autres.
    const order = [
      ...Array.from({ length: count }, (_, i) => i).filter((i) => i % 4 === 0),
      ...Array.from({ length: count }, (_, i) => i).filter((i) => i % 4 !== 0),
    ];
    let k = 0;
    let dead = false;
    const next = () => {
      if (dead || k >= order.length) return;
      const i = order[k++];
      const im = new Image();
      im.decoding = "async";
      im.onload = () => {
        imgs.current[i] = im;
        next();
      };
      im.onerror = next;
      im.src = `${dir}/${prefix}-${String(i).padStart(2, "0")}.webp`;
    };
    for (let c = 0; c < 4; c++) next();
    return () => {
      dead = true;
    };
  }, [near, count, prefix, dir]);

  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let shown = -1;
    const smooth = { v: 0 };
    let last = performance.now();
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      smooth.v += (progress.current - smooth.v) * (1 - Math.exp(-dt * 9));
      const target = Math.round(Math.min(1, Math.max(0, smooth.v)) * (count - 1));
      // Image la plus proche déjà chargée.
      let idx = target;
      for (let d = 0; d < count; d++) {
        if (imgs.current[target - d]) {
          idx = target - d;
          break;
        }
        if (imgs.current[target + d]) {
          idx = target + d;
          break;
        }
      }
      const im = imgs.current[idx];
      const cv = canvas.current;
      if (!im || !cv || idx === shown) return;
      shown = idx;
      if (cv.width !== im.naturalWidth) {
        cv.width = im.naturalWidth;
        cv.height = im.naturalHeight;
      }
      const g = cv.getContext("2d");
      g?.clearRect(0, 0, cv.width, cv.height); // images transparentes : pas de traînée
      g?.drawImage(im, 0, 0);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [active, count, progress]);

  return <canvas ref={canvas} className="show3d-frames" aria-hidden="true" />;
}
