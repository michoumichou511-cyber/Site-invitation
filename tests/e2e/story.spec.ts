import { expect, test } from "@playwright/test";
import { sansPorte } from "./helpers";

test.beforeEach(({ page }) => sansPorte(page));

// Scènes 3D de l'accueil pilotées par le défilement (anneau « #etapes » ; l'invitation qui se construit est dans builder.spec) :
// les étapes se succèdent, le sens de lecture suit la langue, aucune erreur, pas de débordement.

const SCENES = [
  { id: "#etapes", steps: 4, first: "Choisissez un modèle", last: "Partagez" },
] as const;

for (const locale of ["fr", "ar"] as const) {
  for (const s of SCENES) {
    test(`scène ${s.id} : étapes au défilement (${locale})`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.goto(`/${locale}`);
      const scene = page.locator(s.id);
      await expect(scene.locator(".show3d-chapter")).toHaveCount(s.steps);
      expect(await page.evaluate(() => document.documentElement.dir)).toBe(
        locale === "ar" ? "rtl" : "ltr",
      );
      // Défile jusqu'à la dernière étape (la hauteur de la page bouge pendant le chargement).
      await expect
        .poll(
          async () => {
            await page.evaluate((id) => {
              const e = document.querySelector(id) as HTMLElement;
              scrollTo(
                0,
                e.getBoundingClientRect().top + scrollY + (e.offsetHeight - innerHeight) * 0.97,
              );
            }, s.id);
            await page.waitForTimeout(400);
            return scene
              .locator(".show3d-chapter")
              .nth(s.steps - 1)
              .getAttribute("data-on");
          },
          { timeout: 20_000 },
        )
        .toBe("1");
      await expect(scene.locator(".letter3d-index li[data-active]")).toHaveText(
        String(s.steps).padStart(2, "0"),
      );
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);
      expect(errors).toEqual([]);
    });
  }
}

test("« moins de mouvement » : les étapes restent lisibles en liste, sans scène épinglée", async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 375, height: 812 },
  });
  const page = await ctx.newPage();
  await page.goto("/fr");
  for (const s of SCENES) {
    await expect(page.locator(s.id)).toContainText(s.first);
    await expect(page.locator(s.id)).toContainText(s.last);
    const pos = await page
      .locator(`${s.id} .show3d-stick`)
      .evaluate((e) => getComputedStyle(e).position);
    expect(pos, "pas de scène épinglée").not.toBe("sticky");
  }
  await ctx.close();
});
