"use client";

import { useEffect, useRef } from "react";
import { onFirstInteraction } from "@/lib/idle";

/**
 * Titre révélé mot par mot (GSAP SplitText + ScrollTrigger), chargé à la demande.
 * Le texte est lisible tel quel si l'animation ne se lance pas.
 */
export function SplitTitle({
  as: Tag = "h2",
  className,
  children,
  id,
}: {
  as?: "h1" | "h2";
  className?: string;
  children: string;
  id?: string;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let revert: (() => void) | undefined;
    let cancelled = false;
    const run = async () => {
      const [{ gsap }, { ScrollTrigger }, { SplitText }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
        import("gsap/SplitText"),
      ]);
      if (cancelled || !ref.current) return;
      gsap.registerPlugin(ScrollTrigger, SplitText);
      const ctx = gsap.context(() => {
        // Chaque ligne monte depuis un masque (comme découpée dans la page). Jamais de
        // découpe en lettres : elle casserait les liaisons de l'arabe. autoSplit recalcule
        // les lignes si l'écran tourne ou si la police finit de charger.
        SplitText.create(ref.current!, {
          type: "lines",
          mask: "lines",
          autoSplit: true,
          onSplit: (self) => {
            // Le masque coupe ce qui dépasse : on l'agrandit sans bouger le texte
            // (jambages, accents, italiques).
            for (const m of self.masks as HTMLElement[]) {
              m.style.padding = "0.14em 0.1em";
              m.style.margin = "-0.14em -0.1em";
            }
            return gsap.from(self.lines, {
              yPercent: 110,
              rotate: 3,
              transformOrigin: "0% 100%",
              stagger: 0.12,
              duration: 0.95,
              ease: "power4.out",
              scrollTrigger: { trigger: ref.current, start: "top 88%", once: true },
            });
          },
        });
      });
      revert = () => ctx.revert();
    };
    // Titre déjà à l'écran au chargement : pas d'animation (il reste lisible tel quel).
    if (ref.current && ref.current.getBoundingClientRect().top < innerHeight) return;
    const cancelStart = onFirstInteraction(() => void run());
    return () => {
      cancelled = true;
      cancelStart();
      revert?.();
    };
  }, []);
  return (
    <Tag ref={ref} id={id} className={className}>
      {children}
    </Tag>
  );
}
