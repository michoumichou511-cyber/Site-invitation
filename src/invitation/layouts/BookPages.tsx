"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Closing } from "../sections/Closing";
import { Countdown } from "../sections/Countdown";
import { Gallery } from "../sections/Gallery";
import { Guestbook } from "../sections/Guestbook";
import { Hero } from "../sections/Hero";
import { Infos } from "../sections/Infos";
import { Program } from "../sections/Program";
import type { SectionProps } from "../sections/types";
import { Venue } from "../sections/Venue";
import type { ScrapView } from "./Scrapbook";

const RSVP_PAGE = 3;
const PAGE_COUNT = 5;

/**
 * Mise en page « Livre » : cinq pages qu'on feuillette d'un geste (défilement horizontal accroché),
 * avec flèches, points et un bouton « Répondre ». Le sens de lecture suit la langue.
 */
export function BookPages({
  vm,
  lang,
  t,
  view,
  onView,
  rsvp,
  art,
}: SectionProps & {
  view: ScrapView;
  onView: (v: ScrapView) => void;
  rsvp: ReactNode;
  art: string;
}) {
  const props = { vm, lang, t };
  const base = `/themes/${art}`;
  const { config } = vm;
  const root = useRef<HTMLDivElement>(null);
  const pages = useRef<(HTMLElement | null)[]>([]);
  const target = useRef<number | null>(null);
  const [index, setIndex] = useState(0);

  const goPage = useCallback((i: number) => {
    const el = pages.current[Math.max(0, Math.min(PAGE_COUNT - 1, i))];
    if (!el) return;
    target.current = Number(el.dataset.i);
    const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", inline: "start", block: "nearest" });
  }, []);

  // Page courante : celle qui occupe au moins 60 % de l'écran.
  useEffect(() => {
    const el = root.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const i = Number((e.target as HTMLElement).dataset.i);
          if (target.current !== null && i !== target.current) continue;
          target.current = null;
          setIndex(i);
        }
      },
      { root: el, threshold: 0.6 },
    );
    pages.current.forEach((p) => p && io.observe(p));
    return () => io.disconnect();
  }, []);

  // La page « Répondre » se signale au moteur (le bouton fixe du moteur est masqué).
  useEffect(() => {
    onView(index === RSVP_PAGE ? "rsvp" : "table");
  }, [index, onView]);
  useEffect(() => {
    if (view === "rsvp" && index !== RSVP_PAGE) goPage(RSVP_PAGE);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seulement quand le moteur demande « rsvp »
  }, [view]);

  const onKey = (e: React.KeyboardEvent) => {
    const rtl = lang === "ar";
    if (e.key === "ArrowRight") goPage(index + (rtl ? -1 : 1));
    if (e.key === "ArrowLeft") goPage(index + (rtl ? 1 : -1));
  };

  const ornament = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé */}
      <img className="book-orn" src={`${base}/ornement.webp`} alt="" width={360} height={180} />
      {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé */}
      <img className="book-corner" src={`${base}/coin.webp`} alt="" width={200} height={200} />
    </>
  );

  return (
    <div className="book" onKeyDown={onKey}>
      <div ref={root} className="book-pages" role="region" aria-roledescription="carousel">
        <article
          ref={(el) => {
            pages.current[0] = el;
          }}
          data-i={0}
          className="book-page"
          aria-label={t("bookPage", { n: 1, total: PAGE_COUNT })}
        >
          {ornament}
          <div className="book-body">
            <Hero {...props} />
          </div>
        </article>
        <article
          ref={(el) => {
            pages.current[1] = el;
          }}
          data-i={1}
          className="book-page"
          aria-label={t("bookPage", { n: 2, total: PAGE_COUNT })}
        >
          {ornament}
          <div className="book-body">
            {config.sections.countdown && <Countdown {...props} />}
            {config.sections.program && <Program {...props} />}
          </div>
        </article>
        <article
          ref={(el) => {
            pages.current[2] = el;
          }}
          data-i={2}
          className="book-page"
          aria-label={t("bookPage", { n: 3, total: PAGE_COUNT })}
        >
          {ornament}
          <div className="book-body">
            {config.sections.venue && <Venue {...props} />}
            <Infos {...props} />
          </div>
        </article>
        <article
          ref={(el) => {
            pages.current[3] = el;
          }}
          data-i={3}
          className="book-page"
          aria-label={t("bookPage", { n: 4, total: PAGE_COUNT })}
        >
          {ornament}
          <div className="book-body">{rsvp}</div>
        </article>
        <article
          ref={(el) => {
            pages.current[4] = el;
          }}
          data-i={4}
          className="book-page"
          aria-label={t("bookPage", { n: 5, total: PAGE_COUNT })}
        >
          {ornament}
          <div className="book-body">
            {config.sections.gallery && <Gallery {...props} style="polaroid" />}
            <Guestbook {...props} />
            <Closing {...props} />
          </div>
        </article>
      </div>

      <nav className="book-nav" aria-label={t("bookTitle")}>
        <button
          type="button"
          className="book-arrow"
          aria-label={t("bookPrev")}
          disabled={index === 0}
          onClick={() => goPage(index - 1)}
        >
          <span aria-hidden="true">{lang === "ar" ? "›" : "‹"}</span>
        </button>
        {index !== RSVP_PAGE && vm.rsvp.kind === "open" ? (
          <button type="button" className="book-reply" onClick={() => goPage(RSVP_PAGE)}>
            {t("scrapRsvp")}
          </button>
        ) : (
          <span className="book-dots" aria-hidden="true">
            {Array.from({ length: PAGE_COUNT }, (_, i) => (
              <i key={i} className={i === index ? "is-on" : ""} />
            ))}
          </span>
        )}
        <button
          type="button"
          className="book-arrow"
          aria-label={t("bookNext")}
          disabled={index === PAGE_COUNT - 1}
          onClick={() => goPage(index + 1)}
        >
          <span aria-hidden="true">{lang === "ar" ? "‹" : "›"}</span>
        </button>
      </nav>
    </div>
  );
}
