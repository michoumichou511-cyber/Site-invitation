"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { use3d } from "./use3d";
import { useOpener, type OpenerProps } from "./useOpener";

const Envelope3D = dynamic(() => import("./Envelope3D"), { ssr: false });

/** Pointe de dentelle le long du rabat : une perle tous les 1/14 de chaque côté du V. */
const LACE = Array.from({ length: 15 }, (_, i) => i / 14).flatMap((p) => [
  { x: p * 50, y: p * 42.76 },
  { x: 100 - p * 50, y: p * 42.76 },
]);

/**
 * Ouverture « Lettre » : soie chocolat, enveloppe à rabat de dentelle, sceau de cire et
 * bouquet d'arums. S'ouvre au toucher ou en tirant vers le haut.
 */
export function Letter({
  t,
  cardText,
  greeting,
  onOpen,
  onGone,
  demoRef,
  art = "lettre-arums",
  tone = "love",
}: OpenerProps) {
  const base = `/themes/${art}`;
  // Enveloppe 3D Sculta en WebGL ; repli sur l'enveloppe CSS si WebGL manque, en rendu logiciel,
  // en « moins de mouvement », ou si la fluidité passe sous 45 i/s.
  const gl = use3d();
  const { open, gone, trigger, swipe } = useOpener(
    { onOpen, onGone, demoRef },
    gl.shown ? 2500 : 1700,
  );
  const seal = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    seal.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section
      className={`env-intro letter-intro ${gone ? "is-gone" : ""}`}
      aria-label={t("closedLabel")}
      aria-hidden={gone}
      {...swipe}
    >
      <div className="letter-head">
        {greeting && <p className="letter-greet">{greeting}</p>}
        <p className="letter-from">{t(tone === "party" ? "letterFromParty" : "letterFrom")}</p>
        <p className="letter-names">{cardText}</p>
      </div>
      <div className="env-stage">
        <div
          className={`env ${open ? "is-open" : ""} ${gl.shown ? "env3d" : ""}`}
          onClick={trigger}
        >
          {gl.active && (
            <Envelope3D
              open={open}
              cardText={cardText}
              art={art}
              onReady={gl.onReady}
              onLost={gl.onLost}
            />
          )}
          <div className="env-back env-paper" />
          <div className="env-card env-paper">
            <span>{cardText}</span>
          </div>
          <div className="env-pocket env-paper" />
          <div className="env-flap">
            <svg className="letter-lace" viewBox="0 0 100 42.76" aria-hidden="true">
              <path d="M0 0L50 42.76L100 0" />
              {LACE.map((c, i) => (
                <circle key={i} cx={c.x} cy={c.y} r="1.7" />
              ))}
            </svg>
          </div>
          <button
            ref={seal}
            type="button"
            className="env-seal letter-seal"
            aria-label={t("openLabel")}
            onClick={(e) => {
              e.stopPropagation();
              trigger();
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé */}
            <img src={`${base}/sceau.webp`} alt="" width={96} height={96} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé */}
          <img
            className="letter-flowers"
            src={`${base}/fleurs.webp`}
            alt=""
            width={160}
            height={212}
          />
        </div>
      </div>
      <p className="env-hint">{t("openHint")}</p>
    </section>
  );
}
