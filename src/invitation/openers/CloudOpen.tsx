"use client";

import { useEffect, useRef } from "react";
import { useOpener, type OpenerProps } from "./useOpener";

/**
 * Ouverture « Nuages » (naissance) : un mobile de berceau se balance sous deux nuages.
 * Au toucher, les nuages s'écartent et révèlent le ciel.
 */
export function CloudOpen({ t, cardText, greeting, onOpen, onGone, demoRef, art }: OpenerProps) {
  const { open, gone, trigger, swipe } = useOpener({ onOpen, onGone, demoRef }, 1800);
  const button = useRef<HTMLButtonElement>(null);
  const base = `/themes/${art ?? "berceau-nuages"}`;

  useEffect(() => {
    button.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section
      className={`env-intro cloud-intro ${open ? "is-open" : ""} ${gone ? "is-gone" : ""}`}
      aria-label={t("closedLabel")}
      aria-hidden={gone}
      {...swipe}
    >
      {greeting && <p className="cloud-greet">{greeting}</p>}
      <button
        ref={button}
        type="button"
        className="cloud-mobile"
        aria-label={t("openLabel")}
        onClick={trigger}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé */}
        <img src={`${base}/mobile.webp`} alt="" width={300} height={400} />
      </button>
      <p className="cloud-title">{cardText}</p>
      <p className="env-hint">{t("openHintCloud")}</p>
      {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé */}
      <img className="cloud cloud-a" src={`${base}/nuage.webp`} alt="" width={420} height={280} />
      {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé */}
      <img className="cloud cloud-b" src={`${base}/nuage.webp`} alt="" width={420} height={280} />
    </section>
  );
}
