import { getTranslations } from "next-intl/server";
import { VoyageJourney } from "@/invitation/voyage/VoyageJourney";
import "@/invitation/voyage/voyage.css";

/**
 * Entrée du site en défilement 3D : on arrive devant la porte, elle s'ouvre, on traverse le patio, le salon,
 * on plonge dans l'écrin et on arrive sur la carte « Créer mon invitation ». Les photos et leurs cartes de
 * profondeur sont dans public/voyage ; le moteur est celui des invitations (src/invitation/voyage).
 */
export async function SiteVoyage({ locale }: { locale: "fr" | "ar" }) {
  const t = await getTranslations("home");
  const c = await getTranslations("common");
  const chapters = {
    names: (
      <>
        <p className="vy-kicker">{t("eyebrow")}</p>
        <p className="vy-names">{t("brand")}</p>
        <p className="vy-line">{t("title")}</p>
      </>
    ),
    date: (
      <>
        <p className="vy-line">{t("voyDoor")}</p>
        <p className="vy-sub">{t("voyPromise")}</p>
      </>
    ),
    place: (
      <>
        <p className="vy-line">{t("voyModels")}</p>
        <a className="vy-cta is-light" href={`/${locale}/modeles`}>
          {c("seeModels")}
        </a>
      </>
    ),
    dinner: <p className="vy-line">{t("voyFeatures")}</p>,
    welcome: <p className="vy-line">{t("voyPreview")}</p>,
    card: (
      <>
        <h2 className="vy-names vy-ink">{t("voyYourTurn")}</h2>
        <p className="vy-ink vy-guest">{t("voyYourTurnLead")}</p>
        <a className="vy-cta" href={`/${locale}/commander`}>
          {t("ctaButton")}
        </a>
      </>
    ),
  };
  const raw = await getTranslations({ locale, namespace: "home" });
  const ui = {
    hint: t("voyHint"),
    skip: t("voySkip"),
    loading: t("voyLoading"),
    step: raw.raw("voyStep") as string,
  };
  return (
    <div className="vy-root vy-home" dir={locale === "ar" ? "rtl" : "ltr"} lang={locale}>
      <VoyageJourney chapters={chapters} ui={ui} site />
    </div>
  );
}
