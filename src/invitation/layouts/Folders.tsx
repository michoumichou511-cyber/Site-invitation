"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { formatLongDate, formatTime } from "../engine/dates";
import { Closing } from "../sections/Closing";
import { Countdown } from "../sections/Countdown";
import { Gallery } from "../sections/Gallery";
import { Guestbook } from "../sections/Guestbook";
import { Infos } from "../sections/Infos";
import { Program } from "../sections/Program";
import type { SectionProps } from "../sections/types";
import { Venue } from "../sections/Venue";
import type { ScrapView } from "./Scrapbook";
import { placeOf } from "../engine/place";

const FOLDERS: { view: Exclude<ScrapView, "table">; key: string; tone: string }[] = [
  { view: "details", key: "folderProgram", tone: "a" },
  { view: "venue", key: "folderVenue", tone: "b" },
  { view: "rsvp", key: "folderRsvp", tone: "c" },
  { view: "story", key: "folderStory", tone: "d" },
];

/**
 * Mise en page « Dossiers » (anniversaire) : un écran d'accueil de fête, avec quatre dossiers
 * colorés qui ouvrent chacun une fenêtre (programme, lieu, réponse, photos et vœux).
 */
export function Folders({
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
  const props = { vm, lang, t };
  const base = `/themes/${art}`;
  const { config, events } = vm;
  const first = events[0];
  const replies = vm.rsvp.kind !== "off"; // pack Essentiel : pas de dossier « Je réponds »
  const top = useRef<HTMLDivElement>(null);
  const seen = useRef(false);
  const names = [config.names.first[lang], config.names.second?.[lang]]
    .filter(Boolean)
    .join(` ${t("and")} `);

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

  const windowFor = (v: Exclude<ScrapView, "table">, key: string, children: ReactNode) => (
    <div data-view={v} className="uni-window-wrap" hidden={view !== v}>
      <div className="uni-window">
        <div className="uni-bar">
          <span className="uni-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <b>{t(key)}</b>
          <button type="button" className="uni-close" data-back onClick={() => onView("table")}>
            {t("scrapBack")}
          </button>
        </div>
        <div className="uni-content">{children}</div>
      </div>
    </div>
  );

  return (
    <div ref={top} className="uni">
      <div data-view="table" className="uni-home" hidden={view !== "table"}>
        {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé */}
        <img
          className="uni-balloons"
          src={`${base}/ballons.webp`}
          alt=""
          width={200}
          height={260}
        />
        <header className="inv-reveal uni-head">
          <p className="uni-kicker">{t("universeKicker")}</p>
          <h1 className="uni-name">{names}</h1>
          {first && (
            <p className="uni-when">
              {formatLongDate(first.startsAt, lang)} · <bdi>{formatTime(first.startsAt, lang)}</bdi>
            </p>
          )}
          {first?.venueName && <p className="uni-where">{placeOf(vm, first, lang).name}</p>}
        </header>

        {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisé */}
        <img
          className="inv-reveal uni-cake"
          src={`${base}/gateau.webp`}
          alt=""
          width={220}
          height={220}
        />

        <div className="uni-grid">
          {FOLDERS.filter((f) => f.view !== "rsvp" || replies).map((f) => (
            <button
              key={f.view}
              type="button"
              className={`inv-reveal uni-folder tone-${f.tone}`}
              onClick={() => onView(f.view)}
            >
              <span className="uni-tab" aria-hidden="true" />
              <span className="uni-folder-title">{t(f.key)}</span>
              <span className="uni-folder-hint">{t("scrapTap")}</span>
            </button>
          ))}
        </div>

        {config.hosts?.[lang] && <p className="inv-reveal uni-bubble">{config.hosts[lang]}</p>}
        {config.sections.countdown && (
          <div className="uni-count">
            <Countdown {...props} />
          </div>
        )}
        <div className="uni-foot">
          <Closing {...props} />
        </div>
      </div>

      {windowFor(
        "details",
        "folderProgram",
        <>
          <Program {...props} />
          <Infos {...props} />
        </>,
      )}
      {windowFor("venue", "folderVenue", <Venue {...props} />)}
      {replies && windowFor("rsvp", "folderRsvp", rsvp)}
      {windowFor(
        "story",
        "folderStory",
        <>
          {config.sections.gallery && <Gallery {...props} style="polaroid" />}
          <Guestbook {...props} />
        </>,
      )}
    </div>
  );
}
