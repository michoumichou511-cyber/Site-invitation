"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { preload } from "react-dom";
import { auCalme } from "@/lib/idle";
import { use3d } from "../../invitation/openers/use3d";
import { ShowcaseFrames } from "./ShowcaseFrames";

/** Nombre d'images des séquences pré-calculées (public/showcase/d-XX.webp et m-XX.webp). */
const FRAMES_D = 72;
const FRAMES_M = 60;
/** Fin de chaque étape (part du défilement) : héro, cadeau, détails, fête, WhatsApp. */
const STEPS = [0.13, 0.34, 0.58, 0.8];

const PhoneShowcase3D = dynamic(() => import("./PhoneShowcase3D"), { ssr: false });

type Chapter = { title: string; text: string };
type Chip = { k: string; v: string; icon: "check" | "pin" | "music" | "clock" };
export type ShowcaseHero = {
  eyebrow: string;
  pre: string;
  words: string[];
  lead: string;
  cta: string;
  ctaHref: string;
  how: string;
  howHref: string;
};

const ICONS = {
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  pin: (
    <>
      <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0113 0c0 5-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.4" />
    </>
  ),
  music: (
    <>
      <path d="M9 18V6l10-2v12" />
      <circle cx="7" cy="18" r="2.4" />
      <circle cx="17" cy="16" r="2.4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="13" r="7.5" />
      <path d="M12 9v4l2.5 2M9.5 3h5" />
    </>
  ),
};

/** Où chaque pastille de verre apparaît (index = étape : 0 héro … 4 WhatsApp) et sa place. */
const CHIP_PLAN: { icon: Chip["icon"]; on: number[]; style: React.CSSProperties }[] = [
  { icon: "check", on: [0], style: { top: "20%", insetInlineEnd: "5%" } },
  { icon: "pin", on: [0], style: { top: "62%", insetInlineEnd: "3%" } },
  { icon: "music", on: [0], style: { top: "28%", insetInlineStart: "44%" } },
  { icon: "clock", on: [0], style: { top: "74%", insetInlineStart: "41%" } },
];

const subscribeNarrow = (cb: () => void) => {
  addEventListener("resize", cb);
  return () => removeEventListener("resize", cb);
};

/**
 * Ouverture de la page d'accueil : section épinglée (position: sticky, pas de pin GSAP) où un
 * iPhone réaliste (Sculta + WebGL) tourne au défilement pendant que le texte, les boutons et les
 * pastilles de verre changent d'étape : héro, cadeau, détails, fête, WhatsApp.
 * Téléphone (< 768 px), navigateur sans WebGL, rendu logiciel ou 3D trop lente : la même
 * animation en séquence d'images pré-calculées (ShowcaseFrames), fluide partout.
 * « Moins de mouvement » : plus d'épinglage, tout se lit en liste.
 */
