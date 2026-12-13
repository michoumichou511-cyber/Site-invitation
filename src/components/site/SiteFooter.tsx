import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Ornament } from "@/components/home/Ornament";
import { SITE, waLink } from "@/config/site";

const SITE_LINKS = [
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
] as const;

const LEGAL_LINKS = [
  ["cgv", "cgv"],
  ["privacy", "confidentialite"],
  ["refund", "remboursement"],
] as const;

/** Pied de page compact : marque et WhatsApp d'un côté, liens en lignes serrées de l'autre. */
export function SiteFooter() {
  const t = useTranslations("footer");
  const n = useTranslations("nav");
  const c = useTranslations("common");
  const year = new Date().getFullYear();
  const link =
    "inline-flex min-h-11 items-center rounded-full px-3 text-sm text-wall/85 transition-colors hover:text-brass";
  return (
    <footer className="band-night relative mt-24 overflow-hidden text-wall max-md:pb-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute start-1/2 -top-24 size-[520px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(215_192_153/0.16),transparent)]"
      />
      <div className="relative mx-auto grid max-w-site items-center gap-8 px-4 py-10 md:grid-cols-[auto_1fr] md:gap-14">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <div className="flex items-center gap-3">
            <Ornament className="text-brass" />
            <p className="font-display text-3xl text-white">{c("brand")}</p>
          </div>
          <a
            href={waLink(SITE.whatsapp, c("whatsappMessage"))}
            className="btn btn-line-night px-5"
            target="_blank"
            rel="noopener"
          >
            {c("whatsappUs")}
          </a>
        </div>
        <nav aria-label={t("site")} className="flex flex-wrap md:justify-end">
          {SITE_LINKS.map(([key, href]) => (
            <Link key={key} href={href} className={link}>
              {n(key)}
            </Link>
          ))}
        </nav>
      </div>
      <div className="relative border-t border-[var(--hairline-night)]">
        <div className="mx-auto flex max-w-site flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3">
          <p className="text-sm text-wall/65">{t("rights", { year })}</p>
          <nav aria-label={t("legal")} className="flex flex-wrap">
            {LEGAL_LINKS.map(([key, page]) => (
              <Link key={key} href={`/legal/${page}`} className={`${link} text-wall/65`}>
                {t(key)}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
