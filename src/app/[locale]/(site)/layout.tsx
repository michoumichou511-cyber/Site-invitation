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
import { StickyOrderBar } from "@/components/site/StickyOrderBar";
import { WhatsAppFloat } from "@/components/site/WhatsAppFloat";

/** Site public : en-tête, pied de page, WhatsApp flottant, défilement fluide. */
export default function SiteLayout({ children, params }: LayoutProps<"/[locale]">) {
  // Chaque layout fixe la langue avant toute traduction (sinon next-intl garde le défaut).
  setRequestLocale(use(params).locale);
  const packs = useTranslations("packs");
  const home = useTranslations("home");
  return (
    <>
      <Aurora />
      <Emblem className="emblem-bg" />
      <div className="scroll-progress" aria-hidden="true" />
      <SiteHeader />
      <div id="contenu">{children}</div>
      <SiteFooter />
      <WhatsAppFloat />
      <StickyOrderBar
        cta={home("barCta")}
        from={home("barFrom", { price: packs("essentiel.price") })}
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
