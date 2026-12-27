import { expect, test } from "@playwright/test";

// Contrôles de sécurité visibles de l'extérieur, sans compte : en-têtes, pages protégées,
// fichiers sensibles, traversée de dossiers, injection de script, robots.

test("en-têtes de sécurité sur les pages publiques", async ({ request }) => {
  for (const url of ["/fr", "/ar", "/fr/modeles"]) {
    const res = await request.get(url);
    expect(res.status(), url).toBe(200);
    const h = res.headers();
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-frame-options"]).toBe("SAMEORIGIN");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["permissions-policy"]).toContain("camera=(self)");
    expect(h["strict-transport-security"]).toContain("max-age=");
    expect(h["content-security-policy"]).toContain("frame-ancestors 'self'");
    expect(h["x-powered-by"]).toBeUndefined();
  }
});

test("admin et espace client exigent une connexion", async ({ request }) => {
  for (const url of ["/fr/admin", "/fr/admin/paiements", "/ar/admin", "/fr/compte"]) {
    const res = await request.get(url, { maxRedirects: 0 });
    expect(res.status(), url).toBe(307);
    expect(res.headers()["location"], url).toMatch(/connexion/);
  }
});

test("aucun fichier sensible n'est servi", async ({ request }) => {
  for (const url of ["/.env", "/.dev.vars", "/wrangler.jsonc", "/package.json", "/.git/config"]) {
    expect((await request.get(url)).status(), url).toBe(404);
  }
});

test("la route des médias refuse la traversée de dossiers", async ({ request }) => {
  for (const key of ["..%2f..%2fetc%2fpasswd", "x/..%5c..%5cwrangler.jsonc", "nonexistent.jpg"]) {
    expect((await request.get(`/api/media/${key}`)).status(), key).toBe(404);
  }
});

test("une charge utile de script n'est jamais renvoyée telle quelle", async ({ request }) => {
  const payload = encodeURIComponent('"><script>alert(1337)</script>');
  for (const url of [
    `/fr/modeles?evenement=${payload}&q=${payload}`,
    `/fr/suivi?code=${payload}`,
    `/fr/connexion?next=${payload}`,
  ]) {
    const html = await (await request.get(url)).text();
    expect(html, url).not.toContain("<script>alert(1337)");
  }
});

test("invitations privées en noindex, robots.txt cache l'admin", async ({ request }) => {
  const inv = await request.get("/i/demo-karakou");
  expect(inv.headers()["x-robots-tag"]).toContain("noindex");
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /fr/admin");
  expect(robots).toContain("Disallow: /api/");
});

test("l'API d'erreurs refuse les entrées invalides", async ({ request }) => {
  const bad = await request.post("/api/errors", {
    headers: { "content-type": "application/json" },
    data: "{bad",
  });
  expect(bad.status()).toBe(400);
  const big = await request.post("/api/errors", { data: { message: "a".repeat(5000) } });
  expect(big.status()).toBe(400);
});
