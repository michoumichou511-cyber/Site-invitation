"use client";

import { useState, useSyncExternalStore } from "react";

let cached: boolean | undefined;
const noopSubscribe = () => () => {};

/** WebGL présent, matériel réel (pas de rendu logiciel) et mouvement autorisé. Mesuré une fois. */
function detect3d(): boolean {
  if (cached !== undefined) return cached;
  try {
    const c = document.createElement("canvas");
    const g = (c.getContext("webgl2") ?? c.getContext("webgl")) as WebGLRenderingContext | null;
    const info = g?.getExtension("WEBGL_debug_renderer_info");
    const gpu = info && g ? String(g.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    cached = Boolean(g) && !reduce && !/swiftshader|llvmpipe|software|basic render/i.test(gpu);
  } catch {
    cached = false;
  }
  return cached;
}

/**
 * État de l'ouverture 3D : voulue (WebGL réel), prête (premier rendu fait), perdue (trop lente,
 * on revient au CSS). `active` : la 3D est affichée ; `shown` : elle a remplacé le CSS.
 */
export function use3d() {
  const want = useSyncExternalStore(noopSubscribe, detect3d, () => false);
  const [ready, setReady] = useState(false);
  const [lost, setLost] = useState(false);
  const active = want && !lost;
  return {
    active,
    shown: active && ready,
    onReady: () => setReady(true),
    onLost: () => setLost(true),
  };
}
