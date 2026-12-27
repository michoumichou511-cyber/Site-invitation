import { expect, test } from "@playwright/test";

const THEMES = [
  "karakou",
  "zellige-tlemcen",
  "casbah",
  "bijoux-kabyles",
  "ciel",
  "baie-alger",
  "lettre-arums",
  "tulipes-beurre",
  "sauge-orchidee",
  "ciel-hortensia",
  "rose-pivoines",
  "noir-ivoire",
  "livre-emeraude",
  "univers-fete",
  "nuit-lanternes",
  "berceau-nuages",
  "henne-safran",
  "marbre-or",
  "jardin-andalou",
  "pop-diplome",
  "bordeaux-soie",
  "emeraude-arche",
  "lin-champetre",
  "nuit-celeste",
  "rose-poudree",
  "noir-gala",
  "menthe-eucalyptus",
  "safran-marigold",
  "ecrin-velours",
  "parchemin-sable",
  "fanous-henne",
  "jardin-verre",
  "costume-brode",
];
const OPEN = /Ouvrir l'invitation|افتح الدعوة/;

for (const slug of THEMES) {
  for (const lang of ["fr", "ar"] as const) {
    test(`modèle ${slug} (${lang}) : s'ouvre, date future, RSVP`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.goto(`/i/demo-${slug}?lang=${lang}`);
      await expect(page.locator(".inv")).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
      await page.getByRole("button", { name: OPEN }).click();
      // L'écran d'ouverture disparaît vraiment (il ne doit plus couvrir l'invitation).
      await expect(page.locator(".env-intro")).toBeHidden({ timeout: 9000 });
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByRole("timer")).toBeVisible();
      await expect(page.locator("#rsvp form")).toBeAttached();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });
  }
}

test("anniversaire Ciel : on souffle la bougie", async ({ page }) => {
  await page.goto("/i/demo-ciel");
  await page.getByRole("button", { name: OPEN }).click();
  const candle = page.getByRole("button", { name: "Touchez la flamme pour souffler la bougie" });
  // Au centre de l'écran : la barre « Je confirme » est collée en bas.
  await candle.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await candle.click();
  await expect(page.getByText("Vœu envoyé ! Joyeux anniversaire !")).toBeVisible();
});

// Mise en page « carte » : le texte reste dans le centre vide de l'image, sans déborder.
for (const width of [320, 375, 430]) {
  for (const lang of ["fr", "ar"] as const) {
    test(`carte Bordeaux soie (${lang}, ${width} px) : texte dans le centre vide`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 812 });
      await page.goto(`/i/demo-bordeaux-soie?lang=${lang}`);
      await page.getByRole("button", { name: OPEN }).click();
      await expect(page.locator(".env-intro")).toBeHidden({ timeout: 9000 });
      await expect(page.locator(".carte-cover .inv-names")).toBeVisible();
      const outside = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>(".carte-in")].flatMap((sheet) => {
          const box = sheet.getBoundingClientRect();
          const side = parseFloat(getComputedStyle(sheet).paddingInlineStart);
          return [...sheet.querySelectorAll("h1 .n, h2, p, strong, a, button, input")]
            .filter((el) => {
              const r = el.getBoundingClientRect();
              return (
                r.width > 0 && (r.left < box.left + side - 2 || r.right > box.right - side + 2)
              );
            })
            .map((el) => el.textContent);
        }),
      );
      expect(outside).toEqual([]);
    });
  }
}
