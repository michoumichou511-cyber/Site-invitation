"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Lang } from "./config";
import { createConfetti } from "./confetti";
import dynamic from "next/dynamic";
import { Floaters } from "./Floaters";
import { useDemoPlayback, type DemoControls } from "./demoPlay";
import { translator, type Dicts } from "./i18n";
import { SoundOffIcon, SoundOnIcon } from "./icons";
import { useMusic } from "./music";
import { defaultTrack } from "./tracks";
import { paletteVars, type ThemeDefinition } from "./theme";
import type { InvitationViewModel } from "./types";
import { useReveal } from "./useReveal";
import type { ScrapView } from "../layouts/Scrapbook";
import { Candle } from "../sections/Candle";
import { Closing } from "../sections/Closing";
import { Countdown } from "../sections/Countdown";
import { Gallery } from "../sections/Gallery";
import { Guestbook } from "../sections/Guestbook";
import { Hero } from "../sections/Hero";
import { Infos } from "../sections/Infos";
import { Program } from "../sections/Program";
import { Rsvp } from "../sections/Rsvp";
import { Venue } from "../sections/Venue";

// Une invitation ne télécharge que son ouverture et sa mise en page (JS initial < 150 Ko). Le HTML
// du serveur les contient déjà.
const Doors = dynamic(() => import("../openers/Doors").then((m) => m.Doors));
const Envelope = dynamic(() => import("../openers/Envelope").then((m) => m.Envelope));
const Gift = dynamic(() => import("../openers/Gift").then((m) => m.Gift));
const Letter = dynamic(() => import("../openers/Letter").then((m) => m.Letter));
const BookCover = dynamic(() => import("../openers/BookCover").then((m) => m.BookCover));
const CloudOpen = dynamic(() => import("../openers/CloudOpen").then((m) => m.CloudOpen));
const Disc = dynamic(() => import("../openers/Disc").then((m) => m.Disc));
const Lantern = dynamic(() => import("../openers/Lantern").then((m) => m.Lantern));
const PhotoOpener = dynamic(() => import("../openers/PhotoOpener").then((m) => m.PhotoOpener));
const PhotoScene = dynamic(() => import("../openers/PhotoScene").then((m) => m.PhotoScene));
const BookPages = dynamic(() => import("../layouts/BookPages").then((m) => m.BookPages));
const CardDeck = dynamic(() => import("../layouts/CardDeck").then((m) => m.CardDeck));
const Carte = dynamic(() => import("../layouts/Carte").then((m) => m.Carte));
const Folders = dynamic(() => import("../layouts/Folders").then((m) => m.Folders));
const Scrapbook = dynamic(() => import("../layouts/Scrapbook").then((m) => m.Scrapbook));

const Ornaments3D = dynamic(() => import("./Ornaments3D"), { ssr: false });

const OPENERS = {
  envelope: Envelope,
  doors: Doors,
  gift: Gift,
  letter: Letter,
  book: BookCover,
  disc: Disc,
  lantern: Lantern,
  cloud: CloudOpen,
  photo: PhotoOpener,
};

