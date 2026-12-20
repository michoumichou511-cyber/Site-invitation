import type { Metadata } from "next";
import { invitationDicts } from "@/invitation/server/page";
import { translator } from "@/invitation/engine/i18n";
import type { Lang } from "@/invitation/engine/config";
import { formatLongDate, formatTime } from "@/invitation/engine/dates";
import { VoyageJourney } from "@/invitation/voyage/VoyageJourney";
import "@/invitation/voyage/voyage.css";

export const metadata: Metadata = {
  title: "Le Voyage",
  robots: { index: false, follow: false },
};

/** Données d'essai : une vraie invitation les recevra de la base (noms, date, lieu). */
const DEMO = {
  names: { fr: ["Nadir", "Selma"], ar: ["نذير", "سلمى"] },
  startsAt: new Date("2027-02-18T19:00:00+01:00").getTime(),
  place: { fr: "Villa des Oliviers · Hydra, Alger", ar: "فيلا الزيتون · حيدرة، الجزائر" },
  guest: "Amel B.",
};

export default async function VoyagePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const lang: Lang = sp.lang === "ar" ? "ar" : "fr";
  const t = translator(invitationDicts, lang);
  const [a, b] = DEMO.names[lang];
  const names = `${a} ${t("and")} ${b}`;
  const chapters = {
    names: (
      <>
        <p className="vy-kicker">{t("voyageKicker")}</p>
        <h1 className="vy-names">{names}</h1>
      </>
    ),
    date: (
      <p className="vy-line">
        {formatLongDate(DEMO.startsAt, lang)} · {formatTime(DEMO.startsAt, lang)}
      </p>
    ),
    place: <p className="vy-line">{DEMO.place[lang]}</p>,
    dinner: (
      <p className="vy-line">
        {t("voyageDinner", { time: formatTime(DEMO.startsAt + 3_600_000, lang) })}
      </p>
    ),
    welcome: <p className="vy-line">{t("voyageWelcome")}</p>,
    card: (
      <>
        <h2 className="vy-names vy-ink">{names}</h2>
        <p className="vy-ink vy-guest">{t("voyageFor", { name: DEMO.guest })}</p>
        <a className="vy-cta" href="#">
          {t("rsvpCta")}
        </a>
      </>
    ),
  };
  const ui = {
    hint: t("voyageScroll"),
    skip: t("voyageSkip"),
    loading: t("voyageLoading"),
    step: invitationDicts[lang].voyageStep,
  };
  return (
    <div className="inv vy-root" dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
      <VoyageJourney chapters={chapters} ui={ui} />
    </div>
  );
}
