// La maison : murs, arcades, plafonds, portes. Tout vient de donnees.js.
import { COTES, LAMPES, MURS, REP } from "./donnees.js";
import { boite, cadreArc, Chantier, colonne, intrados, M4, mur, tourne, arc, uvTour } from "./formes.js";
import * as THREE from "three";
import { poserMedina } from "./medina.js";

const { P, I, O, bord } = REP;
export const zoneDe = (x, z) => (z > bord ? "dehors" : z > I ? (Math.abs(x) > 2 ? "reserve" : "murs") : z < -I ? (Math.abs(x) > 4.7 ? "reserve" : "the") : x > I ? "maries" : x < -I ? "henne" : "patio");
const H = COTES.hauteur, TOIT = H + 0.3;

function poserMurs(c) {
  for (const w of MURS) {
    const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], L = Math.hypot(dx, dz), ry = -Math.atan2(dz, dx), m = M4(w.a[0], 0, w.a[1], ry);
    const ep = w.id.startsWith("ref") || w.id.startsWith("skifa") ? 0.3 : COTES.mur, haut = w.ext ? TOIT + COTES.acrotere : H;
    c.pose(w.ext ? "facade" : "chaux", mur(L, haut, ep, w.trous), m, { trait: 35 });
    const portes = w.trous.filter((t) => t.arc);
    for (const [i, cote] of [[0, 1], [1, -1]]) {
      const z = cote * (ep / 2);
      if (w.zellige[i]) {
        // soubassement de faïence, coupé aux portes
        let s = 0;
        for (const t of [...portes, { s: L + 9, l: 0 }]) {
          const f = Math.min(L, t.s - t.l / 2 - 0.2);
          if (f - s > 0.15) {
            c.pose("faience", boite(f - s, 1.12, 0.03, (s + f) / 2, 0.02, z), m);
            c.pose("boisVert", boite(f - s, 0.06, 0.055, (s + f) / 2, 1.14, z), m, { trait: 35 });
          }
          s = t.s + t.l / 2 + 0.2;
        }
        c.pose("stuc", boite(L, 0.24, 0.05, L / 2, H - 0.42, z), m, { trait: 35 });
      }
      for (const t of portes) c.pose(w.ext && i ? "marbre" : "stuc", cadreArc(t.l, t.h, 0.19, 0.045), m.clone().multiply(M4(t.s, 0, cote > 0 ? z : z - 0.045)), { trait: 40 });
      for (const t of w.trous.filter((q) => !q.arc)) {
        const cadre = [boite(t.l + 0.2, 0.09, 0.09, t.s, t.h, z), boite(t.l + 0.26, 0.07, 0.14, t.s, t.bas - 0.07, z), boite(0.1, t.h - t.bas, 0.09, t.s - t.l / 2 - 0.05, t.bas, z), boite(0.1, t.h - t.bas, 0.09, t.s + t.l / 2 + 0.05, t.bas, z)];
        c.pose("boisVert", cadre, m, { trait: 35 });
      }
    }
    for (const t of w.trous.filter((q) => !q.arc)) {
      // moucharabieh : croisillons de bois tourné
      const n = Math.round(t.l / 0.11), k = Math.round((t.h - t.bas) / 0.11);
      for (let i = 1; i < n; i++) c.pose("boisClair", boite(0.022, t.h - t.bas, 0.03, t.s - t.l / 2 + (i * t.l) / n, t.bas), m);
      for (let i = 1; i < k; i++) c.pose("boisClair", boite(t.l, 0.022, 0.03, t.s, t.bas + (i * (t.h - t.bas)) / k), m);
    }
    for (const t of portes) c.pose("stucDouble", intrados(t.l, t.h, ep), m.clone().multiply(M4(t.s, 0, 0)), { uv: false });
    for (const t of portes) c.pose("marbre", boite(t.l + 0.1, 0.05, ep + 0.16, t.s, 0), m, { trait: 35 }); // seuil
  }
}

