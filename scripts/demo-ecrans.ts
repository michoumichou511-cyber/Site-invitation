/**
 * Images fixes des démonstrations, montrées dans les téléphones du site. Rien ne passe devant le
 * texte : ni confettis, ni boutons son/langue, ni bouton de réponse resté au milieu d'une image longue.
 *
 *   node scripts/demo-ecrans.ts [url du site] [--only karakou,ciel] [--patio]
 *
 * Sans --patio, dans public/demos/<modèle>/ (fr et .ar) :
 *   card-hd, card, card-s   invitation ouverte · poster-hd  enveloppe fermée
 *   long-hd                 invitation entière, pour les modèles du téléphone 3D
 * Avec --patio, dans public/patio/ : <fête>-ferme et <fête>-ouvert, prénoms effacés, et leurs places
 * dans src/components/home/patio/ecrans.json (le site y écrit le prénom du visiteur).
 * --ferme remesure aussi l'écran fermé, quand l'ouverture du modèle a changé.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Page } from "@playwright/test";
import { DEMOS } from "../src/invitation/demos.ts";

const args = process.argv.slice(2);
const base = (args.find((a) => /^https?:\/\//.test(a)) ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);
const only = args.includes("--only") ? args[args.indexOf("--only") + 1].split(",") : null;
const LONGS = ["bordeaux-soie", "emeraude-arche", "noir-gala", "safran-marigold"];
/** Portes du patio, modèles de src/app/[locale]/(site)/page.tsx. */
const PATIO: Record<string, string> = {
  mariage: "bordeaux-soie",
  fiancailles: "ecrin-velours",
  henne: "fanous-henne",
  naissance: "berceau-nuages",
  anniversaire: "univers-fete",
  reussite: "pop-diplome",
};
const PLACES = "src/components/home/patio/ecrans.json";

const ffmpeg = (...a: string[]) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...a]);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const PROPRE = `nextjs-portal,.inv-floaters,.inv-confetti,.inv-tools,.inv-ornaments,.youyou-sky{display:none!important}
.inv-reveal{opacity:1!important;transform:none!important;transition:none!important}`;
/** Image longue : le bouton fixe et la place qui lui est gardée en bas n'ont plus de sens. */
const LONGUE = `.inv-cta{display:none!important}.uni-home{padding-bottom:28px!important}`;

const browser = await chromium.launch({ channel: "chrome" });

async function ouvre(slug: string, lang: "fr" | "ar", echelle: number) {
  const ctx = await browser.newContext({
    viewport: { width: 360, height: 780 },
    deviceScaleFactor: echelle,
    isMobile: true,
    hasTouch: true,
  });
  const pg = await ctx.newPage();
  await pg.addInitScript(() => {
    addEventListener("message", (e) => {
      if ((e.data as { type?: string })?.type === "louloua:ready")
        (window as { lReady?: boolean }).lReady = true;
    });
  });
  await pg.goto(`${base}/i/${slug}?play=1&lang=${lang}`, { waitUntil: "networkidle" });
  await pg.addStyleTag({ content: PROPRE });
  await pg.evaluate(() => document.fonts.ready);
  await pg.waitForFunction(() => (window as { lReady?: boolean }).lReady === true);
  await sleep(900);
  return pg;
}
const ouvreEnveloppe = async (pg: Page) => {
  await pg.evaluate(() => window.postMessage({ type: "louloua:open" }, location.origin));
  await sleep(4200);
};
async function garde(pg: Page, longue: boolean, sorties: [chemin: string, filtre: string][]) {
  const png = join(tmpdir(), `louloua-${process.pid}.png`);
  await pg.screenshot({ path: png, fullPage: longue });
  for (const [f, vf] of sorties)
    ffmpeg("-i", png, "-vf", vf, "-c:v", "libwebp", "-quality", "86", f);
  rmSync(png, { force: true });
}

/** Rend leur couleur aux prénoms effacés : elle est relue à la capture suivante. */
const remet = (pg: Page) =>
  pg.evaluate(() => {
    for (const e of document.querySelectorAll<HTMLElement>("[data-efface]"))
      for (const p of ["color", "-webkit-text-fill-color", "text-shadow"])
        e.style.removeProperty(p);
  });

type Trou = { x: number; y: number; l: number; c: string; m: string; r?: number; p?: number };
type Noms = Record<"first", Record<string, string>> & { second?: Record<string, string> };
type Places = Record<string, { a: string; b?: string; ferme: Trou[]; ouvert: Trou[] }>;

