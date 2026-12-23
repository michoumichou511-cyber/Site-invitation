import { expect, test } from "@playwright/test";
import { sansPorte } from "./helpers";

// Téléphone : mêmes animations que sur ordinateur (demande du 13/12/2026), sans débordement.

for (const [w, h] of [
  [360, 640],
  [320, 568],
] as const) {
  test(`téléphone ${w}x${h} : animé et sans débordement`, async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: w, height: h },
      isMobile: true,
      hasTouch: true,
    });
    await sansPorte(ctx);
    const page = await ctx.newPage();
    await page.goto("/fr");
    // Le téléphone 3D est après la ville : il ne se charge qu'à son approche.
    await page.locator("section[data-hue='212'] h1").scrollIntoViewIfNeeded();
    await page.waitForTimeout(2500);
    // Même animation que sur ordinateur : la 3D en direct, ou la séquence si l'appareil ne suit pas.
    await expect(
      page.locator("section[data-hue='212'] :is(.show3d-canvas canvas, .show3d-frames)").first(),
    ).toBeAttached();

    const info = await page.evaluate(() => {
      const h1 = document.querySelector("section[data-hue='212'] h1") as HTMLElement;
      const r = h1.getBoundingClientRect();
      return {
        h1Left: r.left,
        h1Right: r.right,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    expect(info.h1Left, "le titre reste dans l'écran").toBeGreaterThanOrEqual(0);
    expect(info.h1Right, "le titre reste dans l'écran").toBeLessThanOrEqual(w);
    expect(info.overflow).toBeLessThanOrEqual(1);
    await ctx.close();
  });
}
