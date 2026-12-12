"use client";

import type { CSSProperties } from "react";

type Kind = "petal" | "star" | "orb" | "leaf" | "heart";
const KINDS: Kind[] = ["petal", "star", "orb", "leaf", "heart"];

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Formes en volume qui tombent doucement en tournant sur elles-mêmes (rotation 3D CSS) une fois
 * l'invitation ouverte : pétales, étoiles dorées, perles, feuilles ou cœurs, dans les couleurs
 * du modèle. Deux formes par modèle, choisies d'après son nom. Transform et opacity seulement ;
 * sur téléphone l'animation se joue deux fois puis s'arrête (pas de mouvement permanent).
 */
export function Floaters({ slug, colors }: { slug: string; colors: string[] }) {
  const h = hash(slug);
  const kinds = [KINDS[h % KINDS.length], KINDS[(h >>> 3) % KINDS.length]];
  const count = 9;
  return (
    <div className="inv-floaters" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const r = hash(`${slug}-${i}`);
        const size = 14 + (r % 18);
        const style = {
          "--x": `${(r >>> 4) % 96}%`,
          "--s": `${size}px`,
          "--d": `${11 + ((r >>> 8) % 9)}s`,
          "--w": `${-((r >>> 12) % 14)}s`,
          "--sway": `${((r >>> 16) % 60) - 30}px`,
          "--rx": `${360 * (1 + ((r >>> 3) % 2))}deg`,
          "--ry": `${360 * (1 + ((r >>> 5) % 2))}deg`,
          "--c": colors[i % colors.length] ?? "#d9b27c",
        } as CSSProperties;
        return <i key={i} className="inv-fl" data-k={kinds[i % 2]} style={style} />;
      })}
    </div>
  );
}
