"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const GemScene = dynamic(() => import("./GemScene"), { ssr: false });

const subscribeNothing = () => () => {};

function canRun3d() {
  const desktop = matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)").matches;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lowEnd =
    (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true ||
    (navigator.hardwareConcurrency ?? 8) < 4;
  return desktop && !calm && !lowEnd;
}

/**
 * Bande 3D de l'accueil : étoile dorée, anneaux et perles qui tournent avec la souris et le
 * défilement. Règle du projet : jamais de WebGL sur téléphone/tablette ni avec « réduire les
 * animations » — on affiche alors une étoile SVG fixe. Le rendu ne tourne que bande visible.
 */
export function GemBand({ title, lead }: { title: string; lead: string }) {
  const box = useRef<HTMLElement>(null);
  const pointer = useRef<[number, number]>([0, 0]);
  const scroll = useRef(0);
  const capable = useSyncExternalStore(subscribeNothing, canRun3d, () => false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el || !capable) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), {
      rootMargin: "200px",
    });
    io.observe(el);
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer.current = [
        ((e.clientX - r.left) / r.width) * 2 - 1,
        ((e.clientY - r.top) / r.height) * 2 - 1,
      ];
    };
    const onScroll = () => {
      const r = el.getBoundingClientRect();
      scroll.current = Math.max(
        -1,
        Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight),
      );
    };
    el.addEventListener("pointermove", onMove);
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      io.disconnect();
      el.removeEventListener("pointermove", onMove);
      removeEventListener("scroll", onScroll);
    };
  }, [capable]);

  return (
    <section ref={box} className="gem" aria-labelledby="gem-title">
      <div className="gem-stage" aria-hidden="true">
        {capable ? (
          <GemScene pointer={pointer} scroll={scroll} active={visible} />
        ) : (
          <svg viewBox="-60 -60 120 120" className="gem-fallback">
            <polygon
              points="0,-50 14,-14 50,0 14,14 0,50 -14,14 -50,0 -14,-14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
            />
            <polygon
              points="-35,-35 35,-35 35,35 -35,35"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              transform="rotate(22.5)"
            />
            <circle r="5" fill="currentColor" />
          </svg>
        )}
      </div>
      <div className="gem-text">
        <h2 id="gem-title" className="h-section">
          {title}
        </h2>
        <p>{lead}</p>
      </div>
    </section>
  );
}
