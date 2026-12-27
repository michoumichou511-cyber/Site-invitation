import "server-only";
import type { Metadata } from "next";
import ar from "../../../messages/ar.json";
import fr from "../../../messages/fr.json";
import { publicBaseUrl } from "@/lib/url";
import { familiesFromHosts } from "../engine/families";
import { format } from "../engine/i18n";
import { getThemeEntry } from "../themes";
import { loadInvitation } from "./load";

/** Au-delà, WhatsApp coupe le titre. */
const TITLE_MAX = 45;

/** « Mariage de Anis » devient « Mariage d'Anis ». */
const elide = (title: string, lang: string) =>
  lang === "fr" ? title.replace(/ de (?=[aeiouàâäéèêëîïôöûü])/i, " d'") : title;

/**
 * Titre et aperçu WhatsApp : « Mariage d'Amine & Sara », ou « دعوة من عائلة … » si l'invitation
 * s'ouvre en arabe. Jamais indexé.
 */
export async function invitationMetadata(slug: string, asked?: string): Promise<Metadata> {
  const inv = await loadInvitation(slug);
  const robots = { index: false, follow: false };
  if (!inv) return { robots };
  // Ce titre est servi avant tout contrôle d'accès. Si la page n'est pas ouverte à tous, il garde
  // sa forme d'origine (prénoms en français) : ni familles, ni prénoms en arabe.
  const open = inv.allowGenericLink && !inv.accessCodeHash && !inv.expired;
  const wanted = inv.languages.find((l) => l === asked) ?? inv.languages[0];
  const lang = open && wanted === "ar" ? "ar" : "fr";
  const texts = (lang === "ar" ? ar : fr).invitation;
  const names = [inv.config.names.first[lang], inv.config.names.second?.[lang]]
    .filter(Boolean)
    .join(lang === "ar" ? " و" : " & ");
  const titles = texts.ogTitle as Record<string, string>;
  const families = lang === "ar" ? familiesFromHosts(inv.config.hosts?.ar) : null;
  const invited = families && format(ar.invitation.ogFamilies, { families });
  const title =
    invited && invited.length <= TITLE_MAX
      ? invited
      : elide(format(titles[inv.eventType] ?? "{names}", { names }), lang);
  // Aperçu du lien sur WhatsApp : l'image du modèle (sans prénoms), sinon celle du site.
  const art = getThemeEntry(inv.theme)?.theme.art;
  const image = { url: art ? `/themes/${art}/og.jpg` : "/og.jpg", width: 1200, height: 630 };
  return {
    metadataBase: new URL(await publicBaseUrl()),
    title,
    description: texts.rsvpCta,
    robots,
    openGraph: {
      title,
      description: texts.rsvpCta,
      type: "website",
      images: [image],
    },
    twitter: { card: "summary_large_image", images: [image.url] },
  };
}
