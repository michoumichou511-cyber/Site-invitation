"use client";

import { useEffect, useRef, useState } from "react";
import type { DemoRef } from "../engine/demoPlay";

export type OpenerProps = {
  t: (key: string, vars?: Record<string, string | number>) => string;
  cardText: string;
  initials: string;
  greeting: string;
  onOpen: () => void;
  onGone: () => void;
  /** Mode démo : l'ouverture s'y enregistre pour être déclenchée par le site. */
  demoRef?: DemoRef;
  /** Dossier des décors du thème et ton de l'ouverture (ouverture « lettre »). */
  art?: string;
  tone?: "love" | "party";
};

/** Logique commune des ouvertures : un seul déclenchement, vibration, durée, geste vers le haut. */
export function useOpener(
  { onOpen, onGone, demoRef }: Pick<OpenerProps, "onOpen" | "onGone" | "demoRef">,
  duration = 1700,
) {
  const [open, setOpen] = useState(false);
  const [gone, setGone] = useState(false);
  const startY = useRef<number | null>(null);

  const trigger = () => {
    if (open) return;
    setOpen(true);
    navigator.vibrate?.(30);
    onOpen();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(
      () => {
        setGone(true);
        onGone();
      },
      reduce ? 0 : duration,
    );
  };

  useEffect(() => {
    if (demoRef) demoRef.current.open = trigger;
  });

  const swipe = {
    onPointerDown: (e: React.PointerEvent) => (startY.current = e.clientY),
    onPointerUp: (e: React.PointerEvent) => {
      if (startY.current !== null && startY.current - e.clientY > 40) trigger();
      startY.current = null;
    },
  };

  return { open, gone, trigger, swipe };
}
