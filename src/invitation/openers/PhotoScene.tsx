"use client";

import type { CSSProperties } from "react";
import { PhotoDepth } from "./PhotoDepth";

/**
 * Invitations « photo » (écrin, parchemin, fanous, jardin de verre) : la photo du modèle
 * (public/themes/<slug>/scene.webp, sans texte) reste telle quelle ; les prénoms du client sont
 * écrits sur la carte, et des effets légers l'animent (zoom lent, reflet, lueur, particules).
 * CSS seul : transformations et opacité, fluide même sur un téléphone modeste.
 */
type Box = { x: number; y: number; w: number; h: number; color: string; turn?: number };
type Scene = { boxes: Box[]; fx: "sparkle" | "sand" | "flame" | "petals" };

/** Emplacement des prénoms sur chaque photo, en % (x, y : coin haut gauche). */
export const SCENES: Record<string, Scene> = {
  "ecrin-velours": {
    fx: "sparkle",
    boxes: [
      { x: 20, y: 20, w: 60, h: 20, color: "#6e4a0c" },
      { x: 14, y: 52, w: 58, h: 14, color: "#4a0d1c", turn: 1 },
    ],
  },
  "parchemin-sable": { fx: "sand", boxes: [{ x: 27, y: 37, w: 46, h: 24, color: "#4a2408" }] },
  "fanous-henne": { fx: "flame", boxes: [{ x: 52, y: 29, w: 44, h: 38, color: "#f4cf82" }] },
  "jardin-verre": { fx: "petals", boxes: [{ x: 22, y: 31, w: 56, h: 30, color: "#24503f" }] },
};

const BITS = Array.from({ length: 18 }, (_, i) => i);

export function PhotoScene({ slug, names }: { slug: string; names: string }) {
  const scene = SCENES[slug];
  if (!scene) return null;
  const parts = names.split(/ & | و /);
  const joiner = / و /.test(names) ? "و" : "&";
  return (
    <div className={`photo-scene fx-${scene.fx}`}>
      <div className="photo-zoom">
        {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé */}
        <img src={`/themes/${slug}/scene.webp`} alt="" width={1080} height={1440} />
        <PhotoDepth slug={slug} />
        {scene.boxes.map((b, i) => (
          <p
            key={i}
            className="photo-names"
            style={
              {
                left: `${b.x}%`,
                top: `${b.y}%`,
                width: `${b.w}%`,
                height: `${b.h}%`,
                color: b.color,
                rotate: `${b.turn ?? 0}deg`,
                "--lines": parts.length,
                "--box": `${b.h}`,
              } as CSSProperties
            }
          >
            {parts.length === 2 && b.h > 18 ? (
              <>
                <span>{parts[0]}</span>
                <i>{joiner}</i>
                <span>{parts[1]}</span>
              </>
            ) : (
              <span>{names}</span>
            )}
          </p>
        ))}
      </div>
      <span className="photo-sheen" aria-hidden="true" />
      {scene.fx === "flame" && <span className="photo-flame" aria-hidden="true" />}
      <span className="photo-bits" aria-hidden="true">
        {BITS.map((i) => (
          <i key={i} style={{ "--i": i } as CSSProperties} />
        ))}
      </span>
    </div>
  );
}
