import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { Aurora } from "@/components/site/Aurora";
import { Emblem } from "@/components/site/Emblem";
import { Suspense } from "react";
import { Motion } from "@/components/site/Motion";
import { ScrollCalm } from "@/components/site/ScrollCalm";
import { Tilt } from "@/components/site/Tilt";
import { AuroraHue } from "@/components/site/AuroraHue";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SmoothScroll } from "@/components/site/SmoothScroll";
import { BottomNav } from "@/components/site/BottomNav";
import { WhatsAppFloat } from "@/components/site/WhatsAppFloat";
import { SITE, waLink } from "@/config/site";

/** Site public : en-tête, pied de page, WhatsApp flottant, défilement fluide. */
export default function SiteLayout({ children, params }: LayoutProps<"/[locale]">) {
  // Chaque layout fixe la langue avant toute traduction (sinon next-intl garde le défaut).
  setRequestLocale(use(params).locale);
  const nav = useTranslations("nav");
  const c = useTranslations("common");
  return (
    <>
      <Aurora />
      <Emblem className="emblem-bg" />
      <div className="scroll-progress" aria-hidden="true" />
      <SiteHeader />
      {/* Même habillage sur toutes les pages : vitrine, commande, suivi, compte, pages légales. */}
      <div id="contenu" className="aurora-page">
        {children}
      </div>
      <SiteFooter />
      <WhatsAppFloat />
      <BottomNav
        waHref={waLink(SITE.whatsapp, c("whatsappMessage"))}
        labels={{
          home: nav("home"),
          models: nav("models"),
          create: nav("create"),
          pricing: nav("pricing"),
          whatsapp: "WhatsApp",
          menu: c("menu"),
        }}
      />
      <AuroraHue />
      <Tilt />
      <ScrollCalm />
      <Suspense fallback={null}>
        <Motion />
      </Suspense>
      <SmoothScroll />
    </>
  );
}
