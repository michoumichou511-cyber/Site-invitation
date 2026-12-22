// node portes.mjs <sortie> <images> <debut> <fin> : les portes de la page Mariage, défilement pas à pas
import { chromium } from "@playwright/test"; import { mkdirSync, writeFileSync } from "fs";
const [,, O, n, a, b] = process.argv; mkdirSync(O, { recursive: true }); const H = "site-invitation.michoumichou511.workers.dev";
const br = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", `--host-resolver-rules=MAP ${H} 104.21.45.123`] });
const p = await (await br.newContext({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
await p.addInitScript(() => { const r = window.requestAnimationFrame.bind(window); let f = performance.now(), d = 0; const suivant = () => { f += 3.7; d = 0; }; window.requestAnimationFrame = (cb) => r(() => { if (!d) { d = 1; queueMicrotask(suivant); } cb(f); }); });
await p.goto(`https://${H}/fr/modeles/c/mariage`, { waitUntil: "load" }); await p.waitForTimeout(6000);
const g = await p.evaluate(() => { const c = [...document.querySelectorAll("canvas")].find((c) => c.clientHeight >= innerHeight * 0.9); let b = c; while (b && b.offsetHeight < innerHeight * 2.5) b = b.parentElement; window.__c = c; for (let e = c; e !== document.body; e = e.parentElement) for (const s of e.parentElement.children) if (s !== e && s.tagName !== "STYLE") s.style.setProperty("visibility", "hidden", "important"); return { haut: b.getBoundingClientRect().top + scrollY, h: b.offsetHeight, w: c.width, ch: c.height, cls: b.className }; }); console.log(JSON.stringify(g));
const va = (u) => p.evaluate((y) => new Promise((ok) => { scrollTo({ top: y, behavior: "instant" }); let k = 0; const f = () => (++k > 9 ? ok() : requestAnimationFrame(f)); f(); }), g.haut + u * (g.h - 960)); await va(+a); await p.waitForTimeout(1500);
const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
for (let i = 1; i <= +n; i++) { await va(+a + (b - a) * ease((i - 1) / (n - 1))); writeFileSync(`${O}/${String(i).padStart(4, "0")}.jpg`, await p.screenshot({ type: "jpeg", quality: 95 })); }
console.log(await p.evaluate(() => [__c.width, __c.height])); await br.close();
