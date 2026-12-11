import type { Metadata, Viewport } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ReviewsList } from "@/components/home/Sections";
import { PageHero } from "@/components/site/PageHero";
import { getPublishedReviews } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/avis">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "reviews" });
  return { title: t("title"), description: t("lead") };
}

export default async function ReviewsPage({ params }: PageProps<"/[locale]/avis">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("reviews");
  const reviews = await getPublishedReviews(60);
  return (
    <main className="aurora-page" data-hue="40">
      <PageHero title={t("title")} lead={t("lead")} image="/pages/avis.webp" />
      <div className="mx-auto max-w-site px-4 pb-20">
        <ReviewsList reviews={reviews} />
      </div>
    </main>
  );
}

/** Couleur de la barre du navigateur : nuit, comme le fond animé de cette page. */
export const viewport: Viewport = { themeColor: "#060a1a" };
