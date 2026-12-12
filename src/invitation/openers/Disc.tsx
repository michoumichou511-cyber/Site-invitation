"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { use3d } from "./use3d";
import { useOpener, type OpenerProps } from "./useOpener";

const Stage3D = dynamic(() => import("./Stage3D"), { ssr: false });

/**
 * Ouverture « Disque » (anniversaire) : un vinyle posé sur la scène et un bouton « play ».
 * Au toucher, le disque tourne, grossit, puis la fête commence.
 */
export function Disc({ t, cardText, greeting, onOpen, onGone, demoRef, art }: OpenerProps) {
  const gl = use3d();
  const { open, gone, trigger, swipe } = useOpener(
    { onOpen, onGone, demoRef },
    gl.shown ? 2600 : 1800,
  );
  const button = useRef<HTMLButtonElement>(null);
  const base = `/themes/${art ?? "univers-fete"}`;

  useEffect(() => {
    button.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section
      className={`env-intro disc-intro ${gone ? "is-gone" : ""}`}
      aria-label={t("closedLabel")}
      aria-hidden={gone}
      {...swipe}
    >
      {greeting && <p className="disc-greet">{greeting}</p>}
      <div className={`disc-stage ${open ? "is-open" : ""} ${gl.shown ? "s3d" : ""}`}>
        {gl.active && (
          <Stage3D
            kind="disc"
            open={open}
            cardText={cardText}
            onReady={gl.onReady}
            onLost={gl.onLost}
          />
        )}
        {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé */}
        <img className="disc-art" src={`${base}/disque.webp`} alt="" width={320} height={320} />
        <button
          ref={button}
          type="button"
          className="disc-play"
          aria-label={t("openLabel")}
          onClick={trigger}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 5.5v13l11-6.5z" />
          </svg>
        </button>
      </div>
      <p className="disc-title">{cardText}</p>
      <p className="env-hint">{t("openHintDisc")}</p>
    </section>
  );
}
