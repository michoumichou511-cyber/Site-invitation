import { describe, expect, it } from "vitest";
import { lienGoogle, lireLieu, pointDuLien } from "@/lib/lieux";
import { draftEventSchema } from "@/lib/orders/draft";

describe("choix du lieu sur la carte", () => {
  it("lit les coordonnées des liens de carte", () => {
    const p = { lat: 36.722222, lng: 2.984222 };
    expect(pointDuLien(lienGoogle(p))).toEqual(p);
    expect(
      pointDuLien("https://www.google.com/maps/place/X/@36.7,3.1,17z/data=!3d36.75!4d3.05"),
    ).toEqual({ lat: 36.75, lng: 3.05 });
    expect(pointDuLien("https://waze.com/ul?ll=35.69%2C-0.63&navigate=yes")).toEqual({
      lat: 35.69,
      lng: -0.63,
    });
    expect(pointDuLien("36.75, 3.05")).toEqual({ lat: 36.75, lng: 3.05 });
    expect(pointDuLien("https://maps.app.goo.gl/abc")).toBeNull();
    expect(pointDuLien("Salle des fêtes 2027")).toBeNull();
  });

  it("produit un lien accepté par la commande", () => {
    const r = draftEventSchema.shape.mapsUrl.safeParse(lienGoogle({ lat: 36.7, lng: 3 }));
    expect(r.success).toBe(true);
  });

  it("compose le nom et l'adresse sans répétition", () => {
    const l = lireLieu({
      geometry: { coordinates: [3.04, 36.73] },
      properties: {
        name: "Salle Besma",
        city: "Alger",
        state: "Alger",
        street: "Rue des Oliviers",
      },
    });
    expect(l).toEqual({
      lat: 36.73,
      lng: 3.04,
      nom: "Salle Besma",
      adresse: "Rue des Oliviers, Alger",
    });
    expect(lireLieu({})).toBeNull();
  });
});
