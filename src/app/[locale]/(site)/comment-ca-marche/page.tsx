import type { CSSProperties } from "react";
import type { Metadata, Viewport } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FaqList } from "@/components/home/Sections";
import { BuildStory } from "@/components/site/BuildStory";
import { PageHero } from "@/components/site/PageHero";
import { Link } from "@/i18n/navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/comment-ca-marche">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "how" });
  return { title: t("title"), description: t("lead") };
}

const rank = (n: number) => ({ "--i": n % 3 }) as CSSProperties;

/** Petites scènes en CSS : chaque étape montre ce qui se passe, sans image à télécharger. */
function Scene({ n }: { n: number }) {
  if (n === 1)
    return (
      <div className="how-scene how-pick" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    );
  if (n === 2)
    return (
      <div className="how-scene how-form" aria-hidden="true">
        <span />
        <span />
        <span className="short" />
        <b />
      </div>
    );
  if (n === 3)
    return (
      <div className="how-scene how-receipt" aria-hidden="true">
        <i />
        <i />
        <i className="short" />
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
          <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    );
  if (n === 4)
    return (
      <div className="how-scene how-link" aria-hidden="true">
        <span>louloua.dz/i/…</span>
        <div className="qr">
          {Array.from({ length: 25 }, (_, k) => (
            <i key={k} className={(k * 7 + k * k) % 3 === 0 ? "on" : ""} />
          ))}
        </div>
      </div>
    );
  if (n === 5)
    return (
      <div className="how-scene how-wa" aria-hidden="true">
        <span>✓✓</span>
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.6-.1 1.2z" />
        </svg>
      </div>
    );
  return (
    <div className="how-scene how-track" aria-hidden="true">
      <i style={{ "--w": "78%" } as CSSProperties} />
      <i style={{ "--w": "52%" } as CSSProperties} />
      <i style={{ "--w": "30%" } as CSSProperties} />
    </div>
  );
}

export default async function HowPage({ params }: PageProps<"/[locale]/comment-ca-marche">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("how");
  const c = await getTranslations("common");
  const steps = [1, 2, 3, 4, 5, 6];
  return (
    <main className="aurora-page" data-hue="190">
      <PageHero
        eyebrow={t("eyebrow")}
        title={t("title")}
        lead={t("lead")}
        image="/pages/marche.webp"
      >
        <Link href="/commander" className="btn btn-primary sheen px-7">
          {c("customize").replace(/ ce modèle$/, "")}
        </Link>
      </PageHero>

      <section className="mx-auto max-w-site px-4 py-16 md:py-24">
        <ol className="how-list">
          {steps.map((n, i) => (
            <li key={n} style={rank(i)} className="how-step reveal">
              <span className="how-num" aria-hidden="true">
                {String(n).padStart(2, "0")}
              </span>
              <div className="how-body">
                <h2 className="how-h">{t(`s${n}`)}</h2>
                <p className="how-p">{t(`s${n}p`)}</p>
              </div>
              <Scene n={n} />
            </li>
          ))}
        </ol>
      </section>

      <BuildStory />

      <section className="mx-auto max-w-3xl px-4 pb-16">
        <h2 className="h-section">{t("faqTitle")}</h2>
        <FaqList limit={4} />
        <div className="mt-10 flex justify-center">
          <Link href="/tarifs" className="btn btn-ghost px-7">
            {t("seePricing")}
          </Link>
        </div>
      </section>
    </main>
  );
}

/** Couleur de la barre du navigateur : nuit, comme le fond animé de cette page. */
export const viewport: Viewport = { themeColor: "#060a1a" };
