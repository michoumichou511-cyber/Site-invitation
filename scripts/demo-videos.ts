/**
 * Enregistre la vidéo de chaque démo du catalogue : ouverture, défilement, réponse
 * « présent, 3 personnes ». Sert au téléphone 3D du héro, au mur d'invitations et aux
 * cartes du catalogue. Le site doit tourner (pnpm dev ou pnpm preview).
 *
 *   pnpm demo:videos [url du site] [--only karakou,ciel] [--lang ar]
 *
 * Produit dans public/demos/<modèle>/ :
 *   phone.mp4   écran de téléphone 360x780, ~14 s, muet, H.264 (lecture partout)
 *   poster.webp première image (enveloppe fermée), affichée avant la vidéo
 *   card.webp   invitation ouverte, pour les images fixes du mur sur mobile
 * Avec --lang ar : phone.ar.mp4, poster.ar.webp, card.ar.webp.
 * Les démos tournent en mode `?play=1` : le RSVP est simulé, rien n'est écrit en base.
 * Demande ffmpeg dans le PATH et Google Chrome (ou PW_CHROMIUM_PATH).
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { DEMOS } from "../src/invitation/demos.ts";

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const base = (args.find((a) => /^https?:\/\//.test(a)) ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);
const only = flag("--only")?.split(",");
const lang = flag("--lang") === "ar" ? "ar" : "fr";
const suffix = lang === "ar" ? ".ar" : "";
const W = 360;
const H = 780;

const ffmpeg = (...a: string[]) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...a]);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const kb = (file: string) => `${Math.round(statSync(file).size / 1024)} Ko`;

const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH
    ? { executablePath: process.env.PW_CHROMIUM_PATH }
    : { channel: "chrome" },
);

for (const demo of DEMOS) {
  const model = demo.template.slug;
  if (only && !only.includes(model)) continue;
  const out = join("public", "demos", model);
  mkdirSync(out, { recursive: true });
  const tmp = mkdtempSync(join(tmpdir(), "louloua-video-"));

  const context = await browser.newContext({
    viewport: { width: W, height: H },
    // Échelle 1 : avec 2, Chrome n'enregistre la page que dans un quart de l'image.
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    reducedMotion: "no-preference",
    recordVideo: { dir: tmp, size: { width: W, height: H } },
  });
  const t0 = Date.now();
  const page = await context.newPage();
  // L'invitation annonce « louloua:ready » quand elle écoute les commandes.
  await page.addInitScript(() => {
    addEventListener("message", (e) => {
      if ((e.data as { type?: string })?.type === "louloua:ready")
        (window as { lReady?: boolean }).lReady = true;
    });
  });
  await page.goto(`${base}/i/${demo.slug}?play=1&lang=${lang}`, { waitUntil: "networkidle" });
  // Le bouton « N » de next dev ne doit pas apparaître dans les vidéos.
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => (window as { lReady?: boolean }).lReady === true);
  await sleep(900);
  const start = (Date.now() - t0) / 1000 - 0.6;

  const send = (cmd: object) => page.evaluate((c) => window.postMessage(c, location.origin), cmd);
  await send({ type: "louloua:open" });
  await sleep(3200);

  // Défilement régulier jusqu'au RSVP (6 s), comme un invité qui découvre la page.
  await page.evaluate(
    () =>
      new Promise<void>((done) => {
        const target = document.getElementById("rsvp");
        const to = target ? target.getBoundingClientRect().top + scrollY - 40 : 0;
        const from = scrollY;
        const t = performance.now();
        const step = (now: number) => {
          const p = Math.min(1, (now - t) / 6000);
          const ease = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
          scrollTo(0, from + (to - from) * ease);
          if (p < 1) requestAnimationFrame(step);
          else done();
        };
        requestAnimationFrame(step);
      }),
  );
  await sleep(500);
  await send({ type: "louloua:rsvp", seats: 3 });
  await sleep(2600);

  const video = page.video();
  await context.close();
  const raw = await video!.path();

  const phone = join(out, `phone${suffix}.mp4`);
  // prettier-ignore
  ffmpeg(
    "-ss", start.toFixed(2), "-t", "14", "-i", raw,
    "-vf", `scale=${W}:-2:flags=lanczos,fps=30`,
    "-c:v", "libx264", "-profile:v", "main", "-preset", "slow", "-crf", "30",
    "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", phone,
  );
  ffmpeg(
    "-ss",
    "0.3",
    "-i",
    phone,
    "-frames:v",
    "1",
    "-c:v",
    "libwebp",
    "-quality",
    "78",
    join(out, `poster${suffix}.webp`),
  );
  ffmpeg(
    "-ss",
    "4.2",
    "-i",
    phone,
    "-frames:v",
    "1",
    "-c:v",
    "libwebp",
    "-quality",
    "78",
    join(out, `card${suffix}.webp`),
  );
  rmSync(tmp, { recursive: true, force: true });
  console.log(`✓ ${model} (${lang}) : ${kb(phone)}`);
}

await browser.close();
