import { describe, expect, it } from "vitest";
import { DEMOS } from "@/invitation/demos";
import { hasReplies, orderAmount, PACK_PRICES, startingAmount } from "@/lib/orders/pricing";

describe("prix des commandes", () => {
  it("garde les prix des packs pour un modèle standard", () => {
    expect(orderAmount("essentiel", 1000)).toBe(1000);
    expect(orderAmount("premium", 1000)).toBe(5000);
    expect(orderAmount("prestige", 1000)).toBe(10000);
  });

  it("ajoute le supplément d'un modèle plus cher à chaque pack", () => {
    expect(orderAmount("essentiel", 3500)).toBe(3500);
    expect(orderAmount("premium", 3500)).toBe(7500);
    expect(orderAmount("premium", 1300)).toBe(5300);
  });

  it("n'annonce jamais moins que le montant enregistré", () => {
    for (const { template } of DEMOS) {
      const from = startingAmount({ basePriceDa: template.basePriceDa, minPack: "essentiel" });
      expect(from).toBe(orderAmount("essentiel", template.basePriceDa));
      expect(from).toBeGreaterThanOrEqual(PACK_PRICES.essentiel);
    }
  });

  it("réserve les réponses des invités aux packs à partir de Premium", () => {
    expect(["essentiel", "premium", "prestige"].map((p) => hasReplies(p as never))).toEqual([
      false,
      true,
      true,
    ]);
  });
});
