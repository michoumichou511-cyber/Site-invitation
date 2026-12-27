"use client";

import "./maison/maison.css";
import { useEffect, useRef, useState } from "react";
import { use3d } from "../../invitation/openers/use3d";
import { lirePrenom, suivrePrenom } from "./casbah/cartePartagee";
import type { monterMaison, Phase } from "./maison/scene";
import type { sonsPatio } from "./patio/son";

export type PorteMaison = {
  /** Identifiant de la chambre dans public/maison/maison.json. */
  id: string;
  /** Nom court, posé sur la porte. */
  nom: string;
  titre: string;
  texte: string;
  /** Tous les modèles de cette fête : lien réel de la porte, suivi si la 3D n'est pas là. */
  fete: string;
  commande: string;
  /** [enveloppe fermée, invitation ouverte]. */
  ecrans: readonly [string, string];
};
export type TextesMaison = Record<
  "titre" | "sous" | "choisir" | "voir" | "creer" | "retour" | "autres" | "son" | "cour",
  string
>;

/**
 * La maison des fêtes : on entre dans la cour en défilant, on touche une porte, on passe le seuil,
 * une main au henné ouvre l'invitation. Photos projetées sur une 3D simple (maison/scene.ts).
 * Sans WebGL, sans JavaScript ou en « moins de mouvement » : les photos des lieux et les liens.
 */
