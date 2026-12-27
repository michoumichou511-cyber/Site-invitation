"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { couvreFond } from "@/lib/couvreFond";
import { onFirstInteraction, onIdle } from "@/lib/idle";
import { partagerCarte, partagerPrenom } from "../casbah/cartePartagee";
import type { CasbahTextes } from "../casbah/CasbahJourney";
import { ARRETS, arrets, FIN, rythme, SOIR, type DeAlger } from "./arrets";
import { gestesVille } from "../casbah/gestesVille";
import { STYLES_CARTE, type StyleCarte, type VersCasbah } from "../casbah/messages";

/** Moment où chaque phrase est visible (part du défilement). */
const PHRASES = [
  [0.1, 0.27],
  [0.35, 0.5],
  [0.58, 0.74],
];
const ss = (a: number, b: number, x: number) => {
  const q = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return q * q * (3 - 2 * q);
};

/**
 * Entrée du site : on écrit un prénom sur une enveloppe, puis on fait défiler. La vraie ville d'Alger vit dans un
 * fil séparé (alger.worker.ts) ; ici, seulement le défilement, les textes et les boutons. Sans WebGL, avec
 * « moins de mouvement » ou en économie de données : une image fixe, le titre et le bouton (casbah.css).
 */
export function AlgerJourney({ t, langue }: { t: CasbahTextes; langue: "fr" | "ar" }) {
  const racine = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const champ = useRef<HTMLInputElement>(null);
  const envoyer = useRef<((m: VersCasbah) => void) | null>(null);
  const choix = useRef<StyleCarte>("alger");
  const [style, setStyle] = useState<StyleCarte>("alger");
  const [nuit, setNuit] = useState(false);

  useEffect(() => {
    const box = racine.current!;
    const vue = scene.current!;
    const memoire = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
    const reseau = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || reseau?.saveData) {
      box.dataset.etat = "fixe";
      dispatchEvent(new Event("casbah-repli"));
      return;
    }
    const phrases = [...vue.querySelectorAll<HTMLElement>("[data-phrase]")];
    const [titre, barre] = [".cb-titre", ".cb-barre"].map((c) =>
      vue.querySelector<HTMLElement>(c)!,
    );
    // On n'écrit que ce qui change : chaque écriture inutile coûte un recalcul de style par image.
    const ecrit = new Map<string, string>();
    const met = (n: HTMLElement, prop: "opacity" | "transform", id: string, v: string) => {
      if (ecrit.get(id) === v) return;
      ecrit.set(id, v);
      n.style[prop] = v;
    };
    const fixes = arrets(vue.querySelector<HTMLElement>(".al-arrets")!, langue);
    fixes.charger();
    const pose = (x: number) => {
      met(barre, "transform", "b", `scaleX(${x.toFixed(4)})`);
      met(titre, "opacity", "t", (1 - ss(0.03, 0.06, x)).toFixed(3));
      phrases.forEach((n, i) => {
        const [a, b] = PHRASES[i];
        const y = ((1 - ss(a, a + 0.04, x)) * 14).toFixed(1);
        met(n, "opacity", `o${i}`, (ss(a, a + 0.03, x) * (1 - ss(b - 0.03, b, x))).toFixed(3));
        met(n, "transform", `m${i}`, `translateY(${y}px)`);
      });
      const etape = x < 0.045 ? "debut" : x > 0.97 ? "fin" : "vol";
      if (vue.dataset.etape !== etape) vue.dataset.etape = etape;
      const ville = x > 0.08 && x < 0.6 ? "oui" : "non";
      if (vue.dataset.ville !== ville) vue.dataset.ville = ville;
    };
    const position = () => {
      const r = box.getBoundingClientRect();
      const total = r.height - vue.clientHeight;
      return total > 0 ? rythme(Math.min(1, Math.max(0, -r.top / total))) : 0;
    };

    let fil: Worker | null = null;
    let direct = false;
    /** La 3D est à l'écran, à cet endroit du trajet ; sinon les images fixes suivent le défilement. */
    let montre = false;
    let visible = true;
    const post = (m: VersCasbah, z: Transferable[] = []) => fil?.postMessage(m, z);
    const suivre = () => {
      const cible = position();
      if (!montre) pose(cible);
      fixes.va(cible);
      post({ cible, visible: visible && !document.hidden });
    };
    const mesurer = () =>
      post({ w: vue.clientWidth, h: vue.clientHeight, dpr: devicePixelRatio || 1 });
    /** Pas de 3D sur cet appareil : le voyage continue sur les images fixes. */
    const abandonner = () => {
      direct = montre = false;
      delete vue.dataset.montre;
      fil?.terminate();
      fil = null;
      envoyer.current = null;
      vue.querySelector("canvas")?.remove();
      box.dataset.etat = "images";
      dispatchEvent(new Event("casbah-repli"));
      suivre();
    };
    const lancer = () => {
      const cv = document.createElement("canvas");
      cv.className = "cb-canvas";
      cv.setAttribute("aria-hidden", "true");
      vue.insertBefore(cv, vue.querySelector(".cb-ombre"));
      fil = new Worker(new URL("./alger.worker.ts", import.meta.url), { type: "module" });
      fil.onerror = abandonner;
      fil.onmessage = ({ data }: MessageEvent<DeAlger>) => {
        if (data === "perdu") return abandonner();
        if (data === "pret") {
          direct = true;
          box.dataset.etat = "direct";
          dispatchEvent(new Event("casbah-prete"));
          return;
        }
        if ("montre" in data) {
          montre = data.montre;
          vue.dataset.montre = montre ? "oui" : "non";
          if (!montre) suivre();
          return;
        }
        if ("carte" in data) return partagerCarte(data);
        if ("part" in data)
          return dispatchEvent(new CustomEvent("casbah-charge", { detail: data.part }));
        if (montre) pose(data.x);
      };
      const canvas = cv.transferControlToOffscreen();
      mesurer();
      post(
        {
          canvas,
          telephone: vue.clientWidth < 768,
          paysage: vue.clientWidth > vue.clientHeight,
          textes: t.carte,
          nom: champ.current?.value.trim() || t.exemple,
          style: choix.current,
        },
        [canvas],
      );
      suivre();
      envoyer.current = post;
    };
    // Derrière la porte d'accueil, la ville se prépare tout de suite ; sinon, au premier geste.
    const lacher = gestesVille(vue, (m) => direct && post(m));
    // Tout se passe dans un autre fil : rien à attendre pour commencer.
    const possible =
      memoire >= 3 &&
      typeof Worker !== "undefined" &&
      "transferControlToOffscreen" in HTMLCanvasElement.prototype;
    if (!possible) abandonner();
    const annuler = !possible
      ? () => {}
      : document.documentElement.dataset.bienvenue === "oui"
        ? onIdle(lancer, 60)
        : onFirstInteraction(lancer);
    const decouvrir = couvreFond(box);

    const yeux = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      suivre();
    });
    yeux.observe(box);
    const cadre = new ResizeObserver(() => {
      mesurer();
      suivre();
    });
    cadre.observe(vue);
    addEventListener("scroll", suivre, { passive: true });
    document.addEventListener("visibilitychange", suivre);
    suivre();
    return () => {
      annuler();
      fixes.arrete();
      lacher();
      decouvrir();
      yeux.disconnect();
      cadre.disconnect();
      removeEventListener("scroll", suivre);
      document.removeEventListener("visibilitychange", suivre);
      fil?.terminate();
      envoyer.current = null;
      vue.querySelector("canvas")?.remove();
      delete box.dataset.etat;
    };
  }, [t, langue]);

  const ecrire = (s: StyleCarte = choix.current) => {
    const nom = champ.current?.value.trim() ?? "";
    partagerPrenom(nom);
    envoyer.current?.({ nom: nom || t.exemple, style: s });
  };
  const aller = (ecrans: number, doux: boolean) => {
    const haut = racine.current!.getBoundingClientRect().top + scrollY;
    scrollTo({ top: haut + innerHeight * ecrans, behavior: doux ? "smooth" : "auto" });
  };

  return (
    <div
      ref={racine}
      className="cb-piste al-piste"
      style={
        {
          "--nuit-p": `url(${SOIR})`,
          "--nuit-l": `url(${SOIR})`,
        } as CSSProperties
      }
    >
      <div ref={scene} className="cb-vue" data-etape="debut" data-nuit={nuit ? "oui" : undefined}>
        {/* images fixes déjà à la bonne taille, chargées une à une : next/image n'apporterait rien ici */}
        {/* eslint-disable @next/next/no-img-element */}
        <div className="al-arrets">
          {ARRETS.map((a) => (
            <img
              key={a.t}
              data-t={a.t}
              data-src={a.src}
              src={a.t ? undefined : a.src}
              alt={a.t ? "" : t.alt}
              fetchPriority={a.t ? "low" : "high"}
            />
          ))}
          <img data-t={FIN} alt="" />
          <img className="al-enveloppe" src={`/alger/enveloppe-${langue}.webp`} alt="" />
        </div>
        {/* eslint-enable @next/next/no-img-element */}
        <div className="cb-ombre" />
        <p className="cb-texte cb-titre">{t.titre}</p>
        {t.phrases.map((p) => (
          <p key={p} data-phrase="" className="cb-texte cb-phrase">
            {p}
          </p>
        ))}
        <a className="cb-passer" href="#apres-intro">
          {t.passer}
        </a>
        <p className="cb-geste">{t.geste}</p>
        <button
          type="button"
          className="cb-jour"
          onClick={() => {
            envoyer.current?.({ nuit: !nuit });
            setNuit(!nuit);
          }}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            {nuit ? (
              <path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 1.5v2.6M12 19.9v2.6M1.5 12h2.6M19.9 12h2.6M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8" />
            ) : (
              <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5" />
            )}
          </svg>
          {nuit ? t.jour : t.nuit}
        </button>
        <form
          className="cb-saisie"
          onSubmit={(e) => {
            e.preventDefault();
            champ.current?.blur();
            aller(1.1, true);
          }}
        >
          <label htmlFor="cb-nom">{t.label}</label>
          <div className="cb-ligne">
            <input
              ref={champ}
              id="cb-nom"
              maxLength={22}
              autoComplete="off"
              dir="auto"
              enterKeyHint="done"
              placeholder={t.placeholder}
              onInput={() => ecrire()}
            />
            <button className="cb-or">{t.voir}</button>
          </div>
        </form>
        <div className="cb-fin">
          <div className="cb-styles" role="group" aria-label={t.style}>
            {STYLES_CARTE.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={style === s}
                onClick={() => {
                  choix.current = s;
                  setStyle(s);
                  ecrire(s);
                }}
              >
                {t.styles[s]}
              </button>
            ))}
          </div>
          <div className="cb-actions">
            <a className="cb-or" href={t.creerHref}>
              {t.creer}
            </a>
            <button
              type="button"
              className="cb-encore"
              onClick={() => {
                aller(0, false);
                envoyer.current?.({ cible: 0, visible: true, saut: true });
                // Le champ redevient visible une fois la page revenue en haut.
                setTimeout(() => champ.current?.focus({ preventScroll: true }), 350);
              }}
            >
              {t.encore}
            </button>
          </div>
        </div>
        <a className="cb-or cb-fixe" href={t.creerHref}>
          {t.creer}
        </a>
        <p className="cb-attente" aria-hidden="true">
          {t.chargement}
        </p>
        <div className="cb-barre" />
      </div>
    </div>
  );
}