/** Efface les prénoms et rend leur place exacte. */
const efface = (pg: Page, a: string, b: string | undefined) =>
  pg.evaluate(
    ([a, b]) => {
      const modeles: [string, string][] = [
        [a, "{a}"],
        ...(b
          ? ([
              [b, "{b}"],
              [`${a} & ${b}`, "{a} & {b}"],
              [`${a} و ${b}`, "{a} و {b}"],
              [`${a[0]}&${b[0]}`, "{i}&{j}"],
              [`${a[0]} & ${b[0]}`, "{i} & {j}"],
              [`${a[0]} و ${b[0]}`, "{i} و {j}"],
            ] as [string, string][])
          : []),
      ];
      const r: Trou[] = [];
      type Trou = { x: number; y: number; l: number; c: string; m: string };
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const vus: HTMLElement[] = [];
      while (w.nextNode()) {
        const n = w.currentNode as Text;
        const m = modeles.find(([t]) => t === n.data.trim());
        const e = n.parentElement!;
        if (!m || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        const z = document.createRange();
        z.selectNodeContents(n);
        const q = z.getBoundingClientRect();
        if (!q.width) continue;
        const d = (v: number) => Math.round(v * 10) / 10;
        r.push({
          x: d(q.x + q.width / 2),
          y: d(q.y + scrollY + q.height / 2),
          l: d(q.width),
          c: getComputedStyle(e).color,
          m: m[1],
        });
        vus.push(e);
      }
      for (const e of vus) {
        e.style.setProperty("color", "transparent", "important");
        e.style.setProperty("-webkit-text-fill-color", "transparent", "important");
        e.style.setProperty("text-shadow", "none", "important");
        e.dataset.efface = "";
      }
      return r;
    },
    [a, b] as const,
  );

if (args.includes("--patio")) {
  const places = JSON.parse(readFileSync(PLACES, "utf8")) as Places;
  for (const [fete, modele] of Object.entries(PATIO)) {
    if (only && !only.includes(fete)) continue;
    const demo = DEMOS.find((d) => d.template.slug === modele)!;
    for (const lang of ["fr", "ar"] as const) {
      const e = (places[`${fete}.${lang}`] ??= {
        a: (demo.config.names as Noms).first[lang],
        b: (demo.config.names as Noms).second?.[lang],
        ferme: [],
        ouvert: [],
      });
      const pg = await ouvre(demo.slug, lang, 3);
      // écran fermé : places mesurées une fois pour toutes, avec la perspective de la photo
      const neuf = !e.ouvert.length;
      const fermes = await efface(pg, e.a, e.b);
      if (neuf || args.includes("--ferme")) e.ferme = fermes;
      await garde(pg, false, [[`public/patio/${fete}-ferme.${lang}.webp`, "null"]]);
      await remet(pg);
      await ouvreEnveloppe(pg);
      await pg.addStyleTag({ content: LONGUE });
      await sleep(300);
      const trous = await efface(pg, e.a, e.b);
      const avant = [...e.ouvert];
      e.ouvert = trous.map((t) => {
        // inclinaison et place disponible : réglées à la main, gardées pour le même texte
        const i = avant.findIndex((o) => o.m === t.m);
        const o = i < 0 ? undefined : avant.splice(i, 1)[0];
        return { ...t, ...(o?.r && { r: o.r }), ...(o?.p && { p: o.p }) };
      });
      // l'invitation est déjà derrière l'enveloppe : ses prénoms, cachés, ne s'écrivent pas dessus
      e.ferme = e.ferme.filter(
        (f) => !e.ouvert.some((o) => o.m === f.m && o.y === f.y && o.l === f.l),
      );
      await garde(pg, true, [
        [`public/patio/${fete}-ouvert.${lang}.webp`, "crop=iw:min(ih\\,5460):0:0"],
      ]);
      await pg.context().close();
      console.log(`✓ patio ${fete} (${lang}) ${e.ouvert.map((o) => o.m).join(" ")}`);
    }
  }
  writeFileSync(PLACES, `${JSON.stringify(places, null, 2)}\n`);
} else
  for (const demo of DEMOS) {
    const modele = demo.template.slug;
    if (only && !only.includes(modele)) continue;
    for (const lang of ["fr", "ar"] as const) {
      const f = (nom: string) => `public/demos/${modele}/${nom}${lang === "ar" ? ".ar" : ""}.webp`;
      const pg = await ouvre(demo.slug, lang, 3);
      await garde(pg, false, [[f("poster-hd"), "null"]]);
      await ouvreEnveloppe(pg);
      await garde(pg, false, [
        [f("card-hd"), "null"],
        [f("card"), "scale=360:-2:flags=lanczos"],
        [f("card-s"), "scale=200:-2:flags=lanczos"],
      ]);
      if (LONGS.includes(modele)) {
        await pg.addStyleTag({ content: LONGUE });
        await sleep(300);
        // bornée à 4096 px de haut : limite des cartes graphiques de téléphone
        await garde(pg, true, [[f("long-hd"), "scale=810:-2,crop=iw:min(ih\\,4096):0:0"]]);
      }
      await pg.context().close();
      console.log(`✓ ${modele} (${lang})`);
    }
  }
await browser.close();
