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

const CARTE_REPONSE = 3;

/**
 * Mise en page « Pile de cartes » (naissance) : cinq cartes empilées qu'on fait glisser
 * d'un geste ou avec « Suivant ». La carte du dessus part en tournant, la suivante monte.
 */
export function CardDeck({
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
  const dir = lang === "ar" ? -1 : 1;
  const [index, setIndex] = useState(0);
  // Sans réponses (pack Essentiel), la carte « Répondre » disparaît de la pile.
  const replies = vm.rsvp.kind !== "off";
  const RSVP_CARD = replies ? CARTE_REPONSE : -1;
  const COUNT = replies ? 5 : 4;
  const drag = useRef<{ x: number; id: number } | null>(null);

  const go = useCallback((i: number) => setIndex(Math.max(0, Math.min(COUNT - 1, i))), [COUNT]);

  useEffect(() => {
    onView(index === RSVP_CARD ? "rsvp" : "table");
  }, [index, onView, RSVP_CARD]);
  // Le moteur demande « rsvp » (bouton fixe, démo) : on ajuste l'état pendant le rendu.
  const [seenView, setSeenView] = useState(view);
  if (view !== seenView) {
    setSeenView(view);
    if (replies && view === "rsvp" && index !== RSVP_CARD) setIndex(RSVP_CARD);
  }

  const style = (i: number) => {
    const d = i - index;
    if (d === 0) return undefined;
    if (d < 0)
      return {
        transform: `translateX(${-130 * dir}%) rotate(${-10 * dir}deg)`,
        opacity: 0,
      };
    return {
      transform: `translateY(${d * 16}px) scale(${1 - d * 0.05})`,
      opacity: d > 2 ? 0 : 1 - d * 0.18,
    };
  };

  const card = (i: number, label: string, children: ReactNode) => (
    <article
      key={i}
      className={`deck-card ${i === index ? "is-top" : ""}`}
      style={{ ...style(i), zIndex: COUNT - Math.abs(i - index) }}
      aria-label={label}
      inert={i !== index}
    >
      {children}
    </article>
  );

  return (
    <div
      className="deck"
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("input,textarea,button,a,select")) return;
        drag.current = { x: e.clientX, id: e.pointerId };
      }}
      onPointerUp={(e) => {
        if (!drag.current) return;
        const dx = e.clientX - drag.current.x;
        drag.current = null;
        if (Math.abs(dx) > 60) go(index + (dx * dir < 0 ? 1 : -1));
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé */}
      <img className="deck-moon" src={`${base}/lune.webp`} alt="" width={140} height={140} />
      <div className="deck-stack">
        {card(
          0,
          t("bookPage", { n: 1, total: COUNT }),
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé */}
            <img
              className="deck-bear"
              src={`${base}/ourson.webp`}
              alt=""
              width={120}
              height={120}
            />
            <Hero {...props} />
            {config.sections.countdown && <Countdown {...props} />}
          </>,
        )}
        {card(
          1,
          t("bookPage", { n: 2, total: COUNT }),
          <>
            {config.sections.program && <Program {...props} />}
            <Infos {...props} />
          </>,
        )}
        {card(
          2,
          t("bookPage", { n: 3, total: COUNT }),
          config.sections.venue ? <Venue {...props} /> : null,
        )}
        {replies && card(RSVP_CARD, t("bookPage", { n: RSVP_CARD + 1, total: COUNT }), rsvp)}
        {card(
          COUNT - 1,
          t("bookPage", { n: COUNT, total: COUNT }),
          <>
            {config.sections.gallery && <Gallery {...props} style="polaroid" />}
            <Guestbook {...props} />
            <Closing {...props} />
          </>,
        )}
      </div>

      <nav className="deck-nav" aria-label={t("bookTitle")}>
        <button
          type="button"
          className="deck-arrow"
          aria-label={t("bookPrev")}
          disabled={index === 0}
          onClick={() => go(index - 1)}
        >
          <span aria-hidden="true">{lang === "ar" ? "›" : "‹"}</span>
        </button>
        {index !== RSVP_CARD && vm.rsvp.kind === "open" ? (
          <button type="button" className="deck-reply" onClick={() => go(RSVP_CARD)}>
            {t("scrapRsvp")}
          </button>
        ) : (
          <span className="deck-dots" aria-hidden="true">
            {Array.from({ length: COUNT }, (_, i) => (
              <i key={i} className={i === index ? "is-on" : ""} />
            ))}
          </span>
        )}
        <button
          type="button"
          className="deck-arrow"
          aria-label={t("bookNext")}
          disabled={index === COUNT - 1}
          onClick={() => go(index + 1)}
        >
          <span aria-hidden="true">{lang === "ar" ? "‹" : "›"}</span>
        </button>
      </nav>
    </div>
  );
}
