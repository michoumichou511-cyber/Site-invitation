"use client";

import { useEffect, useRef } from "react";

/**
 * Mode « lecture démo » (`/i/demo-…?play=1`) : le site vitrine ou le script des vidéos
 * pilote l'invitation pas à pas. Accepté seulement sur les démos (vérifié côté serveur)
 * et seulement depuis la même origine. Le RSVP y est simulé : rien n'est écrit en base.
 */
export type DemoCommand =
  | { type: "louloua:open" }
  | { type: "louloua:scroll"; to: string | number }
  | { type: "louloua:rsvp"; seats: number };

/** Fonctions que l'ouverture et le RSVP enregistrent pour être pilotés en démo. */
export type DemoControls = { open?: () => void; rsvp?: (seats: number) => void };
export type DemoRef = React.RefObject<DemoControls>;

const isCommand = (data: unknown): data is DemoCommand =>
  typeof data === "object" &&
  data !== null &&
  typeof (data as { type?: unknown }).type === "string" &&
  (data as { type: string }).type.startsWith("louloua:");

export function useDemoPlayback(
  enabled: boolean,
  handlers: { open: () => void; rsvp: (seats: number) => void },
) {
  const ref = useRef(handlers);
  useEffect(() => {
    ref.current = handlers;
  });

  useEffect(() => {
    if (!enabled) return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin || !isCommand(e.data)) return;
      const cmd = e.data;
      if (cmd.type === "louloua:open") ref.current.open();
      else if (cmd.type === "louloua:rsvp") {
        ref.current.rsvp(Math.max(1, Math.floor(Number(cmd.seats) || 1)));
      } else if (cmd.type === "louloua:scroll") {
        const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
        const behavior: ScrollBehavior = smooth ? "smooth" : "auto";
        if (typeof cmd.to === "number") window.scrollTo({ top: cmd.to, behavior });
        else document.getElementById(cmd.to)?.scrollIntoView({ behavior, block: "start" });
      }
    };
    addEventListener("message", onMessage);
    // Prévient le parent (iframe) ou le script que l'invitation écoute.
    const ready = { type: "louloua:ready" };
    if (window.parent !== window) window.parent.postMessage(ready, location.origin);
    window.postMessage(ready, location.origin);
    return () => removeEventListener("message", onMessage);
  }, [enabled]);
}
