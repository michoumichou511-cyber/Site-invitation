import { DEMOS } from "@/invitation/demos";

/**
 * Médias des démos enregistrés par `pnpm demo:videos` dans public/demos/<modèle>/.
 * Seuls les modèles qui ont une démo en ont ; les autres gardent leur aperçu SVG.
 */
const RECORDED = new Set<string>(DEMOS.map((d) => d.template.slug));

export type DemoMedia = {
  video: string;
  poster: string;
  card: string;
  /** 1080×2340 (échelle 3), seulement pour les démos du téléphone 3D de l'accueil. */
  cardHd: string;
  /** 720 points de large : anneau 3D de l'accueil (seulement les modèles de cet anneau). */
  cardM: string;
  /** Enveloppe fermée et invitation entière (hautes), pour l'écran du téléphone 3D. */
  posterHd: string;
  longHd: string;
  /** Miniatures 200 px (mur d'invitations) : 4× moins de pixels à décoder que l'image entière. */
  posterS: string;
  cardS: string;
};

export function demoMedia(slug: string, lang: "fr" | "ar"): DemoMedia | null {
  if (!RECORDED.has(slug)) return null;
  const s = lang === "ar" ? ".ar" : "";
  const dir = `/demos/${slug}`;
  return {
    video: `${dir}/phone${s}.mp4`,
    poster: `${dir}/poster${s}.webp`,
    card: `${dir}/card${s}.webp`,
    cardHd: `${dir}/card-hd${s}.webp`,
    cardM: `${dir}/card-m${s}.webp`,
    posterHd: `${dir}/poster-hd${s}.webp`,
    longHd: `${dir}/long-hd${s}.webp`,
    posterS: `${dir}/poster-s${s}.webp`,
    cardS: `${dir}/card-s${s}.webp`,
  };
}
