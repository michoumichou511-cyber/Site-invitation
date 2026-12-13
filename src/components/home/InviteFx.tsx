"use client";

import { useEffect, useRef } from "react";

type Bit = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  spin: number;
  heart: boolean;
  color: string;
};

const COLORS = ["#f9dc8a", "#f6c46a", "#fff1c9", "#f4a3b4", "#d9b3ff"];

/**
 * Invitation au défilement, au bout des doigts : la scène s'incline vers la souris ou le doigt
 * (1:1, puis revient en douceur), le curseur sème de la poussière d'or et un toucher fait
 * jaillir cœurs et étincelles. `touch-action: pan-y` : le défilement vertical reste libre.
 * Le canvas ne dessine que tant qu'il reste des particules.
 */
export function InviteFx() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = canvas.current;
    const pin = cv?.parentElement;
    const stage = pin?.querySelector<HTMLElement>(".bld-stage");
    const g = cv?.getContext("2d");
    if (!cv || !pin || !stage || !g) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const bits: Bit[] = [];
    const target = { x: 0, y: 0 };
    const tilt = { x: 0, y: 0 };
    let raf = 0;
    let last = 0;

    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(cv.clientWidth * dpr);
      cv.height = Math.round(cv.clientHeight * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const k = 1 - Math.exp(-dt * 12);
      tilt.x += (target.x - tilt.x) * k;
      tilt.y += (target.y - tilt.y) * k;
      stage.style.transform = `perspective(1100px) rotateX(${(-tilt.y * 11).toFixed(2)}deg) rotateY(${(tilt.x * 16).toFixed(2)}deg)`;
      g.clearRect(0, 0, cv.clientWidth, cv.clientHeight);
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i];
        b.life -= dt;
        if (b.life <= 0) {
          bits.splice(i, 1);
          continue;
        }
        b.vy += 260 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.spin += dt * 4;
        g.globalAlpha = Math.min(1, b.life * 1.6);
        g.fillStyle = b.color;
        g.save();
        g.translate(b.x, b.y);
        g.rotate(Math.sin(b.spin) * 0.6);
        g.beginPath();
        const s = b.size;
        if (b.heart) {
          g.moveTo(0, s);
          g.bezierCurveTo(-s * 1.6, -s * 0.2, -s * 0.6, -s * 1.4, 0, -s * 0.45);
          g.bezierCurveTo(s * 0.6, -s * 1.4, s * 1.6, -s * 0.2, 0, s);
        } else {
          // étincelle à quatre branches
          for (let p = 0; p < 8; p++) {
            const r = p % 2 ? s * 0.32 : s;
            const a = (p * Math.PI) / 4;
            g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
        }
        g.fill();
        g.restore();
      }
      g.globalAlpha = 1;
      const moving =
        Math.abs(target.x - tilt.x) + Math.abs(target.y - tilt.y) > 0.002 || bits.length > 0;
      raf = moving ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    const emit = (x: number, y: number, n: number, speed: number, hearts: boolean) => {
      for (let i = 0; i < n && bits.length < 160; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = speed * (0.35 + Math.random() * 0.65);
        bits.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - speed * 0.5,
          life: 0.5 + Math.random() * 0.8,
          size: 2.5 + Math.random() * (hearts ? 7 : 4),
          spin: Math.random() * 6,
          heart: hearts && i % 3 === 0,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
        });
      }
    };

    const at = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
    };
    const move = (e: PointerEvent) => {
      const p = at(e);
      target.x = Math.max(-1, Math.min(1, (p.x / p.w) * 2 - 1));
      target.y = Math.max(-1, Math.min(1, (p.y / p.h) * 2 - 1));
      emit(p.x, p.y, 2, 60, false);
      wake();
    };
    const down = (e: PointerEvent) => {
      const p = at(e);
      emit(p.x, p.y, 36, 260, true);
      move(e);
    };
    const rest = () => {
      target.x = 0;
      target.y = 0;
      wake();
    };

    // Souris : la scène suit tant que le curseur reste là ; au doigt, elle revient quand on lève.
    const up = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") rest();
    };

    size();
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    pin.addEventListener("pointermove", move, { passive: true });
    pin.addEventListener("pointerdown", down, { passive: true });
    pin.addEventListener("pointerleave", rest);
    pin.addEventListener("pointerup", up);
    pin.addEventListener("pointercancel", rest);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      pin.removeEventListener("pointermove", move);
      pin.removeEventListener("pointerdown", down);
      pin.removeEventListener("pointerleave", rest);
      pin.removeEventListener("pointerup", up);
      pin.removeEventListener("pointercancel", rest);
      stage.style.transform = "";
    };
  }, []);

  return <canvas ref={canvas} className="bld-fx" aria-hidden="true" />;
}
