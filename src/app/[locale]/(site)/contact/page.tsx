import type { Metadata, Viewport } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { use } from "react";
import { PageHero } from "@/components/site/PageHero";
import { SITE, SITE_READY, waLink } from "@/config/site";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return { title: t("title"), description: t("lead") };
}

export default function ContactPage({ params }: PageProps<"/[locale]/contact">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return <ContactContent />;
}

async function ContactContent() {
  const t = await getTranslations("contact");
  const c = await getTranslations("common");
  const all = [
    ["whatsapp", t("whatsapp"), waLink(SITE.whatsapp, c("whatsappMessage")), `+${SITE.whatsapp}`],
    ["email", t("email"), `mailto:${SITE.email}`, SITE.email],
    ["instagram", t("instagram"), SITE.instagram, "Instagram"],
    ["tiktok", t("tiktok"), SITE.tiktok, "TikTok"],
  ] as const;
  const links = all.filter(([key]) => SITE_READY[key]);
  return (
    <main className="aurora-page" data-hue="190">
      <PageHero title={t("title")} lead={t("lead")} image="/pages/contact.webp" />
      <div className="mx-auto max-w-site px-4 pb-20">
        <ul className="mt-4 grid gap-4 md:grid-cols-2">
          {links.map(([, label, href, value]) => (
            <li key={label}>
              <a
                href={href}
                target={href.startsWith("http") ? "_blank" : undefined}
                rel="noopener"
                className="reveal flex min-h-16 flex-col justify-center rounded-card border border-wall bg-surface p-5"
              >
                <span className="text-sm text-ink-soft">{label}</span>
                <bdi className="text-link font-bold">{value}</bdi>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-ink-soft">{t(links.length ? "hours" : "soon")}</p>
      </div>
    </main>
  );
}

/** Couleur de la barre du navigateur : nuit, comme le fond animé de cette page. */
export const viewport: Viewport = { themeColor: "#060a1a" };
