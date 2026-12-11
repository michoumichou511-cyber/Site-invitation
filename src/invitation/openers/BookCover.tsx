"use client";

import { useEffect, useRef } from "react";
import { useOpener, type OpenerProps } from "./useOpener";

/**
 * Ouverture « Livre » : une couverture de cuir à cadre doré, qu'on touche pour l'ouvrir ;
 * elle pivote sur sa reliure et laisse voir les pages. S'ouvre aussi en tirant vers le haut.
 */
export function BookCover({ t, cardText, greeting, onOpen, onGone, demoRef, art }: OpenerProps) {
  const { open, gone, trigger, swipe } = useOpener({ onOpen, onGone, demoRef }, 2000);
  const button = useRef<HTMLButtonElement>(null);
  const base = `/themes/${art ?? "livre-emeraude"}`;

  useEffect(() => {
    button.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section
      className={`env-intro book-intro ${gone ? "is-gone" : ""}`}
      aria-label={t("closedLabel")}
      aria-hidden={gone}
      {...swipe}
    >
      {greeting && <p className="book-greet">{greeting}</p>}
      <div className={`book-stage ${open ? "is-open" : ""}`}>
        <div className="book-block" aria-hidden="true" />
        <button
          ref={button}
          type="button"
          className="book-cover"
          aria-label={t("openLabel")}
          onClick={trigger}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé */}
          <img
            className="book-gold"
            src={`${base}/cadre-or.webp`}
            alt=""
            width={420}
            height={560}
          />
          <span className="book-label">
            <small>{t("bookTitle")}</small>
            <span className="book-names">{cardText}</span>
          </span>
        </button>
      </div>
      <p className="env-hint">{t("openHintBook")}</p>
    </section>
  );
}
