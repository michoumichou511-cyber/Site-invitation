import { expect, test } from "@playwright/test";

// Porte de l'accueil : « 3, 2, 1, bienvenue », une fois par visite, toujours possible à passer.

for (const [locale, mot, bouton] of [
  ["fr", "Bienvenue", "Entrer maintenant"],
  ["ar", "مرحبا بكم", "الدخول الآن"],
] as const) {
  test(`accueil : la porte s'ouvre et ne revient pas (${locale})`, async ({ page }) => {
    const erreurs: string[] = [];
    page.on("pageerror", (e) => erreurs.push(String(e)));
    await page.goto(`/${locale}`);
    const porte = page.locator(".bv");
    await expect(porte.locator(".bv-chiffre")).toBeVisible();
    await page.getByRole("button", { name: bouton }).click();
    await expect(porte.locator(".bv-mot")).toHaveText(mot);
    await expect(porte).toHaveCount(0, { timeout: 15_000 });
    await page.reload();
    await expect(porte).toBeHidden();
    expect(erreurs).toEqual([]);
  });
}

test("accueil : pas de porte avec « moins de mouvement »", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/fr");
  await expect(page.locator(".bv")).toBeHidden();
  await ctx.close();
});
