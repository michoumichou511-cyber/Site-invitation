"use client";

import "./rabat.css";
import type { CSSProperties } from "react";
import { PhotoDepth } from "./PhotoDepth";
import { VestScene } from "./VestScene";

/**
 * Invitations « photo » (écrin, parchemin, fanous, jardin de verre) : la photo du modèle
 * (public/themes/<slug>/scene.webp, sans texte) reste telle quelle ; les prénoms du client sont
 * écrits sur la carte, et des effets légers l'animent (zoom lent, reflet, lueur, particules).
 * CSS seul : transformations et opacité, fluide même sur un téléphone modeste.
 */
/** `size` : taille des prénoms en % de la largeur de la photo (sinon déduite de la hauteur). */
type Box = {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  turn?: number;
  size?: number;
};
/** `tall` : hauteur/largeur d'une enveloppe vue de près, plein écran, dont le rabat se lève. */
type Scene = {
  boxes: Box[];
  fx: "sparkle" | "sand" | "flame" | "petals";
  tall?: number;
  /** Gilet à deux pans qui s'écartent (VestScene) : le texte est sur son étiquette. */
  vest?: boolean;
  /** Rabat et pochette en deux images séparées (rabat.webp, corps.webp) : bords en % de la photo. */
  layers?: { corps: number; rabat: number };
  /** Centre du sceau lisse, où les initiales sont gravées (% de la photo, taille en cqw). */
  seal?: { y: number; size: number };
  /** Place de la phrase « touchez pour ouvrir », écrite sous l'objet. */
  hint?: { x: number; y: number; w: number };
};

/** Emplacement des prénoms sur chaque photo, en % (x, y : coin haut gauche). */
export const SCENES: Record<string, Scene> = {
  "ecrin-velours": {
    fx: "sparkle",
    boxes: [
      { x: 20, y: 20, w: 60, h: 20, color: "#4f3206" },
      { x: 14, y: 52, w: 58, h: 14, color: "#4a0d1c", turn: 1 },
    ],
  },
  "parchemin-sable": { fx: "sand", boxes: [{ x: 27, y: 37, w: 46, h: 24, color: "#4a2408" }] },
  "fanous-henne": { fx: "flame", boxes: [{ x: 52, y: 29, w: 44, h: 38, color: "#f4cf82" }] },
  // Enveloppes cachetées (Canva) : les prénoms sont écrits sous le sceau.
  "bordeaux-soie": {
    fx: "sparkle",
    boxes: [{ x: 22, y: 56, w: 56, h: 20, color: "#6b1224", size: 10 }],
  },
  "berceau-nuages": {
    fx: "sparkle",
    boxes: [{ x: 18, y: 55, w: 62, h: 14, color: "#27465f", size: 14 }],
  },
  "univers-fete": {
    fx: "sparkle",
    boxes: [{ x: 10, y: 55, w: 80, h: 14, color: "#6d1f2a", size: 14 }],
  },
  "pop-diplome": {
    fx: "sparkle",
    boxes: [{ x: 10, y: 57, w: 80, h: 9, color: "#f0d797", size: 11 }],
  },
  "zellige-tlemcen": {
    fx: "sparkle",
    boxes: [{ x: 14, y: 56, w: 72, h: 8, color: "#f0d797", size: 10 }],
  },
  "costume-brode": {
    fx: "sparkle",
    tall: 2.1667,
    vest: true,
    boxes: [],
  },
  "emeraude-arche": {
    fx: "sparkle",
    tall: 2.1667,
    layers: { corps: 12.821, rabat: 43.162 },
    seal: { y: 46.2, size: 6 },
    boxes: [{ x: 8, y: 54.5, w: 84, h: 8, color: "#f0d797", size: 13 }],
    hint: { x: 10, y: 63.5, w: 80 },
  },
  "jardin-verre": { fx: "petals", boxes: [{ x: 22, y: 31, w: 56, h: 30, color: "#24503f" }] },
};

/** Paillettes réparties sur la photo (en %), jamais devant les prénoms. */
function bits({ fx, boxes }: Scene) {
  return Array.from({ length: 18 }, (_, i) => ({
    i,
    x: (i * 37) % 100,
    y: fx === "sand" ? 55 + ((i * 13) % 45) : fx === "flame" ? (i * 23) % 42 : (i * 61) % 100,
  })).filter(
    ({ x, y }) =>
      !boxes.some(
        (b) =>
          x > b.x - 4 &&
          x < b.x + b.w + 4 &&
          // Les pétales tombent sur toute la hauteur : seule leur colonne compte.
          (fx === "petals" || (y > b.y - 4 && y < b.y + b.h + 4)),
      ),
  );
}

