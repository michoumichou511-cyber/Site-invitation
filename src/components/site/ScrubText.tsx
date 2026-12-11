"use client";

import { useEffect, useRef } from "react";
import { onFirstInteraction } from "@/lib/idle";

/**
 * Paragraphe qui se révèle mot à mot pendant qu'on défile (GSAP ScrollTrigger, opacité seulement).
 * Le texte est entièrement lisible tel quel : sans JavaScript, en « moins de mouvement » ou sur
 * appareil modeste, rien ne change. La découpe se fait par mots, sans toucher aux lettres, donc
 * l'arabe garde ses liaisons.
 */
export function ScrubText({
  children,
  className,
  as: Tag = "p",
}: {
  children: string;
  className?: string;
  as?: "p" | "h2" | "div";
}) {
  const ref = useRef<HTMLElement>(null);
  const words = children.split(/\s+/).filter(Boolean);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const nav = navigator as Navigator & { deviceMemory?: number };
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      (nav.deviceMemory ?? 4) < 4 ||
      (nav.hardwareConcurrency ?? 4) < 4
    )
      return;
    let cancelled = false;
    let revert: (() => void) | undefined;
    const run = async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const ctx = gsap.context(() => {
        const spans = el.querySelectorAll<HTMLElement>("[data-sw]");
        gsap.fromTo(
          spans,
          { opacity: 0.2 },
          {
            opacity: 1,
            ease: "none",
            stagger: 0.12,
            scrollTrigger: { trigger: el, start: "top 88%", end: "bottom 50%", scrub: 0.4 },
          },
        );
      }, el);
      revert = () => ctx.revert();
    };
    const cancel = onFirstInteraction(() => void run());
    return () => {
      cancelled = true;
      cancel();
      revert?.();
    };
  }, []);

  return (
    <Tag ref={ref as never} className={className}>
      {words.map((w, i) => (
        <span key={i} data-sw>
          {w}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </Tag>
  );
}