/** Moteur d'invitation : ouverture, outils (son, langue), sections du thème. */
export function InvitationApp({
  vm,
  theme,
  dicts,
  embedded = false,
}: {
  vm: InvitationViewModel;
  theme: ThemeDefinition;
  dicts: Dicts;
  /** Aperçu dans le site (assistant, espace client) : ne touche pas à <html>. */
  embedded?: boolean;
}) {
  const [lang, setLang] = useState<Lang>(vm.defaultLang);
  const [opened, setOpened] = useState(false);
  // Sur une carte, il part masqué : sinon il passait un instant sur la première image.
  const [ctaHidden, setCtaHidden] = useState(Boolean(vm.existingRsvp) || theme.layout === "carte");
  const demo = useRef<DemoControls>({});
  // Mises en page « à vues » : table (scrapbook), dossiers (pages ouvertes l'une après l'autre,
  // bouton retour) ou livre (pages qu'on feuillette, sans historique).
  const paged = theme.layout === "scrapbook" || theme.layout === "folders";
  const booked = theme.layout === "book" || theme.layout === "deck";
  const scrapbook = paged || booked;
  const carte = theme.layout === "carte" ? theme.carte : undefined;
  const [view, setView] = useState<ScrapView>("table");
  const t = useMemo(() => translator(dicts, lang), [dicts, lang]);
  const musicConfig = vm.config.music;
  const music = useMusic(
    musicConfig && musicConfig !== "none" ? musicConfig.src : defaultTrack(vm.theme),
    musicConfig !== "none",
    vm.theme,
  );
  // Objets 3D Sculta en WebGL ; repli sur les formes CSS si WebGL manque, si « moins de
  // mouvement » est demandé, ou si la fluidité passe sous 50 i/s (Ornaments3D.onLost).
  const [glOk, setGlOk] = useState<boolean | null>(null);
  const [glLost, setGlLost] = useState(false);
  const markOpened = useCallback(() => {
    setOpened(true);
    try {
      const c = document.createElement("canvas");
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const g = (c.getContext("webgl2") ?? c.getContext("webgl")) as WebGLRenderingContext | null;
      // Rendu logiciel (SwiftShader, llvmpipe, « Software ») : trop lent, on garde les formes CSS.
      const info = g?.getExtension("WEBGL_debug_renderer_info");
      const gpu = info && g ? String(g.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
      const soft = /swiftshader|llvmpipe|software|basic render/i.test(gpu);
      const ok = !reduce && Boolean(g) && !soft;
      // La 3D démarre après l'animation d'ouverture : elle ne la ralentit jamais.
      if (ok) window.setTimeout(() => setGlOk(true), 1800);
      else setGlOk(false);
    } catch {
      setGlOk(false);
    }
  }, []);
  const main = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const confetti = useRef<ReturnType<typeof createConfetti> | null>(null);
  const palette =
    theme.palettes[(vm.config as { variant?: string }).variant ?? theme.defaultPalette] ??
    theme.palettes[theme.defaultPalette];

  useReveal(main, opened);

  // Langue : <html lang dir> suit la bascule FR / ع.
  useEffect(() => {
    if (embedded) return;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang, embedded]);

  // Pas de défilement tant que l'enveloppe est fermée.
  useEffect(() => {
    if (embedded) return;
    document.documentElement.style.overflow = opened ? "" : "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [opened, embedded]);

  useEffect(() => {
    if (!canvas.current) return;
    confetti.current = createConfetti(canvas.current, theme.confetti);
    return () => confetti.current?.destroy();
  }, [theme.confetti]);

  // Bouton « Je confirme » masqué quand le formulaire RSVP est à l'écran.
  useEffect(() => {
    const target = document.getElementById("rsvp");
    if (!target || !opened || !("IntersectionObserver" in window)) return;
    // Sur une carte, il laisse aussi la première image entière.
    const cover = document.querySelector(".carte-cover");
    const seen = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          // Une fois la réponse passée, il ne revient pas sur le livre d'or.
          const passed = cover && e.target === target && e.boundingClientRect.top < 0;
          if (passed || e.intersectionRatio > (e.target === cover ? 0.35 : 0)) seen.add(e.target);
          else seen.delete(e.target);
        }
        setCtaHidden(seen.size > 0 || Boolean(vm.existingRsvp));
      },
      { threshold: [0, 0.01, 0.35, 0.4] },
    );
    io.observe(target);
    if (cover) io.observe(cover);
    return () => io.disconnect();
  }, [opened, vm.existingRsvp]);

  // Service worker : l'invitation reste lisible sans réseau dans la salle.
  useEffect(() => {
    if (!embedded && "serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw-invitation.js", { scope: "/i/" }).catch(() => {});
    }
  }, [embedded]);

  // Pages de la table : le bouton « retour » du téléphone revient à la table.
  const goTo = useCallback(
    (next: ScrapView) => {
      setView(next);
      if (embedded) return;
      if (next !== "table") history.pushState({ invView: next }, "");
      else if (history.state?.invView) history.back();
    },
    [embedded],
  );
  useEffect(() => {
    if (embedded || !paged) return;
    const onPop = () => setView((history.state?.invView as ScrapView | undefined) ?? "table");
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, [embedded, paged]);

  const go = booked ? setView : goTo;

  const onOpen = useCallback(() => {
    void music.start();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Carte photo : pas de pétales dessinés par-dessus l'image, seul le texte se pose.
    if (!carte) window.setTimeout(() => confetti.current?.burst(), reduce ? 0 : 900);
  }, [music, carte]);

  useDemoPlayback(Boolean(vm.demoPlay), {
    open: () => demo.current.open?.(),
    rsvp: (seats) => {
      if (scrapbook) go("rsvp");
      demo.current.rsvp?.(seats);
    },
  });

  const onAnswered = useCallback(
    (answer: "oui" | "non") => {
      setCtaHidden(true);
      if (answer === "oui") {
        // Sur une carte photo, rien ne tombe devant le texte de confirmation.
        if (!carte) confetti.current?.burst(0.6);
        void music.youyou();
      }
    },
    [music, carte],
  );

  const props = { vm, lang, t };
  const Opener = OPENERS[theme.opener];
  const ViewLayout =
    theme.layout === "deck"
      ? CardDeck
      : booked
        ? BookPages
        : theme.layout === "folders"
          ? Folders
          : Scrapbook;
  const openerExtra = { art: theme.art, tone: theme.tone };
  const otherLang: Lang = lang === "fr" ? "ar" : "fr";
  const showLang = vm.languages.includes(otherLang);
  const cardText = [vm.config.names.first[lang], vm.config.names.second?.[lang]]
    .filter(Boolean)
    .join(lang === "ar" ? " و " : " & ");
  const rsvpVisible = vm.rsvp.kind === "open";

  const rsvp = <Rsvp {...props} onAnswered={onAnswered} demoRef={demo} stepped={Boolean(carte)} />;
  const candle = theme.candle && <Candle {...props} onBlow={() => confetti.current?.burst(0.5)} />;

  return (
    <div
      className="inv"
      data-fullbg={theme.fullBg ? "1" : undefined}
      data-art={theme.art}
      data-layout={theme.layout}
      dir={lang === "ar" ? "rtl" : "ltr"}
      lang={lang}
      style={
        {
          ...paletteVars({ ...palette, ...carte?.colors }),
          ...(carte ? { "--carte-surround": carte.surround, "--carte-error": carte.error } : {}),
          ...(theme.art ? { "--art-dark": `url(/themes/${theme.art}/soie-fonce.webp)` } : {}),
        } as React.CSSProperties
      }
    >
      <div className="inv-pattern" style={{ backgroundImage: theme.pattern }} aria-hidden="true" />
      {/* Invitations photo : pas d'ornements volants, ils masquaient le texte. */}
      {opened &&
        !carte &&
        theme.opener !== "photo" &&
        !vm.preview &&
        glOk !== null &&
        (glOk && !glLost ? (
          <Ornaments3D slug={vm.theme} colors={theme.confetti} onLost={() => setGlLost(true)} />
        ) : (
          <Floaters slug={vm.theme} colors={theme.confetti} />
        ))}
      <canvas ref={canvas} className="inv-confetti" aria-hidden="true" />
      {vm.preview && (
        <div className="inv-watermark" aria-hidden="true">
          {t("preview")}
        </div>
      )}

      <div className="inv-tools">
        {music.started && (
          <button
            type="button"
            className="inv-pill"
            onClick={music.toggle}
            aria-label={music.muted ? t("soundOn") : t("soundOff")}
            aria-pressed={music.muted}
          >
            {music.muted ? <SoundOffIcon /> : <SoundOnIcon />}
          </button>
        )}
        {showLang && (
          <button
            type="button"
            className="inv-pill"
            lang={otherLang}
            onClick={() => setLang(otherLang)}
          >
            {otherLang === "ar" ? "ع" : "FR"}
          </button>
        )}
      </div>

      {!opened && (
        <noscript>
          <style>{`.env-intro{display:none}html{overflow:auto!important}`}</style>
        </noscript>
      )}
      <Opener
        t={t}
        cardText={cardText}
        initials={vm.config.initials}
        greeting={vm.guest ? t("greeting", { name: vm.guest.name }) : ""}
        onOpen={onOpen}
        onGone={markOpened}
        demoRef={demo}
        {...openerExtra}
      />

      <main ref={main} className="inv-main">
        {carte ? (
          <Carte {...props} art={carte} opened={opened} rsvp={rsvp} candle={candle} />
        ) : scrapbook ? (
          <ViewLayout
            {...props}
            art={theme.art ?? "lettre-arums"}
            view={view}
            onView={go}
            rsvp={rsvp}
          />
        ) : (
          <>
            {theme.opener === "photo" && theme.art && (
              <PhotoScene slug={theme.art} names={cardText} />
            )}
            <Hero {...props} />
            <Infos {...props} />
            {vm.config.sections.countdown && <Countdown {...props} />}
            {vm.config.sections.program && <Program {...props} />}
            {vm.config.sections.venue && <Venue {...props} />}
            {candle}
            {vm.config.sections.gallery && <Gallery {...props} style={theme.galleryStyle} />}
            {rsvp}
            <Guestbook {...props} />
            <Closing {...props} />
          </>
        )}
      </main>

      {rsvpVisible && opened && (!scrapbook || (!booked && view === "table")) && (
        <div className={`inv-cta ${ctaHidden ? "is-hidden" : ""}`}>
          <a
            className="inv-btn is-solid"
            href="#rsvp"
            onClick={(e) => {
              if (!scrapbook) return;
              e.preventDefault();
              goTo("rsvp");
            }}
          >
            {t("rsvpCta")}
          </a>
        </div>
      )}
    </div>
  );
}
