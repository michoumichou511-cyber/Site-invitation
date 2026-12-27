import { expect, it } from "vitest";
import ar from "../../messages/ar.json";
import fr from "../../messages/fr.json";
import { DEMOS } from "@/invitation/demos";
import { STYLE_FAMILIES, styleFamily } from "@/lib/styleFamilies";

it("chaque modèle a une famille de style traduite, et chaque famille sert", () => {
  const used = new Set(DEMOS.map((d) => styleFamily(d.template.style)));
  expect([...used].sort()).toEqual([...STYLE_FAMILIES].sort());
  for (const f of used) {
    expect(fr.catalog.styles[f]).toBeTruthy();
    expect(ar.catalog.styles[f]).toBeTruthy();
  }
});
it("un ancien lien ?style=casbah mène encore à sa famille", () => {
  expect(styleFamily("casbah")).toBe("traditionnel");
  expect(styleFamily("floral")).toBe("floral");
});
