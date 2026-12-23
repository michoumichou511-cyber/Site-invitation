// Étape 1 : maisons de la Casbah à habiller avec Buildify (celles que survole l'enveloppe).
//   node scripts/buildify_plan.mjs <sortie.json> [rayon en mètres]
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

// esbuild : celui que wrangler installe déjà
const { build } = createRequire(createRequire(import.meta.url).resolve("wrangler/package.json"))(
  "esbuild",
);

const [sortie, rayon = "62"] = process.argv.slice(2);
const dossier = new URL("../src/components/home/casbah/", import.meta.url);
const { outputFiles } = await build({
  stdin: {
    contents: `export { batiments } from "./ville"; export { monument } from "./monuments";`,
    resolveDir: decodeURIComponent(dossier.pathname).replace(/^\/(?=[A-Z]:)/i, ""),
  },
  bundle: true,
  format: "esm",
  write: false,
});
const { batiments, monument } = await import(
  "data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64")
);
const plan = JSON.parse(
  readFileSync(new URL("../public/casbah/ville.json", import.meta.url), "utf8"),
);
const { meta, palais } = batiments(plan);
// Même trajet que scene.ts (en mètres).
const V = [
  [-290, 130],
  [-220, 30],
  [-150, -60],
  [-70, -110],
  [20, -130],
  [100, -120],
  [170, -70],
  [180, -5],
  [130, 4],
];
const loin = (x, z) => {
  let m = 1e9;
  for (let i = 0; i < V.length - 1; i++)
    for (let k = 0; k <= 20; k++) {
      const t = k / 20;
      m = Math.min(
        m,
        Math.hypot(
          V[i][0] * (1 - t) + V[i + 1][0] * t - x,
          V[i][1] * (1 - t) + V[i + 1][1] * t - z,
        ),
      );
    }
  return m;
};
// Positions de la caméra pendant le survol (mêmes calculs que « placer » dans scene.ts), écrans large et haut.
const { CatmullRomCurve3, Vector3 } = createRequire(import.meta.url)("three");
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => ((v = cl((v - a) / (b - a))), v * v * (3 - 2 * v));
const toit = (x, z, R) =>
  Math.max(
    0,
    ...meta
      .filter((b) => Math.hypot(b.cx - x * 10, b.cz - z * 10) < R + Math.sqrt(b.S) * 0.6)
      .map((b) => b.para / 10),
  );
const B = palais[3];
const pts = V.map(
  ([x, z], i) => new Vector3(x / 10, toit(x / 10, z / 10, 22) + (i < 2 ? 1.6 : 1), z / 10),
);
pts[6].y = B.top + 1.5;
pts[7].y = B.top + 0.9;
pts[8].y = B.top + 1.1;
pts.push(new Vector3(B.x, B.top + 0.5, B.z));
const vol = new CatmullRomCurve3(pts);
const cameras = [];
for (const portrait of [1, 1.42])
  for (let t = 0.34; t < 0.79; t += 0.011) {
    const v = ss(0.36, 0.8, t);
    const o = vol.getPointAt(v);
    const d = vol.getTangentAt(cl(v, 0.001, 0.999));
    const cap = Math.atan2(d.x, d.z) - 0.35;
    const R = 3.3 * portrait;
    const x = o.x - Math.sin(cap) * R;
    const z = o.z - Math.cos(cap) * R;
    const y = Math.max(o.y + 1.95 * portrait, toit(x, z, 9) + 0.8);
    const vise = o.clone().add(d);
    cameras.push([x, y, z, vise.x, vise.y - 0.5, vise.z].map((q) => Math.round(q * 100) / 10));
  }
const r2 = (v) => Math.round(v * 100) / 100;
writeFileSync(
  sortie,
  JSON.stringify({
    cameras,
    maisons: meta.map((b) => ({
      n: b.n,
      p: b.p.map((q) => q.map(r2)),
      T: b.T.map((h) => h.map((q) => q.map(r2))),
      haut: r2(b.haut),
      top: r2(b.top),
      para: r2(b.para),
      im: b.k === 0 && (b.S > 260 || (b.cx > 45 && b.S > 110)),
      ok: b.k === 0 && !monument(b.n) && b.S > 24 && loin(b.cx, b.cz) < +rayon,
    })),
  }),
);
console.log(meta.length, "bâtiments");
