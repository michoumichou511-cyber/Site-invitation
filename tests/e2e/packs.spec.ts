import { expect, test } from "@playwright/test";
import { adminLogin, publishFlow } from "./admin-helpers";

// Pack Essentiel (1 000 DA) : l'invitation est complète, mais sans réponses ni livre d'or.
test.describe.configure({ timeout: 240_000 });

test("pack Essentiel : ni réponse, ni livre d'or, ni onglet invités", async ({ page, browser }) => {
  const admin = await adminLogin(browser, "packs");
  const first = `Nour${Date.now() % 100000}`;
  const { loginLink } = await publishFlow(page, admin, { first, second: "Sami" }, "Essentiel");

  await page.goto(loginLink);
  await page.getByRole("link", { name: new RegExp(first) }).click();
  await expect(page.getByRole("link", { name: "Modifier" })).toBeVisible();
  const space = new URL(page.url()).pathname;
  await expect(page.locator(`a[href="${space}/invites"], a[href="${space}/reponses"]`)).toHaveCount(
    0,
  );
  const live = (await page.locator('a[href^="/i/"]').first().getAttribute("href"))!;
  await expect(page.getByLabel(/Réponses ouvertes/)).toHaveCount(0);
  for (const tab of ["invites", "reponses"])
    expect((await page.goto(`${space}/${tab}`))!.status(), tab).toBe(404);

  for (const lang of ["fr", "ar"]) {
    await page.goto(`${live}?lang=${lang}`);
    await expect(page.locator("h1").first()).toBeAttached();
    await expect(page.locator("#rsvp, [href='#rsvp'], #h-wishes")).toHaveCount(0);
  }
});
