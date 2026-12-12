import type { CSSProperties } from "react";
import type { Metadata, Viewport } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/site/PageHero";
import { EVENT_TYPES } from "@/db/schema";
import { Link } from "@/i18n/navigation";
import { demoMedia } from "@/lib/demoMedia";
import { getCatalog } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/occasions">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "occ" });
  return { title: t("title"), description: t("lead") };
}

const rank = (n: number) => ({ "--i": n % 6 }) as CSSProperties;

export default async function OccasionsPage({ params }: PageProps<"/[locale]/occasions">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("occ");
  const ev = await getTranslations("events");
  const c = await getTranslations("common");
  const catalog = await getCatalog();
  const shown = new Set<string>();
  return (
    <main className="aurora-page" data-hue="40">
      <PageHero
        eyebrow={t("eyebrow")}
        title={t("title")}
        lead={t("lead")}
        image="/pages/occasions.webp"
      >
        <Link href="/modeles" className="btn btn-primary sheen px-7">
          {c("seeModels")}
        </Link>
      </PageHero>

      <section className="mx-auto max-w-site px-4 py-16 md:py-24">
        <ul className="occ-grid">
          {EVENT_TYPES.map((key, i) => {
            const all = catalog.filter((m) => m.eventTypes.includes(key));
            // Modèles encore jamais montrés par une autre fête d'abord : pas de doublons à l'écran.
            const items = [
              ...all.filter((m) => !shown.has(m.slug)),
              ...all.filter((m) => shown.has(m.slug)),
            ];
            items.slice(0, 3).forEach((m) => shown.add(m.slug));
            return (
              <li key={key}>
                <Link
                  href={`/modeles/c/${key}`}
                  style={rank(i)}
                  className="occ-card reveal"
                  aria-label={`${ev(key)} : ${t("models", { count: all.length })}`}
                >
                  <span className="occ-fan" aria-hidden="true">
                    {items.slice(0, 3).map((m, k) => (
                      // eslint-disable-next-line @next/next/no-img-element -- aperçus SVG légers
                      <img
                        key={m.slug}
                        src={demoMedia(m.slug, locale as "fr" | "ar")?.cardS ?? m.previewImage}
                        alt=""
                        width={90}
                        height={120}
                        loading="lazy"
                        decoding="async"
                        className={`occ-fan-${k}`}
                      />
                    ))}
                  </span>
                  <span className="occ-name">{ev(key)}</span>
                  <span className="occ-desc">{t(`d_${key}`)}</span>
                  <span className="occ-meta">
                    {t("models", { count: all.length })}
                    <i aria-hidden="true">{locale === "ar" ? "←" : "→"}</i>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}

/** Couleur de la barre du navigateur : nuit, comme le fond animé de cette page. */
export const viewport: Viewport = { themeColor: "#060a1a" };
