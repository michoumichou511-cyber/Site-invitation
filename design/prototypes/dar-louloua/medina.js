// La médina vue de la terrasse. Plan inventé ; formes observées sur des photos libres d'Alger :
// hauteurs décalées, décrochements, paraboles tournées du même côté, antennes, citernes, linge, auvents.
// Seules les faces que la caméra peut voir (sud, et côté tourné vers elle) reçoivent portes et fenêtres.
import * as THREE from "three";
import { MINARET, VOISINS } from "./donnees.js";
import { arc, boite, cadreArc, M4, tourne } from "./formes.js";
import { hasard } from "./textures.js";

const PI = Math.PI, OEIL = -12;
const MURS_T = ["#ffffff", "#fbf4e6", "#f3e3c6", "#e9d3b4", "#dfe6ea", "#f7e6d8", "#f2efe8"], VOLETS = ["#2c6b5a", "#2b5f86", "#6b3a22", "#4f8a7c", "#39718f"], LINGE = ["#f4efe6", "#c9473d", "#3b6f9e", "#e2b04e", "#eadfd0", "#5f8f7a", "#d98a92"];

const DISQUE = new THREE.SphereGeometry(0.62, 11, 3, 0, 2 * PI, 0, 0.74).translate(0, -0.62, 0).rotateX(-PI / 2 + PI); // creux vers +z
const CITERNE = tourne([[0, 0], [0.5, 0], [0.52, 0.06], [0.5, 0.3], [0.52, 0.34], [0.5, 0.62], [0.52, 0.66], [0.5, 0.95], [0.34, 1.08], [0.16, 1.12], [0.16, 1.18], [0, 1.18]], 10);
const plaque = (w, h, x, y, z) => new THREE.PlaneGeometry(w, h).translate(x, y + h / 2, z);
const ARC_PORTE = new THREE.ShapeGeometry(new THREE.Shape(arc(1, 2, 0, 0, 10))), CADRE_PORTE = cadreArc(1, 2, 0.16, 0.07);

function fenetre(c, m, w, h, r, pres, teinte) {
  const clair = r() < 0.4, volet = VOLETS[(r() * 5) | 0];
  if (!pres) { // de loin : deux plaques suffisent
    c.pose("uni", plaque(w + 0.26, h + 0.24, 0, -0.12, 0.02), m, { teinte: "#fbf4e6" });
    c.pose(clair ? "vitreAllumee" : "vitre", plaque(w, h, 0, 0, 0.05), m, { uv: false });
    if (r() < 0.5) for (const s of [-1, 1]) c.pose("uni", plaque(w * 0.5, h, s * w * 0.78, 0, 0.06), m, { teinte: volet });
    return;
  }
  c.pose("voisin", [boite(w + 0.26, 0.12, 0.09, 0, h), boite(w + 0.34, 0.09, 0.16, 0, -0.09), boite(0.12, h, 0.09, -w / 2 - 0.06), boite(0.12, h, 0.09, w / 2 + 0.06)], m, { teinte });
  c.pose(clair ? "vitreAllumee" : "vitre", new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0.015), m, { uv: false });
  c.pose("uni", [boite(0.045, h, 0.04, 0, 0, 0.03), boite(w, 0.04, 0.04, 0, h * 0.62, 0.03)], m, { teinte: volet });
  if (r() < 0.55) for (const s of [-1, 1]) {
    const v = m.clone().multiply(M4(s * (w / 2 + 0.05), 0, 0.07, s * -0.22));
    c.pose("uni", boite(w * 0.5, h, 0.035, (s * w) / 4), v, { teinte: volet });
    for (let i = 0; i < 5; i++) c.pose("uni", boite(w * 0.4, 0.035, 0.02, (s * w) / 4, 0.1 + i * h * 0.18, 0.025), v, { teinte: "#1f3b35" });
  } else for (let i = 1; i < 6; i++) c.pose("uni", boite(0.02, h, 0.02, -w / 2 + (i * w) / 6, 0, 0.09), m, { teinte: "#3a2c24" });
}

