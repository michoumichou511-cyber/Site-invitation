import { placeOf } from "../engine/place";
import { googleCalendarUrl } from "../engine/calendar";
import { formatLongDate, formatTime } from "../engine/dates";
import { CalendarIcon } from "../engine/icons";
import { EntryPass } from "./EntryPass";
import type { SectionProps } from "./types";

/**
 * Billet de confirmation : une fois « Je serai là » envoyé, l'invité garde une carte à bords
 * crantés avec la date, le lieu et le nombre de places, et ajoute le moment à son calendrier
 * en un geste. Tout est du texte (pas d'image) : léger, lisible en arabe, imprimable.
 */
export function RsvpTicket({
  vm,
  lang,
  t,
  name,
  seats,
}: SectionProps & { name: string; seats: number }) {
  const event = vm.events[0];
  if (!event) return null;
  const title = [vm.config.names.first[lang], vm.config.names.second?.[lang]]
    .filter(Boolean)
    .join(` ${t("and")} `);
  const at = placeOf(vm, event, lang);
  const place = [at.name, at.address].filter(Boolean).join(" · ");

  return (
    <article className="inv-ticket" aria-label={t("ticketLabel")}>
      <div className="inv-ticket-main">
        <p className="inv-ticket-kicker">{t("ticketKicker")}</p>
        <h3>{title}</h3>
        <p className="inv-ticket-when">
          {formatLongDate(event.startsAt, lang)} · <bdi>{formatTime(event.startsAt, lang)}</bdi>
        </p>
        {place && <p className="inv-ticket-place">{place}</p>}
      </div>
      <div className="inv-ticket-cut" aria-hidden="true" />
      <div className="inv-ticket-stub">
        <p className="inv-ticket-guest">
          <strong>{name}</strong>
          <span>{t("ticketSeats", { seats })}</span>
        </p>
        <EntryPass vm={vm} t={t} />
        <div className="inv-btns">
          <a
            className="inv-btn is-solid"
            href={googleCalendarUrl(event, `${title} — ${event.title[lang]}`)}
            target="_blank"
            rel="noopener"
          >
            <CalendarIcon />
            {t("calendar")}
          </a>
          <a
            className="inv-btn"
            href={`/api/ics/${vm.slug}?lang=${lang}${vm.guest ? `&g=${vm.guest.code}` : ""}`}
            download
          >
            {t("calendarApple")}
          </a>
        </div>
      </div>
    </article>
  );
}