function poserArcades(c) {
  const n = COTES.travees, e = COTES.patio / n, base = 2.05, trous = Array.from({ length: n }, (_, i) => ({ s: (i + 0.5) * e, l: COTES.arc - 0.1, h: 1.08, arc: true }));
  const [brut, ...col] = colonne(base), fut = uvTour(brut, 0.7, base);
  for (let k = 0; k < 4; k++) {
    const r = (k * Math.PI) / 2, tour = new THREE.Matrix4().makeRotationY(r), m = tour.clone().multiply(M4(-P, base, P));
    c.pose("chaux", mur(COTES.patio, H - base, 0.28, trous), m, { trait: 35 });
    for (let i = 0; i < n; i++) {
      for (const z of [0.14, -0.175]) c.pose("stuc", cadreArc(COTES.arc - 0.1, 1.08, 0.1, 0.035), m.clone().multiply(M4((i + 0.5) * e, 0, z)), { trait: 40 });
      const pied = tour.clone().multiply(M4(-P + i * e, 0, P));
      c.pose("marbre", col, pied);
      c.pose("marbre", fut, pied, { uv: false });
      // cabochon de faïence entre deux arcs
      for (const z of [0.145, -0.145]) c.pose("faience", new THREE.CylinderGeometry(0.13, 0.13, 0.03, 8).rotateX(Math.PI / 2), m.clone().multiply(M4(i * e, 0.92, z)), { trait: 40 });
    }
    for (const z of [0.15, -0.15]) c.pose("stuc", boite(COTES.patio, 0.26, 0.05, P, H - base - 0.3, z), m, { trait: 35 });
    // corbeaux de bois, avant-toit de tuiles vertes, puis balustrade tournée
    for (let i = 0; i <= 30; i++) c.pose("bois", boite(0.09, 0.11, 0.62, -P + (i * COTES.patio) / 30, H + 0.02, P - 0.24), tour);
    c.pose("bois", boite(COTES.patio + 0.1, 0.05, 0.62, 0, H + 0.13, P - 0.26), tour, { trait: 35 });
    const tuile = new THREE.CylinderGeometry(0.075, 0.085, 0.5, 8, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2);
    for (let i = 0; i < 58; i++) c.pose("tuile", tuile, tour.clone().multiply(M4(-P + 0.3 + i * 0.147, H + 0.25, P - 0.32, 0, 0.32)));
    c.pose("bois", boite(COTES.patio + 0.3, 0.07, 0.11, 0, TOIT + 0.86, P + 0.12), tour, { trait: 35 });
    c.pose("bois", boite(COTES.patio + 0.3, 0.06, 0.09, 0, TOIT + 0.06, P + 0.12), tour);
    const balustre = tourne([[0.022, 0], [0.036, 0.1], [0.018, 0.2], [0.042, 0.38], [0.018, 0.56], [0.034, 0.66], [0.02, 0.76]], 7);
    for (let i = 0; i < 52; i++) c.pose("bois", balustre, tour.clone().multiply(M4(-P + 0.09 + i * 0.173, TOIT + 0.1, P + 0.12)));
  }
}

function poserSols(c) {
  c.pose("zellige", boite(COTES.patio - 0.3, 0.02, COTES.patio - 0.3));
  for (let k = 0; k < 4; k++) {
    const t = new THREE.Matrix4().makeRotationY((k * Math.PI) / 2);
    c.pose("marbre", boite(COTES.patio + 0.36, 0.035, 0.36, 0, 0, P), t, { trait: 35 });
    c.pose("tomettes", boite(k % 2 ? 2 * P + 0.25 : 2 * I - 0.05, 0.02, I - P - 0.15, 0, 0, (I + P) / 2 + 0.05), t);
    c.pose("tomettes", boite(k % 2 ? 2 * I : 2 * O, 0.021, O - I, 0, 0, (O + I) / 2), t);
    // plafonds : planches et poutres rondes ; dessus : terrasse
    const L = k % 2 ? 2 * P - 0.1 : 2 * O + 0.1, prof = O - P + 0.1;
    c.pose("boisClair", boite(L, 0.05, prof, 0, H, (O + P) / 2), t);
    c.pose("plafond", boite(k % 2 ? 2 * I : 2 * O, 0.012, O - I, 0, H - 0.014, (O + I) / 2), t);
    c.pose("tomettes", boite(L, 0.2, prof + 0.1, 0, H + 0.1, (O + P) / 2 + 0.02), t, { trait: 35 });
    for (let x = -O + 0.6; x < O; x += 0.42) {
      const g = Math.abs(x) < I ? 1 : 0;
      if (g) c.pose("bois", new THREE.CylinderGeometry(0.062, 0.07, I - P, 7).rotateX(Math.PI / 2), t.clone().multiply(M4(x, H - 0.05, (I + P) / 2)));
      if (Math.abs(x) < I) c.pose("boisPeint", new THREE.CylinderGeometry(0.062, 0.07, O - I, 8).rotateX(Math.PI / 2), t.clone().multiply(M4(x, H - 0.05, (O + I) / 2)));
    }
  }
}

