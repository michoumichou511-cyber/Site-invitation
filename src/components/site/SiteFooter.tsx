import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Ornament } from "@/components/home/Ornament";
import { SITE, waLink } from "@/config/site";

export function SiteFooter() {
  const t = useTranslations("footer");
  const n = useTranslations("nav");
  const c = useTranslations("common");
  const year = new Date().getFullYear();
  return (
    <footer className="band-night mt-24 text-wall max-md:pb-20">
      <div className="mx-auto grid max-w-site gap-12 px-4 py-16 md:grid-cols-3">
        <div className="space-y-3">
          <Ornament className="text-brass" />
          <p className="font-display text-4xl text-white">{c("brand")}</p>
          <p className="text-wall/80">{t("tagline")}</p>
          <a
            href={waLink(SITE.whatsapp, c("whatsappMessage"))}
            className="btn btn-line-night px-5"
            target="_blank"
            rel="noopener"
          >
            {c("whatsappUs")}
          </a>
        </div>
        <nav aria-label={t("site")} className="flex flex-col">
          <p className="eyebrow mb-2 self-start">{t("site")}</p>
          {(
            [
              ["models", "/modeles"],
              ["occasions", "/occasions"],
              ["how", "/comment-ca-marche"],
              ["features", "/fonctionnalites"],
              ["pricing", "/tarifs"],
              ["reviews", "/avis"],
              ["faq", "/faq"],
              ["about", "/a-propos"],
              ["contact", "/contact"],
              ["track", "/suivi"],
              ["account", "/connexion"],
            ] as const
          ).map(([key, href]) => (
            <Link
              key={key}
              href={href}
              className="flex min-h-12 items-center text-wall/90 transition-colors hover:text-brass"
            >
              {n(key)}
            </Link>
          ))}
        </nav>
        <nav aria-label={t("legal")} className="flex flex-col">
          <p className="eyebrow mb-2 self-start">{t("legal")}</p>
          {(
            [
              ["cgv", "cgv"],
              ["privacy", "confidentialite"],
              ["refund", "remboursement"],
            ] as const
          ).map(([key, page]) => (
            <Link
              key={key}
              href={`/legal/${page}`}
              className="flex min-h-12 items-center text-wall/90 transition-colors hover:text-brass"
            >
              {t(key)}
            </Link>
          ))}
        </nav>
      </div>
      <p className="border-t border-[var(--hairline-night)] px-4 py-6 text-center text-sm text-wall/70">
        {t("rights", { year })}
      </p>
    </footer>
  );
}
