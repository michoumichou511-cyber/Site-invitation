"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { onFirstInteraction } from "@/lib/idle";

export type StoryProps = {
  title: string;
  steps: { title: string; text: string }[];
  chips: { k: string; v: string }[];
  /** Aperçus d'invitations (WebP) : trois pour l'éventail, le deuxième est celui qu'on « choisit ». */
  cards: string[];
  video: string;
  cta: { label: string; href: string };
  /** Version simple (liste), gardée pour « moins de mouvement », petits appareils et sans JavaScript. */
  children: ReactNode;
};

/** Teinte du fond animé à chaque chapitre (azur, violet, or, rose). */
const HUES = [190, 285, 40, 330];

const CHIP_POS = [
  "top-[10%] start-[2%]",
  "top-[30%] end-[0%] md:end-[9%]",
  "top-[60%] start-[0%]",
  "top-[80%] end-[3%]",
];

const GUESTS = ["#f9dc8a", "#f4a3b4", "#8fd5ff", "#a9b6ff", "#7ee0b5"];

/**
 * Histoire au défilement : une scène reste fixe pendant que tu défiles, quatre chapitres
 * numérotés se suivent (choisir, personnaliser, payer, partager) et le téléphone au centre se
 * transforme. Tout est du code (GSAP ScrollTrigger) : aucune vidéo à télécharger.
 * Sans JavaScript, en « moins de mouvement » ou sur appareil modeste : la liste simple reste.
 */
