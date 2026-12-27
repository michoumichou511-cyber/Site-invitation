"use client";

import "./carte.css";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { preload } from "react-dom";
import { formatHijri, formatLongDate, formatTime } from "../engine/dates";
import { placeOf } from "../engine/place";
import type { CarteArt, CartePage, CarteSheet, ThemePalette } from "../engine/theme";
import { paletteVars } from "../engine/theme";
import { BASMALA, VERSES } from "../engine/verses";
import { Closing } from "../sections/Closing";
import { Countdown } from "../sections/Countdown";
import { Gallery } from "../sections/Gallery";
import { Guestbook, Wishes } from "../sections/Guestbook";
import { hasParents, hasPractical, Parents, Practical } from "../sections/Infos";
import { Program } from "../sections/Program";
import type { SectionProps } from "../sections/types";
import { Venue } from "../sections/Venue";
import { Youyou } from "../sections/Youyou";
import { nameSize } from "./nameSize";

/** Position du décor et du centre vide, transmise au CSS (voir carte.css). */
const sheetVars = (s: CarteSheet, loaded = true) =>
  ({
    ...(loaded ? { "--art": `url("${s.src}")` } : {}),
    ...(s.ratio ? { "--r": s.ratio } : {}),
    ...(s.min ? { "--min": s.min } : {}),
    ...(s.basmala ? { "--basmala": `${s.basmala}cqw` } : {}),
    ...(s.align ? { justifyContent: s.align } : {}),
    ...(s.colors
      ? Object.fromEntries(
          Object.entries(paletteVars(s.colors as ThemePalette)).filter(([, v]) => v !== undefined),
        )
      : {}),
    ...(s.error ? { "--carte-error": s.error } : {}),
    "--zt": s.zone.top,
    "--zs": s.zone.side,
    "--zb": s.zone.bottom,
    "--foot": s.footWidth ?? 1 - 2 * s.zone.side,
    "--b1": s.band[0],
    "--b2": s.band[1],
  }) as CSSProperties;

/** Un écran intérieur : son image n'est demandée qu'à l'approche (économie de données). */
function Sheet({
  name,
  sheet,
  children,
}: {
  name: CartePage;
  sheet: CarteSheet;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el || near) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), {
      rootMargin: "120% 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  return (
    <div className="carte-sheet" data-page={name} ref={box}>
      <div className="carte-in" style={sheetVars(sheet, near)}>
        {children}
      </div>
    </div>
  );
}

/**
 * Mise en page « carte » : le décor est une image (Canva) dont le centre est vide, le texte du
 * client est posé dessus en vrai texte. Premier écran = la carte, puis un écran par idée.
 */
export function Carte({
  vm,
  lang,
  t,
  art,
  opened,
  rsvp,
  candle,
}: SectionProps & {
  art: CarteArt;
  /** Le texte de la carte se pose quand l'ouverture s'efface. */
  opened: boolean;
  rsvp: ReactNode;
  candle?: ReactNode;
}) {
  preload(art.cover.src, { as: "image", fetchPriority: "high" });
  const props = { vm, lang, t };
  const { config, events } = vm;
  const { sections } = config;
  const verse = config.verse ? VERSES[config.verse] : null;
  const alone = Boolean(art.pages?.youyou) && !vm.preview;
  const page = (name: CartePage, show: boolean, content: ReactNode) =>
    show && (
      <Sheet name={name} sheet={art.pages?.[name] ?? art.page}>
        {content}
      </Sheet>
    );

  return (
    <div className="carte">
      <Cover {...props} sheet={art.cover} opened={opened} />
      {page(
        "verset",
        verse !== null,
        verse && (
          <div className="inv-reveal inv-verse">
            <span lang="ar">{verse.ar}</span>
            {lang === "fr" && <small>{verse.fr}</small>}
          </div>
        ),
      )}
      {page("compte", sections.countdown && events.length > 0, <Countdown {...props} />)}
      {page("programme", sections.program && config.program.length > 0, <Program {...props} />)}
      {page(
        "lieu",
        sections.venue && events.some((e) => e.venueName || e.address),
        <Venue {...props} />,
      )}
      {/* Parents et précisions ensemble : seuls, ils laissaient un écran presque vide. */}
      {page(
        "infos",
        hasParents(vm) || hasPractical(vm),
        <>
          <Parents {...props} />
          <Practical {...props} />
        </>,
      )}
      {page("bougie", Boolean(candle), candle)}
      {/* Mode discret : pas de photo, et pas de médaillon dessiné, le décor suffit. */}
      {page(
        "photos",
        sections.gallery && !vm.discreet && config.gallery.length > 0,
        <Gallery {...props} />,
      )}
      {page("reponse", vm.rsvp.kind !== "off", rsvp)}
      {/* Un écran par idée si le modèle a un décor pour le youyou ; sinon il reste avec les vœux. */}
      {page("youyou", alone, <Youyou {...props} />)}
      {page(
        "fin",
        true,
        <>
          {alone ? <Wishes {...props} /> : <Guestbook {...props} />}
          <Closing {...props} />
        </>,
      )}
    </div>
  );
}

/** La carte : familles, prénoms, date, heure et lieu, dans le centre vide de l'image. */
function Cover({
  vm,
  lang,
  t,
  sheet,
  opened,
}: SectionProps & { sheet: CarteSheet; opened: boolean }) {
  const { config, guest } = vm;
  const first = vm.events[0];
  const hosts = config.hosts?.[lang];
  const names = [config.names.first[lang], config.names.second?.[lang]].filter(
    (n): n is string => !!n,
  );
  const place = first && placeOf(vm, first, lang);
  const hijri = first ? formatHijri(first.startsAt, lang) : "";
  const invited = config.names.second
    ? guest
      ? t("invitedNamed", { name: guest.name })
      : t("invited")
    : guest
      ? t("invitedSingleNamed", { name: guest.name })
      : t("invitedSingle");

  return (
    <div className={`carte-sheet carte-cover ${opened ? "is-open" : ""}`}>
      <div className="carte-in" style={sheetVars(sheet)}>
        {config.basmala && (
          <p className="inv-basmala" lang="ar">
            {BASMALA}
          </p>
        )}
        {/* Les familles invitent en premier ; sans phrase des familles, la formule courte. */}
        {hosts ? (
          <div>
            {guest && <p className="carte-guest">{t("greeting", { name: guest.name })}</p>}
            <p className="inv-hosts">{hosts}</p>
          </div>
        ) : (
          <p className="inv-hosts">{invited}</p>
        )}
        <h1
          className="inv-names"
          style={{ "--n": nameSize(names, 100 * (1 - 2 * sheet.zone.side)) } as CSSProperties}
        >
          {names.map((name, i) => (
            <span className="carte-name" key={i}>
              {i > 0 && <span className="amp">{t("and")}</span>}
              <span className="n">{name}</span>
            </span>
          ))}
        </h1>
        {first && (
          <div className="carte-foot">
            <p className="carte-date">
              <span>{formatLongDate(first.startsAt, lang)}</span>
              {hijri && <small>{t("hijri", { date: hijri })}</small>}
              <span>{t("at", { time: formatTime(first.startsAt, lang) })}</span>
            </p>
            {place && (place.name || place.address) && (
              <p className="carte-place">
                {place.name && <span>{place.name}</span>}
                {place.address && <span>{place.address}</span>}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