export function MaisonFetes({
  portes,
  textes,
  langue,
}: {
  portes: PorteMaison[];
  textes: TextesMaison;
  langue: "fr" | "ar";
}) {
  const { active, shown, onReady, onLost: renonce } = use3d();
  // La 3D a renoncé en route : la photo de la cour et ses portes restent à la même place, sans saut.
  const [perdue, setPerdue] = useState(false);
  const onLost = () => {
    setPerdue(true);
    renonce();
  };
  const piste = useRef<HTMLElement>(null);
  const toile = useRef<HTMLCanvasElement>(null);
  const boutonRetour = useRef<HTMLButtonElement>(null);
  const rangee = useRef<HTMLUListElement>(null);
  const etiquettes = useRef<(HTMLAnchorElement | null)[]>([]);
  const scene = useRef<ReturnType<typeof monterMaison> | null>(null);
  const [phase3d, setPhase] = useState<Phase>("titre");
  /** Fête demandée : tout l'écrit suit l'appui, sans attendre la caméra. */
  const [choix, setChoix] = useState(0);
  const clavier = useRef(false);
  // Son éteint au départ ; tout est fabriqué au premier appui sur le bouton.
  const [son, setSon] = useState(false);
  const sons = useRef<ReturnType<typeof sonsPatio> | null>(null);
  const ici = useRef(false);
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
      const m = await import("./maison/scene");
      if (fini) return;
      const { portes } = suite.current;
      scene.current = m.monterMaison({
        canvas,
        ids: portes.map((p) => p.id),
        etiquettes: etiquettes.current,
        ecrans: portes.map((p) => p.ecrans),
        langue,
        prenom: lirePrenom,
        onPorte: () => sons.current?.porte(),
        progres: () => {
          const r = el.getBoundingClientRect();
          const vue = canvas.parentElement!.clientHeight;
          return Math.min(1, Math.max(0, (65 - r.top) / Math.max(1, r.height - vue)));
        },
        onPhase: (p) => {
          setPhase(p);
          sons.current?.loin(p === "chambre" ? 1 : 0);
        },
        onPret: () => suite.current.onReady(),
        onPerdu: () => suite.current.onLost(),
      });
      scene.current.actif(visible);
    };
    // Deux écrans et demi d'avance : tout est prêt quand la maison arrive.
    const pres = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        pres.disconnect();
        lance().catch(() => suite.current.onLost());
      },
      { rootMargin: "250% 0px" },
    );
    const ecoute = () => sons.current?.present(visible && !document.hidden);
    const ecran = new IntersectionObserver(([e]) => {
      visible = ici.current = e.isIntersecting;
      scene.current?.actif(visible);
      ecoute();
    });
    document.addEventListener("visibilitychange", ecoute);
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
      document.removeEventListener("visibilitychange", ecoute);
      sons.current?.ferme();
      sons.current = null;
      scene.current?.detruit();
      scene.current = null;
    };
  }, [active, langue]);

  const phase = shown ? phase3d : "image";
  const dedans = phase === "entre" || phase === "chambre";
  const avant = useRef(false);
  useEffect(() => {
    // Clavier : le repère visible suit le visiteur, de la porte à la chambre et retour.
    if (dedans !== avant.current && clavier.current)
      (dedans ? boutonRetour.current : etiquettes.current[choix])?.focus({ preventScroll: true });
    avant.current = dedans;
  }, [dedans, choix]);
  useEffect(() => {
    // La fête en cours reste visible dans la rangée ; seule la rangée bouge, jamais la page.
    const r = rangee.current;
    const b = r?.children[choix] as HTMLElement | undefined;
    if (!r || !b) return;
    const x = b.getBoundingClientRect();
    const y = r.getBoundingClientRect();
    r.scrollBy({ left: x.x + x.width / 2 - y.x - y.width / 2, behavior: "smooth" });
  }, [choix, dedans]);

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
  const ouvre = (i: number) => {
    setChoix(i);
    void scene.current?.ouvre(i).then((ok) => {
      if (!ok) location.assign(portes[i].fete); // réseau coupé : la page de cette fête
    });
  };
  const entrer = (i: number) => (ev: React.MouseEvent) => {
    if (!shown || !scene.current || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
    ev.preventDefault();
    clavier.current = ev.detail === 0;
    ouvre(i);
  };
  const sortir = (parClavier: boolean) => {
    clavier.current = parClavier;
    scene.current?.retour();
  };
  /** Une porte atteinte au clavier avant d'être visible : la page descend jusqu'à la cour. */
  const amene = () => {
    const el = piste.current;
    if (phase !== "titre" || !el) return;
    const vue = toile.current!.parentElement!.clientHeight;
    const haut = el.getBoundingClientRect().top + scrollY - 65;
    scrollTo({ top: haut + (el.offsetHeight - vue) * 0.6, behavior: "instant" });
  };
  const p = portes[choix];
  return (
    <section
      ref={piste}
      id="fetes"
      data-hue="40"
      data-phase={phase}
      aria-labelledby="maison-titre"
      className={`maison ${active || perdue ? "maison-3d" : ""}`}
      onKeyDown={(ev) => {
        if (ev.key === "Escape" && dedans) sortir(true);
      }}
    >
      <div className="maison-vue">
        <picture>
          <source media="(min-aspect-ratio: 1/1)" srcSet="/maison/cour-l.webp" />
          <img
            src="/maison/cour-p.webp"
            alt=""
            width={1152}
            height={2048}
            loading="lazy"
            decoding="async"
            className="maison-photo"
          />
        </picture>
        {active && (
          <canvas
            ref={toile}
            className="maison-toile"
            aria-hidden="true"
            onClick={(ev) => {
              const i = scene.current?.sous(ev.clientX, ev.clientY) ?? -1;
              if (i < 0) return;
              clavier.current = false;
              ouvre(i);
            }}
            onPointerMove={(ev) => {
              if (ev.pointerType !== "mouse") return;
              const i = scene.current?.sous(ev.clientX, ev.clientY) ?? -1;
              ev.currentTarget.style.cursor = i < 0 ? "" : "pointer";
              scene.current?.frole(i);
            }}
          />
        )}
        <div className="maison-titre">
          <h2 id="maison-titre" className="h-section">
            {textes.titre}
          </h2>
          <p>{shown ? textes.sous : textes.choisir}</p>
        </div>
        <p className="maison-aide" aria-hidden="true">
          {textes.choisir}
        </p>
        <ul className="maison-portes">
          {portes.map((q, i) => (
            <li key={q.id}>
              <a
                ref={(e) => {
                  etiquettes.current[i] = e;
                }}
                href={q.fete}
                onClick={entrer(i)}
                onFocus={amene}
                onPointerEnter={() => scene.current?.frole(i)}
                onPointerDown={() => scene.current?.touche(i)}
                className="maison-porte"
              >
                {q.nom}
              </a>
            </li>
          ))}
        </ul>
        {active && (
          <>
            <button
              ref={boutonRetour}
              type="button"
              className="maison-retour"
              onClick={(ev) => sortir(ev.detail === 0)}
            >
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
              className="maison-son"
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
            <p className="maison-annonce" role="status">
              {phase === "chambre" ? p.titre : phase === "cour" ? textes.cour : ""}
            </p>
            <div className="maison-carte">
              <h3>{p.titre}</h3>
              <p>{p.texte}</p>
              <div className="maison-actions">
                <a href={p.commande} className="btn btn-gold">
                  {textes.creer}
                </a>
                <a href={p.fete} className="btn btn-ghost">
                  {textes.voir}
                </a>
              </div>
              <ul ref={rangee} className="maison-autres" aria-label={textes.autres}>
                {portes.map((q, i) => (
                  <li key={q.id}>
                    <a
                      href={q.fete}
                      onClick={entrer(i)}
                      onPointerDown={() => scene.current?.touche(i)}
                      aria-current={i === choix ? "true" : undefined}
                    >
                      {q.nom}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>
      {!active && !perdue && (
        <ul className="maison-chambres">
          {portes.map((q) => (
            <li key={q.id}>
              <img
                src={`/maison/${q.id}-l.webp`}
                alt=""
                width={2048}
                height={1152}
                loading="lazy"
                decoding="async"
              />
              <div>
                <h3>{q.titre}</h3>
                <p>{q.texte}</p>
                <div className="maison-actions">
                  <a
                    href={q.commande}
                    className="btn btn-gold"
                    aria-label={`${textes.creer} : ${q.nom}`}
                  >
                    {textes.creer}
                  </a>
                  <a
                    href={q.fete}
                    className="btn btn-ghost"
                    aria-label={`${textes.voir} : ${q.nom}`}
                  >
                    {textes.voir}
                  </a>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
