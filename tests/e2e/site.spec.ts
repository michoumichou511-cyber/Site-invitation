import { expect, test } from "@playwright/test";
import { sansPorte } from "./helpers";

test.beforeEach(({ page }) => sansPorte(page));

const PAGES = [
  "",
  "/modeles",
  "/modeles/c/mariage",
  "/modeles/karakou",
  "/occasions",
  "/comment-ca-marche",
  "/fonctionnalites",
  "/a-propos",
  "/tarifs",
  "/avis",
  "/faq",
  "/contact",
  "/legal/cgv",
  "/legal/confidentialite",
  "/legal/remboursement",
];

for (const locale of ["fr", "ar"] as const) {
  test(`toutes les pages publiques existent en ${locale}`, async ({ page }) => {
    test.setTimeout(240_000); // 17 pages compilées à la volée par le serveur de développement
    for (const path of PAGES) {
      const res = await page.goto(`/${locale}${path}`);
      expect(res?.status(), path).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
      await expect(page.locator("h1").first()).toBeVisible();
      // Le titre est bien dans la langue de l'URL.
      const h1 = (await page.locator("h1").first().textContent()) ?? "";
      expect(/[\u0600-\u06FF]/.test(h1), `${path} : ${h1}`).toBe(locale === "ar");
      // Aucun défilement horizontal à 375 px.
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
}

test("accueil → catalogue → fiche modèle → démo", async ({ page }) => {
  await page.goto("/fr");
  await page.getByRole("link", { name: "Voir les modèles" }).first().click();
  await expect(page).toHaveURL(/\/fr\/modeles$/);
  await page.locator('main a[href="/fr/modeles/karakou"]').first().click();
  await expect(page).toHaveURL(/\/fr\/modeles\/karakou$/);
  await expect(page.getByRole("link", { name: "Personnaliser ce modèle" }).first()).toHaveAttribute(
    "href",
    "/fr/commander?modele=karakou",
  );
  const demo = page.frameLocator("iframe");
  await expect(demo.getByRole("button", { name: "Ouvrir l'invitation" })).toBeVisible();
});

test("la démo plein écran redirige vers l'invitation démo", async ({ page }) => {
  await page.goto("/demo/karakou");
  await expect(page).toHaveURL(/\/i\/demo-karakou$/);
});

test("version sans animation (reduced-motion) : tout le contenu reste lisible", async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 375, height: 812 },
  });
  const page = await ctx.newPage();
  await page.goto("/fr");
  await expect(page.getByRole("heading", { name: "Quatre étapes, livré en 24 h" })).toBeVisible();
  await ctx.close();
});

test("aperçu avec vos prénoms : affichés sur la démo, jamais interprétés comme du HTML", async ({
  page,
  request,
}) => {
  const ok = await request.get("/i/demo-marbre-or?lang=fr&n1=Karim&n2=Lina");
  const html = await ok.text();
  expect(html).toContain("Karim");
  expect(html).toContain("Lina");
  const bad = await request.get(
    "/i/demo-marbre-or?lang=fr&n1=" + encodeURIComponent("<img src=x onerror=alert(1)>"),
  );
  expect(await bad.text()).not.toContain("<img src=x");
  // Pas de prénoms sur une vraie invitation : le paramètre est ignoré hors démos.
  await page.goto("/fr/modeles/marbre-or");
  await page.getByPlaceholder("Premier prénom").fill("Karim");
  await expect(page.locator("iframe")).toHaveAttribute("src", /n1=Karim/, { timeout: 5000 });
  await expect(page.getByRole("link", { name: "Commander sur WhatsApp" })).toHaveAttribute(
    "href",
    /wa\.me\/.*Karim/,
  );
});
