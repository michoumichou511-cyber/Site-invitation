import { useTranslations } from "next-intl";
import { Emblem } from "@/components/site/Emblem";
import { Link } from "@/i18n/navigation";

/** Page introuvable, aux couleurs du site et dans la langue du visiteur. */
export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <main className="aurora-page mx-auto flex min-h-[70svh] max-w-site flex-col items-center justify-center gap-5 px-4 py-20 text-center">
      <Emblem className="w-40" />
      <h1 className="h-section">{t("title")}</h1>
      <p className="max-w-[40ch] text-ink-soft">{t("text")}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn btn-gold px-7">
          {t("home")}
        </Link>
        <Link href="/modeles" className="btn btn-ghost px-6">
          {t("models")}
        </Link>
      </div>
    </main>
  );
}
