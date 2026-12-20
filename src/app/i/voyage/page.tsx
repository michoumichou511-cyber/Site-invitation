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
  const texts = {
    kicker: t("voyageKicker"),
    names: `${a} ${t("and")} ${b}`,
    date: `${formatLongDate(DEMO.startsAt, lang)} · ${formatTime(DEMO.startsAt, lang)}`,
    place: DEMO.place[lang],
    dinner: t("voyageDinner", { time: formatTime(DEMO.startsAt + 3_600_000, lang) }),
    welcome: t("voyageWelcome"),
    guest: t("voyageFor", { name: DEMO.guest }),
    hint: t("voyageScroll"),
    skip: t("voyageSkip"),
    loading: t("voyageLoading"),
    rsvp: t("rsvpCta"),
    step: invitationDicts[lang].voyageStep,
  };
  return (
    <div className="inv vy-root" dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
      <VoyageJourney texts={texts} />
    </div>
  );
}
