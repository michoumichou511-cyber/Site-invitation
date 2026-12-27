import { expect, test } from "@playwright/test";
import { adminLogin, publishFlow } from "./admin-helpers";

test.describe.configure({ mode: "serial", timeout: 180_000 });

test("pack Prestige : l'invité reçoit un QR et la famille marque son arrivée une seule fois", async ({
  page,
  browser,
}) => {
  const admin = await adminLogin(browser, "entry");
  const first = `Lina${Date.now() % 100000}`;
  const { loginLink } = await publishFlow(page, admin, { first, second: "Samy" }, "Prestige");
  await page.goto(loginLink);
  await page.getByRole("link", { name: new RegExp(first) }).click();
  await page.getByRole("link", { name: "Invités" }).click();
  await page
    .locator('input[type=file][accept*=".csv"]')
    .setInputFiles("tests/fixtures/invites-100.csv");
  await page.getByRole("button", { name: "Importer les lignes valides" }).click();
  await expect(page.getByTestId("guest")).toHaveCount(100);
  const href = (await page
    .getByTestId("guest")
    .filter({ hasText: "Invité 001" })
    .getByRole("link", { name: "Envoyer sur WhatsApp" })
    .getAttribute("href"))!;
  const link = new URL(decodeURIComponent(href).match(/https?:\/\/\S+\/[a-z2-9]{10}/)![0]).pathname;

  // L'invité confirme : son billet porte le QR d'entrée.
  const guestPage = await (
    await browser.newContext({ viewport: { width: 375, height: 812 } })
  ).newPage();
  await guestPage.goto(link);
  await guestPage.getByRole("button", { name: "Ouvrir l'invitation" }).click();
  const rsvp = guestPage.locator("#rsvp");
  await rsvp.scrollIntoViewIfNeeded();
  await rsvp.getByRole("button", { name: "Je serai là" }).click();
  await rsvp.getByRole("button", { name: "Envoyer ma réponse" }).click();
  await expect(rsvp.getByRole("img", { name: "QR d'entrée" })).toBeVisible();
  if (process.env.CAPTURES)
    await guestPage
      .locator(".inv-ticket")
      .screenshot({ path: `${process.env.CAPTURES}/billet.png` });

  // Lecture du QR à la porte (lecteur du navigateur remplacé par le lien de l'invité).
  await page.addInitScript((text) => {
    Object.assign(window, {
      BarcodeDetector: class {
        detect = async () => [{ rawValue: text }];
      },
    });
    navigator.mediaDevices.getUserMedia = async () =>
      document.createElement("canvas").captureStream();
    HTMLMediaElement.prototype.play = async () => {};
  }, `https://exemple.dz${link}`);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByRole("link", { name: "Entrée", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Entrée de la fête" })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Scanner un QR" }).click();
  await expect(page.getByTestId("entry-notice")).toContainText("Bienvenue Invité 001");
  await expect(page.getByTestId("entry-inside")).not.toHaveText("0");
  if (process.env.CAPTURES)
    await page.screenshot({ path: `${process.env.CAPTURES}/entree-fr.png`, fullPage: false });

  // Deuxième lecture : signalée, le compte ne bouge pas.
  const inside = await page.getByTestId("entry-inside").textContent();
  await page.reload();
  await page.getByRole("button", { name: "Scanner un QR" }).click();
  await expect(page.getByTestId("entry-notice")).toContainText("a déjà servi");
  await expect(page.getByTestId("entry-inside")).toHaveText(inside!);
  await page.getByRole("button", { name: "Arrêter la caméra" }).click();

  // Annuler, puis marquer à la main.
  await page.getByLabel("Chercher un invité").fill("Invité 001");
  const row = page.getByTestId("entry-guest");
  await expect(row).toHaveCount(1);
  await row.getByRole("button", { name: "Annuler" }).click();
  await expect(page.getByTestId("entry-inside")).toHaveText("0");
  await row.getByRole("button", { name: "Arrivé" }).click();
  await expect(page.getByTestId("entry-inside")).not.toHaveText("0");

  // Même page en arabe : traduite, sans débordement.
  await page.goto(page.url().replace("/fr/", "/ar/"));
  await expect(page.getByRole("heading", { name: "مدخل الحفل" })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(0);
  if (process.env.CAPTURES)
    await page.screenshot({ path: `${process.env.CAPTURES}/entree-ar.png` });

  // Un visiteur sans compte n'y a pas accès.
  const visiteur = await (await browser.newContext()).newPage();
  await visiteur.goto(new URL(page.url()).pathname);
  await expect(visiteur).toHaveURL(/\/ar\/connexion$/);
});
