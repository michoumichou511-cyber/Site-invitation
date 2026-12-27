import { Bienvenue } from "@/components/home/Bienvenue";
import type { Viewport } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { HeroCopy } from "@/components/hero/HeroStage";
import { CreditAlger, SiteAlger } from "@/components/home/SiteAlger";
import { PhoneShowcase } from "@/components/home/PhoneShowcase";
import { OccasionsRail, type RailItem } from "@/components/home/OccasionsRail";
import { MaisonFetes } from "@/components/home/MaisonFetes";
import { OrbitShowcase } from "@/components/home/OrbitShowcase";
import { FaqList, FinalCta, Packs } from "@/components/home/Sections";
import { SplitTitle } from "@/components/site/SplitTitle";
import { Link } from "@/i18n/navigation";
import { EVENT_TYPES } from "@/db/schema";
import { getCatalog } from "@/lib/catalog";
import { demoMedia } from "@/lib/demoMedia";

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

/** Portes de la maison des fêtes : une fête, son modèle le plus parlant. */
const PORTES = [
  ["mariage", "bordeaux-soie"],
  ["fiancailles", "ecrin-velours"],
  ["henne", "fanous-henne"],
  ["naissance", "berceau-nuages"],
  ["anniversaire", "univers-fete"],
  ["reussite", "pop-diplome"],
] as const;

export const dynamic = "force-dynamic";

export const metadata = {
  alternates: { canonical: "./", languages: { fr: "/fr", ar: "/ar", "x-default": "/fr" } },
};

/** Six blocs, un par question : la ville, le téléphone, les fêtes, les étapes, les prix, les réponses. */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = (await params) as { locale: "fr" | "ar" };
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const c = await getTranslations("common");
  const catalog = await getCatalog();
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

  const ma = await getTranslations("maison");
  const portes = PORTES.map(([id, slug]) => ({
    id,
    nom: ev(id),
    titre: ma(`t_${id}`),
    texte: ma(`p_${id}`),
    fete: `/${locale}/modeles/c/${id}`,
    modele: `/${locale}/modeles/${slug}`,
    commande: `/${locale}/commander?modele=${slug}`,
    ecrans: [`/patio/${id}-ferme.${locale}.webp`, `/patio/${id}-ouvert.${locale}.webp`] as const,
  }));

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
      <Bienvenue
        t={{
          marque: c("brand"),
          attente: t("bvWait"),
          bienvenue: t("bvWelcome"),
          entrer: t("bvEnter"),
        }}
      />
      <SiteAlger locale={locale} />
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
      <MaisonFetes
        portes={portes}
        langue={locale}
        textes={{
          titre: ma("titre"),
          sous: ma("sous"),
          choisir: ma("choisir"),
          voir: ma("voir"),
          creer: ma("creer"),
          retour: ma("retour"),
          autres: ma("autres"),
          son: ma("son"),
          cour: ma("cour"),
        }}
      />
      <OccasionsRail
        fixe
        items={rail}
        title={t("railTitle")}
        lead={t("railLead")}
        arrow={locale === "ar" ? "←" : "→"}
      />
      <OrbitShowcase
        title={t("howTitle")}
        rtl={locale === "ar"}
        steps={[1, 2, 3, 4].map((n) => ({ title: t(`how${n}`), text: t(`how${n}p`) }))}
        cards={ORBIT.map((slug) => demoMedia(slug, locale)?.cardM ?? "").filter(Boolean)}
      />
      <Packs />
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
      <CreditAlger />
    </main>
  );
}

/** Couleur de la barre du navigateur : nuit, comme le fond animé de cette page. */
export const viewport: Viewport = { themeColor: "#060a1a" };
