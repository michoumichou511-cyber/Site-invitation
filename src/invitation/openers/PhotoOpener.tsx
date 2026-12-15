"use client";

import { useEffect, useRef } from "react";
import { PhotoScene } from "./PhotoScene";
import { useOpener, type OpenerProps } from "./useOpener";

/**
 * Ouverture d'une invitation photo : la scène en entier, « Touchez pour ouvrir », puis on entre
 * dans l'invitation, qu'on lit en défilant librement.
 */
export function PhotoOpener({ t, cardText, greeting, onOpen, onGone, demoRef, art }: OpenerProps) {
  const { open, gone, trigger, swipe } = useOpener({ onOpen, onGone, demoRef }, 900);
  const button = useRef<HTMLButtonElement>(null);
  const slug = art ?? "";

  useEffect(() => {
    button.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section
      className={`env-intro photo-intro photo-${slug} ${open ? "is-open" : ""} ${gone ? "is-gone" : ""}`}
      aria-label={t("closedLabel")}
      aria-hidden={gone}
      {...swipe}
      // Glisser le doigt ou tourner la molette ouvre aussi : ensuite on lit en défilant.
      onWheel={(e) => e.deltaY > 0 && trigger()}
    >
      {/* Même photo, floutée, derrière : le téléphone est rempli sans rogner la scène. */}
      {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé */}
      <img className="photo-backdrop" src={`/themes/${slug}/scene.webp`} alt="" />
      <PhotoScene slug={slug} names={cardText} />
      <button
        ref={button}
        type="button"
        className="photo-tap"
        aria-label={t("openLabel")}
        onClick={trigger}
      >
        {greeting && <span className="photo-greet">{greeting}</span>}
        <span className="photo-hint">{t("openHintScene")}</span>
      </button>
    </section>
  );
}
