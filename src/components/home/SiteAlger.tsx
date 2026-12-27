import { getTranslations } from "next-intl/server";
import { AlgerJourney } from "./alger/AlgerJourney";
import type { CasbahTextes } from "./casbah/CasbahJourney";
import "./casbah/casbah.css";
import "./alger/alger.css";

/**
 * Entrée du site : la vraie ville d'Alger en 3D, survolée par une enveloppe au prénom du visiteur.
 * Plan et vues : public/alger (plan OpenStreetMap ODbL, relief Terrain Tiles ; design/blender/ville-alger).
 */
export async function SiteAlger({ locale }: { locale: "fr" | "ar" }) {
  const [t, a, fr, ar] = await Promise.all([
    getTranslations("home"),
    getTranslations("alger"),
    getTranslations({ locale: "fr", namespace: "home" }),
    getTranslations({ locale: "ar", namespace: "home" }),
  ]);
  const textes: CasbahTextes = {
    titre: a("title"),
    phrases: [a("sea"), a("street"), a("dusk")],
    label: t("casLabel"),
    placeholder: t("casPlaceholder"),
    voir: t("casSee"),
    exemple: t("casSample"),
    encore: t("casAgain"),
    passer: t("casSkip"),
    geste: a("gesture"),
    nuit: t("casNuit"),
    jour: t("casJour"),
    chargement: t("casLoading"),
    alt: a("alt"),
    style: t("casStyle"),
    styles: t.raw("casStyles") as CasbahTextes["styles"],
    creer: t("ctaButton"),
    creerHref: `/${locale}/commander`,
    carte: {
      fr: fr.raw("casCard") as CasbahTextes["carte"]["fr"],
      ar: ar.raw("casCard") as CasbahTextes["carte"]["ar"],
    },
  };
  return (
    <div className="sous-entete">
      <AlgerJourney t={textes} langue={locale} />
      <span id="apres-intro" />
    </div>
  );
}

/** Sources de la ville 3D : mention obligatoire d'OpenStreetMap, en bas de la page d'accueil. */
export async function CreditAlger() {
  const t = await getTranslations("alger");
  return (
    <p className="cb-credit">
      {t.rich("credit", {
        osm: (c) => (
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">
            {c}
          </a>
        ),
      })}
    </p>
  );
}
