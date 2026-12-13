"use client";

/* eslint-disable react-hooks/immutability, react-hooks/set-state-in-effect -- code impératif
   canvas / three.js : les objets mutés (canvas, texture, caméra) ne sont pas de l'état React. */

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Motifs } from "@/components/home/Motifs";
import { FloatingShapes } from "@/components/site/Aurora";
import { onFirstInteraction } from "@/lib/idle";
import { KarakouScreen } from "./KarakouScreen";
import { drawScreen, SCREEN_H, SCREEN_W } from "./screens";
import type { PhoneState } from "./PhoneScene";

const PhoneScene = dynamic(() => import("./PhoneScene"), { ssr: false });

export type HeroCopy = {
  lang: "fr" | "ar";
  eyebrow: string;
  /** Début du titre, puis le mot qui change (« votre mariage », « vos fiançailles »…). */
  titlePre: string;
  words: string[];
  /** Vidéo de la démo jouée sur l'écran du téléphone 3D, une par modèle du tour. */
  videos: string[];
  lead: string;
  cta: string;
  ctaHref: string;
  how: string;
  howHref: string;
  phoneLabel: string;
  slides: string[];
  chips: { k: string; v: string; icon: "check" | "pin" | "music" | "clock" }[];
  dayTemplate: string;
};

const DAY = 86_400_000;

/** Accessoire 3D en avant (0 enveloppe, 1 itinéraire, 2 RSVP) → pastille qui s'allume. */
const STEP_ICON = ["clock", "pin", "check"] as const;

const ICONS = {
  check: <path d="M20 6 9 17l-5-5" />,
  pin: (
    <>
      <path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  music: (
    <>
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2.5 2.5M9 2h6" />
    </>
  ),
};

const isDesktop = () => matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)").matches;

/**
 * Téléphone 3D sur tout appareil qui peut le faire tourner à 60 i/s : résolution adaptative et
 * repli automatique en version plate sous 35 i/s (voir PhoneScene). Sur téléphone, pas de vidéo
 * en texture (décodage + copie) : l'écran dessiné suffit, et la rotation suit le défilement.
 */
function canRun3D() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (nav.connection?.saveData) return false;
  if ((nav.deviceMemory ?? 4) < 4 || (nav.hardwareConcurrency ?? 4) < 4) return false;
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Mot qui change dans le titre. Tous les mots sont empilés dans la même case (pas de
 * saut de mise en page) ; le lecteur d'écran ne lit que le premier.
 */
function WordRotator({ words }: { words: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (words.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % words.length), 2600);
    return () => window.clearInterval(id);
  }, [words.length]);
  return (
    <>
      <span className="sr-only">{words[0]}</span>
      <span aria-hidden="true" className="grid text-brass-ink italic">
        {words.map((w, k) => (
          <span
            key={w}
            className={`grad-text transition-[opacity,translate] ease-out [grid-area:1/1] motion-reduce:transition-none ${
              k === i
                ? "translate-y-0 opacity-100 delay-300 duration-500"
                : "-translate-y-2 opacity-0 duration-300"
            }`}
          >
            {w}
          </span>
        ))}
      </span>
    </>
  );
}

/** Rang dans la cascade d'apparition (classes .rise / .chip-in de globals.css). */
const order = (i: number) => ({ "--i": i }) as CSSProperties;

/** Le téléphone est de profil (on ne voit pas l'écran) à ces avancées du tour : c'est là
 * que le modèle change, sans saut visible. ry = -0.42 + p·2π → |ry| = π/2 puis 3π/2. */
const SWAP_1 = (Math.PI / 2 + 0.42) / (Math.PI * 2);
const SWAP_2 = ((3 * Math.PI) / 2 + 0.42) / (Math.PI * 2);

const POSITIONS = [
  "top-[8%] start-0",
  "top-[34%] end-0",
  "bottom-[24%] start-[2%]",
  "bottom-[6%] end-[4%]",
];

/**
 * Héro : le téléphone fait un tour complet au scroll et change de modèle quand il est
 * de profil (mariage → anniversaire → naissance). Sens inversé en arabe.
 * Le texte s'affiche d'abord ; la 3D se charge ensuite, si l'appareil le permet.
 */
