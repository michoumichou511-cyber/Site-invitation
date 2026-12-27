"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { formatLongDate, formatTime } from "../engine/dates";
import { BASMALA, VERSES } from "../engine/verses";
import { Closing } from "../sections/Closing";
import { Countdown } from "../sections/Countdown";
import { Gallery } from "../sections/Gallery";
import { Guestbook } from "../sections/Guestbook";
import { Infos } from "../sections/Infos";
import { Program } from "../sections/Program";
import type { SectionProps } from "../sections/types";
import { placeOf } from "../engine/place";
import { Venue } from "../sections/Venue";

export type ScrapView = "table" | "details" | "venue" | "rsvp" | "story";

/**
 * Mise en page « table de scrapbook » : après l'ouverture, des objets posés sur la soie.
 * Chacun ouvre sa page (détails, réponse, histoire) avec un bouton de retour. Les pages
 * restent montées (masquées) pour que la réponse saisie ne se perde pas.
 */
export function Scrapbook({
  vm,
  lang,
  t,
  view,
  onView,
  rsvp,
  art,
}: SectionProps & {
  view: ScrapView;
  onView: (v: ScrapView) => void;
  rsvp: ReactNode;
  art: string;
}) {
  const base = `/themes/${art}`;
  const props = { vm, lang, t };
  const { config, events, guest } = vm;
  const first = events[0];
  const photo = vm.discreet ? undefined : config.gallery[0];
  const verse = config.verse ? VERSES[config.verse] : null;
  const top = useRef<HTMLDivElement>(null);
  const seen = useRef(false);

  // Changement de page : retour en haut et titre annoncé au lecteur d'écran.
  useEffect(() => {
    if (!seen.current) {
      seen.current = true;
      return;
    }
    window.scrollTo({ top: 0 });
    top.current?.querySelector<HTMLElement>("[data-view]:not([hidden]) [data-back]")?.focus({
      preventScroll: true,
    });
  }, [view]);

  const back = (
    <button type="button" className="scrap-back" data-back onClick={() => onView("table")}>
      <span aria-hidden="true">{lang === "ar" ? "→" : "←"}</span>
      {t("scrapBack")}
    </button>
  );

  const invited = config.names.second
    ? guest
      ? t("invitedNamed", { name: guest.name })
      : t("invited")
    : guest
      ? t("invitedSingleNamed", { name: guest.name })
      : t("invitedSingle");

  return (
    <div ref={top} className="scrap">
      <div data-view="table" className="scrap-table" hidden={view !== "table"}>
        {config.basmala && (
          <div className="inv-basmala scrap-basmala" lang="ar">
            {BASMALA}
          </div>
        )}

        <div className="inv-reveal scrap-card scrap-names">
          <p className="inv-dear">{invited}</p>
          <h1 className="inv-names">
            <span className="n">{config.names.first[lang]}</span>
            {config.names.second && (
              <>
                <span className="amp">{t("and")}</span>
                <span className="n">{config.names.second[lang]}</span>
              </>
            )}
          </h1>
        </div>

        <figure className="inv-reveal scrap-frame">
          <div className="scrap-oval">
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element -- photo déjà en WebP
              <img src={photo.src} alt={photo.alt[lang]} />
            ) : lang === "ar" ? (
              <span>
                {[config.names.first.ar, config.names.second?.ar]
                  .filter((n): n is string => !!n)
                  .map((n) => n.trim()[0])
                  .join(" و ")}
              </span>
            ) : (
              <span dir="ltr">{config.initials}</span>
            )}
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé */}
          <img
            className="scrap-frame-art"
            src={`${base}/cadre.webp`}
            alt=""
            width={420}
            height={560}
          />
        </figure>

        {first && (
          <div className="inv-reveal scrap-card scrap-date">
            <span className="d1">{formatLongDate(first.startsAt, lang)}</span>
            <bdi className="d2">{formatTime(first.startsAt, lang)}</bdi>
            {first.venueName && <span className="d3">{placeOf(vm, first, lang).name}</span>}
          </div>
        )}

        {vm.rsvp.kind !== "off" && (
          <button type="button" className="inv-reveal scrap-mail" onClick={() => onView("rsvp")}>
            <span className="scrap-mail-title">{t("scrapRsvp")}</span>
            <span className="scrap-hint">{t("scrapTap")}</span>
            {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé */}
            <img src={`${base}/sceau.webp`} alt="" width={64} height={64} loading="lazy" />
          </button>
        )}

        <div className="inv-reveal scrap-pair">
          <button type="button" className="scrap-heart" onClick={() => onView("story")}>
            <svg viewBox="0 0 100 90" aria-hidden="true">
              <path d="M50 86C20 66 4 49 4 28 4 14 15 4 28 4c10 0 18 5 22 13C54 9 62 4 72 4c13 0 24 10 24 24 0 21-16 38-46 58z" />
            </svg>
            <span className="scrap-obj-title">{t("scrapStory")}</span>
            <span className="scrap-hint">{t("scrapTap")}</span>
          </button>
          <button type="button" className="scrap-disc" onClick={() => onView("details")}>
            <span className="scrap-vinyl" aria-hidden="true" />
            <span className="scrap-sleeve">
              <span className="scrap-obj-title">{t("scrapDetails")}</span>
              <span className="scrap-hint">{t("scrapTap")}</span>
            </span>
          </button>
        </div>

        <div className="scrap-night">
          {config.sections.countdown && <Countdown {...props} />}
          <Closing {...props} />
        </div>
      </div>

      <div data-view="details" className="scrap-page" hidden={view !== "details"}>
        {back}
        {config.sections.program && <Program {...props} />}
        {config.sections.venue && <Venue {...props} />}
        <Infos {...props} />
      </div>

      <div data-view="rsvp" className="scrap-page" hidden={view !== "rsvp"}>
        {back}
        {rsvp}
      </div>

      <div data-view="story" className="scrap-page" hidden={view !== "story"}>
        {back}
        <h2 className="scrap-title">{t("scrapStory")}</h2>
        {config.hosts?.[lang] && <p className="inv-hosts">{config.hosts[lang]}</p>}
        {verse && (
          <div className="inv-verse">
            <span lang="ar">{verse.ar}</span>
            {lang === "fr" && <small>{verse.fr}</small>}
          </div>
        )}
        {config.sections.gallery && <Gallery {...props} style="polaroid" />}
        <Guestbook {...props} />
      </div>
    </div>
  );
}
