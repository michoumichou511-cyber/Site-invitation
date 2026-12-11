import { expect, test } from "@playwright/test";

// Version légère sur téléphone : pas de WebGL, pas d'animation permanente, héro non épinglé,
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

    expect(await page.locator("canvas").count(), "aucun canvas WebGL sur téléphone").toBe(0);

    const info = await page.evaluate(() => {
      const hero = document.querySelector("section[data-hue='212']") as HTMLElement;
      const inner = hero.firstElementChild as HTMLElement;
      const h1 = hero.querySelector("h1") as HTMLElement;
      const phone = hero.querySelector("[role='img']") as HTMLElement;
      const blob = document.querySelector(".aurora-l i") as HTMLElement;
      return {
        sticky: getComputedStyle(inner).position,
        heroHeight: hero.getBoundingClientRect().height,
        h1Bottom: h1.getBoundingClientRect().bottom,
        phoneTop: phone.getBoundingClientRect().top,
        blobAnim: getComputedStyle(blob).animationName,
        shapes: getComputedStyle(document.querySelector(".shapes")!).display,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    expect(info.sticky, "héro non épinglé").not.toBe("sticky");
    expect(info.heroHeight, "héro de hauteur normale (pas 300vh)").toBeLessThan(h * 2.5);
    expect(info.h1Bottom, "le titre ne passe pas sur le téléphone").toBeLessThanOrEqual(
      info.phoneTop + 1,
    );
    expect(info.blobAnim, "fond immobile sur téléphone").toBe("none");
    expect(info.shapes, "pas d'étoiles 3D sur téléphone").toBe("none");
    expect(info.overflow).toBeLessThanOrEqual(1);
    await ctx.close();
  });
}
