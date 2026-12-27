// La page : titre et téléphone d'abord, utilisables tout de suite ; la maison en 3D s'installe derrière quand elle est prête.
import { ARRETS } from "./donnees.js";
import { TEXTES } from "./textes.js";
import { dessinerPlan, TAILLE } from "./dessin.js";
import { monterTelephone } from "./telephone.js";
import { calme, entre, etat, milieu, reel, TOTAL } from "./temps.js";

const $ = (s) => document.querySelector(s), racine = document.documentElement, scene = $("#scene");
const langue = new URLSearchParams(location.search).get("lang") === "ar" ? "ar" : "fr", T = TEXTES[langue], miroir = langue === "ar" ? -1 : 1;
const petit = Math.min(innerWidth, innerHeight) < 600;

Object.assign(racine, { lang: langue, dir: T.dir });
document.title = T.titre;
$("#marque").textContent = T.marque;
Object.assign($("#langue"), { textContent: T.autre, href: T.autreLien, lang: langue === "ar" ? "fr" : "ar" });
$("#passer").textContent = T.passer; $("#commander").textContent = T.bouton; $("#exemple").textContent = T.exemple;

// Un titre court par étape ; chacun reste affiché jusqu'au suivant, sans trou.
const FENETRES = { feuille: [-1, 2.2], porte: [2.75, 3.75], patio: [4.6, 6.2], maries: [6.75, 7.25], henne: [7.75, 8.25], the: [8.75, 9.25], terrasse: [9.75, 10.25], fin: [10.75, 12] };
const blocs = Object.entries(FENETRES).map(([id, [a, b]], n) => {
  const d = document.createElement("section");
  d.className = "etape";
  d.append(Object.assign(document.createElement(n ? "h2" : "h1"), { textContent: T.etapes[id][0] }), Object.assign(document.createElement("p"), { textContent: T.etapes[id][1] }));
  $("#textes").append(d);
  return [d, a, b];
});
const telephone = monterTelephone(T);
$("#defile").style.height = `${Math.round(TOTAL * 72)}vh`;

function page(p) {
  const s = etat(p), { e } = s, matiere = reel(e), clair = matiere > 0.45, fin = calme ? +(e > 10.9) : entre(10.7, 10.95, e);
  for (const [b, a, c] of blocs) {
    const v = calme ? +(e >= a - 0.4 && e <= c + 0.4) : entre(a - 0.2, a, e) * (1 - entre(c, c + 0.2, e));
    b.style.opacity = v; b.style.visibility = v ? "visible" : "hidden"; b.style.translate = v === 1 || !v ? "none" : `0 ${(1 - v) * (e < a ? 14 : -14)}px`;
  }
  telephone(s);
  scene.style.setProperty("--reel", matiere);
  scene.style.setProperty("--fin", fin);
  scene.style.setProperty("--nuit", entre(9.3, 9.9, e)); // le soir, le ciel suffit presque au contraste
  scene.style.setProperty("--halo", clair ? "transparent" : "#f7f3ea");
  scene.style.setProperty("--ton", clair ? "#f7f3ea" : "#2b140a");
  $("#commander").style.visibility = fin > 0.3 ? "visible" : "hidden";
}

let decor = null, but = 0, ici = 0, vu = -1, avant = 0;
const lire = () => { const max = $("#defile").offsetHeight - innerHeight; but = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0; };
function image(ms) {
  requestAnimationFrame(image);
  const dt = Math.min(80, ms - avant);
  avant = ms;
  ici = calme || Math.abs(but - ici) < 2e-5 ? but : ici + (but - ici) * (1 - Math.exp(-dt / 95));
  if (ici !== vu) { page(ici); vu = ici; }
  decor?.image(ms, dt, ici);
}
addEventListener("scroll", lire, { passive: true });
addEventListener("resize", () => { decor?.tailler(); lire(); });
const aller = (i) => scrollTo({ top: milieu(i) * ($("#defile").offsetHeight - innerHeight), behavior: calme ? "auto" : "smooth" });
const ESCALES = [0, 3, 5, 7, 8, 9, 10, 11];
$("#passer").onclick = () => aller(ARRETS.length - 1);
addEventListener("keydown", (ev) => {
  const e = etat(ici).e, vers = { PageDown: ESCALES.find((n) => n > e + 0.3), PageUp: ESCALES.findLast((n) => n < e - 0.3) };
  if (ev.key in vers) { ev.preventDefault(); if (vers[ev.key] !== undefined) aller(vers[ev.key]); }
});
lire(); ici = but; page(ici);
requestAnimationFrame(image);
performance.mark("page");

// Ensuite seulement : le plan à l'encre, puis la maison.
const attendre = () => new Promise((f) => requestAnimationFrame(() => setTimeout(f)));
await attendre();
await Promise.all(document.getAnimations().map((x) => x.finished)).catch(() => {}); // la plume écrit les prénoms sans à-coup
const police = (n) => getComputedStyle(racine).getPropertyValue(n);
await Promise.all([document.fonts.load(`40px ${police("--prenoms")}`, T.prenoms[0]), document.fonts.load(`40px ${police("--titre")}`, T.date)]).catch(() => {});
performance.mark("polices");
const plan = dessinerPlan(petit ? 1536 : 2048, T, { prenoms: police("--prenoms"), titre: police("--titre") }, miroir);
{ // le même plan en simple image : visible avant la 3D, et seul décor si l'appareil n'a pas de 3D
  const c = $("#plan"), g = c.getContext("2d");
  c.width = c.height = 1536;
  c.style.setProperty("--taille", TAILLE);
  g.drawImage(plan, 0, 0, 1536, 1536); g.globalCompositeOperation = "source-in"; g.fillStyle = "#2b140a"; g.fillRect(0, 0, 1536, 1536);
  c.classList.add("la");
}
performance.mark("plan");
await attendre();
try {
  const { monterScene } = await import("./scene.js");
  const d = await monterScene({ vue: $("#vue"), plan, miroir, petit, avance: (a) => $("#attente").style.setProperty("--a", a) });
  d.voir(ici); decor = d;
  $("#vue").addEventListener("webglcontextlost", (ev) => { ev.preventDefault(); decor = null; racine.classList.remove("pret"); racine.classList.add("sans3d"); });
  racine.classList.add("pret");
} catch (err) { console.warn("décor 3D indisponible", err); racine.classList.add("sans3d"); }
performance.mark("decor");
// pour les contrôles
window.dar = { ...decor, voir: (p) => { ici = but = p; page(p); vu = p; decor?.voir(p); }, milieu, arrets: ARRETS.map((a) => a.id), temps: () => performance.getEntriesByType("mark").map((m) => [m.name, Math.round(m.startTime)]) };
