import { expect, test } from "@playwright/test";

// Histoire au défilement de l'accueil (ScrollStory) : active avec du mouvement, liste simple
// sinon, quatre chapitres, aucune erreur dans la console, pas de débordement horizontal.

for (const locale of ["fr", "ar"] as const) {
  test(`histoire au défilement : chapitres et sens de lecture (${locale})`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`/${locale}`);
    // Le script se lance au premier geste, puis la scène remplace la liste.
    const story = page.locator(".story");
    // Un geste fait avant la fin du chargement est perdu : on défile par petits coups
    // jusqu'à ce que la scène s'active, comme le ferait un visiteur.
    await expect
      .poll(
        async () => {
          await page.mouse.wheel(0, 20);
          return story.getAttribute("data-live");
        },
        { timeout: 25_000 },
      )
      .toBe("1");
    await expect(story.locator("[data-ch]")).toHaveCount(4);
    await expect(story.locator("[data-idx]")).toHaveCount(4);

    const dir = await page.evaluate(() => document.documentElement.dir);
    expect(dir).toBe(locale === "ar" ? "rtl" : "ltr");

    // Laisse le défilement fluide (Lenis) finir son mouvement avant de sauter plus loin.
    await page.waitForTimeout(2000);
    // Défile jusqu'au dernier chapitre : le texte du chapitre 4 devient visible.
    const y = await page.evaluate(() => {
      const s = document.querySelector(".story") as HTMLElement;
      return (
        s.getBoundingClientRect().top + scrollY - 65 + (s.offsetHeight - innerHeight + 65) * 0.97
      );
    });
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await expect(story.locator("[data-ch]").nth(3)).toBeVisible({ timeout: 10_000 });
    await expect(story.locator("[data-idx][data-active]")).toHaveText("04");

    // Aucun débordement horizontal, aucune erreur JavaScript.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });
}

test("« moins de mouvement » : la liste simple reste, pas de scène épinglée", async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 375, height: 812 },
  });
  const page = await ctx.newPage();
  await page.goto("/fr");
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, 20);
    await page.waitForTimeout(500);
  }
  await expect(page.locator(".story")).not.toHaveAttribute("data-live", "1");
  // Les quatre étapes restent lisibles dans la page.
  await expect(page.locator("#comment")).toContainText("Choisissez un modèle");
  await expect(page.locator("#comment")).toContainText("Partagez");
  await ctx.close();
});