export function PhoneShowcase({
  hero,
  chapters,
  chips,
  screens,
  label,
  rtl,
}: {
  hero: ShowcaseHero;
  chapters: Chapter[];
  chips: Chip[];
  screens: string[];
  label: string;
  rtl: boolean;
}) {
  const gl = use3d();
  // Le modèle et le premier écran sont demandés dès le HTML, avant la 3D : le téléphone arrive
  // plus tôt en 4G.
  preload("/models/iphone.glb", { as: "fetch", crossOrigin: "anonymous" });
  if (screens[0]) preload(screens[0], { as: "fetch", crossOrigin: "anonymous" });
  const narrow = useSyncExternalStore(
    subscribeNarrow,
    () => innerWidth < 768,
    () => false,
  );
  const wrap = useRef<HTMLElement>(null);
  const puces = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  /** Chute de la carte du visiteur, de la cour jusque dans l'écran : 0 → 1. */
  const chute = useRef(0);
  const [step, setStep] = useState(0);
  const [word, setWord] = useState(0);
  const [inView, setInView] = useState(false);
  // Three.js ne se charge que lorsque la section est à l'écran (c'est la première de la page).
  const [near, setNear] = useState(false);
  // Même 3D en direct sur téléphone et sur ordinateur ; les images pré-calculées ne servent
  // que sans WebGL ou si l'appareil ne suit vraiment pas.
  const mode3d = gl.active;

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), {
      rootMargin: "20% 0px",
    });
    io.observe(el);
    const nearIo = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), {
      // Quatre écrans d'avance : le modèle se prépare avant d'être visible, sans à-coup.
      rootMargin: "400% 0px",
    });
    nearIo.observe(el);
    // Dès que la ville est prête, le visiteur écrit son prénom : le moment calme pour préparer le téléphone
    // (jamais pendant qu'il défile : la ville s'arrêtait 0,3 à 0,7 s).
    let annuler = () => {};
    const tot = () => {
      // le temps que la porte d'accueil s'ouvre
      const id = setTimeout(() => (annuler = auCalme(() => setNear(true))), 1800);
      annuler = () => clearTimeout(id);
    };
    addEventListener("casbah-prete", tot, { once: true });
    const update = () => {
      const r = el.getBoundingClientRect();
      const top = 65; // hauteur de l'en-tête : la scène se fige juste dessous
      const span = r.height - (innerHeight - top);
      const p = span > 0 ? Math.min(1, Math.max(0, (top - r.top) / span)) : 0;
      progress.current = p;
      const debut = innerHeight * 0.55;
      const fin = top - span * 0.011;
      chute.current = Math.min(1, Math.max(0, (debut - r.top) / (debut - fin)));
      // Posée sur les seules pastilles qui s'en servent : sur toute la section, le navigateur
      // recalculait le style de chaque élément à chaque image.
      puces.current?.style.setProperty("--p", p.toFixed(4));
      const s = p < STEPS[0] ? 0 : p < STEPS[1] ? 1 : p < STEPS[2] ? 2 : p < STEPS[3] ? 3 : 4;
      setStep((prev) => (prev === s ? prev : s));
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => {
      io.disconnect();
      nearIo.disconnect();
      annuler();
      removeEventListener("casbah-prete", tot);
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, []);

  // Le mot du titre change toutes les 2,6 s tant que le héro est à l'écran.
  useEffect(() => {
    if (step !== 0 || hero.words.length < 2) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setWord((w) => (w + 1) % hero.words.length), 2600);
    return () => clearInterval(id);
  }, [step, hero.words.length]);

  const all = [{ title: "", text: "" }, ...chapters];
  return (
    <section
      ref={wrap}
      aria-label={label}
      data-hue="212"
      className={`show3d show3d-lent ${mode3d ? "show3d-live" : ""}`}
    >
      <div className="show3d-stick">
        <div className="show3d-beam" aria-hidden="true" />
        {mode3d && near && (
          <div className="show3d-canvas" aria-hidden="true">
            <PhoneShowcase3D
              progress={progress}
              chute={chute}
              screens={screens}
              rtl={rtl}
              narrow={narrow}
              active={inView}
              onReady={gl.onReady}
              onLost={gl.onLost}
            />
          </div>
        )}
        {!mode3d && (
          <ShowcaseFrames
            key={narrow ? "m" : "d"}
            progress={progress}
            count={narrow ? FRAMES_M : FRAMES_D}
            prefix={narrow ? "m" : "d"}
            active={inView}
            near={near}
          />
        )}
        <div ref={puces} className="show3d-chips" aria-hidden="true">
          {CHIP_PLAN.map((c, i) => {
            const chip = chips.find((x) => x.icon === c.icon);
            if (!chip) return null;
            return (
              <div
                key={c.icon}
                className="show3d-chip glass-chip"
                data-on={c.on.includes(step) ? "1" : undefined}
                style={{ ...c.style, "--par": `${(i % 2 ? -1 : 1) * 46}px` } as React.CSSProperties}
              >
                <span className="show3d-chip-ico">
                  <svg
                    viewBox="0 0 24 24"
                    className="size-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    {ICONS[c.icon]}
                  </svg>
                </span>
                <span>
                  <b>{chip.k}</b>
                  <span>{chip.v}</span>
                </span>
              </div>
            );
          })}
        </div>

        <div className="show3d-copy">
          <div className="show3d-chapter show3d-hero" data-on={step === 0 ? "1" : undefined}>
            <p className="eyebrow">{hero.eyebrow}</p>
            <h1>
              {hero.pre}{" "}
              <span className="show3d-word" key={word}>
                {hero.words[word]}
              </span>
            </h1>
            <p className="show3d-lead">{hero.lead}</p>
            <div className="show3d-cta">
              <a href={hero.ctaHref} className="btn btn-gold sheen px-8">
                {hero.cta}
              </a>
              <a href={hero.howHref} className="btn btn-ghost px-6">
                {hero.how}
              </a>
            </div>
          </div>
          {all.slice(1).map((c, i) => (
            <div
              key={c.title}
              className="show3d-chapter"
              data-on={step === i + 1 ? "1" : undefined}
              data-side={i % 2 ? "end" : undefined}
            >
              <h2>{c.title}</h2>
              <p>{c.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
