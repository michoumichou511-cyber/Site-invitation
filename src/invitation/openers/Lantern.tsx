"use client";

import { useEffect, useRef } from "react";
import { useOpener, type OpenerProps } from "./useOpener";

/**
 * Ouverture « Lanterne » (henné, soirée) : une lanterne dorée se balance dans la nuit.
 * Au toucher elle s'allume, la lumière envahit l'écran et la fête commence.
 */
export function Lantern({ t, cardText, greeting, onOpen, onGone, demoRef, art }: OpenerProps) {
  const { open, gone, trigger, swipe } = useOpener({ onOpen, onGone, demoRef }, 1900);
  const button = useRef<HTMLButtonElement>(null);
  const base = `/themes/${art ?? "nuit-lanternes"}`;

  useEffect(() => {
    button.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section
      className={`env-intro lantern-intro ${gone ? "is-gone" : ""}`}
      aria-label={t("closedLabel")}
      aria-hidden={gone}
      {...swipe}
    >
      {greeting && <p className="lantern-greet">{greeting}</p>}
      <div className={`lantern-stage ${open ? "is-open" : ""}`}>
        <span className="lantern-glow" aria-hidden="true" />
        <button
          ref={button}
          type="button"
          className="lantern-btn"
          aria-label={t("openLabel")}
          onClick={trigger}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé */}
          <img
            className="lantern-art"
            src={`${base}/lanterne.webp`}
            alt=""
            width={300}
            height={400}
          />
        </button>
      </div>
      <p className="lantern-title">{cardText}</p>
      <p className="env-hint">{t("openHintLantern")}</p>
    </section>
  );
}