function toit(c, x, z, l, p, h, r, pres) {
  const place = (a, b) => [x + a * (l / 2 - 0.9), z + b * (p / 2 - 0.9)], q = r();
  c.pose(q < 0.5 ? "tomettes" : "pierre", boite(l - 0.3, 0.05, p - 0.3, x, h, z));
  // paraboles : toutes tournées vers le sud
  for (let i = 0; i < (pres ? 3 : 2); i++) if (r() < 0.55) {
    const [a, b] = place(r() * 2 - 1, 0.5 + r() * 0.6), k = 0.8 + r() * 0.5;
    c.pose("uni", boite(0.05, 0.95 * k, 0.05, a, h, b), null, { teinte: "#8b8580" });
    c.pose("uni", DISQUE, M4(a, h + 1.05 * k, b + 0.1, 0.35, -0.55, 0, k), { teinte: r() < 0.3 ? "#c8a88c" : "#e9e6e0" });
    if (pres) c.pose("uni", boite(0.02, 0.02, 0.5, 0, -0.16, 0.24), M4(a, h + 1.05 * k, b + 0.1, 0.35, -0.75, 0, k), { teinte: "#8b8580" });
  }
  // antennes râteau
  if (r() < 0.6) {
    const [a, b] = place(r() * 2 - 1, r() * 2 - 1), t = 2.2 + r() * 1.6, m = M4(a, h, b, r() * 0.8);
    c.pose("uni", [boite(0.045, t, 0.045), boite(1.1, 0.03, 0.03, 0.3, t - 0.12), ...Array.from({ length: pres ? 7 : 4 }, (_, i, n = pres ? 7 : 4) => boite(0.02, 0.02, 0.62 - i * 0.05, -0.2 + (i * 1.02) / n, t - 0.12))], m, { teinte: "#6d6762" });
  }
  // citernes
  if (r() < 0.55) for (let i = 0; i < 1 + (r() < 0.4); i++) {
    const [a, b] = place(-0.6 + i * 0.45, -0.7);
    c.pose("uni", CITERNE, M4(a, h + 0.3, b, 0, 0, 0, 0.95), { teinte: r() < 0.5 ? "#e8e4da" : "#5d86a3" });
    c.pose("voisin", boite(1, 0.3, 1, a, h, b));
  }
  // linge sur fil
  if (r() < 0.5) {
    const [a, b] = place(-0.1, 0.1 + r() * 0.5), n = 5, w = 0.72;
    c.pose("uni", [boite(0.05, 1.9, 0.05, a - 0.4, h, b), boite(0.05, 1.9, 0.05, a + n * w, h, b), boite(n * w + 0.4, 0.015, 0.015, a + (n * w) / 2 - 0.2, h + 1.82, b)], null, { teinte: "#7d6a58" });
    for (let i = 0; i < n; i++) {
      const t = 0.5 + r() * 0.75, g = new THREE.PlaneGeometry(w * (0.6 + r() * 0.3), t, 5, 3), s = g.attributes.position;
      for (let j = 0; j < s.count; j++) s.setZ(j, Math.sin(s.getX(j) * 13 + i) * 0.05 + (0.5 - s.getY(j) / t) * 0.16);
      g.computeVertexNormals();
      c.pose("uni", g, M4(a + i * w, h + 1.82 - t / 2, b), { teinte: LINGE[(r() * 7) | 0] });
    }
  }
  // auvent de roseau ou de tôle
  if (r() < 0.38) {
    const [a, b] = place(0.45, -0.35), m = M4(a, h, b);
    c.pose("uni", [[-1, -0.8], [1, -0.8], [-1, 0.8], [1, 0.8]].map(([i, j]) => boite(0.07, 2, 0.07, i, 0, j)), m, { teinte: "#5a4030" });
    const ton = ["#a9825a", "#6f8f86", "#9c5a40"][(r() * 3) | 0];
    if (!pres) c.pose("uni", boite(2.3, 0.06, 2, 0, 2, 0), m.clone().multiply(M4(0, 0, 0, 0, 0.07)), { teinte: ton });
    else for (let i = 0; i < 12; i++) c.pose("uni", boite(0.17, 0.035 + (i % 2) * 0.03, 2, -1.05 + i * 0.19, 2, 0), m.clone().multiply(M4(0, 0, 0, 0, 0.07)), { teinte: ton });
  }
  if (pres) for (let i = 0; i < 3; i++) if (r() < 0.6) { const [a, b] = place(-0.9 + i * 0.25, 0.95); c.pose("poterie", tourne([[0.13, 0], [0.2, 0.25], [0.22, 0.3], [0.16, 0.3]], 9), M4(a, h, b)); for (let j = 0; j < 7; j++) c.pose("uni", new THREE.ConeGeometry(0.05, 0.5, 4), M4(a, h + 0.45, b, j, 0.5), { teinte: ["#4d7a35", "#6d9444"][j % 2] }); }
}

