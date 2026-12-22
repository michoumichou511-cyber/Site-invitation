// node etapes.mjs <sortie> <fr|ar> <prenoms|lieu|construit|resultat> [site du formulaire] : 99 images par écran, téléphone de face (360×732 : la bande d’état de 48 px est ajoutée au rendu)
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "fs";
const [, , O, l, quoi, LOCAL = "http://localhost:3000"] = process.argv;
const D = `${O}/${l}-${quoi}`;
mkdirSync(D, { recursive: true });
const H = "site-invitation.michoumichou511.workers.dev";
const br = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", `--host-resolver-rules=MAP ${H} 104.21.45.123`],
});
const c = await br.newContext({ viewport: { width: 360, height: 732 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "no-preference" });
const p = await c.newPage();
const photo = async (i) => writeFileSync(`${D}/${String(i).padStart(3, "0")}.jpg`, await p.screenshot({ type: "jpeg", quality: 92 }));
const ease = (x) => ((x = Math.min(1, Math.max(0, x))), x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const FR = l === "fr", N = 99;
const NOMS = [["Nadir", "نذير"], ["Selma", "سلمى"]];

/** Doigt : un rond clair qui arrive, appuie, repart. */
const doigt = (x, y, k) =>
  p.evaluate(([x, y, k]) => {
    const hote = document.querySelector("dialog[open]") ?? document.body;
    let d = document.getElementById("doigt");
    if (!d) { d = document.createElement("div"); d.id = "doigt"; d.setAttribute("aria-hidden", "true"); }
    if (d.parentElement !== hote) hote.append(d);
    const a = Math.max(0, 1 - Math.abs(k) / 7), s = 1.5 - 0.6 * a;
    d.style.cssText = `position:fixed;z-index:99999;pointer-events:none;left:${x - 26}px;top:${y - 26}px;width:52px;height:52px;border-radius:50%;background:rgba(255,255,255,.42);border:2px solid rgba(255,255,255,.85);box-shadow:0 4px 18px rgba(0,0,0,.35);opacity:${a};transform:scale(${s})`;
  }, [x, y, k]);
const centre = async (loc) => { const b = await loc.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };

if (quoi === "prenoms" || quoi === "lieu") {
  await p.route("https://photon.komoot.io/**", (r) =>
    r.fulfill({ json: { features: [{ geometry: { coordinates: [3.0405, 36.7455] }, properties: { name: "Villa des Oliviers", district: "Hydra", city: "Alger", osm_key: "amenity", osm_value: "events_venue" } }] } }));
  await p.goto(`${LOCAL}/${l}/commander?modele=ecrin-velours`, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  const suivant = p.getByRole("button", { name: FR ? "Suivant" : "التالي" });
  await p.getByText(FR ? "Mariage" : "عرس", { exact: true }).click();
  await suivant.click();
  const champ = (k, langue) => p.locator("fieldset").nth(k).locator("input").nth(langue);
  if (quoi === "prenoms") {
    const a = FR ? 0 : 1; // champ écrit à l'image ; l'autre langue est déjà remplie
    for (const k of [0, 1]) await champ(k, 1 - a).fill(NOMS[k][1 - a]);
    await p.evaluate(() => { document.activeElement?.blur(); scrollTo(0, 0); });
    const haut = (k) => champ(k, a).evaluate((e) => e.getBoundingClientRect().top + scrollY - 330);
    const y1 = Math.max(0, await haut(0)), y2 = Math.max(0, await haut(1));
    const DEB = [16, 54];
    for (let i = 0; i < N; i++) {
      await p.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), y1 * ease(i / 12) + (y2 - y1) * ease((i - 38) / 14));
      for (const k of [0, 1]) {
        const j = i - DEB[k];
        if (Math.abs(j + 2) < 8) await doigt(...(await centre(champ(k, a))), j + 2);
        if (j === -2) await champ(k, a).focus();
        if (j >= 0 && j % 4 === 0 && j / 4 < NOMS[k][a].length) await champ(k, a).fill(NOMS[k][a].slice(0, j / 4 + 1));
      }
      if (i > 82) await doigt(...(await centre(suivant)), i - 91);
      await photo(i);
    }
  } else {
    for (const k of [0, 1]) for (const g of [0, 1]) await champ(k, g).fill(NOMS[k][g]);
    await suivant.click();
    await p.locator('input[type="date"]').first().fill("2027-04-24");
    await p.evaluate(() => document.activeElement?.blur());
    const ouvrir = p.getByRole("button", { name: /carte|الخريطة/ });
    await p.waitForTimeout(500);
    await ouvrir.evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - 380, behavior: "instant" }));
    const f = p.getByRole("dialog"), q = f.getByRole("searchbox"), MOT = "villa des oliviers", res = f.locator("li button").first(), ok = f.getByRole("button", { name: /Valider ce lieu|تأكيد هذا المكان/ });
    for (let i = 0; i < N; i++) {
      if (i < 13) await doigt(...(await centre(ouvrir)), i - 8);
      if (i === 10) { await ouvrir.click(); await p.waitForTimeout(3000); }
      const j = i - 18;
      if (j >= 0 && j < MOT.length) await q.fill(MOT.slice(0, j + 1));
      if (j === MOT.length) await res.waitFor();
      if (i >= 38 && i < 49) await doigt(...(await centre(res)), i - 47);
      if (i === 49) { await res.click(); await p.waitForTimeout(3500); }
      if (i > 49 && i < 75) await doigt(0, 0, 99);
      if (i >= 75 && i < 84) await doigt(...(await centre(ok)), i - 82);
      if (i === 84) { await ok.click(); await p.waitForTimeout(500); await doigt(0, 0, 99); }
      await photo(i);
    }
  }
} else {
  await p.addInitScript(() => addEventListener("message", (e) => { if (e.data?.type === "louloua:ready") window.lReady = true; }));
  await p.clock.install();
  await p.goto(`https://${H}/i/demo-ecrin-velours?play=1&lang=${l}`, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForFunction(() => window.lReady === true, null, { timeout: 20000 });
  await p.waitForTimeout(1500);
  const dire = (m) => p.evaluate((m) => window.postMessage(m, location.origin), m);
  // Date hors Ramadan pour le film (la démo suit la date du jour) : samedi 24 avril 2027.
  const date = () =>
    p.evaluate((l) => {
      const d = new Date("2027-04-24T18:00:00Z"), z = { timeZone: "Africa/Algiers" };
      const d1 = document.querySelector(".inv-date .d1"), d2 = document.querySelector(".inv-date .d2");
      if (d1) d1.firstChild.textContent = new Intl.DateTimeFormat(l === "ar" ? "ar-DZ" : "fr-FR", { ...z, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
      if (d2) d2.textContent = (l === "ar" ? "" : "Hégire : ") + new Intl.DateTimeFormat(l === "ar" ? "ar-DZ-u-ca-islamic-umalqura-nu-latn" : "fr-FR-u-ca-islamic-umalqura", { ...z, day: "numeric", month: "long", year: "numeric" }).format(d);
    }, l);
  const cible = (marge) => p.evaluate((m) => document.querySelector(".inv-names").getBoundingClientRect().top + scrollY - m, marge);
  if (quoi === "construit") {
    await dire({ type: "louloua:open" });
    await p.waitForTimeout(7000);
    await date();
    await p.addStyleTag({ content: "canvas{display:none!important}" }); // confettis de l'ouverture
    const fin = await cible(330);
    await p.evaluate(async (y) => { for (let k = 0; k <= 8; k++) { scrollTo(0, (y * k) / 8); await new Promise((r) => requestAnimationFrame(r)); } }, fin);
    await p.waitForTimeout(1500);
    await p.evaluate(() => {
      scrollTo(0, 0);
      const vus = [...document.querySelectorAll(".inv-hosts,.inv-dear,.inv-names .n,.inv-names .amp,.inv-rule,.inv-date .d1,.inv-date .d2,.inv-date .d3")];
      const hosts = document.querySelector(".inv-hosts").getBoundingClientRect();
      const scene = [...document.querySelectorAll("main *")].filter((e) => { const r = e.getBoundingClientRect(); return r.height > 250 && r.height < 620 && r.width > 280 && r.bottom <= hosts.top + 4; })[0];
      window.blocs = [scene, ...vus].filter(Boolean).map((e, k) => {
        const r = e.getBoundingClientRect(), g = document.createElement("div");
        g.style.cssText = `position:absolute;z-index:40;pointer-events:none;left:${r.left - 6}px;top:${r.top + scrollY - 5}px;width:${r.width + 12}px;height:${r.height + 10}px;border:1.5px dashed #f2cf84;border-radius:10px;opacity:0;box-shadow:0 0 22px rgba(242,207,132,.35)`;
        document.body.append(g);
        return { e, g, k, n: e.classList.contains("n") };
      });
    });
    for (let i = 0; i < N; i++) {
      await p.evaluate(([i, y]) => {
        scrollTo({ top: y, behavior: "instant" });
        const s = (x) => { x = Math.min(1, Math.max(0, x)); return 1 - (1 - x) ** 3; };
        for (const { e, g, k, n } of window.blocs) {
          const d = k ? 20 + (k - 1) * 6.4 : 4, a = s((i - d + 9) / 8), b = s((i - d) / 14);
          const pose = (o) => { for (const [c, v] of Object.entries(o)) e.style.setProperty(c, v, "important"); };
          pose({ transition: "none", animation: "none", opacity: String(b) });
          if (n) pose({ display: "inline-block", "clip-path": `inset(-40% ${document.documentElement.dir === "rtl" ? -20 : 120 * (1 - b) - 20}% -40% ${document.documentElement.dir === "rtl" ? 120 * (1 - b) - 20 : -20}%)` });
          else pose({ transform: b < 1 ? `translateY(${(1 - b) * (k ? 34 : -70)}px) scale(${1 + (1 - b) * (k ? 0.12 : 0.18)})` : "none" });
          g.style.opacity = String(a * (1 - s((i - d - 8) / 9)));
          g.style.transform = `scale(${0.7 + 0.3 * a})`;
        }
      }, [i, fin * ease((i - 22) / 40)]);
      await photo(i);
    }
  } else {
    await p.clock.pauseAt(await p.evaluate(() => Date.now() + 1500));
    let y = 0;
    for (let i = 0; i < N; i++) {
      if (i < 16) await doigt(180, 658, i - 7);
      if (i === 8) await dire({ type: "louloua:open" });
      if (i === 60) await date();
      if (i === 66) y = await cible(330);
      if (i >= 66) await p.evaluate((v) => scrollTo({ top: v, behavior: "instant" }), y * ease((i - 66) / 30));
      await p.clock.runFor(52);
      await p.evaluate((d) => { for (const a of document.getAnimations()) { if (a.playState === "running" && !a.__v) { a.__v = 1; a.pause(); } if (!a.__v || a.playState === "finished") continue; const f = a.effect?.getComputedTiming().endTime ?? Infinity, n = (Number(a.currentTime) || 0) + d; if (n >= f) a.finish(); else a.currentTime = n; } }, 52);
      await photo(i);
    }
  }
}
console.log(l, quoi, "ok");
await br.close();
