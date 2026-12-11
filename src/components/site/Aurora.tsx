import type { CSSProperties } from "react";

/**
 * Fond du thème « aurore » : cinq calques de couleur fixes (dessinés une seule fois), dont un seul
 * est visible ; le changement de teinte est un fondu d'opacité (rien à redessiner). Sur ordinateur,
 * les taches dérivent doucement ; sur téléphone, le fond est immobile. Décoratif.
 */
/** Teintes disponibles : azur, violet, or, rose, turquoise. Une seule est visible à la fois. */
export const AURORA_HUES = [212, 285, 40, 330, 190] as const;

export function Aurora() {
  return (
    <div className="aurora" aria-hidden="true">
      <div className="aurora-field">
        {AURORA_HUES.map((h) => (
          <div key={h} className="aurora-l" data-h={h} style={{ "--h": h } as CSSProperties}>
            <i />
            <i />
            <i />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Étoiles à 8 branches en verre doré qui tournent en 3D. Positions en % de la zone, hors de la colonne de texte du héro (à gauche). */
const STARS = [
  { x: 84, y: 4, s: 54, d: 16, bob: 6, mobile: true },
  { x: 91, y: 55, s: 96, d: 26, bob: 8, mobile: false },
  { x: 47, y: 7, s: 58, d: 19, bob: 5, mobile: false },
  { x: 52, y: 88, s: 52, d: 24, bob: 6, mobile: false },
];

export function FloatingShapes({ className = "" }: { className?: string }) {
  return (
    <div className={`shapes ${className}`} aria-hidden="true">
      {STARS.map((m, i) => (
        <div
          key={i}
          className={`shape-float bob ${m.mobile ? "" : "max-md:hidden"}`}
          style={
            {
              insetInlineStart: `${m.x}%`,
              top: `${m.y}%`,
              animationDuration: `${m.bob}s`,
              animationDelay: `${-i * 1.7}s`,
            } as CSSProperties
          }
        >
          <div className="star3d" style={{ "--s": `${m.s}px`, "--d": `${m.d}s` } as CSSProperties}>
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>
      ))}
    </div>
  );
}
