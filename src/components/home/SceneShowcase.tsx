"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ComponentType } from "react";
import { use3d } from "../../invitation/openers/use3d";
import { ShowcaseFrames } from "./ShowcaseFrames";

export type SceneProps<E> = {
  progress: React.RefObject<number>;
  extra: E;
  narrow: boolean;
  rtl: boolean;
  active: boolean;
  onReady: () => void;
  onLost: () => void;
};

const subscribeNarrow = (cb: () => void) => {
  addEventListener("resize", cb);
  return () => removeEventListener("resize", cb);
};

/**
 * Scène 3D pilotée par le défilement : section épinglée (sticky, pas de pin GSAP) où une scène
 * three.js (`Scene`) suit la progression pendant que les étapes de texte se succèdent.
 * Téléphone, sans WebGL ou 3D trop lente : la même animation en séquence d'images pré-calculées
 * (`dir`/d-XX.webp et m-XX.webp). « Moins de mouvement » : plus d'épinglage, tout en liste.
 */
export function SceneShowcase<E>({
  id,
  className,
  hue,
  title,
  steps,
  rtl,
  Scene,
  extra,
  dir,
  framesD,
  framesM,
}: {
  id: string;
  className: string;
  hue: string;
  title: string;
  steps: { title: string; text: string }[];
  rtl: boolean;
  Scene: ComponentType<SceneProps<E>>;
  extra: E;
  dir: string;
  framesD: number;
  framesM: number;
}) {
  const gl = use3d();
  const narrow = useSyncExternalStore(
    subscribeNarrow,
    () => innerWidth < 768,
    () => false,
  );
  const wrap = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [step, setStep] = useState(0);
  const [inView, setInView] = useState(false);
  const [near, setNear] = useState(false);
  // Même 3D en direct sur téléphone et sur ordinateur ; les images pré-calculées ne servent
  // que sans WebGL ou si l'appareil ne suit vraiment pas.
  const mode3d = gl.active;
  const count = steps.length;

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), {
      rootMargin: "20% 0px",
    });
    io.observe(el);
    const nearIo = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), {
      rootMargin: "40% 0px",
    });
    nearIo.observe(el);
    // Préparée pendant que le visiteur regarde la salle du patio, pas pendant que la caméra avance.
    const tot = () => setNear(true);
    addEventListener("patio-pret", tot, { once: true });
    // Mieux encore : dès que la ville est prête et que le visiteur ne défile pas (il lit, il écrit son prénom).
    let bouge = 0;
    let calme = 0;
    const defile = () => (bouge = performance.now());
    const guette = () => {
      bouge = performance.now() + 1500;
      calme = window.setInterval(() => {
        if (performance.now() - bouge < 1500) return;
        clearInterval(calme);
        tot();
      }, 300);
    };
    addEventListener("casbah-prete", guette, { once: true });
    addEventListener("scroll", defile, { passive: true });
    const update = () => {
      const r = el.getBoundingClientRect();
      const top = 65; // hauteur de l'en-tête : la scène se fige juste dessous
      const span = r.height - (innerHeight - top);
      const p = span > 0 ? Math.min(1, Math.max(0, (top - r.top) / span)) : 0;
      progress.current = p;
      const s = Math.min(count - 1, Math.floor(p * count));
      setStep((prev) => (prev === s ? prev : s));
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => {
      io.disconnect();
      nearIo.disconnect();
      removeEventListener("patio-pret", tot);
      removeEventListener("casbah-prete", guette);
      removeEventListener("scroll", defile);
      clearInterval(calme);
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, [count]);

  return (
    <section
      ref={wrap}
      id={id}
      aria-label={title}
      data-hue={hue}
      className={`show3d ${className} ${mode3d ? "show3d-live" : ""}`}
    >
      <div className="show3d-stick">
        <div className={`show3d-beam ${className}-beam`} aria-hidden="true" />
        <h2 className="eyebrow letter3d-title">{title}</h2>
        {mode3d && near && (
          <div className="show3d-canvas" aria-hidden="true">
            <Scene
              progress={progress}
              extra={extra}
              narrow={narrow}
              rtl={rtl}
              active={inView}
              onReady={gl.onReady}
              onLost={gl.onLost}
            />
          </div>
        )}
        {!mode3d && (
          <ShowcaseFrames
            key={narrow ? "m" : "d"}
            progress={progress}
            count={narrow ? framesM : framesD}
            prefix={narrow ? "m" : "d"}
            dir={dir}
            active={inView}
            near={near}
          />
        )}
        <div className="show3d-copy">
          {steps.map((s, i) => (
            <div key={s.title} className="show3d-chapter" data-on={step === i ? "1" : undefined}>
              <span className="letter3d-num" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h2>{s.title}</h2>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
        <ol className="letter3d-index" aria-hidden="true">
          {steps.map((s, i) => (
            <li key={s.title} data-active={step === i ? "" : undefined}>
              {String(i + 1).padStart(2, "0")}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
