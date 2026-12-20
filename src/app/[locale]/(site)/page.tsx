import type { Viewport } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { HeroCopy } from "@/components/hero/HeroStage";
import { InvitationWall } from "@/components/home/InvitationWall";
import { SiteVoyage } from "@/components/home/SiteVoyage";
import { Ornament } from "@/components/home/Ornament";
import { GemBand } from "@/components/home/GemBand";
import { NameCard } from "@/components/home/NameCard";
import { InviteBuilder } from "@/components/home/InviteBuilder";
import { PhoneShowcase } from "@/components/home/PhoneShowcase";
import { OccasionsRail, type RailItem } from "@/components/home/OccasionsRail";
import { OrbitShowcase } from "@/components/home/OrbitShowcase";
import {
  BuildSteps,
  Compare,
  FaqList,
  FeaturedModels,
  FinalCta,
  Packs,
  ReviewsList,
  SealShowcase,
} from "@/components/home/Sections";
import { SplitTitle } from "@/components/site/SplitTitle";
import { Link } from "@/i18n/navigation";
import { EVENT_TYPES } from "@/db/schema";
import { getCatalog, getPublishedReviews } from "@/lib/catalog";
import { demoMedia } from "@/lib/demoMedia";
import { SITE, waLink } from "@/config/site";

/** Modèles du tour du téléphone 3D, dans l'ordre des écrans (mariage, anniversaire, naissance). */
const TOUR = ["karakou", "ciel", "baie-alger"];
/** Invitations de l'anneau 3D des quatre étapes (dix modèles variés). */
const ORBIT = [
  "karakou",
  "ciel",
  "baie-alger",
  "bordeaux-soie",
  "emeraude-arche",
  "noir-gala",
  "safran-marigold",
  "rose-poudree",
  "marbre-or",
  "zellige-tlemcen",
];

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
      href: `/modeles/c/${key}`,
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
    cta: t("ctaButton"),
    ctaHref: `/${locale}/commander`,
    how: c("seeModels"),
    howHref: `/${locale}/modeles`,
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
      <SiteVoyage locale={locale} />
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
        screens={[
          demoMedia("bordeaux-soie", locale)?.posterHd ?? "",
          ...["bordeaux-soie", "emeraude-arche", "noir-gala", "safran-marigold"].map(
            (slug) => demoMedia(slug, locale)?.longHd ?? "",
          ),
        ]}
      />
      <NameCard
        waHref={waLink(SITE.whatsapp)}
        labels={{
          title: t("tryTitle"),
          lead: t("tryLead"),
          first: t("tryFirst"),
          second: t("trySecond"),
          sample1: t("trySample1"),
          sample2: t("trySample2"),
          kicker: t("tryKicker"),
          order: t("tryOrder"),
          wa: t("tryWa"),
          waMessage: t.raw("tryWaMessage") as string,
        }}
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
        hint={t("buildHint")}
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
      <OrbitShowcase
        title={t("howTitle")}
        rtl={locale === "ar"}
        steps={[1, 2, 3, 4].map((n) => ({ title: t(`how${n}`), text: t(`how${n}p`) }))}
        cards={ORBIT.map((slug) => demoMedia(slug, locale)?.cardHd ?? "").filter(Boolean)}
      />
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
