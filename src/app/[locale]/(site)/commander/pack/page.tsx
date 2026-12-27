import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PackForm, type PackInfo } from "@/components/order/PackForm";
import { PACK_IDS } from "@/components/home/Sections";
import { getEnv } from "@/db";
import { formatDa, getCatalog } from "@/lib/catalog";
import { orderAmount, packAllowed, type Pack } from "@/lib/orders/pricing";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/commander/pack">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "order" });
  return { title: t("packTitle"), robots: { index: false } };
}

export default async function PackPage({
  params,
  searchParams,
}: PageProps<"/[locale]/commander/pack">) {
  const [{ locale }, sp] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const t = await getTranslations("packs");
  const c = await getTranslations("common");
  const [env, catalog] = await Promise.all([getEnv(), getCatalog()]);
  // Montants calculés par la même règle que la commande : prix affiché = prix enregistré.
  const prices = Object.fromEntries(
    catalog.map((m) => [
      m.slug,
      Object.fromEntries(
        PACK_IDS.filter((id) => packAllowed(id, m.minPack)).map((id) => [
          id,
          c("da", { amount: formatDa(orderAmount(id, m.basePriceDa)) }),
        ]),
      ),
    ]),
  ) as Record<string, Partial<Record<Pack, string>>>;
  const packs: PackInfo[] = PACK_IDS.map((id) => ({
    id,
    name: t(`${id}.name`),
    delay: t(`${id}.delay`),
    items: t.raw(`${id}.items`) as string[],
  }));
  const initial = PACK_IDS.includes(sp.pack as Pack) ? (sp.pack as Pack) : undefined;
  return (
    <main>
      <PackForm
        packs={packs}
        prices={prices}
        turnstileSiteKey={env.TURNSTILE_SITE_KEY || null}
        initialPack={initial}
      />
    </main>
  );
}
