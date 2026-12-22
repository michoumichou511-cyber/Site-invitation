// node ecran.mjs <sortie> <langue> <ouverture|lieu|reponse> : écran réel filmé image par image (horloge pilotée)
import { chromium } from "@playwright/test"; import { mkdirSync, writeFileSync } from "fs";
const [,, O, l, quoi] = process.argv; const P = { ouverture: ["demo-ecrin-velours", 80], lieu: ["demo-fanous-henne", 52], reponse: ["demo-jardin-verre", 52] }[quoi]; const D = `${O}/${l}-${quoi}`; mkdirSync(D, { recursive: true });
const H = "site-invitation.michoumichou511.workers.dev";
const br = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", `--host-resolver-rules=MAP ${H} 104.21.45.123`] });
const c = await br.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "no-preference" }); const p = await c.newPage();
await p.addInitScript(() => addEventListener("message", (e) => { if (e.data?.type === "louloua:ready") window.lReady = true; }));
await p.clock.install(); await p.goto(`https://${H}/i/${P[0]}?play=1&lang=${l}`, { waitUntil: "load" }); await p.evaluate(() => document.fonts.ready); await p.waitForFunction(() => window.lReady === true, null, { timeout: 20000 }); await p.waitForTimeout(1500);
const dire = (m) => p.evaluate((m) => window.postMessage(m, location.origin), m);
if (quoi !== "ouverture") { await dire({ type: "louloua:open" }); await p.waitForTimeout(5000); }
const y = (s) => p.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((e) => e.getClientRects().length); return e ? e.getBoundingClientRect().top + scrollY : null; }, s);
let cible = 0;
if (quoi === "lieu") { const b = await y('a[href*="maps"]'); cible = b - 430; for (let k = 0; k <= 10; k++) { await p.evaluate((v) => scrollTo(0, v), (cible * k) / 10); await p.waitForTimeout(250); } await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(600); }
if (quoi === "reponse") { const b = await y("#rsvp"); for (let k = 0; k <= 10; k++) { await p.evaluate((v) => scrollTo(0, v), (b * k) / 10); await p.waitForTimeout(200); } await p.evaluate((v) => scrollTo(0, v), b - 40); await p.waitForTimeout(1500); }
await p.clock.pauseAt(await p.evaluate(() => Date.now() + 1500));
const dt = quoi === "ouverture" ? 56 : quoi === "reponse" ? 50 : 34; const t0 = Date.now(); const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const css = (d) => p.evaluate((d) => { for (const a of document.getAnimations()) { if (a.playState === "running") { if (!a.__v) { a.__v = 1; a.pause(); } } if (!a.__v || a.playState === "finished") continue; const fin = a.effect?.getComputedTiming().endTime ?? Infinity, n = (Number(a.currentTime) || 0) + d; if (n >= fin) a.finish(); else a.currentTime = n; } }, d);
for (let i = 0; i < P[1]; i++) {
  if (quoi === "ouverture" && i === 6) await dire({ type: "louloua:open" }); if (quoi === "reponse" && i === 14) await dire({ type: "louloua:rsvp", seats: 3 });
  if (quoi === "lieu") await p.evaluate((v) => scrollTo({ top: v, behavior: "instant" }), cible * ease(Math.min(1, Math.max(0, (i - 14) / 26))));
  await p.clock.runFor(dt); await css(dt); writeFileSync(`${D}/${String(i).padStart(3, "0")}.jpg`, await p.screenshot({ type: "jpeg", quality: 92 }));
}
console.log(l, quoi, P[1], "images", Math.round((Date.now() - t0) / P[1]), "ms/image, cible", cible); await br.close();
