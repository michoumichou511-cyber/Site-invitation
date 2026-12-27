import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { formatDa, type CatalogItem } from "@/lib/catalog";
import { startingAmount } from "@/lib/orders/pricing";
import { demoMedia } from "@/lib/demoMedia";
import { CardVideo } from "./CardVideo";

/**
 * Carte modèle : la vraie démo joue en boucle dans la carte (image d'aperçu avant),
 * numéro, badges, nom FR/AR, événements, prix « à partir de » et « Voir la démo ».
 * Légère inclinaison 3D au survol (inversée en arabe).
 */
export async function TemplateCard({
  item,
  locale,
  index,
}: {
  item: CatalogItem;
  locale: "fr" | "ar";
  /** Rang affiché dans la grille (01, 02…). */
  index?: number;
}) {
  const t = await getTranslations("catalog");
  const c = await getTranslations("common");
  const ev = await getTranslations("events");
  const media = demoMedia(item.slug, locale);
  return (
    <Link
      href={`/modeles/${item.slug}`}
      style={{ "--i": (index ?? 0) % 3 } as CSSProperties}
      className="reveal group relative block aspect-[3/4.3] overflow-hidden rounded-[24px] border border-[var(--hairline)] bg-cedar shadow-float"
      data-tilt=""
      data-flip={item.slug}
    >
      {/* Image et vidéo glissent ensemble, un peu plus lentement que la page (.card-parallax). */}
      <div className="card-parallax absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element -- aperçus WebP/SVG déjà optimisés */}
        <img
          src={media?.card ?? item.previewImage}
          srcSet={media ? `${media.card} 360w, ${media.cardHd} 1080w` : undefined}
          sizes="(min-width: 1024px) 380px, (min-width: 640px) 45vw, 92vw"
          alt=""
          width={360}
          height={780}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover object-top"
        />
        {media && <CardVideo src={media.video} poster={media.card} />}
      </div>

      <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
        {index !== undefined && (
          <span className="tc-extra grid size-9 place-items-center rounded-full bg-black/35 text-sm font-bold text-white backdrop-blur">
            {String(index + 1).padStart(2, "0")}
          </span>
        )}
        <div className="ms-auto flex flex-col items-end gap-1">
          {item.badges.map((b) => (
            <span key={b} className="rounded-full bg-coral px-3 py-1 text-sm font-bold text-night">
              {t(`badges.${b}`)}
            </span>
          ))}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/65 to-transparent px-3 pt-14 pb-3 text-white sm:px-4 sm:pt-16 sm:pb-4">
        <h3 className="text-2xl">{item.name[locale]}</h3>
        <p className="tc-extra text-sm opacity-85">
          {item.eventTypes.map((e) => ev(e)).join(" · ")}
        </p>
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="tc-price font-bold">
            {c("from", { price: c("da", { amount: formatDa(startingAmount(item)) }) })}
          </span>
          <span className="tc-extra inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white/15 px-4 text-sm font-bold backdrop-blur transition-colors group-hover:bg-white group-hover:text-cedar">
            {t("seeDemo")}
            <svg
              viewBox="0 0 24 24"
              className="size-4 rtl:-scale-x-100"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </div>
      </div>
    </Link>
  );
}
