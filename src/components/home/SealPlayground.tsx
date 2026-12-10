"use client";

import { useState, type CSSProperties } from "react";

/** Couleurs de cire proposées : or, bordeaux, vert zellige, bleu Méditerranée. */
const WAX = ["#b08a3e", "#6e1f2a", "#16544e", "#045588"];

/**
 * Enveloppe d'essai : le visiteur tape ses initiales et choisit la couleur de la cire,
 * le sceau se met à jour en direct. Tout reste dans le navigateur.
 */
export function SealPlayground({
  inputLabel,
  colorsLabel,
  colorNames,
}: {
  inputLabel: string;
  colorsLabel: string;
  colorNames: string[];
}) {
  const [initials, setInitials] = useState("A&S");
  const [wax, setWax] = useState(WAX[0]);
  const shown = initials.trim() || "A&S";

  return (
    <div className="grid items-center gap-8 md:grid-cols-[1.1fr_1fr]">
      <div className="relative mx-auto aspect-[1.45] w-full max-w-[440px]">
        {/* Enveloppe en papier : fond, rabats latéraux, rabat du haut, sceau. */}
        <div className="absolute inset-0 rounded-[10px] bg-[#f4ece0] shadow-float" />
        <div
          className="absolute inset-0 rounded-[10px] bg-[#ebe0cf]"
          style={{ clipPath: "polygon(0 0, 50% 55%, 100% 0, 100% 100%, 0 100%)" }}
        />
        <div
          className="absolute inset-x-0 top-0 h-[60%] rounded-t-[10px] bg-[#e2d4bd] shadow-[0_6px_10px_-6px_rgba(43,20,10,.35)]"
          style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)" }}
        />
        <div
          key={`${shown}-${wax}`}
          className="seal-pop absolute start-1/2 top-[60%] grid size-24 -translate-y-1/2 place-items-center rounded-full md:size-28 ltr:-translate-x-1/2 rtl:translate-x-1/2"
          style={
            {
              background: `radial-gradient(circle at 35% 30%, color-mix(in srgb, ${wax} 65%, white), ${wax} 55%, color-mix(in srgb, ${wax} 55%, black))`,
              boxShadow:
                "0 8px 16px rgba(0,0,0,.35), inset 0 -5px 9px rgba(0,0,0,.28), inset 0 4px 7px rgba(255,255,255,.28)",
            } as CSSProperties
          }
          aria-hidden="true"
        >
          <span className="absolute inset-2 rounded-full border border-white/25" />
          <span
            dir="ltr"
            className="font-[family-name:var(--font-pinyon)] text-[34px] md:text-[40px]"
            style={{
              color: `color-mix(in srgb, ${wax} 40%, black)`,
              textShadow: "0 1px 0 rgba(255,255,255,.35), 0 -1px 0 rgba(0,0,0,.35)",
            }}
          >
            {shown}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-5">
        <label className="flex flex-col gap-2">
          <span className="font-bold">{inputLabel}</span>
          <input
            value={initials}
            maxLength={5}
            dir="ltr"
            onChange={(e) => setInitials(e.target.value)}
            className="min-h-12 rounded-field border border-wall bg-surface px-4 text-lg"
          />
        </label>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-bold">{colorsLabel}</legend>
          <div className="flex flex-wrap gap-3">
            {WAX.map((c, i) => (
              <button
                key={c}
                type="button"
                aria-pressed={wax === c}
                aria-label={colorNames[i]}
                title={colorNames[i]}
                onClick={() => setWax(c)}
                className="grid size-12 place-items-center rounded-full ring-offset-2 ring-offset-bg transition-transform hover:scale-105 aria-pressed:ring-2 aria-pressed:ring-cedar"
                style={{ background: c }}
              />
            ))}
          </div>
        </fieldset>
      </div>
    </div>
  );
}
