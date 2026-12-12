"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { use3d } from "./use3d";
import { useOpener, type OpenerProps } from "./useOpener";

const Gift3D = dynamic(() => import("./Gift3D"), { ssr: false });

const BALLOONS = ["#DB7456", "#045588", "#A8C7DE", "#F2B8A8", "#4F8DBB"];

/** Ouverture « Cadeau » (anniversaire) : le couvercle saute, les ballons montent. */
export function Gift(props: OpenerProps) {
  const { t, cardText, greeting } = props;
  const gl = use3d();
  const { open, gone, trigger, swipe } = useOpener(props, gl.shown ? 3000 : 2000);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus({ preventScroll: true }), []);
  return (
    <section
      className={`env-intro gift-intro ${gone ? "is-gone" : ""}`}
      aria-label={t("closedLabel")}
      aria-hidden={gone}
      {...swipe}
    >
      <p className="env-greet">{greeting}</p>
      <div className={`gift ${open ? "is-open" : ""} ${gl.shown ? "g3d" : ""}`}>
        {gl.active && (
          <Gift3D open={open} cardText={cardText} onReady={gl.onReady} onLost={gl.onLost} />
        )}
        {open && (
          <div className="gift-balloons" aria-hidden="true">
            {BALLOONS.map((c, i) => (
              <span key={c} style={{ "--c": c, "--i": i } as React.CSSProperties} />
            ))}
          </div>
        )}
        <p className="gift-card">{cardText}</p>
        <button
          ref={button}
          type="button"
          className="gift-box"
          aria-label={t("openLabel")}
          onClick={trigger}
        >
          <span className="gift-lid" />
          <span className="gift-body" />
        </button>
      </div>
      <p className="env-hint">{t("openHint")}</p>
    </section>
  );
}
