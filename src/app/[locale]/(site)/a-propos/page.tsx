import type { CSSProperties } from "react";
import type { Metadata, Viewport } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/site/PageHero";
import { ScrubText } from "@/components/site/ScrubText";
import { SITE, waLink } from "@/config/site";
import { Link } from "@/i18n/navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/a-propos">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  return { title: t("title"), description: t("lead") };
}

const rank = (n: number) => ({ "--i": n % 4 }) as CSSProperties;

export default async function AboutPage({ params }: PageProps<"/[locale]/a-propos">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("about");
  const c = await getTranslations("common");
  return (
    <main className="aurora-page" data-hue="330">
      <PageHero
        eyebrow={t("eyebrow")}
        title={t("title")}
        lead={t("lead")}
        image="/pages/apropos.webp"
      >
        <Link href="/modeles" className="btn btn-primary sheen px-7">
          {c("seeModels")}
        </Link>
      </PageHero>

      <section className="mx-auto grid max-w-site gap-10 px-4 py-16 md:grid-cols-[1fr_1.2fr] md:py-24">
        <h2 className="h-section reveal max-w-[14ch]">{t("storyTitle")}</h2>
        <div className="space-y-6 text-lg text-ink md:text-xl">
          <ScrubText>{t("story1")}</ScrubText>
          <ScrubText>{t("story2")}</ScrubText>
          <ScrubText>{t("story3")}</ScrubText>
        </div>
      </section>

      <section className="mx-auto max-w-site px-4 pb-16">
        <h2 className="h-section">{t("promisesTitle")}</h2>
        <ul className="abt-grid">
          {[1, 2, 3, 4].map((n, i) => (
            <li key={n} style={rank(i)} className="abt-card reveal">
              <span className="abt-n" aria-hidden="true">
                {String(n).padStart(2, "0")}
              </span>
              <h3 className="abt-h">{t(`p${n}`)}</h3>
              <p className="abt-p">{t(`p${n}p`)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-14 flex flex-wrap justify-center gap-4">
          <Link href="/commander" className="btn btn-primary sheen px-7">
            {t("cta")}
          </Link>
          <a
            href={waLink(SITE.whatsapp, c("whatsappMessage"))}
            target="_blank"
            rel="noopener"
            className="btn btn-ghost px-7"
          >
            {c("whatsappUs")}
          </a>
        </div>
      </section>
    </main>
  );
}

/** Couleur de la barre du navigateur : nuit, comme le fond animé de cette page. */
export const viewport: Viewport = { themeColor: "#060a1a" };
