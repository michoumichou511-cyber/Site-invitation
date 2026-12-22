import { getTranslations } from "next-intl/server";
import { VoyageJourney } from "@/invitation/voyage/VoyageJourney";
import "@/invitation/voyage/voyage.css";

/**
 * Entrée de la page Mariage : la porte s'ouvre, on traverse le patio et la salle, on plonge dans l'écrin et
 * on arrive sur la carte. Chaque décor donne une information (prix, modèles, fonctions, aperçu, commande).
 * Photos et cartes de profondeur : public/voyage ; moteur : src/invitation/voyage.
 */
export async function WeddingJourney({ locale }: { locale: "fr" | "ar" }) {
  const t = await getTranslations("wedding");
  const c = await getTranslations("common");
  const chapters = {
    names: (
      <>
        <p className="vy-kicker">{t("kicker")}</p>
        <p className="vy-names">{t("title")}</p>
        <p className="vy-line">{t("door")}</p>
      </>
    ),
    date: (
      <>
        <p className="vy-line">{t("enter")}</p>
        <p className="vy-sub">{t("promise")}</p>
      </>
    ),
    place: (
      <>
        <p className="vy-line">{t("models")}</p>
        <a className="vy-cta is-light" href="#modeles-mariage">
          {c("seeModels")}
        </a>
      </>
    ),
    dinner: <p className="vy-line">{t("features")}</p>,
    welcome: <p className="vy-line">{t("preview")}</p>,
    card: (
      <>
        <p className="vy-names vy-ink">{t("yourTurn")}</p>
        <p className="vy-ink vy-guest">{t("steps")}</p>
        <a className="vy-cta" href={`/${locale}/commander`}>
          {t("cta")}
        </a>
      </>
    ),
  };
  const ui = {
    hint: t("hint"),
    skip: t("skip"),
    loading: t("loading"),
    step: t.raw("step") as string,
  };
  return (
    <div
      className="vy-root vy-home sous-entete"
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
    >
      <VoyageJourney chapters={chapters} ui={ui} site />
    </div>
  );
}
