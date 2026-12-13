"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { use3d } from "../../invitation/openers/use3d";

const noopSubscribe = () => () => {};
/** Souris + grand écran seulement : sur téléphone et tablette, un WebGL continu fait chuter le
 * défilement et le rendu est flou (résolution réduite) ; on garde le téléphone plat, net, animé
 * par le compositeur (CSS 3D). */
const isDesktop = () => matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)").matches;

const PhoneShowcase3D = dynamic(() => import("./PhoneShowcase3D"), { ssr: false });

type Chapter = { title: string; text: string };

/**
 * « Défile, le téléphone tourne » : section épinglée (position: sticky, pas de pin GSAP) où un
 * iPhone 3D réaliste (Sculta + WebGL) suit le défilement et le texte change à chaque étape.
 * Sans WebGL, en rendu logiciel, en « moins de mouvement » ou sous 40 i/s : un téléphone plat
 * et les quatre textes en liste, lisibles sans animation.
 */
export function PhoneShowcase({
  chapters,
  screens,
  label,
  rtl,
}: {
  chapters: Chapter[];
  screens: string[];
  label: string;
  rtl: boolean;
}) {
  const gl = use3d();
  const wrap = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [chapter, setChapter] = useState(0);
  const [inView, setInView] = useState(false);
  // Three.js ne se charge que lorsque la section approche (un écran avant sur ordinateur, à
  // l'écran seulement sur téléphone) : l'accueil reste léger et sans WebGL à l'ouverture.
  const [near, setNear] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const desktop = useSyncExternalStore(noopSubscribe, isDesktop, () => false);
  const mode3d = gl.active && desktop;

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), {
      rootMargin: "20% 0px",
    });
    io.observe(el);
    const nearIo = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), {
      rootMargin: innerWidth < 768 ? "0px" : "120% 0px",
    });
    nearIo.observe(el);
    const update = () => {
      const r = el.getBoundingClientRect();
      const span = r.height - innerHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      progress.current = p;
      el.style.setProperty("--p", p.toFixed(3));
      const c = p < 0.3 ? 0 : p < 0.62 ? 1 : p < 0.86 ? 2 : 3;
      setChapter((prev) => (prev === c ? prev : c));
      setNarrow(innerWidth < 768);
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => {
      io.disconnect();
      nearIo.disconnect();
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, []);

  return (
    <section
      ref={wrap}
      aria-label={label}
      data-hue="265"
      className={`show3d ${mode3d ? "show3d-live" : ""}`}
    >
      <div className="show3d-stick">
        <div className="show3d-beam" aria-hidden="true" />
        {mode3d && near && (
          <div className="show3d-canvas" aria-hidden="true">
            <PhoneShowcase3D
              progress={progress}
              screens={screens}
              rtl={rtl}
              narrow={narrow}
              active={inView}
              onReady={gl.onReady}
              onLost={gl.onLost}
            />
          </div>
        )}
        {!(mode3d && gl.shown) && (
          <div className="show3d-flat" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé */}
            <img src={screens[0]} alt="" width={360} height={780} loading="lazy" />
          </div>
        )}
        <div className="show3d-copy">
          {chapters.map((c, i) => (
            <div key={c.title} className="show3d-chapter" data-on={i === chapter ? "1" : undefined}>
              <h2>{c.title}</h2>
              <p>{c.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
