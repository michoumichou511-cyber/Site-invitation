import type { CSSProperties } from "react";

/**
 * Motifs algériens au trait qui flottent en fond (étoile à 8 branches, croissant, jasmin,
 * arc de la Casbah, fibule kabyle, lanterne, carreau de zellige). Décoratifs : CSS seul,
 * figés en « moins de mouvement », masqués aux lecteurs d'écran.
 */
const PATHS = {
  star: (
    <>
      <rect x="5" y="5" width="14" height="14" />
      <rect x="5" y="5" width="14" height="14" transform="rotate(45 12 12)" />
      <circle cx="12" cy="12" r="2.2" />
    </>
  ),
  crescent: (
    <>
      <path d="M14.5 3.2a9 9 0 1 0 6.3 14.6A7.2 7.2 0 1 1 14.5 3.2z" />
      <path d="m18.5 6.5.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6z" />
    </>
  ),
  jasmine: (
    <>
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse key={r} cx="12" cy="6.6" rx="2.6" ry="4.4" transform={`rotate(${r} 12 12)`} />
      ))}
      <circle cx="12" cy="12" r="1.6" />
    </>
  ),
  arch: (
    <>
      <path d="M5 22V11a7 7 0 0 1 14 0v11" />
      <path d="M9 22v-7a3 3 0 0 1 6 0v7M3 22h18" />
    </>
  ),
  fibula: (
    <>
      <path d="M12 3 19 15H5z" />
      <circle cx="12" cy="10.5" r="2" />
      <path d="M8 15v3m4-3v4m4-4v3" />
      <circle cx="8" cy="19.2" r=".9" />
      <circle cx="12" cy="20.2" r=".9" />
      <circle cx="16" cy="19.2" r=".9" />
    </>
  ),
  lantern: (
    <>
      <path d="M12 2v2M9.5 4h5L17 8H7z" />
      <path d="M7 8h10l-1.2 10H8.2zM10 8v10m4-10v10M9 18h6l-1 3h-4z" />
    </>
  ),
  tile: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="1" />
      <path d="m12 4.5 2.6 4.9 4.9 2.6-4.9 2.6-2.6 4.9-2.6-4.9L4.5 12l4.9-2.6z" />
    </>
  ),
};

type Name = keyof typeof PATHS;
type Spot = { n: Name; x: number; y: number; s: number; mobile?: boolean };

/** Positions en % de la zone ; `mobile` = gardé sur petit écran (moins chargé). */
const SPOTS: Spot[] = [
  { n: "star", x: 4, y: 12, s: 30, mobile: true },
  { n: "jasmine", x: 88, y: 8, s: 26, mobile: true },
  { n: "crescent", x: 12, y: 46, s: 28 },
  { n: "lantern", x: 92, y: 40, s: 30, mobile: true },
  { n: "tile", x: 46, y: 6, s: 22 },
  { n: "fibula", x: 6, y: 78, s: 28, mobile: true },
  { n: "arch", x: 80, y: 74, s: 30 },
  { n: "star", x: 58, y: 88, s: 20 },
  { n: "jasmine", x: 34, y: 70, s: 18 },
];

export function Motifs({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden text-brass ${className}`}
    >
      {SPOTS.map((m, i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`motif absolute opacity-80 ${m.mobile ? "" : "max-md:hidden"}`}
          style={
            {
              insetInlineStart: `${m.x}%`,
              top: `${m.y}%`,
              width: m.s,
              height: m.s,
              "--i": i,
            } as CSSProperties
          }
        >
          {PATHS[m.n]}
        </svg>
      ))}
    </div>
  );
}
