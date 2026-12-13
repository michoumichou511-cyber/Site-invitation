import type { CSSProperties } from "react";

/** Étoile khatam à huit branches (mêmes proportions que scripts/brand.sculta). */
const star = (outer: number, inner: number, turn = 0) =>
  `M${Array.from({ length: 16 }, (_, i) => {
    const r = i % 2 ? inner : outer;
    const a = (i * Math.PI) / 8 + turn;
    return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
  }).join("L")}Z`;

/**
 * Emblème Lou'lou'a en relief : anneaux, étoile, étoile intérieure, perle et croissant sur des
 * plans séparés (translateZ) dans un même repère 3D. CSS seul : la rotation ne coûte que de la
 * composition, sur tous les appareils. Décoratif.
 */
export function Emblem({ className = "" }: { className?: string }) {
  const layer = (z: number, children: React.ReactNode) => (
    <svg viewBox="-100 -100 200 200" style={{ "--z": z } as CSSProperties}>
      {children}
    </svg>
  );
  return (
    <div className={`emblem ${className}`} aria-hidden="true">
      <div className="emblem-turn">
        {layer(-3, <circle r="94" fill="none" stroke="#cdb4e6" strokeWidth="1.2" opacity="0.8" />)}
        {layer(-2, <circle r="86" fill="none" stroke="#f2cf84" strokeWidth="2.4" />)}
        {layer(-1, <path d={star(76, 40)} fill="#b8913f" />)}
        {layer(0, <path d={star(75, 40)} fill="none" stroke="#fbe7b6" strokeWidth="1.6" />)}
        {layer(1, <path d={star(43, 23, Math.PI / 16)} fill="#f09a9a" />)}
        {layer(2, <circle r="12" fill="#fff7ee" />)}
        {layer(3, <path d="M-4 -96a9 9 0 1 0 11 11a7.5 7.5 0 0 1-11-11Z" fill="#fbe7b6" />)}
      </div>
    </div>
  );
}
