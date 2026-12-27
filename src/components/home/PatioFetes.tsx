"use client";

import "./patio/patio.css";
import { useEffect, useRef, useState } from "react";
import { use3d } from "../../invitation/openers/use3d";
import { lirePrenom, suivrePrenom } from "./casbah/cartePartagee";
import type { monterPatio, Phase } from "./patio/scene";
import type { sonsPatio } from "./patio/son";

export type PortePatio = {
  id: string;
  /** Nom court, posé sur la porte. */
  nom: string;
  titre: string;
  texte: string;
  /** Tous les modèles de cette fête : lien réel, suivi si la 3D n'est pas là. */
  fete: string;
  modele: string;
  commande: string;
  ecrans: readonly [string, string];
};
export type TextesPatio = Record<
  "titre" | "sous" | "choisir" | "voir" | "creer" | "retour" | "autres" | "son",
  string
>;

/**
 * « Quelle fête préparez-vous ? » : on descend dans un patio algérien, on choisit une porte, elle
 * s'ouvre sur la salle et une main au henné ouvre l'invitation dans le téléphone.
 * Photos reprojetées sur une 3D simple (patio/scene.ts), donc réalistes et légères.
 * Sans WebGL, sans JavaScript ou en « moins de mouvement » : la photo du patio et les liens.
 */
