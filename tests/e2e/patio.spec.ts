import { expect, test } from "@playwright/test";
import { sansPorte } from "./helpers";

test.beforeEach(({ page }) => sansPorte(page));

// « Quelle fête préparez-vous ? » : patio de l'accueil. Les cinq fêtes restent accessibles avec
// ou sans 3D, dans les deux langues, sans débordement ni erreur.

const FETES = ["mariage", "fiancailles", "henne", "naissance", "anniversaire"];

for (const locale of ["fr", "ar"] as const) {
  test(`patio : cinq portes, une salle, l'invitation (${locale})`, async ({ page }) => {
    const erreurs: string[] = [];
    page.on("pageerror", (e) => erreurs.push(String(e)));
    await page.goto(`/${locale}`);
    const patio = page.locator("#fetes");
    const portes = patio.locator(".patio-porte");
    await expect(portes).toHaveCount(5);
    for (const [i, f] of FETES.entries())
      await expect(portes.nth(i)).toHaveAttribute("href", `/${locale}/modeles/c/${f}`);
    const va = (k: number) =>
      patio.evaluate((e, k) => {
        const haut = e.getBoundingClientRect().top + scrollY - 65;
        scrollTo({ top: haut + (e.scrollHeight - innerHeight + 65) * k, behavior: "instant" });
      }, k);
    await va(0.4);
    // Carte graphique absente (serveur de tests) : la photo et les liens suffisent.
    if (await patio.evaluate((e) => e.classList.contains("patio-3d"))) {
      await expect
        .poll(
          async () => {
            await va(0.45);
            return patio.getAttribute("data-phase");
          },
          { timeout: 60_000 },
        )
        .toBe("choix");
      await portes.nth(2).click();
      const creer = patio.locator(".patio-actions a").first();
      await expect(creer).toBeVisible({ timeout: 60_000 });
      await expect(creer).toHaveAttribute("href", `/${locale}/commander?modele=fanous-henne`);
      await patio.locator(".patio-retour").click();
      await expect(patio).toHaveAttribute("data-phase", "choix", { timeout: 60_000 });
    } else await expect(portes.first()).toBeVisible();
    const deborde = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(deborde).toBeLessThanOrEqual(1);
    expect(erreurs).toEqual([]);
  });
}

test("patio : « moins de mouvement » garde la photo et les cinq liens", async ({ browser }) => {
  const ctx = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 375, height: 812 },
  });
  const page = await ctx.newPage();
  await page.goto("/fr");
  const patio = page.locator("#fetes");
  await patio.scrollIntoViewIfNeeded();
  await expect(patio.locator("canvas")).toHaveCount(0);
  for (let i = 0; i < 5; i++) await expect(patio.locator(".patio-porte").nth(i)).toBeVisible();
  await ctx.close();
});
