import type { ReactNode } from "react";
import { Emblem } from "./Emblem";

/**
 * Bandeau d'ouverture des pages de la vitrine : grande image sombre (parallaxe CSS au défilement),
 * titre, introduction et boutons. L'image est chargée en priorité (c'est le LCP de ces pages).
 */
export function PageHero({
  eyebrow,
  title,
  lead,
  image,
  children,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  image: string;
  children?: ReactNode;
}) {
  return (
    <section className="phero">
      {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà compressé (public/pages) */}
      <img
        className="phero-img"
        src={image}
        alt=""
        width={1280}
        height={716}
        fetchPriority="high"
        decoding="async"
      />
      <div className="phero-veil" aria-hidden="true" />
      <Emblem className="emblem-hero" />
      <div className="phero-in mx-auto max-w-site px-4">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="phero-title">{title}</h1>
        {lead && <p className="phero-lead">{lead}</p>}
        {children && <div className="phero-cta">{children}</div>}
      </div>
    </section>
  );
}