export function PhotoScene({
  slug,
  names,
  initials,
  greeting,
  hint,
}: {
  slug: string;
  names: string;
  initials?: string;
  greeting?: string;
  hint?: string;
}) {
  const scene = SCENES[slug];
  if (!scene) return null;
  if (scene.vest && scene.tall)
    return (
      <VestScene slug={slug} ratio={scene.tall} names={names} greeting={greeting} hint={hint} />
    );
  const parts = names.split(/ & | و /);
  const longest = Math.max(...parts.map((p) => p.length));
  /** Enveloppe vue de près : un prénom composé long passe sur deux lignes, pour rester lisible. */
  const cut = scene.tall && parts.length === 1 && names.length > 11 ? names.indexOf(" ") : -1;
  const lines = cut > 0 ? [names.slice(0, cut), names.slice(cut + 1)] : [names];
  // Les lettres arabes sont bien plus étroites que la cursive latine.
  const letter = scene.tall && /[\u0600-\u06ff]/.test(names) ? 0.36 : 0.52;
  const widest = Math.max(...lines.map((l) => l.length));
  /** Deux prénoms l'un sous l'autre si la place est assez haute, sinon sur une ligne. */
  const stacked = (b: Box) => parts.length === 2 && b.h > 18;
  const joiner = / و /.test(names) ? "و" : "&";
  const { tall, layers, seal } = scene;
  const photo = (
    // eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé
    <img src={`/themes/${slug}/scene.webp`} alt="" width={1080} height={tall ? 2338 : 1440} />
  );
  const layer = (nom: "corps" | "rabat") => (
    // eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé
    <img src={`/themes/${slug}/${nom}.webp`} alt="" />
  );
  const content = (
    <>
      {layers ? layer("corps") : photo}
      {tall && !layers && (
        // Papier reconstitué derrière le sceau et le pompon, montré quand le rabat se lève.
        // eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé
        <img className="photo-papier" src={`/themes/${slug}/papier.webp`} alt="" />
      )}
      {!layers && <PhotoDepth slug={slug} ratio={tall} />}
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
              // Un texte long rétrécit pour tenir sur une ligne, sans monter sur le sceau.
              ...(b.size && {
                fontSize: `${Math.min(b.size, b.w / ((stacked(b) ? longest : widest) * letter))}cqw`,
              }),
            } as CSSProperties
          }
        >
          {stacked(b) ? (
            <>
              <span>{parts[0]}</span>
              <i>{joiner}</i>
              <span>{parts[1]}</span>
            </>
          ) : (
            lines.map((l) => <span key={l}>{l}</span>)
          )}
        </p>
      ))}
      {hint && scene.hint && (
        <p
          className="photo-line"
          style={{
            left: `${scene.hint.x}%`,
            top: `${scene.hint.y}%`,
            width: `${scene.hint.w}%`,
            color: scene.boxes[0].color,
          }}
        >
          {hint}
        </p>
      )}
    </>
  );
  return (
    <div
      className={`photo-scene fx-${scene.fx} ${tall ? "is-tall" : ""} ${layers ? "is-layers" : ""}`}
      style={
        tall
          ? ({
              "--ratio": tall,
              "--rabat": `url(/themes/${slug}/rabat.webp)`,
              "--corps": `url(/themes/${slug}/corps.webp)`,
              ...(layers && { "--c-top": `${layers.corps}%`, "--r-end": `${layers.rabat}%` }),
            } as CSSProperties)
          : undefined
      }
    >
      <div className="photo-zoom">
        {tall ? (
          <>
            <div className="photo-corps">{content}</div>
            <div className="photo-rabat">
              {layers ? layer("rabat") : photo}
              {seal && initials && (
                <span
                  className="photo-seal"
                  dir="ltr"
                  style={{ top: `${seal.y}%`, fontSize: `${seal.size}cqw` }}
                >
                  {initials}
                </span>
              )}
            </div>
          </>
        ) : (
          content
        )}
      </div>
      <span className="photo-sheen" aria-hidden="true" />
      {scene.fx === "flame" && <span className="photo-flame" aria-hidden="true" />}
      {/* Objet plein écran : aucune paillette, rien ne passe devant les prénoms. */}
      {!scene.hint && (
        <span className="photo-bits" aria-hidden="true">
          {bits(scene).map(({ i, x, y }) => (
            <i key={i} style={{ "--i": i, "--x": `${x}%`, "--y": `${y}%` } as CSSProperties} />
          ))}
        </span>
      )}
    </div>
  );
}
