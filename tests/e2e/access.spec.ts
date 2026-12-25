import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { expect, test } from "@playwright/test";
import { adminLogin, publishFlow, visitorOrder } from "./admin-helpers";
import { ADMINS } from "./global-setup";

// Droits entre clients et invités : fichiers d'une autre famille, invitation protégée par un code,
// lien de connexion par e-mail refusé aux admins et aux inconnus.
test.describe.configure({ mode: "serial", timeout: 240_000 });

function sql<T>(command: string): T[] {
  const out = execSync(`npx wrangler d1 execute louloua-db --local --json --command "${command}"`, {
    env: { ...process.env, CI: "1" },
  }).toString();
  return (JSON.parse(out.slice(out.indexOf("["))) as { results: T[] }[])[0].results;
}
const photoOf = (code: string) =>
  sql<{ k: string }>(
    `SELECT m.r2_key AS k FROM media m JOIN invitations i ON i.id = m.invitation_id JOIN orders o ON o.id = i.order_id WHERE o.tracking_code = '${code}' AND m.kind = 'photo'`,
  )[0].k;

test("un client n'efface que ses photos ; un code d'accès protège aussi le calendrier et les vœux", async ({
  page,
  browser,
  request,
}) => {
  const admin = await adminLogin(browser, "access");
  const first = `Meriem${Date.now() % 100000}`;
  const { code, loginLink } = await publishFlow(page, admin, { first, second: "Adel" });
  const other = await (await browser.newContext()).newPage();
  const victim = `/api/media/${photoOf(await visitorOrder(other))}`;
  const mine = `/api/media/${photoOf(code)}`;
  expect((await request.get(victim)).status()).toBe(200);

  // L'adresse envoyée au serveur est remplacée par celle de la photo d'une autre famille.
  await page.goto(loginLink);
  await page.getByRole("link", { name: new RegExp(first) }).click();
  let forged = 0;
  await page.route("**/compte/**", (route) => {
    const body = route.request().postData();
    if (!body?.includes(mine)) return route.fallback();
    forged++;
    return route.continue({ postData: body.replace(mine, victim) });
  });
  await page.getByRole("button", { name: "Retirer la photo" }).first().click();
  await expect.poll(() => forged).toBe(1);
  await expect(page.getByRole("button", { name: "Retirer la photo" })).toHaveCount(0);
  expect((await request.get(victim)).status(), "photo d'une autre famille").toBe(200);
  await page.unroute("**/compte/**");
  await page.reload();
  await page.getByRole("button", { name: "Retirer la photo" }).first().click();
  await expect.poll(async () => (await request.get(mine)).status()).toBe(404);

  // Invitation protégée : sans le code, ni page ni calendrier.
  const { slug } = sql<{ slug: string }>(
    `SELECT i.slug FROM invitations i JOIN orders o ON o.id = i.order_id WHERE o.tracking_code = '${code}'`,
  )[0];
  const ics = `/api/ics/${slug}?lang=fr`;
  expect((await request.get(ics)).status()).toBe(200);
  const hash = createHash("sha256").update(`${slug}:jasmin`).digest("hex");
  sql(`UPDATE invitations SET access_code_hash = '${hash}' WHERE slug = '${slug}'`);
  expect((await request.get(ics)).status()).toBe(404);
  expect((await request.get(`${ics}&g=abcdefghjk`)).status()).toBe(404);

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(`/i/${slug}`);
  await expect(visitor).toHaveURL(/\/acces$/);
  await visitor.locator("#code").fill("jasmin");
  await visitor.locator('button[type="submit"]').click();
  await expect(visitor).toHaveURL(new RegExp(`/i/${slug}$`));
  const calendar = await visitor.evaluate(async (u) => (await fetch(u)).text(), ics);
  expect(calendar).toContain("BEGIN:VCALENDAR");
});

test("lien de connexion par e-mail : jamais utilisable par un admin ou un inconnu", async ({
  request,
}) => {
  for (const email of [ADMINS.access.email, "inconnu@louloua.test"]) {
    const res = await request.post("/api/auth/sign-in/magic-link", {
      data: { email, callbackURL: "/fr/compte" },
    });
    // Même réponse pour tous : on ne révèle pas qui a un compte.
    expect(res.status(), email).toBe(200);
  }
  expect(sql(`SELECT id FROM user WHERE email = 'inconnu@louloua.test'`)).toHaveLength(0);
});
