import { expect, test } from "@playwright/test";

// « Regarde-la naître » (InviteBuilder) : l'invitation se décompose, s'assemble, s'ouvre et part
// sur WhatsApp au fil du défilement. Scène activée avec du mouvement, liste simple sinon.

for (const locale of ["fr", "ar"] as const) {
  test(`regarde-la naître : six étapes, sans débordement (${locale})`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`/${locale}/comment-ca-marche`);
    const sec = page.locator("#creation");
    await expect
      .poll(
        async () => {
          await page.mouse.wheel(0, 20);
          return sec.getAttribute("data-live");
        },
        { timeout: 25_000 },
      )
      .toBe("1");
    await expect(sec.locator("[data-ch]")).toHaveCount(6);
    await expect(sec.locator("[data-l]")).toHaveCount(7);
    expect(await page.evaluate(() => document.documentElement.dir)).toBe(
      locale === "ar" ? "rtl" : "ltr",
    );
    await page.waitForTimeout(1500);
    // Défile jusqu'à la dernière étape : son texte et le dernier chiffre deviennent actifs.
    const y = await page.evaluate(() => {
      const t = document.querySelector("#creation [data-track]") as HTMLElement;
      return t.getBoundingClientRect().top + scrollY - 65 + (t.offsetHeight - innerHeight) * 0.97;
    });
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await expect(sec.locator("[data-ch]").nth(5)).toBeVisible({ timeout: 10_000 });
    await expect(sec.locator("[data-idx][data-active]")).toHaveText("06");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });
}

test("« moins de mouvement » : la liste des six étapes reste, pas de scène", async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 375, height: 812 },
  });
  const page = await ctx.newPage();
  await page.goto("/fr/comment-ca-marche");
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, 20);
    await page.waitForTimeout(400);
  }
  await expect(page.locator("#creation")).not.toHaveAttribute("data-live", "1");
  await expect(page.locator("#creation")).toContainText("Elle est faite de couches");
  await expect(page.locator("#creation")).toContainText("Elle part sur WhatsApp");
  await ctx.close();
});
