"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { use3d } from "./use3d";
import { useOpener, type OpenerProps } from "./useOpener";

const Stage3D = dynamic(() => import("./Stage3D"), { ssr: false });

/**
 * Ouverture « Nuages » (naissance) : un mobile de berceau se balance sous deux nuages.
 * Au toucher, les nuages s'écartent et révèlent le ciel.
 */
export function CloudOpen({ t, cardText, greeting, onOpen, onGone, demoRef, art }: OpenerProps) {
  const gl = use3d();
  const { open, gone, trigger, swipe } = useOpener(
    { onOpen, onGone, demoRef },
    gl.shown ? 2600 : 1800,
  );
  const button = useRef<HTMLButtonElement>(null);
  const base = `/themes/${art ?? "berceau-nuages"}`;

  useEffect(() => {
    button.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section
      className={`env-intro cloud-intro ${open ? "is-open" : ""} ${gone ? "is-gone" : ""} ${gl.shown ? "s3d" : ""}`}
      aria-label={t("closedLabel")}
      aria-hidden={gone}
      {...swipe}
    >
      {gl.active && (
        <Stage3D
          kind="cloud"
          open={open}
          cardText={cardText}
          onReady={gl.onReady}
          onLost={gl.onLost}
        />
      )}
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
