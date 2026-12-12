import { expect, test } from "@playwright/test";

// Version légère sur téléphone : pas de WebGL (séquence d'images 2D à la place), pas d'animation permanente,
// rien qui ne se recouvre sur un petit écran. Ces réglages protègent la fluidité (8 i/s mesurés
// avant la correction) et la lisibilité.

for (const [w, h] of [
  [360, 640],
  [320, 568],
] as const) {
  test(`téléphone ${w}x${h} : version légère et sans chevauchement`, async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: w, height: h },
      isMobile: true,
      hasTouch: true,
    });
    const page = await ctx.newPage();
    await page.goto("/fr");
    // Un geste lance les chargements différés : la 3D ne doit PAS se lancer sur téléphone.
    for (let i = 0; i < 6; i++) {
      await page.mouse.wheel(0, 20);
      await page.waitForTimeout(250);
    }
    await page.waitForTimeout(2500);

    expect(
      await page.locator(".show3d-canvas canvas").count(),
      "aucun canvas WebGL sur téléphone",
    ).toBe(0);

    const info = await page.evaluate(() => {
      const hero = document.querySelector("section[data-hue='212']") as HTMLElement;
      const h1 = hero.querySelector("h1") as HTMLElement;
      const frames = hero.querySelector(".show3d-frames") as HTMLElement | null;
      const blob = document.querySelector(".aurora-l i") as HTMLElement | null;
      const r = h1.getBoundingClientRect();
      return {
        frames: Boolean(frames),
        h1Left: r.left,
        h1Right: r.right,
        blobAnim: blob ? getComputedStyle(blob).animationName : "none",
        shapes: getComputedStyle(document.querySelector(".shapes")!).display,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    expect(info.frames, "séquence d'images (2D) à la place de la 3D").toBe(true);
    expect(info.h1Left, "le titre reste dans l'écran").toBeGreaterThanOrEqual(0);
    expect(info.h1Right, "le titre reste dans l'écran").toBeLessThanOrEqual(w);
    expect(info.blobAnim, "fond immobile sur téléphone").toBe("none");
    expect(info.shapes, "pas d'étoiles 3D sur téléphone").toBe("none");
    expect(info.overflow).toBeLessThanOrEqual(1);
    await ctx.close();
  });
}