function volume(c, x, z, l, p, y0, y1, r, pres, teinte, pied = false) {
  const h = y1 - y0;
  c.pose("voisin", boite(l, h, p, x, y0, z), null, { trait: 35, teinte });
  // acrotère, couronnement et corniche
  for (const [a, b, d, e] of [[l, 0.22, 0, p / 2 - 0.11], [l, 0.22, 0, -p / 2 + 0.11], [0.22, p, l / 2 - 0.11, 0], [0.22, p, -l / 2 + 0.11, 0]]) {
    c.pose("voisin", boite(a, 0.75, b, x + d, y1, z + e), null, { teinte });
    c.pose("uni", boite(a + 0.08, 0.07, b + 0.08, x + d, y1 + 0.75, z + e), null, { teinte: "#cdbfa8" });
  }
  c.pose("voisin", boite(l + 0.16, 0.12, p + 0.16, x, y1 - 0.12, z), null, { teinte });
  const cote = x > OEIL ? -1 : 1, faces = [[M4(x, 0, z + p / 2), l], [M4(x + (cote * l) / 2, 0, z, (cote * PI) / 2), p]];
  faces.forEach(([m, L], f) => {
    if (pied && pres) c.pose("uni", boite(L, 0.9, 0.03, 0, 0, 0), m, { teinte: ["#7fa3b5", "#c79f6b", "#b9ab95", "#8fae9d"][(x * 7 + z * 3 & 3)] });
    const n = Math.max(1, Math.round(L / 2.3));
    for (let y = pied ? 0 : y0 + 0.7; y < y1 - 1.5; y += 2.7) for (let i = 0; i < n; i++) {
      const u = -L / 2 + ((i + 0.5) * L) / n, k = m.clone().multiply(M4(u, y, 0));
      if (y === 0 && pied) {
        if (i === (f ? 0 : n >> 1)) {
          if (!pres) { c.pose("uni", [plaque(1.3, 2.2, 0, 0, 0.02)], k, { teinte: "#fbf4e6" }); c.pose("uni", plaque(0.95, 1.95, 0, 0, 0.05), k, { teinte: VOLETS[(x * 5 + z & 3)] }); if (r() < 0.5) { const o = new THREE.Vector3(0.85, 2.1, 0.32).applyMatrix4(k); c.lueur(o.x, o.y, o.z, 2.6); } continue; }
          c.pose(r() < 0.5 ? "bois" : "boisVert", ARC_PORTE, k.clone().multiply(M4(0, 0, 0.02)));
          c.pose("voisin", CADRE_PORTE, k, { teinte: "#fff6e6" });
          if (r() < 0.6) c.pose("tuileRouge", boite(1.7, 0.06, 0.6), k.clone().multiply(M4(0, 2.35, 0.25, 0, 0.35)));
          c.pose("uni", tourne([[0.03, 0], [0.09, 0.08], [0.1, 0.24], [0.03, 0.34]], 6), k.clone().multiply(M4(0.85, 1.95, 0.16)), { teinte: "#4a3524" });
          const o = new THREE.Vector3(0.85, 2.1, 0.32).applyMatrix4(k); c.lueur(o.x, o.y, o.z, 2.6);
        } else if (r() < 0.45) fenetre(c, k.clone().multiply(M4(0, 1.5, 0)), 0.55, 0.7, r, pres, teinte);
      } else if (r() < 0.78) fenetre(c, k.clone().multiply(M4((r() - 0.5) * 0.4, y ? 0.5 : 0, 0)), 0.62 + r() * 0.35, 0.95 + r() * 0.35, r, pres, teinte);
    }
  });
}

