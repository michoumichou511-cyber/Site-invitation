import { getTranslations } from "next-intl/server";
import { NameCard } from "@/components/home/NameCard";
import { SITE, waLink } from "@/config/site";

/** « Essayez avec vos prénoms » : la carte se remplit en direct (page Mariage). */
export async function TryNames() {
  const t = await getTranslations("home");
  return (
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
  );
}