export function ScrollStory({ title, steps, chips, cards, video, cta, children }: StoryProps) {
  const root = useRef<HTMLElement>(null);
  const fallback = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      nav.connection?.saveData ||
      (nav.deviceMemory ?? 4) < 4 ||
      (nav.hardwareConcurrency ?? 4) < 4
    )
      return;

    let cancelled = false;
    let started = false;
    let teardown: (() => void) | undefined;

    const start = async () => {
      if (started) return;
      started = true;
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      // Passe en mode scène (CSS), la liste simple devient inerte pour les lecteurs d'écran.
      el.dataset.live = "1";
      if (fallback.current) fallback.current.inert = true;
      const root = document.documentElement;
      const dir = document.documentElement.dir === "rtl" ? -1 : 1;
      const q = <T extends Element>(s: string) => [...el.querySelectorAll<T>(s)];

      const ctx = gsap.context(() => {
        const sc = q<HTMLElement>("[data-sc]");
        const chipEls = q<HTMLElement>("[data-chip]");
        const chs = q<HTMLElement>("[data-ch]");
        const idx = q<HTMLElement>("[data-idx]");
        const seal = el.querySelector<HTMLElement>("[data-seal]");
        const receipt = el.querySelector<HTMLElement>("[data-receipt]");
        const clip = el.querySelector<HTMLVideoElement>("[data-video]");
        const wa = el.querySelector<HTMLElement>("[data-wa]");
        const guests = q<HTMLElement>("[data-guest]");
        const track = el.querySelector<HTMLElement>("[data-track]");
        if (!track || sc.length < 3) return;
        const cw = sc[1].offsetWidth || 180;

        gsap.set(sc, { xPercent: -50, yPercent: -50, opacity: 0, scale: 0.8, y: 50 });
        gsap.set(chipEls, { opacity: 0, scale: 0.6, y: 20 });
        gsap.set(chs.slice(1), { autoAlpha: 0, y: 30 });
        gsap.set([seal, receipt, wa, ...guests], { opacity: 0 });
        gsap.set(seal, { scale: 0, rotate: -90 });
        gsap.set(receipt, { x: 220 * dir, rotate: 12 * dir });
        gsap.set(wa, { scale: 0, y: 40 });
        gsap.set(guests, { scale: 0 });

        const tl = gsap.timeline({ defaults: { ease: "power2.inOut" } });

        // 01 · les trois modèles s'ouvrent en éventail, celui du milieu est choisi
        tl.to(sc, { opacity: 1, scale: 1, y: 0, duration: 0.3, stagger: 0.04 }, 0)
          .to(sc[0], { x: -cw * 0.6 * dir, rotate: -12 * dir, duration: 0.35 }, 0.18)
          .to(sc[2], { x: cw * 0.6 * dir, rotate: 12 * dir, duration: 0.35 }, 0.18)
          .to(
            [sc[0], sc[2]],
            {
              opacity: 0,
              scale: 0.8,
              x: (i: number) => (i ? 1 : -1) * cw * 1.5 * dir,
              duration: 0.3,
            },
            0.62,
          )
          .to(sc[1], { scale: 1.12, duration: 0.3 }, 0.62);

        // 02 · les détails se posent autour : noms, lieu, musique, jour J
        tl.to(chipEls, { opacity: 1, scale: 1, y: 0, duration: 0.22, stagger: 0.07 }, 1.06);

        // 03 · reçu vérifié, le sceau se pose
        tl.to(chipEls, { opacity: 0, scale: 0.8, duration: 0.2 }, 1.9)
          .to(receipt, { opacity: 1, x: 0, rotate: -6 * dir, duration: 0.35 }, 2.02)
          .to(seal, { opacity: 1, scale: 1, rotate: 0, duration: 0.3, ease: "back.out(2.2)" }, 2.4);

        // 04 · l'invitation s'anime et part sur WhatsApp
        tl.to(
          [receipt, seal],
          { opacity: 0, x: (i: number) => (i ? 0 : -220 * dir), scale: 0.7, duration: 0.25 },
          2.92,
        )
          .to(clip, { opacity: 1, duration: 0.3 }, 3.02)
          .to(wa, { opacity: 1, scale: 1, y: 0, duration: 0.3, ease: "back.out(2.2)" }, 3.2)
          .to(
            guests,
            {
              opacity: 1,
              scale: 1,
              x: (i: number) => dir * (80 + (i % 2) * 40) * (i % 2 ? 1 : -1),
              y: (i: number) => -70 + i * 38,
              duration: 0.3,
              stagger: 0.06,
            },
            3.4,
          );

        // textes des chapitres : chacun entre au début de son quart et sort avant le suivant
        chs.forEach((c, i) => {
          if (i > 0) tl.to(c, { autoAlpha: 1, y: 0, duration: 0.16 }, i + 0.04);
          if (i < chs.length - 1) tl.to(c, { autoAlpha: 0, y: -30, duration: 0.14 }, i + 0.84);
        });
        tl.to({}, { duration: 0.01 }, 4); // durée totale = 4 chapitres

        let current = -1;
        ScrollTrigger.create({
          // Épinglage natif en CSS (position: sticky) : GSAP ne fait que lire la progression,
          // sans passer par position: fixed (qui provoquait un saut de page mesuré en CLS).
          trigger: track,
          start: "top 65px",
          end: "bottom bottom",
          scrub: 0.35,
          invalidateOnRefresh: true,
          animation: tl,
          onUpdate: (self) => {
            const i = Math.min(3, Math.floor(self.progress * 4));
            if (i !== current) {
              current = i;
              idx.forEach((d, k) => d.toggleAttribute("data-active", k === i));
              root.dataset.hue = String(HUES[i]);
            }
            if (clip) {
              if (self.progress > 0.77) {
                if (!clip.src) clip.src = video;
                clip.play().catch(() => {});
              } else clip.pause();
            }
          },
          onLeave: () => clip?.pause(),
        });
      }, el);

      ScrollTrigger.refresh();
      teardown = () => {
        ctx.revert();
        delete el.dataset.live;
        if (fallback.current) fallback.current.inert = false;
        delete root.dataset.hue;
      };
    };

    // On passe en mode scène quand la section est encore à ~2 écrans en dessous : le changement
    // de hauteur se fait hors de vue, donc sans saut de page. Le premier geste sert de secours
    // (page rechargée en bas, lien direct vers #comment).
    const near = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          near.disconnect();
          void start();
        }
      },
      { rootMargin: "250% 0px 250% 0px" },
    );
    near.observe(el);
    const cancelStart = onFirstInteraction(() => void start());
    return () => {
      cancelled = true;
      near.disconnect();
      cancelStart();
      teardown?.();
    };
    // `video` ne change pas pendant la vie de la page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section ref={root} id="comment" data-hue="190" className="story scroll-mt-20">
      <div ref={fallback} className="story-fallback">
        {children}
      </div>

      <div data-track className="story-track">
        <div data-pin className="story-pin">
          <h2 className="eyebrow story-title">{title}</h2>

          <div className="story-stage" aria-hidden="true">
            {cards.slice(0, 3).map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element -- aperçus WebP déjà compressés
              <img
                key={src + i}
                data-sc
                src={src}
                alt=""
                width={360}
                height={780}
                loading="lazy"
                decoding="async"
                className="story-card"
              />
            ))}

            <video
              data-video
              poster={cards[1]}
              muted
              loop
              playsInline
              preload="none"
              className="story-card story-clip"
              style={{ left: "50%", top: "50%", transform: "translate(-50%,-50%) scale(1.12)" }}
            />

            {chips.slice(0, 4).map((c, i) => (
              <div
                key={c.k}
                data-chip
                className={`story-chip ${CHIP_POS[i]} ${i > 1 ? "story-chip-x" : ""}`}
              >
                <b>{c.k}</b>
                <span>{c.v}</span>
              </div>
            ))}

            <div data-receipt className="story-receipt">
              <i />
              <i />
              <i />
              <i className="short" />
            </div>
            <div data-seal className="story-seal">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
            </div>

            <div data-wa className="story-wa">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.6-.1 1.2z" />
              </svg>
            </div>
            {GUESTS.map((c) => (
              <span
                key={c}
                data-guest
                className="story-guest"
                style={
                  { background: `radial-gradient(circle at 35% 30%, #fff, ${c})` } as CSSProperties
                }
              />
            ))}
          </div>

          <div className="story-text">
            {steps.slice(0, 4).map((s, i) => (
              <div key={s.title} data-ch className="story-ch">
                <span className="story-num" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="story-h">{s.title}</h3>
                <p className="story-p">{s.text}</p>
                {i === 3 && (
                  <a href={cta.href} className="btn btn-primary sheen mt-5 px-7 max-md:hidden">
                    {cta.label}
                  </a>
                )}
              </div>
            ))}
          </div>

          <ol className="story-index" aria-hidden="true">
            {steps.slice(0, 4).map((s, i) => (
              <li key={s.title} data-idx {...(i === 0 ? { "data-active": "" } : {})}>
                {String(i + 1).padStart(2, "0")}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
