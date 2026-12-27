import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";
import { SplitTitle } from "@/components/site/SplitTitle";
import { FloatingShapes } from "@/components/site/Aurora";
import { Ornament } from "./Ornament";
import { SealPlayground } from "./SealPlayground";
import { TemplateCard } from "@/components/site/TemplateCard";
import { Link } from "@/i18n/navigation";
import { formatDa, type CatalogItem, type PublicReview } from "@/lib/catalog";
import { orderAmount } from "@/lib/orders/pricing";

export const PACK_IDS = ["essentiel", "premium", "prestige"] as const;

const STEP_ICONS = [
  <path key="a" d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />,
  <path key="b" d="m14.5 4.5 5 5L9 20H4v-5zM12.5 6.5l5 5" />,
  <path key="c" d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3" />,
  <path key="d" d="M21 3 10 14M21 3l-7 18-4-7-7-4z" />,
];

const rank = (n: number) => ({ "--i": n }) as CSSProperties;

/** Coche tracée au trait, décorative. */
function Check({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`mt-1 size-4 flex-none ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

/** Comment ça marche : 4 étapes reliées par un fil laiton qui se dessine au défilement. */
export async function HowItWorks({ standalone = true }: { standalone?: boolean } = {}) {
  const t = await getTranslations("home");
  const steps = [1, 2, 3, 4].map((n) => [t(`how${n}`), t(`how${n}p`)]);
  const Wrap = standalone ? "section" : "div";
  return (
    <Wrap {...(standalone ? { id: "comment", "data-hue": "190" } : {})} className="scroll-mt-20">
      <div className="mx-auto max-w-site px-4 py-20 md:py-28">
        <div className="flex flex-col items-center text-center">
          <Ornament className="text-brass-ink" />
          <SplitTitle className="h-section mt-5 max-w-[20ch]">{t("howTitle")}</SplitTitle>
        </div>
        <ol className="relative mt-14 grid gap-10 md:grid-cols-4 md:gap-6">
          <span
            aria-hidden="true"
            className="draw-line absolute start-7 top-7 bottom-7 w-px bg-gradient-to-b from-brass-ink to-brass/20 md:start-[12%] md:end-[12%] md:top-7 md:bottom-auto md:h-px md:w-auto md:bg-gradient-to-r rtl:md:bg-gradient-to-l"
          />
          {steps.map(([title, text], i) => (
            <li
              key={i}
              style={rank(i)}
              className="reveal relative flex gap-5 md:flex-col md:items-center md:text-center"
            >
              <span className="badge-in relative grid size-14 flex-none place-items-center rounded-full border border-brass-ink/50 bg-paper text-brass-ink shadow-float">
                <span
                  aria-hidden="true"
                  className="absolute inset-1 rounded-full border border-brass-ink/25"
                />
                <svg
                  viewBox="0 0 24 24"
                  className="size-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  {STEP_ICONS[i]}
                </svg>
                <span className="absolute -end-1.5 -top-1.5 grid size-6 place-items-center rounded-full bg-night text-sm font-bold text-brass">
                  {i + 1}
                </span>
              </span>
              <div className="flex flex-col gap-1.5">
                <strong className="font-display text-[22px] leading-tight font-normal text-cedar">
                  {title}
                </strong>
                <p className="text-ink-soft md:text-balance">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </Wrap>
  );
}

/** Enveloppe et sceau : le visiteur essaie ses initiales et la couleur de cire. */
export async function SealShowcase() {
  const t = await getTranslations("home");
  return (
    <section data-hue="40" className="band-paper relative overflow-hidden py-20 md:py-28">
      <div className="mx-auto max-w-site px-4">
        <p className="eyebrow">{t("sealEyebrow")}</p>
        <SplitTitle className="h-section mt-4 max-w-[18ch]">{t("sealTitle")}</SplitTitle>
        <p className="mt-4 max-w-[56ch] text-ink-soft md:text-lg">{t("sealLead")}</p>
        <div className="frame mt-12 p-6 md:p-10">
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
    <section data-hue="330" className="mx-auto max-w-site px-4 py-20 md:py-28">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SplitTitle className="h-section max-w-[16ch]">{t("featuredTitle")}</SplitTitle>
        <Link href="/modeles" className="btn btn-ghost flex-none px-5">
          {t("featuredAll")}
          <svg
            viewBox="0 0 24 24"
            className="size-4 rtl:-scale-x-100"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </Link>
      </div>
      {/* Carrousel à glisser sur téléphone, grille ailleurs. */}
      <div className="no-reveal -mx-4 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 lg:grid-cols-3">
        {items.slice(0, 6).map((item, i) => (
          <div key={item.slug} className="w-[78%] flex-none snap-center sm:w-auto">
            <TemplateCard item={item} locale={locale} index={i} />
          </div>
        ))}
      </div>
    </section>
  );
}

/** Comparatif : bande sombre, colonne « numérique » mise en valeur en laiton. */
export async function Compare() {
  const t = await getTranslations("home");
  const rows = t.raw("compareRows") as Record<string, [string, string, string]>;
  return (
    <section data-hue="255" className="band-night py-20 md:py-28">
      <div className="mx-auto max-w-site px-4">
        <div className="flex flex-col items-center text-center">
          <Ornament className="text-brass" />
          <SplitTitle className="h-section mt-5 max-w-[18ch]">{t("compareTitle")}</SplitTitle>
        </div>
        <div className="reveal mx-auto mt-12 max-w-3xl overflow-hidden rounded-[22px] border border-[var(--hairline-night)] bg-white/[0.04]">
          <table className="w-full text-start">
            <thead>
              <tr className="border-b border-[var(--hairline-night)]">
                <th className="p-3 text-start md:p-4" scope="col">
                  <span className="sr-only">—</span>
                </th>
                <th
                  className="bg-brass/15 p-3 text-start font-display text-lg font-normal text-brass-light md:p-4"
                  scope="col"
                >
                  {t("compareDigital")}
                </th>
                <th
                  className="p-3 text-start font-display text-lg font-normal text-wall/75 md:p-4"
                  scope="col"
                >
                  {t("comparePaper")}
                </th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(rows).map(([key, [label, digital, paper]]) => (
                <tr
                  key={key}
                  className="reveal-row border-t border-[var(--hairline-night)] align-top"
                >
                  <th
                    scope="row"
                    className="p-3 text-start text-[15px] font-bold text-white md:p-4 md:text-base"
                  >
                    {label}
                  </th>
                  <td className="bg-brass/10 p-3 text-[15px] font-medium text-white md:p-4 md:text-base">
                    <span className="flex gap-2">
                      <Check className="text-brass" />
                      {digital}
                    </span>
                  </td>
                  <td className="p-3 text-[15px] text-wall/75 md:p-4 md:text-base">{paper}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/** Trois packs : le pack mis en avant passe en cèdre profond, un peu plus haut que les autres. */
export async function Packs({
  showTitle = true,
  model,
}: {
  showTitle?: boolean;
  /** Page d'un modèle : ses vrais prix, et il suit le client avec le pack choisi. */
  model?: Pick<CatalogItem, "slug" | "basePriceDa" | "minPack">;
}) {
  const t = await getTranslations("packs");
  const h = await getTranslations("home");
  const c = await getTranslations("common");
  return (
    <section data-hue="330" className="mx-auto max-w-site px-4 py-20 md:py-28">
      {showTitle && (
        <div className="flex flex-col items-center text-center">
          <Ornament className="text-brass-ink" />
          <SplitTitle className="h-section mt-5 max-w-[18ch]">{h("packsTitle")}</SplitTitle>
        </div>
      )}
      <div className="mt-12 grid items-center gap-6 md:grid-cols-3 md:gap-5">
        {PACK_IDS.map((id, n) => {
          const popular = id === "premium";
          const items = t.raw(`${id}.items`) as string[];
          return (
            <article
              key={id}
              style={rank(n)}
              data-tilt=""
              className={`reveal frame flex flex-col gap-5 p-7 ${popular ? "frame-night md:py-12" : ""}`}
            >
              {popular && (
                <span className="absolute start-1/2 -top-3.5 rounded-full bg-brass px-4 py-1 text-sm font-bold whitespace-nowrap text-night ltr:-translate-x-1/2 rtl:translate-x-1/2">
                  {t("popular")}
                </span>
              )}
              <h3
                className={`font-display text-[26px] ${popular ? "text-brass-light" : "text-cedar"}`}
              >
                {t(`${id}.name`)}
              </h3>
              <div>
                <p
                  data-count=""
                  className={`font-display text-[28px] leading-tight text-balance ${popular ? "text-white" : "text-ink"}`}
                >
                  {model
                    ? c("da", { amount: formatDa(orderAmount(id, model.basePriceDa)) })
                    : t(`${id}.price`)}
                </p>
                <p className={`mt-1 text-sm ${popular ? "text-wall/80" : "text-ink-soft"}`}>
                  {t(`${id}.delay`)}
                </p>
              </div>
              <ul
                className={`flex-1 space-y-2.5 border-t pt-5 ${popular ? "border-[var(--hairline-night)]" : "border-[var(--hairline)]"}`}
              >
                {items.map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <Check className={popular ? "text-brass" : "text-zellige"} />
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                href={`/commander?${model ? `modele=${model.slug}&` : ""}pack=${id}`}
                className={`btn ${popular ? "btn-gold" : "btn-ghost"}`}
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
    return <p className="frame mt-8 p-6 text-ink-soft">{t("empty")}</p>;
  }
  return (
    <ul className="mt-10 grid gap-5 md:grid-cols-3">
      {reviews.map((r, n) => (
        <li key={r.id} style={rank(n)} className="reveal frame p-7">
          <span
            aria-hidden="true"
            className="absolute start-6 -top-1 font-display text-[64px] leading-none text-brass-ink/45"
          >
            “
          </span>
          <p aria-label={t("rating", { rating: r.rating })} className="text-brass-ink">
            {"★".repeat(r.rating)}
            <span className="text-wall">{"★".repeat(5 - r.rating)}</span>
          </p>
          {r.text && <p className="mt-3 text-lg leading-relaxed">{r.text}</p>}
        </li>
      ))}
    </ul>
  );
}

export async function FaqList({ limit }: { limit?: number }) {
  const t = await getTranslations("faq");
  const items = (t.raw("items") as [string, string][]).slice(0, limit);
  return (
    <div className="reveal frame mt-10 divide-y divide-[var(--hairline)] px-6">
      {items.map(([q, a]) => (
        <details key={q} className="group">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-display text-xl text-cedar [&::-webkit-details-marker]:hidden">
            {q}
            <span
              aria-hidden="true"
              className="grid size-8 flex-none place-items-center rounded-full border border-brass-ink/40 text-brass-ink transition-transform duration-300 group-open:rotate-45"
            >
              +
            </span>
          </summary>
          <p className="pb-5 text-ink-soft">{a}</p>
        </details>
      ))}
    </div>
  );
}

/** Appel final : bande bleu profond à motif zellige, bouton clair. */
export async function FinalCta() {
  const t = await getTranslations("home");
  return (
    <section
      data-hue="280"
      className="band-sea relative mt-12 overflow-hidden py-24 text-center md:py-32"
    >
      <FloatingShapes />
      <div className="reveal-zoom relative mx-auto max-w-site px-4">
        <Ornament className="mx-auto text-brass" />
        <h2 className="h-section mx-auto mt-6 max-w-[18ch]">{t("ctaTitle")}</h2>
        <p className="mx-auto mt-4 max-w-prose text-lg text-white/90">{t("ctaText")}</p>
        <dl className="mx-auto mt-8 grid max-w-3xl gap-4 text-start md:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="rounded-2xl bg-white/10 p-4">
              <dt className="font-semibold">{t(`ans${n}q`)}</dt>
              <dd className="mt-1 text-white/90">{t(`ans${n}a`)}</dd>
            </div>
          ))}
        </dl>
        <Link href="/commander" className="btn btn-light sheen mt-9 px-8">
          {t("ctaButton")}
        </Link>
      </div>
    </section>
  );
}

/** Version simple de « Regarde-la naître » : les six étapes en liste (sans JavaScript, « moins de mouvement »). */
export async function BuildSteps() {
  const t = await getTranslations("home");
  const steps = [1, 2, 3, 4, 5, 6].map((n) => [t(`buildStep${n}`), t(`buildStep${n}p`)]);
  return (
    <div className="mx-auto max-w-site px-4 py-20 md:py-28">
      <div className="flex flex-col items-center text-center">
        <Ornament className="text-brass-ink" />
        <SplitTitle className="h-section mt-5 max-w-[20ch]">{t("buildTitle")}</SplitTitle>
      </div>
      <ol className="mt-12 grid gap-8 md:grid-cols-3">
        {steps.map(([title, text], i) => (
          <li key={i} className="reveal flex gap-4">
            <span
              aria-hidden="true"
              className="font-display text-4xl leading-none text-brass-ink/70"
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            <span>
              <b className="block text-lg">{title}</b>
              <span className="mt-1 block text-ink-soft">{text}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
