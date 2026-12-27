"use client";

import { useEffect, useRef } from "react";
import { PhotoScene, SCENES } from "./PhotoScene";
import { useOpener, type OpenerProps } from "./useOpener";

/**
 * Ouverture d'une invitation photo : la scène en entier, « Touchez pour ouvrir », puis on entre
 * dans l'invitation, qu'on lit en défilant librement.
 */
export function PhotoOpener({
  t,
  cardText,
  initials,
  greeting,
  onOpen,
  onGone,
  demoRef,
  art,
}: OpenerProps) {
  const slug = art ?? "";
  /** Phrase écrite sur l'enveloppe elle-même, au lieu du bouton posé par-dessus. */
  const vest = SCENES[slug]?.vest;
  const line = vest || Boolean(SCENES[slug]?.hint);
  const { open, gone, trigger, swipe } = useOpener(
    { onOpen, onGone, demoRef },
    SCENES[slug]?.tall ? 1700 : 900,
  );
  const button = useRef<HTMLButtonElement>(null);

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
      {!vest && (
        // eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé
        <img className="photo-backdrop" src={`/themes/${slug}/scene.webp`} alt="" />
      )}
      <PhotoScene
        slug={slug}
        names={cardText}
        initials={initials}
        greeting={greeting}
        hint={line ? t("openHintScene") : undefined}
      />
      <button
        ref={button}
        type="button"
        className="photo-tap"
        aria-label={t("openLabel")}
        onClick={trigger}
      >
        {greeting && !vest && <span className="photo-greet">{greeting}</span>}
        {!line && <span className="photo-hint">{t("openHintScene")}</span>}
      </button>
    </section>
  );
}
