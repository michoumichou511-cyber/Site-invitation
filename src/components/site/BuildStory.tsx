import { getTranslations } from "next-intl/server";
import { InviteBuilder } from "@/components/home/InviteBuilder";
import { BuildSteps } from "@/components/home/Sections";

/** « Regarde-la naître » : l'invitation s'assemble au défilement (page Comment ça marche). */
export async function BuildStory() {
  const t = await getTranslations("home");
  return (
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
  );
}
