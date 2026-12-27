import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { nameSize } from "@/invitation/layouts/nameSize";
import { THEMES } from "@/invitation/themes";
import { CARTES } from "@/invitation/themes/cartes";

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

describe("décors « carte »", () => {
  for (const [name, art] of Object.entries(CARTES)) {
    it(`${name} : images présentes, textes lisibles (4,5:1), bande étirable valide`, () => {
      const c = art.colors;
      for (const text of [c.accent, c.soft, c.bright, art.error])
        expect(contrast(text, c.ground), text).toBeGreaterThanOrEqual(4.5);
      expect(contrast(c.bright, c.groundDeep)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(c.onAction, c.action)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(c.ink, c.paper)).toBeGreaterThanOrEqual(4.5);
      for (const { src, band, zone } of [art.cover, art.page]) {
        expect(existsSync(`public${src}`)).toBe(true);
        expect(band[0]).toBeLessThan(band[1]);
        expect(zone.top + zone.bottom).toBeLessThan(1);
      }
    });
  }

  it("un thème en mise en page « carte » déclare son décor", () => {
    for (const { theme } of Object.values(THEMES))
      if (theme.layout === "carte") expect(theme.carte).toBeDefined();
  });
});

describe("taille des prénoms", () => {
  it("rétrécit pour les prénoms longs, sans devenir illisible", () => {
    const short = nameSize(["Rayan", "Meriem"], 70);
    const long = nameSize(["Abderrahmane", "Meriem"], 70);
    expect(long).toBeLessThan(short);
    expect(nameSize(["A".repeat(40)], 70)).toBeGreaterThanOrEqual(7);
  });
});