function poserDehors(c) {
  c.pose("sol", new THREE.PlaneGeometry(156, 156).rotateX(-Math.PI / 2).translate(0, -0.012, 0));
  // pavés de la ruelle devant la porte
  let g = 5;
  const r = () => (g = (g * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j < 34; j++) for (let i = -14; i < 14; i++) {
    const x = (i + (j % 2) / 2) * 0.52 + 0.26, z = bord + 0.62 + j * 0.37;
    if (r() < 0.95) c.pose("pierre", boite(0.47 + r() * 0.03, 0.035 + r() * 0.03, 0.32, x, -0.02, z), M4(0, 0, 0, (r() - 0.5) * 0.006));
  }
  c.pose("marbre", [boite(2.6, 0.14, 0.5, 0, -0.02, bord + 0.25), boite(2.1, 0.05, 0.3, 0, 0.1, bord + 0.13)], null, { trait: 35 });
  // kbou : avancée portée par des rondins, comme dans la Casbah
  c.pose("facade", boite(4.4, 1.35, 0.75, 0, 3.45, bord + 0.36), null, { trait: 35 });
  c.pose("boisVert", [boite(0.9, 0.8, 0.05, -1.1, 3.75, bord + 0.75), boite(0.9, 0.8, 0.05, 1.1, 3.75, bord + 0.75)], null, { trait: 35 });
  for (const s of [-1.1, 1.1]) for (let i = 0; i < 8; i++) c.pose("boisClair", [boite(0.025, 0.72, 0.04, s - 0.36 + i * 0.103, 3.79, bord + 0.785), boite(0.76, 0.025, 0.04, s, 3.8 + i * 0.098, bord + 0.785)]);
  for (let i = 0; i < 11; i++) {
    c.pose("bois", new THREE.CylinderGeometry(0.055, 0.062, 0.98, 8).rotateX(0.95), M4(-2.05 + i * 0.41, 3.12, bord + 0.36), { trait: 0 });
    c.pose("bois", new THREE.CylinderGeometry(0.055, 0.055, 0.9, 8).rotateX(Math.PI / 2), M4(-2.05 + i * 0.41, 3.41, bord + 0.42));
  }
  c.pose("tuile", boite(4.6, 0.07, 0.95, 0, 4.8, bord + 0.4), M4(0, 0, 0));
  // terrasse : sortie d'escalier, bancs maçonnés
  c.pose("facade", mur(2.4, 2.1, 1.9, [{ s: 1.2, l: 0.85, h: 1.75, arc: true }]), M4(6.6, TOIT, -8.4), { trait: 35 });
  c.pose("tuile", new THREE.SphereGeometry(0.95, 24, 10, 0, 7, 0, 1.57), M4(7.8, TOIT + 2.1, -8.4), { trait: 0 });
  c.pose("faience", [boite(5, 0.42, 0.55, -6.6, TOIT, -9.8), boite(0.55, 0.42, 5, -9.8, TOIT, -6.6)], null, { trait: 35 });
  c.pose("vert", [boite(4.9, 0.12, 0.5, -6.6, TOIT + 0.42, -9.8), boite(0.5, 0.12, 4.9, -9.8, TOIT + 0.42, -6.6)]);
  // guirlandes de fête au-dessus du patio
  for (const [a, b] of [[[-P, -P], [P, P]], [[P, -P], [-P, P]], [[-P, 0], [P, 0]], [[0, -P], [0, P]]]) {
    const n = 22, pt = (t) => new THREE.Vector3(a[0] + (b[0] - a[0]) * t, TOIT + 0.95 - 1.1 * 4 * t * (1 - t) * 0.5, a[1] + (b[1] - a[1]) * t);
    c.pose("bois", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => pt(i / 12))), 40, 0.007, 4));
    for (let i = 1; i < n; i++) if (i !== n / 2) { const p = pt(i / n); c.pose("flamme", new THREE.SphereGeometry(0.032, 6, 4), M4(p.x, p.y - 0.06, p.z)); c.pose("laiton", new THREE.CylinderGeometry(0.014, 0.02, 0.04, 6), M4(p.x, p.y - 0.02, p.z)); }
  }
}

