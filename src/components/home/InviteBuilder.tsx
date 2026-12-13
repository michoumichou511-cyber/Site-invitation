"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Emblem } from "@/components/site/Emblem";
import { onFirstInteraction } from "@/lib/idle";
import { InviteFx } from "./InviteFx";

export type BuilderProps = {
  title: string;
  /** Invitation à toucher ou bouger la scène. */
  hint: string;
  steps: { title: string; text: string }[];
  /** Noms des couches montrées à l'écart : soie, enveloppe, carte, dentelle, sceau, fleurs. */
  labels: string[];
  card: { kicker: string; names: string; date: string; place: string };
  example: string;
  /** Version simple (liste), gardée pour « moins de mouvement », petits appareils et sans JavaScript. */
  children: ReactNode;
};

const ART = "/themes/lettre-arums";
/** Hauteur (px) de chaque couche quand l'invitation est « décortiquée ». */
const EXPLODE = { silk: 0, back: 44, card: 88, front: 132, flap: 176, seal: 232, flowers: 288 };
const GUESTS = ["#f9dc8a", "#f4a3b4", "#8fd5ff", "#a9b6ff", "#7ee0b5"];
/** Perles de dentelle le long du rabat (même tracé que l'ouverture « Lettre »). */
const LACE = Array.from({ length: 15 }, (_, i) => i / 14).flatMap((p) => [
  { x: p * 50, y: p * 42.76 },
  { x: 100 - p * 50, y: p * 42.76 },
]);
/** Petits symboles de fête qui flottent autour de l'invitation (tracés 24×24). */
const ICONS = [
  "M12 21s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.4-7 10-7 10Z",
  "M9 18V6l10-2v12M9 18a2.4 2.4 0 1 1-2.4-2.4M19 16a2.4 2.4 0 1 1-2.4-2.4",
  "M8 14a5 5 0 1 0 8 0 5 5 0 1 0-8 0M9 5h6l-1.5 3h-3Z",
  "M5 6h14v14H5ZM5 10h14M9 3v5M15 3v5",
  "M12 21s-6-5.6-6-10.5a6 6 0 0 1 12 0C18 15.400 12 21 12 21ZM12 8.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4",
  "M4 10h16v10H4ZM3 7h18v3H3ZM12 7v13M12 7c-5 0-5-5-2-4s2 4 2 4 0-3 2-4 3 4-2 4",
  "M15.500 3.500a8.500 8.500 0 1 0 5 13A7 7 0 0 1 15.500 3.500Z",
  "m12 3 2.600 6.400L21 12l-6.400 2.600L12 21l-2.600-6.400L3 12l6.400-2.600Z",
];
const PETALS = Array.from({ length: 28 }, (_, i) => i);

/**
 * « Regarde-la naître » : pendant que tu défiles, une invitation se décompose en couches,
 * s'assemble, se scelle, s'ouvre, s'écrit, puis part sur WhatsApp. Tout est du code
 * (GSAP ScrollTrigger sur transform et opacité) : aucune vidéo, rien d'épinglé en JavaScript.
 * Sans JavaScript, en « moins de mouvement » ou sur appareil modeste : la liste simple reste.
 */
