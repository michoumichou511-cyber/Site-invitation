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
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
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
const hd = args.includes("--hd");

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
  if (hd) {
    // Images nettes (1080x2340, échelle 3) pour l'écran du téléphone 3D : poster-hd / card-hd.
    const ctx = await browser.newContext({
      viewport: { width: W, height: H },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
      reducedMotion: "no-preference",
    });
    const pg = await ctx.newPage();
    await pg.addInitScript(() => {
      addEventListener("message", (e) => {
        if ((e.data as { type?: string })?.type === "louloua:ready")
          (window as { lReady?: boolean }).lReady = true;
      });
    });
    await pg.goto(`${base}/i/${demo.slug}?play=1&lang=${lang}`, { waitUntil: "networkidle" });
    await pg.addStyleTag({ content: "nextjs-portal{display:none!important}" });
    await pg.evaluate(() => document.fonts.ready);
    await pg.waitForFunction(() => (window as { lReady?: boolean }).lReady === true);
    await sleep(900);
    const shot = async (name: string) => {
      const png = join(tmpdir(), `louloua-hd-${model}.png`);
      await pg.screenshot({ path: png });
      ffmpeg("-i", png, "-c:v", "libwebp", "-quality", "90", join(out, `${name}${suffix}.webp`));
      rmSync(png, { force: true });
    };
    await shot("poster-hd");
    await pg.evaluate(() => window.postMessage({ type: "louloua:open" }, location.origin));
    await sleep(4200);
    await shot("card-hd");
    // Invitation entière (bornée à 4096 px de haut, limite des cartes graphiques de téléphone).
    const full = join(tmpdir(), `louloua-long-${model}.png`);
    await pg.screenshot({ path: full, fullPage: true });
    ffmpeg(
      ...["-i", full, "-vf", "scale=810:-2,crop=iw:min(ih\\,4096):0:0"],
      ...["-c:v", "libwebp", "-quality", "84", join(out, `long-hd${suffix}.webp`)],
    );
    rmSync(full, { force: true });
    await ctx.close();
    console.log(`✓ ${model} (${lang}) HD`);
    continue;
  }
  const tmp = mkdtempSync(join(tmpdir(), "louloua-video-"));

  const context = await browser.newContext({
    viewport: { width: W, height: H },
    // Échelle 1 : une image par pixel d'écran, c'est ce que la capture CDP livre.
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    reducedMotion: "no-preference",
  });

  const page = await context.newPage();
  // Capture de l'écran par le protocole du navigateur (CDP) : aucune dépendance au moteur vidéo
  // de Playwright. Chaque image porte son horodatage ; ffmpeg reconstitue la durée réelle.
  const cdp = await context.newCDPSession(page);
  const frames: { t: number; data: string }[] = [];
  cdp.on("Page.screencastFrame", (f) => {
    frames.push({ t: f.metadata.timestamp ?? Date.now() / 1000, data: f.data });
    void cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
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
  await cdp.send("Page.startScreencast", {
    format: "jpeg",
    quality: 82,
    maxWidth: W,
    maxHeight: H,
    everyNthFrame: 1,
  });
  await sleep(300);

  const send = (cmd: object) => page.evaluate((c) => window.postMessage(c, location.origin), cmd);
  await send({ type: "louloua:open" });
  await sleep(3200);

  // Livre et pile de cartes : on tourne les pages (3 fois) au lieu de défiler.
  const pager = page.locator(".book-nav, .deck-nav");
  if (await pager.count()) {
    for (let i = 0; i < 3; i++) {
      await pager.locator("button").last().click();
      await sleep(1500);
    }
  }
  // Défilement régulier jusqu'au RSVP (6 s), comme un invité qui découvre la page.
  if (!(await pager.count()))
    await page.evaluate(
      () =>
        new Promise<void>((done) => {
          const target = document.getElementById("rsvp");
          // Table, dossiers : la réponse est dans une page masquée, on parcourt alors la page d'accueil.
          const visible = target && target.getClientRects().length > 0;
          const to = visible
            ? target.getBoundingClientRect().top + scrollY - 40
            : Math.max(0, document.documentElement.scrollHeight - innerHeight);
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

  await cdp.send("Page.stopScreencast");
  await context.close();
  // Images numérotées + liste avec la durée de chacune (la capture n'envoie que ce qui change).
  const list: string[] = [];
  frames.forEach((f, i) => {
    const name = `f${String(i).padStart(5, "0")}.jpg`;
    writeFileSync(join(tmp, name), Buffer.from(f.data, "base64"));
    const next = frames[i + 1]?.t ?? f.t + 0.5;
    list.push(`file '${name}'`, `duration ${Math.max(0.01, next - f.t).toFixed(4)}`);
  });
  list.push(`file '${`f${String(frames.length - 1).padStart(5, "0")}.jpg`}'`);
  writeFileSync(join(tmp, "list.txt"), list.join("\n"));
  const raw = join(tmp, "list.txt");

  const phone = join(out, `phone${suffix}.mp4`);
  // prettier-ignore
  ffmpeg(
    "-f", "concat", "-safe", "0", "-i", raw, "-t", "14",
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