export function lanterne(c, x, y, z, k = 1, haut = H - y) {
  const m = M4(x, y, z, 0.4, 0, 0, k), lp = (a, r) => boite(0.012, 0.3, 0.012, Math.cos(a) * r, -0.15, Math.sin(a) * r);
  c.pose("laiton", tourne([[0.02, 0.36], [0.05, 0.33], [0.035, 0.29], [0.1, 0.24], [0.19, 0.16], [0.2, 0.15], [0.17, 0.15]], 8), m);
  c.pose("laiton", tourne([[0.165, -0.15], [0.18, -0.17], [0.12, -0.24], [0.04, -0.3], [0.05, -0.33], [0.01, -0.38]], 8), m);
  for (let i = 0; i < 16; i++) c.pose("laiton", lp((i * Math.PI) / 8, i % 2 ? 0.158 : 0.168), m);
  for (const h of [-0.06, 0.05]) c.pose("laiton", new THREE.TorusGeometry(0.162, 0.008, 5, 16).rotateX(Math.PI / 2).translate(0, h, 0), m);
  c.lueur(x, y, z, 1.5 * k, 1);
  c.pose("lampe", new THREE.CylinderGeometry(0.145, 0.145, 0.3, 12, 1, true), m);
  c.pose("laiton", new THREE.CylinderGeometry(0.008, 0.008, Math.max(0.05, haut / k - 0.34), 5).translate(0, 0.36 + (haut / k - 0.34) / 2, 0), m);
}

// Deux vantaux cloutés : renvoie deux chantiers dont l'origine est le gond
export function vantaux(l, h) {
  return [-1, 1].map((s) => {
    const c = new Chantier(), pts = arc(l, h).filter((p) => p.x * s >= -0.001).map((p) => new THREE.Vector2(p.x - (s * l) / 2, p.y));
    pts.push(new THREE.Vector2((-s * l) / 2, h), new THREE.Vector2((-s * l) / 2, 0));
    const contour = s < 0 ? pts : pts.reverse();
    const tri = new THREE.Shape(s < 0 ? contour : contour);
    c.pose("boisVert", new THREE.ExtrudeGeometry(tri, { depth: 0.07, bevelEnabled: false }).translate(0, 0, -0.035), null, { trait: 35 });
    const cx = (-s * l) / 4;
    for (const y of [0.14, 0.86, 1.52]) for (const z of [0.05, -0.05]) {
      const hh = y > 1.5 ? 0.5 : 0.6;
      c.pose("bois", [boite(l / 2 - 0.2, 0.05, 0.035, cx, y, z), boite(l / 2 - 0.2, 0.05, 0.035, cx, y + hh, z), boite(0.05, hh, 0.035, cx - l / 4 + 0.13, y, z), boite(0.05, hh, 0.035, cx + l / 4 - 0.13, y, z)], null, { trait: 35 });
      for (let i = 0; i < 4; i++) c.pose("laiton", new THREE.SphereGeometry(0.02, 7, 5), M4(cx + (i - 1.5) * 0.13, y + hh / 2, z * 0.85));
      for (let i = 0; i < 3; i++) c.pose("laiton", new THREE.SphereGeometry(0.02, 7, 5), M4(cx, y + hh / 2 + (i - 1) * 0.15, z * 0.85));
    }
    for (let y = 0.1; y < 2.05; y += 0.105) for (const u of [0.05, l / 2 - 0.05]) c.pose("laiton", new THREE.SphereGeometry(0.014, 6, 4), M4(-s * u, y, 0.037));
    c.pose("laiton", new THREE.TorusGeometry(0.075, 0.013, 7, 20), M4(cx, 1.38, 0.075));
    c.pose("laiton", tourne([[0.055, 0], [0.05, 0.014], [0.02, 0.022], [0.018, 0.04]], 12).rotateX(Math.PI / 2), M4(cx, 1.45, 0.036));
    return c;
  });
}

export function construireMaison(c, petit) {
  c.zone = "sols"; poserSols(c);
  c.zone = "murs"; poserMurs(c);
  c.zone = "patio"; poserArcades(c);
  c.zone = "dehors"; poserDehors(c);
  poserMedina(c, petit);
  for (const [x, y, z] of LAMPES) { c.zone = zoneDe(x, z); lanterne(c, x, y, z); }
  c.zone = "dehors";
  for (const s of [-1, 1]) lanterne(c, s * 1.55, 2.35, bord + 0.3, 0.9, 0.75);
}
