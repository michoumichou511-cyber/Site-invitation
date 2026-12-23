"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { Link } from "@/i18n/navigation";
import { onFirstInteraction } from "@/lib/idle";

export type RailItem = {
  key: string;
  href: string;
  name: string;
  desc: string;
  meta: string;
  previews: string[];
};

/**
 * Rail horizontal des occasions : on défile vers le bas, les cartes glissent sur le côté
 * (GSAP ScrollTrigger sur transform, position: sticky en CSS, sans épinglage JavaScript).
 * Sans JavaScript, en « moins de mouvement » ou sur appareil modeste : la même liste se fait
 * défiler du doigt (défilement horizontal natif).
 */
export function OccasionsRail({
  items,
  title,
  lead,
  arrow,
  fixe = false,
}: {
  items: RailItem[];
  title: string;
  lead: string;
  arrow: string;
  /** Simple liste à faire glisser du doigt, sans scène épinglée (l'accueil a déjà le patio). */
  fixe?: boolean;
}) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || fixe) return;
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
      const row = el.querySelector<HTMLElement>("[data-row]");
      const wrap = el.querySelector<HTMLElement>("[data-wrap]");
      const bar = el.querySelector<HTMLElement>("[data-bar]");
      if (!row || !wrap) return;
      const dir = document.documentElement.dir === "rtl" ? -1 : 1;
      const travel = () => Math.max(0, row.scrollWidth - (row.parentElement?.clientWidth ?? 0));
      const size = () => wrap.style.setProperty("--travel", `${Math.round(travel())}px`);
      el.dataset.live = "1";
      size();

      const ctx = gsap.context(() => {
        gsap.to(row, {
          x: () => -travel() * dir,
          ease: "none",
          scrollTrigger: {
            trigger: wrap,
            start: "top 65px",
            end: "bottom bottom",
            scrub: 1.2,
            invalidateOnRefresh: true,
            onRefreshInit: size,
            onUpdate: (self) => {
              if (bar) bar.style.transform = `scaleX(${self.progress})`;
            },
          },
        });
      }, el);
      ScrollTrigger.refresh();
      teardown = () => {
        ctx.revert();
        delete el.dataset.live;
        wrap.style.removeProperty("--travel");
      };
    };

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
  }, [fixe]);

  return (
    <section ref={root} data-hue="40" className="orail scroll-mt-20">
      <div className="mx-auto max-w-site px-4 pt-20 md:pt-28">
        <p className="eyebrow">{lead}</p>
        <h2 className="h-section mt-4 max-w-[18ch]">{title}</h2>
      </div>
      <div data-wrap className="orail-wrap">
        <div className="orail-pin">
          <ul data-row className="orail-row">
            {items.map((it, i) => (
              <li key={it.key} className="orail-item" style={{ "--n": i } as CSSProperties}>
                <Link href={it.href} className="occ-card">
                  <span className="occ-fan" aria-hidden="true">
                    {it.previews.slice(0, 3).map((src, k) => (
                      // eslint-disable-next-line @next/next/no-img-element -- aperçus SVG légers
                      <img
                        key={src}
                        src={src}
                        alt=""
                        width={90}
                        height={120}
                        loading="lazy"
                        decoding="async"
                        className={`occ-fan-${k}`}
                      />
                    ))}
                  </span>
                  <span className="occ-name">{it.name}</span>
                  <span className="occ-desc">{it.desc}</span>
                  <span className="occ-meta">
                    {it.meta}
                    <i aria-hidden="true">{arrow}</i>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="orail-bar" aria-hidden="true">
            <i data-bar />
          </div>
        </div>
      </div>
    </section>
  );
}
