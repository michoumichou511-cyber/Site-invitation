"use client";

import { useEffect } from "react";

/**
 * Écran tactile : pendant que le doigt défile, les boucles décoratives sont mises en pause
 * (`html.is-scrolling`), puis reprennent. Mêmes animations que sur ordinateur, mais le
 * processeur du téléphone reste libre pour la 3D et le défilement.
 */
export function ScrollCalm() {
  useEffect(() => {
    if (!matchMedia("(pointer: coarse)").matches) return;
    const root = document.documentElement;
    let timer = 0;
    const onScroll = () => {
      root.classList.add("is-scrolling");
      window.clearTimeout(timer);
      timer = window.setTimeout(() => root.classList.remove("is-scrolling"), 180);
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
      root.classList.remove("is-scrolling");
    };
  }, []);
  return null;
}
