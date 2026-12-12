import { getTranslations } from "next-intl/server";
import { SplitTitle } from "@/components/site/SplitTitle";
import { Link } from "@/i18n/navigation";
import type { CatalogItem } from "@/lib/catalog";
import { demoMedia, type DemoMedia } from "@/lib/demoMedia";
import { Motifs } from "./Motifs";
import { WallRunner, WallVideo } from "./WallRunner";

type Tile = { item: CatalogItem; media: DemoMedia };

/** Répète la liste pour qu'une rangée dépasse toujours la largeur de l'écran. */
const fill = (tiles: Tile[], min = 10) =>
  tiles.length
    ? Array.from({ length: Math.max(min, tiles.length) }, (_, i) => tiles[i % tiles.length])
    : [];

/**
 * Mur d'invitations : deux rangées qui défilent sans fin en sens opposés.
 * Rangée 1 : l'invitation ouverte (vidéo de la démo au survol sur ordinateur).
 * Rangée 2 : l'ouverture (enveloppe, portes, cadeau). Images légères ; pause hors écran.
 */
export async function InvitationWall({
  items,
  locale,
}: {
  items: CatalogItem[];
  locale: "fr" | "ar";
}) {
  const t = await getTranslations("home");
  const tiles = items
    .map((item) => ({ item, media: demoMedia(item.slug, locale) }))
    .filter((x): x is Tile => x.media !== null);
  if (tiles.length === 0) return null;
  const rowA = fill(tiles);
  const rowB = fill([...tiles].reverse());

  const track = (row: Tile[], kind: "open" | "closed") =>
    [0, 1].map((copy) => (
      <ul
        key={copy}
        className="flex shrink-0 gap-4 pe-4 md:gap-6 md:pe-6"
        aria-hidden={copy === 1 || undefined}
      >
        {row.map(({ item, media }, i) => (
          <li key={`${item.slug}-${i}`}>
            <Link
              href={`/modeles/${item.slug}`}
              tabIndex={copy === 1 ? -1 : undefined}
              aria-label={item.name[locale]}
              className={`group relative block overflow-hidden bg-cedar shadow-[0_18px_40px_-14px_rgba(0,0,0,0.7)] ring-1 ring-[var(--hairline-night)] transition-transform duration-500 hover:-translate-y-1.5 ${
                kind === "open"
                  ? "aspect-[360/780] w-[150px] rounded-[26px] border-[5px] border-[#4a2412] md:w-[190px]"
                  : "aspect-[3/4] w-[130px] rounded-card md:w-[160px]"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà compressés */}
              <img
                src={kind === "open" ? media.cardS : media.posterS}
                alt=""
                width={200}
                height={434}
                loading="lazy"
                decoding="async"
                className="size-full object-cover"
              />
              {kind === "open" && copy === 0 && (
                <WallVideo src={media.video} poster={media.cardS} />
              )}
              {kind === "closed" && (
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-2 pt-6 pb-2 text-center text-sm text-white">
                  {item.name[locale]}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    ));

  return (
    <section
      data-hue="285"
      className="band-night relative overflow-hidden py-20 md:py-28"
      aria-labelledby="wall-title"
    >
      <Motifs className="opacity-40" />
      <div className="relative mx-auto max-w-site px-4 text-center">
        <p className="eyebrow">{t("wallEyebrow")}</p>
        <SplitTitle id="wall-title" className="h-section mx-auto mt-4 max-w-[20ch]">
          {t("wallTitle")}
        </SplitTitle>
        <p className="lead mx-auto mt-4 max-w-[52ch] md:text-lg">{t("wallLead")}</p>
      </div>

      <WallRunner className="wall relative mt-10 flex flex-col gap-5 md:mt-14 md:gap-7">
        <div className="wall-track wall-a flex w-max">{track(rowA, "open")}</div>
        <div className="wall-track wall-b flex w-max">{track(rowB, "closed")}</div>
      </WallRunner>

      <div className="relative mt-10 text-center">
        <Link href="/modeles" className="btn btn-gold sheen px-8">
          {t("wallCta")}
        </Link>
      </div>
    </section>
  );
}
