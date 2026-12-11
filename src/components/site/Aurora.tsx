import type { CSSProperties } from "react";

/**
 * Fond animé du thème « aurore » : trois taches de couleur qui dérivent doucement et suivent le
 * défilement. Décoratif, masqué aux lecteurs d'écran ; invisible tant qu'aucune page n'utilise
 * le thème (.aurora-page). Seulement des déplacements (transform) : 60 i/s sans filtre de flou.
 */
export function Aurora() {
  return (
    <div className="aurora" aria-hidden="true">
      <div className="aurora-field">
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}

/** Étoiles à 8 branches en verre doré qui tournent en 3D. Positions en % de la zone. */
const STARS = [
  { x: 82, y: 3, s: 54, d: 16, bob: 6, mobile: true },
  { x: 1, y: 60, s: 62, d: 22, bob: 7, mobile: true },
  { x: 91, y: 55, s: 96, d: 26, bob: 8, mobile: false },
  { x: 47, y: 7, s: 58, d: 19, bob: 5, mobile: false },
  { x: 6, y: 82, s: 56, d: 24, bob: 6, mobile: false },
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