export function HeroStage({ copy }: { copy: HeroCopy }) {
  const stage = useRef<HTMLElement>(null);
  const fallbackHost = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const state = useRef<PhoneState>({ ry: -0.42, rx: 0.08, y: 0 });
  const [screen, setScreen] = useState<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<"static" | "canvas" | "3d">("static");
  const [ready3D, setReady3D] = useState(false);
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [slide, setSlide] = useState(0);
  const [step, setStep] = useState(-1);
  const [inView, setInView] = useState(true);
  const [version, setVersion] = useState(0);
  const [eventDate] = useState(() => {
    const d = new Date(Date.now() + 60 * DAY);
    d.setHours(19, 0, 0, 0);
    return d;
  });
  const [countdown, setCountdown] = useState("");

  // Écran dessiné sur canvas, puis choix 3D / canvas plat.
  useEffect(() => {
    const c = document.createElement("canvas");
    c.width = SCREEN_W;
    c.height = SCREEN_H;
    setScreen(c);
    // La 3D attend le premier geste (défilement, toucher, clavier) : la page reste
    // légère au chargement. Sans geste, l'aperçu statique suffit.
    return onFirstInteraction(() => {
      // Appareil modeste (téléphone peu puissant, économie de données) : l'aperçu statique.
      if (!isDesktop() && !canRun3D()) return;
      setMode(canRun3D() ? "3d" : "canvas");
    });
  }, []);

  useEffect(() => {
    if (!screen) return;
    const g = screen.getContext("2d");
    if (!g) return;
    const paint = () => {
      drawScreen(g, slide, { lang: copy.lang, date: eventDate });
      setVersion((v) => v + 1);
    };
    paint();
    document.fonts?.ready.then(paint).catch(() => {});
  }, [screen, slide, copy.lang, eventDate]);

  // Écran du téléphone 3D : la vraie vidéo de la démo (chargée seulement en mode 3D).
  useEffect(() => {
    if (mode !== "3d" || !isDesktop()) return;
    const v = document.createElement("video");
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = "auto";
    const onReady = () => setVideoReady(true);
    v.addEventListener("playing", onReady);
    setVideo(v);
    return () => {
      v.removeEventListener("playing", onReady);
      v.pause();
      v.removeAttribute("src");
      v.load();
    };
  }, [mode]);

  // Le modèle change quand le téléphone est de profil : on change de vidéo au même moment.
  useEffect(() => {
    const src = copy.videos[slide];
    if (!video || !src) return;
    if (!video.src.endsWith(src)) {
      video.src = src;
      video.currentTime = 0;
    }
    video.play().catch(() => {});
  }, [video, slide, copy.videos]);

  // Héro hors écran : vidéo en pause et rendu 3D arrêté.
  useEffect(() => {
    const el = stage.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => {
      setInView(e.isIntersecting);
      if (!video) return;
      if (e.isIntersecting) video.play().catch(() => {});
      else video.pause();
    });
    io.observe(el);
    return () => io.disconnect();
  }, [video]);

  // Version plate (téléphone modeste, reduced-motion, pas de WebGL).
  useEffect(() => {
    if (mode !== "canvas" || !screen || !fallbackHost.current) return;
    screen.className = "h-full w-auto rounded-[34px] border-[10px] border-[#2B140A] shadow-float";
    screen.setAttribute("aria-hidden", "true");
    fallbackHost.current.replaceChildren(screen);
  }, [mode, screen]);

  useEffect(() => {
    const tick = () => {
      const ms = eventDate.getTime() - Date.now();
      setCountdown(
        copy.dayTemplate
          .replace("{days}", String(Math.floor(ms / DAY)))
          .replace("{hours}", String(Math.floor((ms % DAY) / 3_600_000))),
      );
    };
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, [eventDate, copy.dayTemplate]);

  // Téléphone / tablette : pas d'épinglage, le téléphone pivote doucement pendant que le héro
  // traverse l'écran (un seul écouteur passif, aucune bibliothèque).
  useEffect(() => {
    const el = stage.current;
    if (mode !== "3d" || !el || isDesktop()) return;
    const dir = copy.lang === "ar" ? -1 : 1;
    const update = () => {
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
      state.current.ry = dir * (-0.42 + (p - 0.3) * 1.6);
      state.current.rx = 0.08 + Math.sin(p * Math.PI) * 0.1;
      state.current.y = 0;
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, [mode, copy.lang]);

  // Chorégraphie au scroll (GSAP ScrollTrigger, chargé à la demande).
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)").matches) return;
    let kill: (() => void) | undefined;
    let cancelled = false;
    // Chargé au premier geste : le téléphone ne bouge qu'au défilement de toute façon.
    const cancelStart = onFirstInteraction(async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled || !stage.current) return;
      gsap.registerPlugin(ScrollTrigger);
      const dir = copy.lang === "ar" ? -1 : 1;
      const ctx = gsap.context(() => {
        ScrollTrigger.create({
          trigger: stage.current,
          start: "top top",
          end: "bottom bottom",
          scrub: 1.2,
          onUpdate: (self) => {
            const p = self.progress;
            state.current.ry = dir * (-0.42 + p * Math.PI * 2);
            state.current.rx = 0.08 + Math.sin(p * Math.PI) * 0.12;
            state.current.y = Math.sin(p * Math.PI * 2) * 0.08;
            setSlide(p < SWAP_1 ? 0 : p < SWAP_2 ? 1 : 2);
          },
        });
        gsap.utils.toArray<HTMLElement>(chipsRef.current?.children ?? []).forEach((chip, i) => {
          gsap.to(chip, {
            y: (i % 2 ? -1 : 1) * 60,
            x: dir * (i < 2 ? 1 : -1) * 14,
            ease: "none",
            scrollTrigger: {
              trigger: stage.current,
              start: "top top",
              end: "bottom bottom",
              scrub: 1,
            },
          });
        });
      }, stage);
      kill = () => ctx.revert();
      ScrollTrigger.refresh();
    });
    return () => {
      cancelled = true;
      cancelStart();
      kill?.();
    };
  }, [copy.lang]);

  return (
    <section ref={stage} data-hue="212" className="relative motion-reduce:h-auto lg:h-[300vh]">
      {/* Collé sous l'en-tête (h-16 + bordure = 65 px) : le téléphone tient en entier dans
          l'écran dès le chargement, pas seulement une fois la page défilée. */}
      <div className="relative mx-auto grid max-w-site gap-6 px-4 pt-5 pb-10 md:grid-cols-2 md:items-center md:gap-6 md:pt-0 lg:sticky lg:top-[65px] lg:h-[calc(100svh-65px)] lg:grid-rows-1 lg:pb-4 lg:motion-reduce:relative">
        <Motifs className="opacity-60" />
        <FloatingShapes />
        <div className="z-10 flex flex-col gap-3 md:gap-5">
          <span className="rise eyebrow eyebrow-plain" style={order(0)}>
            {copy.eyebrow}
          </span>
          <h1
            style={order(1)}
            className="rise text-[clamp(34px,9.6vw,46px)] [text-wrap:balance] text-cedar md:text-[clamp(44px,5.6vw,72px)]"
          >
            {copy.titlePre} <WordRotator words={copy.words} />
          </h1>
          <p className="rise max-w-[44ch] text-ink-soft md:text-lg" style={order(2)}>
            {copy.lead}
          </p>
          <div className="rise flex flex-wrap gap-3" style={order(3)}>
            <a href={copy.ctaHref} className="btn btn-primary sheen px-7">
              {copy.cta}
            </a>
            <a href={copy.howHref} className="btn btn-ghost hidden px-7 md:inline-flex">
              {copy.how}
            </a>
          </div>
          <div className="mt-1 hidden gap-2 lg:flex" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={`h-1 max-w-14 flex-1 rounded-sm transition-colors ${i <= slide ? "bg-coral" : "bg-wall"}`}
              />
            ))}
          </div>
          <p className="min-h-[1.6em] text-sm text-ink-soft" aria-live="polite">
            {copy.slides[slide]}
          </p>
        </div>

        <div
          className="rise relative h-[min(440px,62svh)] min-h-[300px] w-full md:h-[min(78svh,720px)]"
          style={order(2)}
          role="img"
          aria-label={copy.phoneLabel}
        >
          <div className="absolute inset-x-[12%] top-[5%] bottom-0 rounded-t-full border border-b-0 border-[var(--hairline)] bg-gradient-to-b from-paper-deep via-paper-deep/50 to-transparent shadow-[inset_0_0_0_7px_var(--bg),inset_0_0_0_8px_var(--hairline)]" />
          {mode === "3d" && screen ? (
            <div className="absolute inset-0">
              <PhoneScene
                screen={screen}
                video={videoReady ? video : null}
                state={state}
                version={version}
                active={inView}
                onReady={() => setReady3D(true)}
                onLost={() => setMode("canvas")}
                onStep={setStep}
              />
            </div>
          ) : (
            <div
              ref={fallbackHost}
              className="bob absolute inset-0 grid place-items-center py-[6%]"
            >
              <KarakouScreen className="h-full w-auto rounded-[34px] border-[10px] border-[#2B140A] bg-[#2B140A] shadow-float" />
            </div>
          )}
          {/* L'aperçu statique reste affiché tant que la 3D n'a pas fait son premier rendu :
              pas d'écran vide pendant le chargement de three.js. */}
          {mode === "3d" && !ready3D && (
            <div className="bob pointer-events-none absolute inset-0 grid place-items-center py-[6%]">
              <KarakouScreen className="h-full w-auto rounded-[34px] border-[10px] border-[#2B140A] bg-[#2B140A] shadow-float" />
            </div>
          )}
          <div ref={chipsRef} aria-hidden="true">
            {copy.chips.map((chip, i) => (
              <div
                key={chip.k}
                style={order(i)}
                data-on={mode === "3d" && chip.icon === STEP_ICON[step] ? "1" : undefined}
                className={`chip-in ${mode === "3d" ? "" : "chip-auto"} glass-chip absolute z-10 flex items-center gap-2.5 rounded-card px-3 py-2 text-xs leading-tight md:px-3.5 md:py-2.5 md:text-sm ${POSITIONS[i]} ${i > 1 ? "max-sm:hidden" : ""}`}
              >
                <span className="chip-ico grid size-7 flex-none place-items-center rounded-[10px] bg-sea-light/40 text-sea md:size-8">
                  <svg
                    viewBox="0 0 24 24"
                    className="size-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    {ICONS[chip.icon]}
                  </svg>
                </span>
                <span>
                  <b className="block text-[11px] tracking-[0.1em] text-cedar uppercase rtl:tracking-normal">
                    {chip.k}
                  </b>
                  <span suppressHydrationWarning>
                    {chip.icon === "clock" ? countdown || chip.v : chip.v}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