function kbou(c, x, z, l, p, h, r, teinte) { // encorbellement porté par des rondins
  const w = l * 0.42, m = M4(x - l * 0.18, h - 2.1, z + p / 2 + 0.36);
  c.pose("voisin", boite(w, 1.7, 0.72), m, { teinte });
  for (let i = 0; i < 6; i++) c.pose("bois", new THREE.CylinderGeometry(0.06, 0.06, 1, 6).rotateX(0.9), m.clone().multiply(M4(-w / 2 + 0.2 + (i * (w - 0.4)) / 5, -0.32, 0)));
  c.pose("tuileRouge", boite(w + 0.24, 0.07, 1), m.clone().multiply(M4(0, 1.72, 0.06, 0, 0.18)));
  fenetre(c, m.clone().multiply(M4(0, 0.4, 0.36)), 0.75, 0.9, r, true, teinte);
}

function pignon(c, x, z, l, p, h) { // toit à deux pentes
  const f = 1.5, s = new THREE.Shape([[-p / 2, 0], [p / 2, 0], [0, f]].map(([a, b]) => new THREE.Vector2(a, b)));
  c.pose("voisin", new THREE.ExtrudeGeometry(s, { depth: l - 0.1, bevelEnabled: false }).translate(0, 0, -l / 2 + 0.05).rotateY(PI / 2), M4(x, h, z));
  const L = Math.hypot(p / 2, f) + 0.35, a = Math.atan2(f, p / 2);
  for (const k of [-1, 1]) c.pose("tuileRouge", boite(l + 0.3, 0.09, L), M4(x, h + f / 2 - 0.02, z + (k * p) / 4, 0, k * a));
  c.pose("tuileRouge", new THREE.CylinderGeometry(0.11, 0.11, l + 0.3, 7).rotateZ(PI / 2), M4(x, h + f + 0.04, z));
}

function minaret(c, x, z) { // tour carrée du Maghreb : fût, panneau en réseau, bandeau de faïence, merlons, lanternon
  c.zone = "medinaN";
  const t = "#fbf3e2", H = 10.4, a = 3.2;
  c.pose("voisin", boite(9, 3.4, 8, x + 2.5, 0, z - 1), null, { trait: 35, teinte: t });
  c.pose("voisin", new THREE.SphereGeometry(1.9, 24, 10, 0, 2 * PI, 0, PI / 2), M4(x + 4.6, 3.9, z - 1), { teinte: "#ffffff" });
  c.pose("voisin", new THREE.CylinderGeometry(1.95, 1.95, 0.7, 16), M4(x + 4.6, 3.4, z - 1), { teinte: t });
  c.pose("voisin", boite(a, H, a, x, 0, z), null, { trait: 35, teinte: t });
  for (let k = 0; k < 4; k++) {
    const m = M4(x, 0, z, (k * PI) / 2).multiply(M4(0, 0, a / 2));
    c.pose("stuc", boite(a - 1, 2.6, 0.06, 0, 6, 0.02), m);
    c.pose("faience", boite(a - 0.1, 0.95, 0.06, 0, H - 1.5, 0.02), m);
    for (const s of [-0.62, 0.62]) { c.pose("voisin", cadreArc(0.72, 1.7, 0.14, 0.08), m.clone().multiply(M4(s, 3.8, 0)), { teinte: "#ffffff" }); c.pose("vitreAllumee", new THREE.ShapeGeometry(new THREE.Shape(arc(0.72, 1.7, 0, 0, 10))), m.clone().multiply(M4(s, 3.8, 0.03)), { uv: false }); }
    c.pose("uni", boite(a + 0.3, 0.16, 0.3, 0, H - 0.1, 0), m, { teinte: "#d9c39a" });
    for (let i = 0; i < 5; i++) c.pose("voisin", [boite(0.42, 0.42, 0.26, -a / 2 + 0.34 + i * 0.68, H, -0.13), boite(0.2, 0.26, 0.26, -a / 2 + 0.34 + i * 0.68, H + 0.42, -0.13)], m, { teinte: t });
    c.pose("faience", boite(1.5, 0.5, 0.05, 0, H + 2.3, -0.85), m);
    c.pose("voisin", cadreArc(0.7, 1.7, 0.12, 0.06), m.clone().multiply(M4(0, H + 0.3, -0.9)), { teinte: "#ffffff" });
    c.pose("vitreAllumee", new THREE.ShapeGeometry(new THREE.Shape(arc(0.7, 1.7, 0, 0, 10))), m.clone().multiply(M4(0, H + 0.3, -0.87)), { uv: false });
  }
  c.pose("voisin", boite(1.7, 3.1, 1.7, x, H, z), null, { teinte: t });
  c.pose("tuile", new THREE.SphereGeometry(0.88, 18, 10, 0, 2 * PI, 0, PI / 2), M4(x, H + 3.1, z));
  for (const [y, k] of [[4.2, 0.17], [4.55, 0.13], [4.82, 0.09]]) c.pose("dore", new THREE.SphereGeometry(k, 10, 8), M4(x, H + y, z));
  c.pose("dore", boite(0.04, 1.3, 0.04, x, H + 3.9, z));
  for (const y of [4.8, H + 1.4]) c.lueur(x + OEIL * 0.02, y, z + a / 2 + 0.4, 5);
}