export function InviteBuilder({
  title,
  hint,
  steps,
  labels,
  card,
  example,
  children,
}: BuilderProps) {
  const root = useRef<HTMLElement>(null);
  const fallback = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    // Anime aussi les téléphones (transformations et opacité seulement) ; liste simple
    // uniquement en « moins de mouvement » ou économie de données.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || nav.connection?.saveData) return;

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

      el.dataset.live = "1";
      if (fallback.current) fallback.current.inert = true;
      const dir = document.documentElement.dir === "rtl" ? -1 : 1;
      const q = <T extends Element>(s: string) => [...el.querySelectorAll<T>(s)];
      const one = (s: string) => el.querySelector<HTMLElement>(s);

      const ctx = gsap.context(() => {
        const track = one("[data-track]");
        const rot = one("[data-rot]");
        const L = {
          silk: one("[data-l=silk]"),
          back: one("[data-l=back]"),
          card: one("[data-l=card]"),
          front: one("[data-l=front]"),
          flap: one("[data-l=flap]"),
          seal: one("[data-l=seal]"),
          flowers: one("[data-l=flowers]"),
        };
        if (!track || !rot || Object.values(L).some((v) => !v)) return;
        const labelEls = q<HTMLElement>("[data-lab]");
        const words = q<HTMLElement>("[data-w]");
        const petals = q<HTMLElement>("[data-petal]");
        const chs = q<HTMLElement>("[data-ch]");
        const idx = q<HTMLElement>("[data-idx]");
        const wa = one("[data-wa]");
        const guests = q<HTMLElement>("[data-guest]");
        const example = one("[data-ex]");
        const scene = one("[data-scene]");

        // État de départ : l'invitation est décortiquée, vue en perspective.
        gsap.set(rot, {
          rotationX: 58,
          rotationZ: -38 * dir,
          scale: 0.74,
          transformPerspective: 1500,
        });
        (Object.keys(EXPLODE) as (keyof typeof EXPLODE)[]).forEach((k) =>
          gsap.set(L[k], { z: EXPLODE[k] }),
        );
        gsap.set(L.flap, { rotationX: 0 });
        gsap.set(L.card, { yPercent: 0 });
        gsap.set(L.seal, { scale: 1 });
        gsap.set(L.flowers, { opacity: 1 });
        gsap.set(words, { clipPath: dir > 0 ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)" });
        gsap.set(labelEls, { opacity: 0, y: 14 });
        gsap.set(petals, { opacity: 0, x: 0, y: 0, scale: 0.4 });
        gsap.set(chs.slice(1), { autoAlpha: 0, y: 30 });
        gsap.set(wa, { opacity: 0, scale: 0, y: 40 });
        gsap.set(guests, { opacity: 0, scale: 0 });
        gsap.set(example, { opacity: 0 });

        const orbit = one("[data-orbit]");
        const tl = gsap.timeline({ defaults: { ease: "power2.inOut" } });

        // les symboles tournent autour pendant toute l'histoire
        tl.fromTo(orbit, { rotation: 0 }, { rotation: 200 * dir, duration: 6, ease: "none" }, 0);

        // 01 · décortiquée : on tourne autour des couches, chacune est nommée
        tl.to(rot, { rotationZ: -22 * dir, duration: 1, ease: "none" }, 0).to(
          labelEls,
          { opacity: 1, y: 0, duration: 0.14, stagger: 0.1 },
          0.08,
        );

        // 02 · on l'assemble : les couches s'empilent du fond vers le sceau
        tl.to(labelEls, { opacity: 0, duration: 0.2 }, 1.02).to(
          rot,
          { rotationX: 0, rotationZ: 0, scale: 1, duration: 0.9 },
          1.04,
        );
        (Object.keys(EXPLODE) as (keyof typeof EXPLODE)[]).forEach((k, i) =>
          tl.to(L[k], { z: 0, duration: 0.5 }, 1.06 + i * 0.07),
        );

        // 03 · elle se scelle : le sceau tombe et la carte vibre
        tl.fromTo(
          L.seal,
          { scale: 2.4, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.3, ease: "back.out(2.4)" },
          2.04,
        ).fromTo(scene, { scale: 1 }, { scale: 1.035, duration: 0.1, yoyo: true, repeat: 1 }, 2.3);

        // 04 · elle s'ouvre : rabat, carte qui sort, pétales
        tl.to(L.seal, { opacity: 0, scale: 0.6, duration: 0.16 }, 3.04)
          .set(L.card, { z: 2 }, 3.07)
          .set(L.front, { z: 4 }, 3.07)
          .to(L.flap, { rotationX: 180, duration: 0.5 }, 3.08)
          .to(L.flowers, { opacity: 0, duration: 0.3 }, 3.1)
          .to(L.card, { yPercent: -62, duration: 0.55 }, 3.4)
          .to(
            petals,
            {
              opacity: 1,
              scale: 1,
              x: (i: number) => (((i * 53) % 11) - 5) * 26,
              y: (i: number) => -90 - ((i * 37) % 9) * 22,
              rotation: (i: number) => ((i * 71) % 360) - 180,
              duration: 0.45,
              stagger: 0.02,
            },
            3.5,
          )
          .to(petals, { opacity: 0, duration: 0.2 }, 3.95);

        // 05 · les mots s'écrivent, ligne après ligne, comme à la plume
        words.forEach((w, i) =>
          tl.to(w, { clipPath: "inset(0 0% 0 0)", duration: 0.28, ease: "none" }, 4.02 + i * 0.3),
        );

        // 06 · elle part sur WhatsApp, les invités répondent
        tl.to(scene, { scale: 0.6, yPercent: -24, duration: 0.5 }, 5.08)
          .to(wa, { opacity: 1, scale: 1, y: 0, duration: 0.3, ease: "back.out(2.2)" }, 5.4)
          .to(
            guests,
            { opacity: 1, scale: 1, duration: 0.25, stagger: 0.07, ease: "back.out(2.6)" },
            5.62,
          )
          .to(example, { opacity: 1, duration: 0.3 }, 5.9);

        // textes des chapitres : un par sixième, entrée puis sortie
        chs.forEach((c, i) => {
          if (i > 0) tl.to(c, { autoAlpha: 1, y: 0, duration: 0.16 }, i + 0.04);
          if (i < chs.length - 1) tl.to(c, { autoAlpha: 0, y: -30, duration: 0.14 }, i + 0.84);
        });
        tl.to({}, { duration: 0.01 }, 6);

        let current = -1;
        ScrollTrigger.create({
          trigger: track,
          start: "top 65px",
          end: "bottom bottom",
          scrub: 0.6,
          invalidateOnRefresh: true,
          animation: tl,
          onUpdate: (self) => {
            const i = Math.min(5, Math.floor(self.progress * 6));
            if (i !== current) {
              current = i;
              idx.forEach((d, k) => d.toggleAttribute("data-active", k === i));
            }
          },
        });
      }, el);

      ScrollTrigger.refresh();
      teardown = () => {
        ctx.revert();
        delete el.dataset.live;
        if (fallback.current) fallback.current.inert = false;
      };
    };

    // Même principe que l'histoire du dessous : on passe en mode scène quand la section est
    // encore à ~2 écrans, hors de vue, donc sans saut de page.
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
  }, []);

  const layerLabels = [
    { k: "silk", t: labels[0] },
    { k: "back", t: labels[1] },
    { k: "card", t: labels[2] },
    { k: "flap", t: labels[3] },
    { k: "seal", t: labels[4] },
    { k: "flowers", t: labels[5] },
  ];

  return (
    <section ref={root} id="creation" data-hue="285" className="bld scroll-mt-20">
      <div ref={fallback} className="bld-fallback">
        {children}
      </div>

      <div data-track className="bld-track">
        <div data-pin className="bld-pin">
          <h2 className="eyebrow bld-title">{title}</h2>
          <InviteFx />
          <p className="bld-hint">{hint}</p>

          <div className="bld-stage" aria-hidden="true">
            <div data-orbit className="bld-orbit">
              {ICONS.map((d, i) => (
                <span key={i} style={{ "--a": `${i * 45}deg`, "--i": i } as CSSProperties}>
                  <svg viewBox="0 0 24 24">
                    <path d={d} />
                  </svg>
                </span>
              ))}
            </div>
            <div data-scene className="bld-scene">
              <div data-rot className="bld-rot">
                {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisés */}
                <img
                  data-l="silk"
                  className="bld-silk"
                  src={`${ART}/soie-fonce.webp`}
                  alt=""
                  width={300}
                  height={400}
                  loading="lazy"
                  decoding="async"
                />
                <div data-l="back" className="bld-back" />
                <div data-l="card" className="bld-card">
                  <Emblem className="bld-emblem" />
                  <small data-w>{card.kicker}</small>
                  <b data-w>{card.names}</b>
                  <span data-w>{card.date}</span>
                  <i data-w>{card.place}</i>
                </div>
                <div data-l="front" className="bld-front" />
                <div data-l="flap" className="bld-flap">
                  <svg viewBox="0 0 100 42.76" aria-hidden="true">
                    <path d="M0 0L50 42.76L100 0" />
                    {LACE.map((c, i) => (
                      <circle key={i} cx={c.x} cy={c.y} r="1.7" />
                    ))}
                  </svg>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisés */}
                <img
                  data-l="seal"
                  className="bld-seal"
                  src={`${ART}/sceau.webp`}
                  alt=""
                  width={96}
                  height={96}
                  loading="lazy"
                  decoding="async"
                />
                {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisés */}
                <img
                  data-l="flowers"
                  className="bld-flowers"
                  src={`${ART}/fleurs.webp`}
                  alt=""
                  width={160}
                  height={212}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              {PETALS.map((i) => (
                <span
                  key={i}
                  data-petal
                  className="bld-petal"
                  style={{ "--h": `${i * 26}` } as CSSProperties}
                />
              ))}
            </div>

            {layerLabels.map((l, i) => (
              <div key={l.k} data-lab className={`bld-lab bld-lab-${i + 1}`}>
                <b>{l.t}</b>
              </div>
            ))}

            <div data-wa className="bld-wa">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.6-.1 1.2z" />
              </svg>
            </div>
            <div className="bld-guests">
              {GUESTS.map((c) => (
                <span
                  key={c}
                  data-guest
                  className="bld-guest"
                  style={
                    {
                      background: `radial-gradient(circle at 35% 30%, #fff, ${c})`,
                    } as CSSProperties
                  }
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m5 12.5 4.5 4.5L19 7.5" />
                  </svg>
                </span>
              ))}
              <small data-ex>{example}</small>
            </div>
          </div>

          <div className="bld-text">
            {steps.slice(0, 6).map((s, i) => (
              <div key={s.title} data-ch className="bld-ch">
                <span className="bld-num" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="bld-h">{s.title}</h3>
                <p className="bld-p">{s.text}</p>
              </div>
            ))}
          </div>

          <ol className="bld-index" aria-hidden="true">
            {steps.slice(0, 6).map((s, i) => (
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
