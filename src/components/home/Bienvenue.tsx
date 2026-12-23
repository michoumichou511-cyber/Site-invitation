"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import "./bienvenue.css";

const CLE = "louloua-bienvenue";
/** Une fois par visite, jamais avec « moins de mouvement » ni en économie de données. */
const DEJA = `try{var c=navigator.connection;if(sessionStorage.getItem("${CLE}")||matchMedia("(prefers-reduced-motion: reduce)").matches||c&&c.saveData)document.documentElement.dataset.bienvenue="non"}catch(e){}`;
/** Chaque chiffre reste au moins ce temps ; au-delà de la limite, on entre même si tout n'est pas prêt. */
const CHIFFRE = 850;
const LIMITE = 15000;
const useAvantPeinture = typeof window === "undefined" ? useEffect : useLayoutEffect;

export type TextesBienvenue = {
  marque: string;
  attente: string;
  bienvenue: string;
  entrer: string;
};

/**
 * Porte de l'accueil : « 3, 2, 1, bienvenue » suit le vrai chargement de la ville 3D (événements de
 * CasbahJourney), puis les deux battants s'ouvrent. Sans JavaScript, elle s'efface toute seule (CSS).
 */
export function Bienvenue({ t }: { t: TextesBienvenue }) {
  const [etape, setEtape] = useState<3 | 2 | 1 | 0 | -1 | -2>(3);
  const [part, setPart] = useState(0);
  const boite = useRef<HTMLDivElement>(null);
  const entrer = useRef(() => {});

  useAvantPeinture(() => {
    const html = document.documentElement;
    let vu = html.dataset.bienvenue === "non";
    try {
      vu ||= !!sessionStorage.getItem(CLE);
    } catch {}
    if (vu) {
      html.dataset.bienvenue = "non";
      setEtape(-2);
      return;
    }
    html.dataset.bienvenue = "oui";
    const debut = performance.now();
    let reel = 0;
    let prete = false;
    let n = 3;
    let depuis = debut;
    const charge = (e: Event) => (reel = Math.max(reel, (e as CustomEvent<number>).detail));
    const fin = () => {
      prete = true;
      reel = 1;
    };
    entrer.current = () => {
      fin();
      n = 1;
      depuis = 0;
    };
    addEventListener("casbah-charge", charge);
    addEventListener("casbah-prete", fin);
    addEventListener("casbah-repli", fin);
    const pas = setInterval(() => {
      const ici = performance.now();
      if (ici - debut > LIMITE) fin();
      setPart(prete ? 1 : reel);
      if (ici - depuis < (n > 0 ? CHIFFRE : n === 0 ? 1150 : 1500)) return;
      if (n === 1 && !prete) return;
      if (n > 1 && reel < (4 - n) / 3) return;
      n--;
      depuis = ici;
      setEtape(n as 0);
      if (n === -1) {
        try {
          sessionStorage.setItem(CLE, "1");
        } catch {}
      }
      if (n === -2) {
        html.dataset.bienvenue = "non";
        clearInterval(pas);
      }
    }, 80);
    // La page reste en haut tant que la porte est fermée.
    const b = boite.current;
    const retenir = (e: Event) => e.preventDefault();
    b?.addEventListener("wheel", retenir, { passive: false });
    b?.addEventListener("touchmove", retenir, { passive: false });
    return () => {
      clearInterval(pas);
      removeEventListener("casbah-charge", charge);
      removeEventListener("casbah-prete", fin);
      removeEventListener("casbah-repli", fin);
      b?.removeEventListener("wheel", retenir);
      b?.removeEventListener("touchmove", retenir);
    };
  }, []);

  if (etape === -2) return null;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: DEJA }} />
      <div ref={boite} className="bv" data-ouvre={etape === -1 || undefined}>
        <div className="bv-lumiere" />
        <div className="bv-battant bv-un" />
        <div className="bv-battant bv-deux" />
        <div className="bv-coeur">
          <p className="bv-marque">{t.marque}</p>
          <p className="bv-attente" data-la={etape > 0 || undefined}>
            {t.attente}
          </p>
          <div className="bv-medaillon" aria-hidden="true">
            <svg viewBox="0 0 200 200">
              <g className="bv-etoile">
                <rect x="42" y="42" width="116" height="116" />
                <rect x="42" y="42" width="116" height="116" transform="rotate(45 100 100)" />
              </g>
              <circle cx="100" cy="100" r="94" />
              <circle
                className="bv-tour"
                cx="100"
                cy="100"
                r="94"
                pathLength="1"
                style={{ strokeDashoffset: 1 - Math.max(0.03, part) }}
              />
            </svg>
            {etape > 0 && (
              <span key={etape} className="bv-chiffre">
                {etape}
              </span>
            )}
          </div>
          <p className="bv-mot" role="status">
            {etape <= 0 && <span>{t.bienvenue}</span>}
          </p>
          <button type="button" className="bv-entrer" onClick={() => entrer.current()}>
            {t.entrer}
          </button>
        </div>
      </div>
    </>
  );
}
