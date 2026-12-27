import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Packs } from "@/components/home/Sections";
import { PersonalDemo } from "@/components/site/PersonalDemo";
import { TemplateCard } from "@/components/site/TemplateCard";
import { Link } from "@/i18n/navigation";
import { SITE, waLink } from "@/config/site";
import { DEMOS } from "@/invitation/demos";
import { formatDa, getCatalog } from "@/lib/catalog";
import { orderAmount, startingAmount } from "@/lib/orders/pricing";

export const dynamic = "force-dynamic";
export const dynamicParams = true;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/modeles/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const item = (await getCatalog()).find((i) => i.slug === slug);
  if (!item) return {};
  const lang = locale as "fr" | "ar";
  return { title: item.name[lang], description: item.description?.[lang] };
}

export default async function TemplatePage({ params }: PageProps<"/[locale]/modeles/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const lang = locale as "fr" | "ar";
  const catalog = await getCatalog();
  const item = catalog.find((i) => i.slug === slug);
  if (!item) notFound();
  const t = await getTranslations("template");
  const c = await getTranslations("common");
  const cat = await getTranslations("catalog");
  const ev = await getTranslations("events");
  const others = catalog.filter((i) => i.slug !== slug).slice(0, 3);
  const demo = `/i/${item.demoSlug}?lang=${lang}`;

  return (
    <main className="aurora-page pb-28" data-hue="285">
      <div className="mx-auto grid max-w-site gap-10 px-4 pt-10 pb-12 md:grid-cols-2 md:items-center">
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {item.badges.map((b) => (
              <span key={b} className="rounded-full bg-coral px-3 py-1 text-sm font-bold text-ink">
                {cat(`badges.${b}`)}
              </span>
            ))}
          </div>
          <h1 className="tpl-title">{item.name[lang]}</h1>
          {item.description && <p className="text-lg text-ink-soft">{item.description[lang]}</p>}
          <ul className="flex flex-wrap gap-2" aria-label={t("events", { events: "" })}>
            {item.eventTypes.map((e) => (
              <li key={e}>
                <Link href={`/modeles/c/${e}`} className="tpl-chip">
                  {ev(e)}
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-ink-soft">
            {c("from", { price: c("da", { amount: formatDa(startingAmount(item)) }) })}
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link href={`/commander?modele=${item.slug}`} className="btn btn-primary sheen px-7">
              {c("customize")}
            </Link>
            <Link href="/modeles" className="btn btn-ghost px-6">
              {c("seeModels")}
            </Link>
          </div>
        </div>
        <div className="tpl-stage space-y-2 md:sticky md:top-24">
          <span className="tpl-glow" aria-hidden="true" />
          <p className="relative text-center text-sm text-ink-soft">{t("demoHint")}</p>
          <p className="relative text-center text-ink-soft">
            {t("demoPack", {
              price: c("da", { amount: formatDa(orderAmount("premium", item.basePriceDa)) }),
            })}
          </p>
          <PersonalDemo
            src={demo}
            title={item.name[lang]}
            waHref={waLink(SITE.whatsapp)}
            twoNames={
              "second" in (DEMOS.find((d) => d.template.slug === item.slug)?.config.names ?? {})
            }
            labels={{
              title: t("tryTitle"),
              first: t("tryFirst"),
              second: t("trySecond"),
              hint: t("tryHint"),
              fullscreen: c("fullscreen"),
              orderWa: t("orderWa"),
              waMessage: t("waMessage", { name: item.name[lang], names: "{names}" }),
            }}
          />
        </div>
      </div>

      <section className="mx-auto max-w-site px-4 pb-14">
        <h2 className="h-section">{t("included")}</h2>
        <ul className="tpl-included">
          {(t.raw("includedItems") as string[]).map((i, k) => (
            <li key={i} className="reveal" style={{ "--i": k % 4 } as React.CSSProperties}>
              <span aria-hidden="true">✓</span>
              {i}
            </li>
          ))}
        </ul>
      </section>

      <h2 className="h-section mx-auto max-w-site px-4">{t("packs")}</h2>
      <Packs showTitle={false} model={item} />

      {others.length > 0 && (
        <section className="mx-auto max-w-site px-4 py-14">
          <h2 className="h-section">{t("others")}</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((o) => (
              <TemplateCard key={o.slug} item={o} locale={lang} />
            ))}
          </div>
        </section>
      )}

      <div className="tpl-bar">
        <div className="mx-auto flex max-w-site justify-center">
          <Link
            href={`/commander?modele=${item.slug}`}
            className="btn btn-primary sheen w-full max-w-md px-6"
          >
            {c("customize")}
          </Link>
        </div>
      </div>
    </main>
  );
}

/** Couleur de la barre du navigateur : nuit, comme le fond animé de cette page. */
export const viewport: Viewport = { themeColor: "#060a1a" };
