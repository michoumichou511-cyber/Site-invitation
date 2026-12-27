import { expect, test, type Page } from "@playwright/test";
import { sansPorte } from "./helpers";

test.beforeEach(({ page }) => sansPorte(page));

// « La maison des fêtes » : une cour, six portes, une chambre par fête. Tout reste accessible avec
// ou sans 3D, dans les deux langues, sans débordement ni erreur.

const FETES = ["mariage", "fiancailles", "henne", "naissance", "anniversaire", "reussite"];

const maison = (page: Page) => page.locator("#fetes.maison");

/** Descend dans la maison : 0 = entrée, 1 = fin. */
const va = (page: Page, k: number) =>
  maison(page).evaluate((e, k) => {
    const vue = e.querySelector(".maison-vue")!;
    const haut = e.getBoundingClientRect().top + scrollY - 65;
    scrollTo({ top: haut + (e.clientHeight - vue.clientHeight) * k, behavior: "instant" });
  }, k);

/** Attend la cour en 3D ; faux si la carte graphique manque (serveur de tests). */
async function cour(page: Page) {
  await va(page, 0.6);
  if (!(await maison(page).evaluate((e) => e.classList.contains("maison-3d")))) return false;
  await expect
    .poll(
      async () => {
        await va(page, 0.6);
        return maison(page).evaluate((e) =>
          // plus de toile : la 3D a renoncé (machine trop chargée), la photo reste
          e.querySelector(".maison-toile") ? e.getAttribute("data-phase") : "sans 3D",
        );
      },
      { timeout: 60_000 },
    )
    .toMatch(/^(cour|sans 3D)$/);
  return (await maison(page).getAttribute("data-phase")) === "cour";
}

const pasDeDebord = async (page: Page) =>
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(1);

for (const locale of ["fr", "ar"] as const) {
  test(`maison : six portes, une chambre, une autre, retour (${locale})`, async ({ page }) => {
    test.setTimeout(180_000);
    const erreurs: string[] = [];
    page.on("pageerror", (e) => erreurs.push(String(e)));
    await page.goto(`/${locale}`);
    const m = maison(page);
    const portes = m.locator(".maison-porte");
    await expect(portes).toHaveCount(6);
    for (const [i, f] of FETES.entries())
      await expect(portes.nth(i)).toHaveAttribute("href", `/${locale}/modeles/c/${f}`);

    if (await cour(page)) {
      await portes.first().click();
      const creer = m.locator(".maison-carte .btn-gold");
      const voir = m.locator(".maison-carte .btn-ghost");
      // l'écrit suit l'appui, sans attendre la caméra
      await expect(creer).toBeVisible();
      await expect(creer).toHaveAttribute("href", new RegExp(`^/${locale}/commander\\?modele=`));
      await expect(voir).toHaveAttribute("href", `/${locale}/modeles/c/mariage`);
      await expect(m).toHaveAttribute("data-phase", "chambre", { timeout: 60_000 });

      // d'une chambre à l'autre, sans repasser par les étiquettes de la cour
      await m.locator(".maison-autres a").nth(2).click();
      await expect(voir).toHaveAttribute("href", `/${locale}/modeles/c/henne`);
      await expect(m.locator('.maison-autres a[aria-current="true"]')).toHaveCount(1);
      await expect(m).toHaveAttribute("data-phase", "chambre", { timeout: 60_000 });

      await m.locator(".maison-retour").click();
      await expect(m).toHaveAttribute("data-phase", "cour", { timeout: 60_000 });
      await expect(portes.nth(5)).toBeVisible();
    } else {
      await expect(portes.first()).toBeVisible();
      const renonce = await m.evaluate((e) => e.classList.contains("maison-3d"));
      await expect(m.locator(".maison-chambres .btn-gold")).toHaveCount(renonce ? 0 : 6);
    }
    await pasDeDebord(page);
    expect(erreurs).toEqual([]);
  });
}

test("maison : au clavier, le repère entre dans la chambre et revient à la porte", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto("/fr");
  test.skip(!(await cour(page)), "carte graphique absente");
  const porte = maison(page).locator(".maison-porte").first();
  await porte.focus();
  await page.keyboard.press("Enter");
  await expect(maison(page).locator(".maison-retour")).toBeFocused();
  await expect(maison(page)).toHaveAttribute("data-phase", "chambre", { timeout: 60_000 });
  await page.keyboard.press("Escape");
  await expect(maison(page)).toHaveAttribute("data-phase", "cour", { timeout: 60_000 });
  await expect(porte).toBeFocused();
});

test("maison : retour demandé pendant l'entrée, aucun appui perdu", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/fr");
  test.skip(!(await cour(page)), "carte graphique absente");
  await maison(page).locator(".maison-porte").first().click();
  await expect(maison(page)).toHaveAttribute("data-phase", "entre");
  await maison(page).locator(".maison-retour").click();
  await expect(maison(page)).toHaveAttribute("data-phase", "cour", { timeout: 60_000 });
});

test("maison : la 3D renonce en route, la photo de la cour et les portes restent en place", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto("/fr");
  test.skip(!(await cour(page)), "carte graphique absente");
  const m = maison(page);
  const mesure = () =>
    m.evaluate((e) => [
      e.clientHeight,
      e.querySelector(".maison-vue")!.getBoundingClientRect().top,
    ]);
  const avant = await mesure();
  await m
    .locator(".maison-toile")
    .evaluate((e) => e.dispatchEvent(new Event("webglcontextlost", { cancelable: true })));
  await expect(m).toHaveAttribute("data-phase", "image");
  expect(await mesure()).toEqual(avant);
  await expect(m.locator(".maison-photo")).toBeInViewport();
  // les noms reviennent à leur place sur la photo, un par un, entiers à l'écran
  for (let i = 0; i < 6; i++)
    await expect(m.locator(".maison-porte").nth(i)).toBeInViewport({ ratio: 1 });
  // sans 3D, une porte est un vrai lien
  await expect(m.locator(".maison-porte").first()).toHaveAttribute("href", "/fr/modeles/c/mariage");
});

for (const cas of ["sans WebGL", "moins de mouvement"] as const)
  test(`maison : ${cas}, les photos et tous les liens`, async ({ browser }) => {
    const ctx = await browser.newContext({
      reducedMotion: cas === "moins de mouvement" ? "reduce" : "no-preference",
      viewport: { width: 375, height: 812 },
    });
    const page = await ctx.newPage();
    await sansPorte(page);
    if (cas === "sans WebGL")
      await page.addInitScript(() => {
        const vrai = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (
          this: HTMLCanvasElement,
          ...a: unknown[]
        ) {
          return /webgl/.test(String(a[0])) ? null : vrai.apply(this, a as never);
        } as never;
      });
    await page.goto("/fr");
    const m = maison(page);
    await m.scrollIntoViewIfNeeded();
    await expect(m.locator("canvas")).toHaveCount(0);
    for (const [i, f] of FETES.entries()) {
      await expect(m.locator(".maison-porte").nth(i)).toBeVisible();
      const carte = m.locator(".maison-chambres > li").nth(i);
      await expect(carte.locator(".btn-gold")).toHaveAttribute("href", /^\/fr\/commander\?modele=/);
      await expect(carte.locator(".btn-ghost")).toHaveAttribute("href", `/fr/modeles/c/${f}`);
    }
    await pasDeDebord(page);
    await ctx.close();
  });
