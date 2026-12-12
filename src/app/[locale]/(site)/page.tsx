import type { Viewport } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { HeroCopy } from "@/components/hero/HeroStage";
import { InvitationWall } from "@/components/home/InvitationWall";
import { Ornament } from "@/components/home/Ornament";
import { GemBand } from "@/components/home/GemBand";
import { InviteBuilder } from "@/components/home/InviteBuilder";
import { PhoneShowcase } from "@/components/home/PhoneShowcase";
import { OccasionsRail, type RailItem } from "@/components/home/OccasionsRail";
import { ScrollStory } from "@/components/home/ScrollStory";
import {
  BuildSteps,
  Compare,
  FaqList,
  FeaturedModels,
  FinalCta,
  HowItWorks,
  Packs,
  ReviewsList,
  SealShowcase,
} from "@/components/home/Sections";
import { SplitTitle } from "@/components/site/SplitTitle";
import { Link } from "@/i18n/navigation";
import { EVENT_TYPES } from "@/db/schema";
import { getCatalog, getPublishedReviews } from "@/lib/catalog";
import { demoMedia } from "@/lib/demoMedia";

/** Modèles du tour du téléphone 3D, dans l'ordre des écrans (mariage, anniversaire, naissance). */
const TOUR = ["karakou", "ciel", "baie-alger"];

export const dynamic = "force-dynamic";

export const metadata = {
  alternates: { canonical: "./", languages: { fr: "/fr", ar: "/ar", "x-default": "/fr" } },
};

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = (await params) as { locale: "fr" | "ar" };
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const c = await getTranslations("common");
  const [catalog, reviews] = await Promise.all([getCatalog(), getPublishedReviews(3)]);
  const occ = await getTranslations("occ");
  const ev = await getTranslations("events");
  // Chaque fête montre d'abord des modèles qu'aucune autre fête n'a encore montrés.
  const shown = new Set<string>();
  const rail: RailItem[] = EVENT_TYPES.map((key) => {
    const all = catalog.filter((m) => m.eventTypes.includes(key));
    const items = [
      ...all.filter((m) => !shown.has(m.slug)),
      ...all.filter((m) => shown.has(m.slug)),
    ];
    items.slice(0, 3).forEach((m) => shown.add(m.slug));
    return {
      key,
      href: `/${locale}/modeles/c/${key}`,
      name: ev(key),
      desc: occ(`d_${key}`),
      meta: occ("models", { count: all.length }),
      previews: items.slice(0, 3).map((m) => demoMedia(m.slug, locale)?.cardS ?? m.previewImage),
    };
  }).filter((r) => r.previews.length > 0);

  const copy: HeroCopy = {
    lang: locale,
    eyebrow: t("eyebrow"),
    titlePre: t("heroPre"),
    words: t.raw("heroWords") as string[],
    videos: TOUR.map((slug) => demoMedia(slug, locale)?.video ?? ""),
    lead: t("heroLead"),
    cta: c("seeModels"),
    ctaHref: `/${locale}/modeles`,
    how: t("howCta"),
    howHref: "#comment",
    phoneLabel: t("phoneLabel"),
    slides: t.raw("slides") as string[],
    chips: [
      { k: t("chipRsvpK"), v: t("chipRsvpV"), icon: "check" },
      { k: t("chipMapK"), v: t("chipMapV"), icon: "pin" },
      { k: t("chipMusicK"), v: t("chipMusicV"), icon: "music" },
      { k: t("chipDayK"), v: t("chipDayV", { days: 60, hours: 0 }), icon: "clock" },
    ],
    dayTemplate: t.raw("chipDayV") as string,
  };

  return (
    <main className="home aurora-page">
      <PhoneShowcase
        label={t("showLabel")}
        rtl={locale === "ar"}
        hero={{
          eyebrow: copy.eyebrow,
          pre: copy.titlePre,
          words: copy.words,
          lead: copy.lead,
          cta: copy.cta,
          ctaHref: copy.ctaHref,
          how: copy.how,
          howHref: copy.howHref,
        }}
        chips={copy.chips}
        chapters={[1, 2, 3, 4].map((n) => ({ title: t(`showK${n}`), text: t(`showP${n}`) }))}
        screens={["bordeaux-soie", "emeraude-arche", "noir-gala", "safran-marigold"].map(
          (slug) => demoMedia(slug, locale)?.card ?? "",
        )}
      />
      <InvitationWall items={catalog} locale={locale} />
      <FeaturedModels items={catalog} locale={locale} />
      <SealShowcase />
      <OccasionsRail
        items={rail}
        title={t("railTitle")}
        lead={t("railLead")}
        arrow={locale === "ar" ? "←" : "→"}
      />
      <GemBand title={t("gemTitle")} lead={t("gemLead")} />
      <InviteBuilder
        title={t("buildTitle")}
        steps={[1, 2, 3, 4, 5, 6].map((n) => ({
          title: t(`buildStep${n}`),
          text: t(`buildStep${n}p`),
        }))}
        labels={[1, 2, 3, 4, 5, 6].map((n) => t(`buildLab${n}`))}
        card={{
          kicker: t("buildCardKicker"),
          names: t("buildCardNames"),
          date: t("buildCardDate"),
          place: t("buildCardPlace"),
        }}
        example={t("buildExample")}
      >
        <BuildSteps />
      </InviteBuilder>
      <ScrollStory
        title={t("howTitle")}
        steps={[1, 2, 3, 4].map((n) => ({ title: t(`how${n}`), text: t(`how${n}p`) }))}
        chips={copy.chips.map(({ k, v }) => ({ k, v }))}
        cards={TOUR.map((slug) => demoMedia(slug, locale)?.card ?? "")}
        video={demoMedia(TOUR[0], locale)?.video ?? ""}
        cta={{ label: c("seeModels"), href: `/${locale}/modeles` }}
      >
        <HowItWorks standalone={false} />
      </ScrollStory>
      <Compare />
      <Packs />
      <section data-hue="40" className="band-paper">
        <div className="mx-auto max-w-site px-4 py-20 md:py-28">
          <div className="flex flex-col items-center text-center">
            <Ornament className="text-brass-ink" />
            <SplitTitle className="h-section mt-5 max-w-[18ch]">{t("reviewsTitle")}</SplitTitle>
          </div>
          <ReviewsList reviews={reviews} />
        </div>
      </section>
      <section data-hue="212" className="mx-auto max-w-3xl px-4 py-20 md:py-28">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SplitTitle className="h-section max-w-[14ch]">{t("faqTitle")}</SplitTitle>
          <Link href="/faq" className="btn btn-ghost flex-none px-5">
            {t("faqAll")}
          </Link>
        </div>
        <FaqList limit={4} />
      </section>
      <FinalCta />
    </main>
  );
}

/** Couleur de la barre du navigateur : nuit, comme le fond animé de cette page. */
export const viewport: Viewport = { themeColor: "#060a1a" };
