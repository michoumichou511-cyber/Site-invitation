import type { PACKS } from "@/db/schema";

export type Pack = (typeof PACKS)[number];

/** Prix des packs en DA (Essentiel fixé par la propriétaire le 24/12/2026). */
export const PACK_PRICES: Record<Pack, number> = {
  essentiel: 1000,
  premium: 5000,
  prestige: 10000,
};

/** Délai de livraison promis, en heures, à partir de la validation du paiement. */
export const PACK_DELAY_HOURS: Record<Pack, number> = {
  essentiel: 24,
  premium: 24,
  prestige: 5 * 24,
};

const RANK: Record<Pack, number> = { essentiel: 0, premium: 1, prestige: 2 };

/** Un modèle peut exiger un pack minimum (ex. ouverture 3D = Prestige). */
export const packAllowed = (pack: Pack, minPack: Pack) => RANK[pack] >= RANK[minPack];

/** Réponses des invités, liens à leur prénom et livre d'or : à partir de Premium (propriétaire, 27/12/2026). */
export const hasReplies = (pack: Pack) => packAllowed(pack, "premium");

export function orderAmount(pack: Pack, templateBase: number) {
  // Le prix d'un modèle « à partir de » correspond au pack Essentiel ; les autres packs
  // ajoutent leur différence.
  return Math.max(PACK_PRICES[pack], templateBase + (PACK_PRICES[pack] - PACK_PRICES.essentiel));
}

/** Prix « à partir de » d'un modèle : ce qui sera vraiment enregistré avec son pack le moins cher. */
export const startingAmount = (t: { basePriceDa: number; minPack: Pack }) =>
  orderAmount(t.minPack, t.basePriceDa);