export function PatioFetes({
  portes,
  textes,
  langue,
}: {
  portes: PortePatio[];
  textes: TextesPatio;
  langue: "fr" | "ar";
}) {
  const gl = use3d();
  const piste = useRef<HTMLElement>(null);
  const toile = useRef<HTMLCanvasElement>(null);
  const etiquettes = useRef<(HTMLAnchorElement | null)[]>([]);
  const scene = useRef<ReturnType<typeof monterPatio> | null>(null);
  const [vue, setVue] = useState<{ phase: Phase; choix: number }>({ phase: "titre", choix: 0 });
  // Porte touchée dont la salle arrive encore : on le montre tout de suite.
  const [charge, setCharge] = useState(-1);
  // Son éteint au départ ; tout est fabriqué au premier appui sur le bouton.
  const [son, setSon] = useState(false);
  const sons = useRef<ReturnType<typeof sonsPatio> | null>(null);
  const ici = useRef(false);
  const { active, shown, onReady, onLost } = gl;
  const suite = useRef({ onReady, onLost, portes });
  useEffect(() => {
    suite.current = { onReady, onLost, portes };
  });

  useEffect(() => {
    const el = piste.current;
    const canvas = toile.current;
    if (!el || !canvas || !active) return;
    let fini = false;
    let visible = false;
    const lance = async () => {
      const m = await import("./patio/scene");
      if (fini) return;
      scene.current = m.monterPatio({
        canvas,
        etiquettes: etiquettes.current,
        ecrans: suite.current.portes.map((p) => p.ecrans),
        langue,
        prenom: lirePrenom,
        onPorte: () => sons.current?.porte(),
        progres: () => {
          const r = el.getBoundingClientRect();
          return Math.min(
            1,
            Math.max(0, (65 - r.top) / Math.max(1, r.height - (innerHeight - 65))),
          );
        },
        onPhase: (phase, choix) => {
          setVue({ phase, choix });
          sons.current?.loin(phase === "salle" ? 1 : 0);
        },
        onCharge: setCharge,
        onPret: () => suite.current.onReady(),
        onPerdu: () => suite.current.onLost(),
      });
      scene.current.actif(visible);
    };
    // Deux écrans et demi d'avance : tout est prêt quand le patio arrive.
    const pres = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        pres.disconnect();
        lance().catch(() => suite.current.onLost());
      },
      { rootMargin: "250% 0px" },
    );
    const ecran = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      scene.current?.actif(visible);
      ici.current = visible;
      sons.current?.present(visible && !document.hidden);
    });
    const onglet = () => sons.current?.present(visible && !document.hidden);
    document.addEventListener("visibilitychange", onglet);
    let attente = 0;
    const fin = suivrePrenom(() => {
      clearTimeout(attente);
      attente = window.setTimeout(() => void scene.current?.renomme(), 700);
    });
    pres.observe(el);
    ecran.observe(el);
    return () => {
      fini = true;
      pres.disconnect();
      ecran.disconnect();
      fin();
      clearTimeout(attente);
      document.removeEventListener("visibilitychange", onglet);
      sons.current?.ferme();
      sons.current = null;
      scene.current?.detruit();
      scene.current = null;
    };
  }, [active, langue]);

  const bascule = async () => {
    const oui = !son;
    setSon(oui);
    if (!sons.current) {
      const m = await import("./patio/son");
      sons.current ??= m.sonsPatio();
      sons.current.present(ici.current);
    }
    sons.current.allume(oui);
  };
  const p = portes[vue.choix];
  const phase = shown ? vue.phase : "image";
  const entrer = (i: number) => (ev: React.MouseEvent) => {
    if (!shown || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
    ev.preventDefault();
    void scene.current?.ouvre(i).then((ok) => {
      if (!ok) location.assign(portes[i].fete); // réseau coupé : la page de cette fête
    });
  };
  return (
    <section
      ref={piste}
      id="fetes"
      data-hue="40"
      data-phase={phase}
      aria-labelledby="patio-titre"
      className={`patio ${active ? "patio-3d" : ""}`}
    >
      <div className="patio-vue">
        <picture>
          <source media="(min-aspect-ratio: 1/1)" srcSet="/patio/patio-pc.webp" />
          <img
            src="/patio/patio-tel.webp"
            alt=""
            width={2160}
            height={3840}
            loading="lazy"
            decoding="async"
            className="patio-photo"
          />
        </picture>
        {active && <canvas ref={toile} className="patio-toile" aria-hidden="true" />}
        <div className="patio-titre">
          <h2 id="patio-titre" className="h-section">
            {textes.titre}
          </h2>
          <p>{shown ? textes.sous : textes.choisir}</p>
        </div>
        <p className="patio-aide" aria-hidden="true">
          {textes.choisir}
        </p>
        <ul className="patio-portes">
          {portes.map((q, i) => (
            <li key={q.id}>
              <a
                ref={(e) => {
                  etiquettes.current[i] = e;
                }}
                href={q.fete}
                onClick={entrer(i)}
                className="patio-porte"
                aria-busy={charge === i || undefined}
              >
                {q.nom}
              </a>
            </li>
          ))}
        </ul>
        {active && (
          <>
            <button type="button" className="patio-retour" onClick={() => scene.current?.retour()}>
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path
                  d="M15 5l-7 7 7 7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>{textes.retour}</span>
            </button>
            <button
              type="button"
              className="patio-son"
              aria-pressed={son}
              aria-label={textes.son}
              onClick={() => void bascule()}
            >
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                <path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500z" fill="currentColor" />
                <path
                  d={
                    son
                      ? "M15 9a4 4 0 0 1 0 6M17.500 6.500a8 8 0 0 1 0 11"
                      : "M15.500 9.500l5 5M20.500 9.500l-5 5"
                  }
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            <div className="patio-carte" aria-live="polite">
              {phase === "salle" && (
                <>
                  <h3>{p.titre}</h3>
                  <p>{p.texte}</p>
                  <div className="patio-actions">
                    <a href={p.commande} className="btn btn-gold">
                      {textes.creer}
                    </a>
                    <a href={p.modele} className="btn btn-ghost">
                      {textes.voir}
                    </a>
                  </div>
                  <div className="patio-autres" role="group" aria-label={textes.autres}>
                    {portes.map((q, i) =>
                      i === vue.choix ? null : (
                        <a key={q.id} href={q.fete} onClick={entrer(i)}>
                          {q.nom}
                        </a>
                      ),
                    )}
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