export function poserMedina(c, petit) {
  const r = hasard(91);
  for (const [x, z, l, p, h] of VOISINS) {
    if (petit && Math.hypot(x, z) > 52) continue;
    const pres = Math.hypot(x, z) < (petit ? 17 : z > 0 ? 21 : 29), teinte = MURS_T[(r() * 7) | 0], q = r();
    c.zone = z > 12 ? "medinaS" : "medinaN";
    volume(c, x, z, l, p, 0, h, r, pres, teinte, true);
    if (pres && r() < 0.5) kbou(c, x, z, l, p, h, r, teinte);
    if (q < 0.42 && z < 5) { // étage en retrait
      const s = r() < 0.5 ? -1 : 1, w = l * 0.52, h2 = h + 2.7 + r() * 0.6;
      volume(c, x + (s * (l - w)) / 2, z - p * 0.14, w, p * 0.7, h, h2, r, pres, teinte);
      toit(c, x + (s * (l - w)) / 2, z - p * 0.14, w, p * 0.7, h2, r, pres);
      c.pose(r() < 0.5 ? "tomettes" : "pierre", boite(l - 0.3, 0.05, p - 0.3, x, h, z));
      if (r() < 0.7) c.lueur(x - s * l * 0.2, h + 1.2, z + p * 0.2, 3);
    } else if (q < 0.56) pignon(c, x, z, l, p, h);
    else {
      toit(c, x, z, l, p, h, r, pres);
      const sx = x + (r() - 0.5) * l * 0.4, sz = z - p * 0.18; // sortie d'escalier
      c.pose("voisin", boite(1.9, 2.1, 2, sx, h, sz), null, { trait: 35, teinte });
      c.pose("uni", boite(2.1, 0.08, 2.2, sx, h + 2.1, sz), null, { teinte: "#cdbfa8" });
      c.pose("boisVert", boite(0.78, 1.65, 0.05, sx, h, sz + 1.01));
      c.pose("voisin", cadreArc(0.8, 1.72, 0.1, 0.05), M4(sx, h, sz + 1), { teinte: "#fff6e6" });
      if (r() < 0.14) c.pose("voisin", new THREE.SphereGeometry(0.95, 18, 8, 0, 2 * PI, 0, PI / 2), M4(sx, h + 2.15, sz), { teinte: "#ffffff" });
    }
  }
  minaret(c, ...MINARET);
  c.zone = "";
}
