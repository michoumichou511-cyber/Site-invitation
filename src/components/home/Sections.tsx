import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";
import { SplitTitle } from "@/components/site/SplitTitle";
import { SealPlayground } from "./SealPlayground";
import { TemplateCard } from "@/components/site/TemplateCard";
import { Link } from "@/i18n/navigation";
import type { CatalogItem, PublicReview } from "@/lib/catalog";

export const PACK_IDS = ["essentiel", "premium", "prestige"] as const;

const sectionTitle = "text-[28px] [text-wrap:balance] text-cedar md:text-[40px]";

const STEP_ICONS = [
  <path key="a" d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />,
  <path key="b" d="m14.5 4.5 5 5L9 20H4v-5zM12.5 6.5l5 5" />,
  <path key="c" d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3" />,
  <path key="d" d="M21 3 10 14M21 3l-7 18-4-7-7-4z" />,
];

/** Comment ça marche : 4 étapes reliées par un fil, icône + titre + phrase. */
export async function HowItWorks() {
  const t = await getTranslations("home");
  const steps = [1, 2, 3, 4].map((n) => [t(`how${n}`), t(`how${n}p`)]);
  return (
    <section id="comment" className="mx-auto max-w-site scroll-mt-20 px-4 py-16 md:py-24">
      <SplitTitle className={sectionTitle}>{t("howTitle")}</SplitTitle>
      <ol className="relative mt-10 grid gap-8 md:grid-cols-4 md:gap-6">
        <span
          aria-hidden="true"
          className="draw-line absolute start-6 top-6 bottom-6 w-px bg-gradient-to-b from-brass to-transparent md:start-[12%] md:end-[12%] md:top-6 md:bottom-auto md:h-px md:w-auto md:bg-gradient-to-r rtl:md:bg-gradient-to-l"
        />
        {steps.map(([title, text], i) => (
          <li
            key={i}
            style={{ "--i": i } as CSSProperties}
            className="reveal relative flex gap-4 md:flex-col md:items-center md:text-center"
          >
            <span className="badge-in relative grid size-12 flex-none place-items-center rounded-full border border-brass bg-surface text-brass-ink shadow-float">
              <svg
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
                strokeLinecap="round"
                aria-hidden="true"
              >
                {STEP_ICONS[i]}
              </svg>
              <span className="absolute -end-1 -top-1 grid size-5 place-items-center rounded-full bg-sea text-xs font-bold text-white">
                {i + 1}
              </span>
            </span>
            <div className="flex flex-col gap-1">
              <strong className="text-xl text-cedar">{title}</strong>
              <p className="text-ink-soft">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Enveloppe et sceau : le visiteur essaie ses initiales et la couleur de cire. */
export async function SealShowcase() {
  const t = await getTranslations("home");
  return (
    <section className="relative overflow-hidden bg-wall/50 py-16 md:py-24">
      <div className="mx-auto max-w-site px-4">
        <p className="text-sm font-bold tracking-[0.14em] text-brass-ink uppercase rtl:tracking-normal">
          {t("sealEyebrow")}
        </p>
        <SplitTitle className={`${sectionTitle} mt-3`}>{t("sealTitle")}</SplitTitle>
        <p className="mt-3 max-w-[56ch] text-ink-soft md:text-lg">{t("sealLead")}</p>
        <div className="mt-10">
          <SealPlayground
            inputLabel={t("sealInput")}
            colorsLabel={t("sealColors")}
            colorNames={t.raw("sealColorNames") as string[]}
          />
        </div>
      </div>
    </section>
  );
}

export async function FeaturedModels({
  items,
  locale,
}: {
  items: CatalogItem[];
  locale: "fr" | "ar";
}) {
  const t = await getTranslations("home");
  if (items.length === 0) return null;
  return (
    <section className="mx-auto max-w-site px-4 py-16">
      <div className="flex items-end justify-between gap-4">
        <SplitTitle className={sectionTitle}>{t("featuredTitle")}</SplitTitle>
        <Link href="/modeles" className="inline-flex min-h-12 items-center font-bold text-sea">
          {t("featuredAll")}
        </Link>
      </div>
      {/* Carrousel à glisser sur téléphone, grille ailleurs. */}
      <div className="no-reveal -mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 lg:grid-cols-3">
        {items.slice(0, 6).map((item, i) => (
          <div key={item.slug} className="w-[78%] flex-none snap-center sm:w-auto">
            <TemplateCard item={item} locale={locale} index={i} />
          </div>
        ))}
      </div>
    </section>
  );
}

export async function Compare() {
  const t = await getTranslations("home");
  const rows = t.raw("compareRows") as Record<string, [string, string, string]>;
  return (
    <section className="mx-auto max-w-site px-4 py-16">
      <SplitTitle className={sectionTitle}>{t("compareTitle")}</SplitTitle>
      <div className="reveal mt-8 overflow-hidden rounded-card border border-wall bg-surface">
        <table className="w-full text-start">
          <thead>
            <tr className="bg-wall/60">
              <th className="p-3 text-start" scope="col">
                <span className="sr-only">—</span>
              </th>
              <th className="p-3 text-start text-sea" scope="col">
                {t("compareDigital")}
              </th>
              <th className="p-3 text-start text-ink-soft" scope="col">
                {t("comparePaper")}
              </th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(rows).map(([key, [label, digital, paper]]) => (
              <tr key={key} className="reveal-row border-t border-wall align-top">
                <th scope="row" className="p-3 text-start font-bold">
                  {label}
                </th>
                <td className="p-3">{digital}</td>
                <td className="p-3 text-ink-soft">{paper}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export async function Packs({ showTitle = true }: { showTitle?: boolean }) {
  const t = await getTranslations("packs");
  const h = await getTranslations("home");
  return (
    <section className="mx-auto max-w-site px-4 py-16">
      {showTitle && <SplitTitle className={sectionTitle}>{h("packsTitle")}</SplitTitle>}
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {PACK_IDS.map((id, n) => {
          const popular = id === "premium";
          const items = t.raw(`${id}.items`) as string[];
          return (
            <article
              key={id}
              style={{ "--i": n } as CSSProperties}
              className={`reveal relative flex flex-col gap-4 rounded-card bg-surface p-6 ${popular ? "border-2 border-sea shadow-float" : "border border-wall"}`}
            >
              {popular && (
                <span className="absolute start-6 -top-3 rounded-full bg-sea px-3 py-1 text-sm font-bold text-white">
                  {t("popular")}
                </span>
              )}
              <h3 className="text-2xl text-cedar">{t(`${id}.name`)}</h3>
              <p className="text-3xl font-bold text-ink">{t(`${id}.price`)}</p>
              <p className="text-sm text-ink-soft">{t(`${id}.delay`)}</p>
              <ul className="flex-1 space-y-2">
                {items.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span aria-hidden="true" className="text-zellige">
                      ✓
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                href={`/commander?pack=${id}`}
                className={`inline-flex min-h-12 items-center justify-center rounded-full px-5 font-bold ${popular ? "bg-sea text-white" : "border-[1.5px] border-sea text-sea"}`}
              >
                {t("choose", { name: t(`${id}.name`) })}
              </Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export async function ReviewsList({ reviews }: { reviews: PublicReview[] }) {
  const t = await getTranslations("reviews");
  if (reviews.length === 0) {
    return (
      <p className="mt-6 rounded-card border border-dashed border-brass bg-surface p-6 text-ink-soft">
        {t("empty")}
      </p>
    );
  }
  return (
    <ul className="mt-8 grid gap-5 md:grid-cols-3">
      {reviews.map((r, n) => (
        <li
          key={r.id}
          style={{ "--i": n } as CSSProperties}
          className="reveal rounded-card border border-wall bg-surface p-6"
        >
          <p aria-label={t("rating", { rating: r.rating })} className="text-brass">
            {"★".repeat(r.rating)}
            <span className="text-wall">{"★".repeat(5 - r.rating)}</span>
          </p>
          {r.text && <p className="mt-2">{r.text}</p>}
        </li>
      ))}
    </ul>
  );
}

export async function FaqList({ limit }: { limit?: number }) {
  const t = await getTranslations("faq");
  const items = (t.raw("items") as [string, string][]).slice(0, limit);
  return (
    <div className="reveal mt-8 divide-y divide-wall rounded-card border border-wall bg-surface">
      {items.map(([q, a]) => (
        <details key={q} className="group px-5">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-bold [&::-webkit-details-marker]:hidden">
            {q}
            <span aria-hidden="true" className="text-sea transition-transform group-open:rotate-45">
              +
            </span>
          </summary>
          <p className="pb-5 text-ink-soft">{a}</p>
        </details>
      ))}
    </div>
  );
}

export async function FinalCta() {
  const t = await getTranslations("home");
  const c = await getTranslations("common");
  return (
    <section className="mx-auto max-w-site px-4 py-16">
      <div className="reveal-zoom rounded-card bg-sea px-6 py-12 text-center text-white md:px-12">
        <h2 className="text-[28px] md:text-[40px]">{t("ctaTitle")}</h2>
        <p className="mx-auto mt-3 max-w-prose text-white/90">{t("ctaText")}</p>
        <Link
          href="/modeles"
          className="sheen mt-6 inline-flex min-h-12 items-center rounded-full bg-surface px-6 font-bold text-sea"
        >
          {c("seeModels")}
        </Link>
      </div>
    </section>
  );
}
