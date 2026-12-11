import type { CSSProperties } from "react";
import type { Metadata, Viewport } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FeatureIcon } from "@/components/site/FeatureIcon";
import { PageHero } from "@/components/site/PageHero";
import { Link } from "@/i18n/navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/fonctionnalites">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "feat" });
  return { title: t("title"), description: t("lead") };
}

/** Les dix fonctions, dans l'ordre : l'icône, puis les textes feat.f<n> / feat.f<n>p. */
const FEATURES = [
  ["open", "wide"],
  ["lang", ""],
  ["rsvp", ""],
  ["guests", ""],
  ["whatsapp", "wide"],
  ["place", ""],
  ["music", ""],
  ["book", ""],
  ["image", ""],
  ["lock", ""],
] as const;

const rank = (n: number) => ({ "--i": n % 3 }) as CSSProperties;

export default async function FeaturesPage({ params }: PageProps<"/[locale]/fonctionnalites">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("feat");
  const c = await getTranslations("common");
  return (
    <main className="aurora-page" data-hue="285">
      <PageHero
        eyebrow={t("eyebrow")}
        title={t("title")}
        lead={t("lead")}
        image="/pages/fonctions.webp"
      >
        <Link href="/modeles" className="btn btn-primary sheen px-7">
          {c("seeModels")}
        </Link>
      </PageHero>

      <section className="mx-auto max-w-site px-4 py-16 md:py-24">
        <ul className="feat-grid">
          {FEATURES.map(([icon, span], i) => (
            <li key={icon} style={rank(i)} className={`feat-card reveal ${span ? "is-wide" : ""}`}>
              <span className="feat-ico">
                <FeatureIcon name={icon} />
              </span>
              <h2 className="feat-h">{t(`f${i + 1}`)}</h2>
              <p className="feat-p">{t(`f${i + 1}p`)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-14 flex justify-center">
          <Link href="/tarifs" className="btn btn-ghost px-7">
            {t("seePricing")}
          </Link>
        </div>
      </section>
    </main>
  );
}

/** Couleur de la barre du navigateur : nuit, comme le fond animé de cette page. */
export const viewport: Viewport = { themeColor: "#060a1a" };
