import { expect, test } from "@playwright/test";

const SALLE = {
  features: [
    {
      geometry: { coordinates: [2.97296, 36.744396] },
      properties: { name: "Salle El Bahia", street: "Rue des Oliviers", city: "Alger" },
    },
  ],
};
const RUE = {
  features: [
    {
      geometry: { coordinates: [2.98, 36.75] },
      properties: { street: "Chemin des Roses", city: "Chéraga", state: "Alger" },
    },
  ],
};

for (const [locale, t] of Object.entries({
  fr: { type: "Mariage", suivant: "Suivant", lieu: "Salle ou lieu" },
  ar: { type: "عرس", suivant: "التالي", lieu: "" },
})) {
  test(`le lieu se choisit sur la carte et remplit l'invitation (${locale})`, async ({ page }) => {
    // Ni recherche ni tuiles réelles : le test ne dépend pas d'internet.
    await page.route("https://photon.komoot.io/**", (r) =>
      r.fulfill({ json: r.request().url().includes("/reverse") ? RUE : SALLE }),
    );
    await page.route("https://tile.openstreetmap.org/**", (r) => r.abort());
    await page.goto(`/${locale}/commander?modele=karakou`);
    await page.getByText(t.type, { exact: true }).click();
    await page.getByRole("button", { name: t.suivant }).click();
    const noms = page.locator("fieldset input:visible");
    for (let i = 0; i < (await noms.count()); i++) await noms.nth(i).fill(i < 2 ? "Yacine" : "نور");
    await page.getByRole("button", { name: t.suivant }).click();

    const ouvrir = page.getByRole("button", { name: /carte|الخريطة/ });
    await ouvrir.click();
    const fenetre = page.getByRole("dialog");
    await fenetre.getByRole("searchbox").fill("salle bahia");
    await fenetre.getByRole("button", { name: /Salle El Bahia/ }).click();
    await fenetre.getByRole("button", { name: /Valider ce lieu|تأكيد هذا المكان/ }).click();
    await expect(fenetre).toBeHidden();
    const lien = page.locator("input[type=url]");
    await expect(lien).toHaveValue(/query=36\.744396,2\.972960$/);
    if (t.lieu) await expect(page.getByLabel(t.lieu)).toHaveValue("Salle El Bahia");

    // Une maison : on touche la carte et on écrit soi-même le nom.
    await ouvrir.click();
    await fenetre.locator(".leaflet-container").click({ position: { x: 200, y: 90 } });
    await expect(fenetre.getByText("Chemin des Roses, Chéraga, Alger")).toBeVisible();
    await fenetre.locator("input:not([type=search])").fill("Chez les Haddad");
    await fenetre.getByRole("button", { name: /Valider ce lieu|تأكيد هذا المكان/ }).click();
    await expect(lien).not.toHaveValue(/query=36\.744396,2\.972960$/);
    if (t.lieu) await expect(page.getByLabel(t.lieu)).toHaveValue("Chez les Haddad");
  });
}

test("un lieu choisi avant l'arrivée de la carte n'est pas perdu", async ({ page }) => {
  await page.route("https://photon.komoot.io/**", (r) => r.fulfill({ json: SALLE }));
  await page.route("https://tile.openstreetmap.org/**", (r) => r.abort());
  await page.goto("/fr/commander?modele=karakou");
  await page.getByText("Mariage", { exact: true }).click();
  await page.getByRole("button", { name: "Suivant" }).click();
  const noms = page.locator("fieldset input:visible");
  for (let i = 0; i < (await noms.count()); i++) await noms.nth(i).fill(i < 2 ? "Yacine" : "نور");
  await page.getByRole("button", { name: "Suivant" }).click();
  // Connexion lente : le code de la carte reste bloqué pendant le choix.
  let liberer = () => {};
  const attente = new Promise<void>((ok) => (liberer = ok));
  await page.route("**/_next/static/chunks/**", async (r) => {
    await attente;
    await r.continue();
  });
  await page.getByRole("button", { name: "Chercher sur la carte" }).click();
  const fenetre = page.getByRole("dialog");
  await fenetre.getByRole("searchbox").fill("salle bahia");
  await fenetre.getByRole("button", { name: /Salle El Bahia/ }).click();
  await expect(fenetre.locator(".leaflet-container")).toHaveCount(0);
  await expect(fenetre.getByRole("button", { name: "Valider ce lieu" })).toBeEnabled();
  liberer();
  await expect(fenetre.locator(".leaflet-marker-icon")).toBeVisible();
  await fenetre.getByRole("button", { name: "Valider ce lieu" }).click();
  await expect(page.locator("input[type=url]")).toHaveValue(/query=36\.744396,2\.972960$/);
});
