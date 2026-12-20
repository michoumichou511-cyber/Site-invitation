import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Ornament } from "@/components/home/Ornament";
import { SITE, waLink } from "@/config/site";

const COLUMNS = [
  {
    title: "discover",
    links: [
      ["models", "/modeles"],
      ["occasions", "/occasions"],
      ["features", "/fonctionnalites"],
      ["pricing", "/tarifs"],
      ["reviews", "/avis"],
    ],
  },
  {
    title: "help",
    links: [
      ["how", "/comment-ca-marche"],
      ["faq", "/faq"],
      ["contact", "/contact"],
      ["track", "/suivi"],
      ["account", "/connexion"],
      ["about", "/a-propos"],
    ],
  },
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
  return (
    <footer className="foot-defer band-night relative mt-16 overflow-hidden text-wall">
      <div className="relative mx-auto grid max-w-site gap-8 px-4 py-10 md:grid-cols-[1fr_2fr] md:gap-14">
        <div className="space-y-4">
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
        <div className="foot-cols">
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={t(col.title)}>
              <p className="foot-title">{t(col.title)}</p>
              {col.links.map(([key, href]) => (
                <Link key={key} href={href} className="foot-link">
                  {n(key)}
                </Link>
              ))}
            </nav>
          ))}
          <nav aria-label={t("legal")}>
            <p className="foot-title">{t("legal")}</p>
            {LEGAL_LINKS.map(([key, page]) => (
              <Link key={key} href={`/legal/${page}`} className="foot-link">
                {t(key)}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <p className="border-t border-[var(--hairline-night)] px-4 py-4 text-center text-sm text-wall/65">
        {t("rights", { year })}
      </p>
    </footer>
  );
}
