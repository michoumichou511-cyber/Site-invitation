import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TryNames } from "@/components/site/TryNames";
import { WeddingJourney } from "@/components/site/WeddingJourney";
import { CatalogGrid } from "@/components/site/CatalogGrid";
import { EVENT_TYPES } from "@/db/schema";
import { getCatalog } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const dynamicParams = true;

const isEvent = (e: string): e is (typeof EVENT_TYPES)[number] =>
  (EVENT_TYPES as readonly string[]).includes(e);

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/modeles/c/[evenement]">): Promise<Metadata> {
  const { locale, evenement } = await params;
  if (!isEvent(evenement)) return {};
  const t = await getTranslations({ locale, namespace: "catalog" });
  const ev = await getTranslations({ locale, namespace: "events" });
  return { title: t("categoryTitle", { event: ev(evenement) }) };
}

export default async function CategoryPage({
  params,
  searchParams,
}: PageProps<"/[locale]/modeles/c/[evenement]">) {
  const [{ locale, evenement }, sp] = await Promise.all([params, searchParams]);
  if (!isEvent(evenement)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("catalog");
  const ev = await getTranslations("events");
  const items = await getCatalog();
  const wedding = evenement === "mariage";
  return (
    <main className="aurora-page" data-hue="285">
      {wedding && <WeddingJourney locale={locale as "fr" | "ar"} />}
      <div
        id={`modeles-${evenement}`}
        className={`mx-auto max-w-site scroll-mt-20 px-4 ${wedding ? "py-16" : "py-10"}`}
      >
        <h1 className="text-[36px] text-cedar md:text-[56px]">
          {t("categoryTitle", { event: ev(evenement) })}
        </h1>
        <p className="mt-2 max-w-prose text-ink-soft">{t("lead")}</p>
        <CatalogGrid
          items={items}
          locale={locale as "fr" | "ar"}
          event={evenement}
          style={typeof sp.style === "string" ? sp.style : undefined}
        />
      </div>
      {wedding && <TryNames />}
    </main>
  );
}

/** Couleur de la barre du navigateur : nuit, comme le fond animé de cette page. */
export const viewport: Viewport = { themeColor: "#060a1a" };
