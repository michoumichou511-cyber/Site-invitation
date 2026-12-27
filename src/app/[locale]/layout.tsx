import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { ErrorReporter, WebAnalytics } from "@/components/site/Monitoring";
import { publicBaseUrl } from "@/lib/url";
import { analyticsToken } from "@/lib/analytics";
import { localeDir, routing } from "@/i18n/routing";
import { marcellus, pinyonScriptLazy, reemKufi, tajawal } from "../fonts";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const dynamicParams = false;

// Textes client communs ; chaque section ajoute les siens (ClientMessages).
const CLIENT_NAMESPACES = ["common"];

export const viewport: Viewport = {
  themeColor: "#EDEAE4",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const base = await publicBaseUrl();
  return {
    metadataBase: new URL(base),
    title: { default: t("title"), template: `%s · ${t("brand")}` },
    description: t("description"),
    // Adresse officielle de chaque page (sans les paramètres) ; les deux langues sont dans sitemap.xml.
    alternates: { canonical: "./" },
    // Aperçu quand le lien est envoyé sur WhatsApp : image légère (70 Ko) dans public/.
    openGraph: {
      type: "website",
      siteName: t("brand"),
      title: t("title"),
      description: t("description"),
      locale: locale === "ar" ? "ar_DZ" : "fr_DZ",
      images: [{ url: "/og.jpg", width: 1200, height: 630, alt: t("brand") }],
    },
    twitter: { card: "summary_large_image", images: ["/og.jpg"] },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  // Seuls les textes utilisés par des composants client partent dans le navigateur.
  const messages = await getMessages({ locale });
  const clientMessages = Object.fromEntries(
    CLIENT_NAMESPACES.filter((ns) => ns in messages).map((ns) => [ns, messages[ns]]),
  );

  return (
    <html
      lang={locale}
      dir={localeDir(locale)}
      className={`${marcellus.variable} ${tajawal.variable} ${reemKufi.variable} ${pinyonScriptLazy.variable}`}
    >
      <body className="min-h-dvh antialiased">
        <NextIntlClientProvider locale={locale} messages={clientMessages}>
          {children}
          <ErrorReporter />
          <WebAnalytics token={await analyticsToken()} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
