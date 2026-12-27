import { getTranslations } from "next-intl/server";
import { CasbahJourney, type CasbahTextes } from "./casbah/CasbahJourney";
import "./casbah/casbah.css";

/**
 * Entrée du site : la Casbah d'Alger en 3D, survolée par une enveloppe au prénom du visiteur.
 * Images, plan et lumière précalculée : public/casbah (plan OpenStreetMap ODbL, relief Terrain Tiles, matières Poly Haven CC0).
 */
export async function SiteCasbah({ locale }: { locale: "fr" | "ar" }) {
  const [t, fr, ar] = await Promise.all([
    getTranslations("home"),
    getTranslations({ locale: "fr", namespace: "home" }),
    getTranslations({ locale: "ar", namespace: "home" }),
  ]);
  const textes: CasbahTextes = {
    titre: t("casTitle"),
    phrases: [t("casCity"), t("casFly"), t("casDoor")],
    label: t("casLabel"),
    placeholder: t("casPlaceholder"),
    voir: t("casSee"),
    exemple: t("casSample"),
    encore: t("casAgain"),
    passer: t("casSkip"),
    geste: t("casGeste"),
    nuit: t("casNuit"),
    jour: t("casJour"),
    chargement: t("casLoading"),
    alt: t("casAlt"),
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
      <CasbahJourney
        t={textes}
        posters={{
          p: `/casbah/debut-${locale}-p.webp`,
          l: `/casbah/debut-${locale}-l.webp`,
          nuitP: `/casbah/nuit-${locale}-p.webp`,
          nuitL: `/casbah/nuit-${locale}-l.webp`,
        }}
      />
      <span id="apres-intro" />
    </div>
  );
}

/** Sources de la ville 3D : mention obligatoire d'OpenStreetMap, en bas de la page d'accueil. */
export async function CreditCasbah() {
  const t = await getTranslations("home");
  return (
    <p className="cb-credit">
      {t.rich("casCredit", {
        osm: (c) => (
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">
            {c}
          </a>
        ),
      })}
    </p>
  );
}
