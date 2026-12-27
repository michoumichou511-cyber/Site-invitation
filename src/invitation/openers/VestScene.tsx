import "./vest.css";
import type { CSSProperties } from "react";

/**
 * Petit gilet brodé, vu de face et en plein écran : deux pans de velours fermés par des boutons
 * tressés, la chemise dessous, et une étiquette pendue au dernier bouton où s'écrit le prénom.
 * À l'ouverture, l'étiquette se détache et les pans s'écartent (vest.css). En arabe, le dessin
 * se retourne (le gilet se boutonne dans l'autre sens), jamais le texte.
 * Images : public/themes/<slug>/{chemise,gauche,droite,etiquette}.webp.
 */
export function VestScene({
  slug,
  ratio,
  names,
  greeting,
  hint,
}: {
  slug: string;
  ratio: number;
  names: string;
  greeting?: string;
  hint?: string;
}) {
  const src = (nom: string) => `/themes/${slug}/${nom}.webp`;
  /** Prénom composé : deux lignes au plus (une seule en arabe s'il tient), jamais hors de l'étiquette. */
  const arabic = /[\u0600-\u06ff]/.test(names);
  const lines = names.length > (arabic ? 16 : 11) ? twoLines(names) : [names];
  const widest = Math.max(...lines.map((l) => l.length));
  const tallest = (lines.length > 1 ? (arabic ? 9 : 12) : 17) * (greeting ? 0.8 : 1);
  const size = Math.min(tallest, 56 / (widest * (arabic ? 0.4 : 0.52)));
  return (
    <div className="photo-scene is-tall is-vest" style={{ "--ratio": ratio } as CSSProperties}>
      {/* eslint-disable @next/next/no-img-element -- WebP déjà optimisés */}
      <div className="vest-art" aria-hidden="true">
        <img className="vest-shirt" src={src("chemise")} alt="" />
        <img className="vest-half is-left" src={src("gauche")} alt="" fetchPriority="high" />
        <img className="vest-half is-right" src={src("droite")} alt="" fetchPriority="high" />
      </div>
      <div className="vest-tag">
        <img src={src("etiquette")} alt="" />
        <div className="vest-label">
          {greeting && <p className="vest-greet">{greeting}</p>}
          <p className="vest-names" style={{ fontSize: `${size}cqw` }}>
            {lines.map((l, i) => (
              <span key={i}>{l}</span>
            ))}
          </p>
          {hint && <p className="vest-hint">{hint}</p>}
        </div>
      </div>
      {/* eslint-enable @next/next/no-img-element */}
    </div>
  );
}

/** Coupe à l'espace qui donne les deux lignes les plus égales. */
function twoLines(text: string): string[] {
  const words = text.split(" ");
  const cuts = words
    .slice(1)
    .map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]);
  const longest = (pair: string[]) => Math.max(...pair.map((l) => l.length));
  return cuts.sort((x, y) => longest(x) - longest(y))[0] ?? [text];
}
