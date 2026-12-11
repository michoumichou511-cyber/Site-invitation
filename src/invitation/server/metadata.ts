import "server-only";
import type { Metadata } from "next";
import fr from "../../../messages/fr.json";
import { publicBaseUrl } from "@/lib/url";
import { format } from "../engine/i18n";
import { getThemeEntry } from "../themes";
import { loadInvitation } from "./load";

/** Titre et aperçu WhatsApp (« Mariage de Amine & Sara »). Jamais indexé. */
export async function invitationMetadata(slug: string): Promise<Metadata> {
  const inv = await loadInvitation(slug);
  const robots = { index: false, follow: false };
  if (!inv) return { robots };
  const names = [inv.config.names.first.fr, inv.config.names.second?.fr]
    .filter(Boolean)
    .join(" & ");
  const titles = fr.invitation.ogTitle as Record<string, string>;
  const title = format(titles[inv.eventType] ?? "{names}", { names });
  // Aperçu du lien sur WhatsApp : l'image du modèle (sans prénoms), sinon celle du site.
  const art = getThemeEntry(inv.theme)?.theme.art;
  const image = { url: art ? `/themes/${art}/og.jpg` : "/og.jpg", width: 1200, height: 630 };
  return {
    metadataBase: new URL(await publicBaseUrl()),
    title,
    description: fr.invitation.rsvpCta,
    robots,
    openGraph: {
      title,
      description: fr.invitation.rsvpCta,
      type: "website",
      images: [image],
    },
    twitter: { card: "summary_large_image", images: [image.url] },
  };
}
