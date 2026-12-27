// Le décor des trois salles : tentures, niches garnies, appliques, étagères, fauteuils, gâteaux, verres.
import * as THREE from "three";
import { arc, boite, cadreArc, coussin, cordon, dossier, M4, matelas, tourne } from "./formes.js";

const PI = Math.PI, V3 = THREE.Vector3;
const FOND_NICHE = new THREE.ShapeGeometry(new THREE.Shape(arc(0.92, 1.45, -0.005, 0, 16)));
const VERRES = ["#7fd0b0", "#e07a6a", "#7fb4e0", "#f0c668", "#c79ae0"], GATEAUX = ["#d8953c", "#f3dfc0", "#e9a7b0", "#b8743a", "#cfe0b0"];

// Coussin gonflé, bordé d'un cordon, avec un gland à chaque coin
export function unCoussin(c, ton, l, h, p, m, bord = "dore", glands = false) {
  c.pose(ton, coussin(l, h, p), m);
  c.pose(bord, cordon(l, h), m);
  if (glands) for (const [a, b] of [[-1, -1], [1, -1]]) c.pose(bord, tourne([[0.006, 0.02], [0.017, 0], [0.013, -0.02], [0.022, -0.085]].reverse(), 7), m.clone().multiply(M4((a * l) / 2, (b * h) / 2, 0)));
}

export function bougie(c, m, h, r = 0.022) {
  c.pose("uni", tourne([[r, 0], [r * 1.02, h], [r * 0.7, h + 0.004], [0, h - 0.004]], 10), m, { teinte: "#f6ead2" });
  c.pose("uni", [[0.3, 0.9], [2.6, 0.72], [4.4, 0.82]].map(([a, k]) => new THREE.SphereGeometry(r * 0.32, 5, 4).scale(1, 2.6, 1).translate(Math.cos(a) * r, h * k, Math.sin(a) * r)), m, { teinte: "#fff6e4" });
  c.pose("flamme", new THREE.SphereGeometry(0.011, 7, 6).scale(1, 2.6, 1).translate(0, h + 0.032, 0), m);
  const o = new V3(0, h + 0.04, 0).applyMatrix4(m); c.lueur(o.x, o.y, o.z, 0.34, 1);
}

export function unVerre(c, m, i, k = 1.25) { // verre à thé : pied, taille fine, bord doré, menthe
  const g = m.clone().multiply(M4(0, 0, 0, i, 0, 0, k));
  c.pose("uni", tourne([[0, 0.006], [0.021, 0.008], [0.019, 0.035], [0.026, 0.066], [0, 0.066]], 12), g, { teinte: "#9a5413" });
  c.pose("uni", new THREE.OctahedronGeometry(0.012).scale(1.3, 0.4, 0.8), g.clone().multiply(M4(0.006, 0.07, 0)), { teinte: "#5f9a3c" });
  c.pose("verre", tourne([[0.024, 0], [0.029, 0.003], [0.023, 0.034], [0.033, 0.09]], 14), g, { teinte: VERRES[i % 5] });
  for (const [r, y] of [[0.033, 0.09], [0.0245, 0.044]]) c.pose("dore", new THREE.TorusGeometry(r, 0.0016, 3, 14).rotateX(PI / 2).translate(0, y, 0), g);
}

function unGateau(c, m, t, k = 1) {
  const g = m.clone().multiply(M4(0, 0, 0, t * 1.3, 0, 0, k));
  if (t % 3 === 0) { // losange aux amandes
    c.pose("uni", new THREE.CylinderGeometry(0.032, 0.035, 0.026, 4).scale(1.25, 1, 0.8).translate(0, 0.013, 0), g, { teinte: GATEAUX[0] });
    c.pose("uni", new THREE.SphereGeometry(0.011, 7, 5).scale(1.6, 0.6, 1).translate(0, 0.029, 0), g, { teinte: "#f6e3bf" });
  } else if (t % 3 === 1) { // corbeille glacée
    const p = [0, 1, 2, 3, 4, 5].map((i) => new THREE.SphereGeometry(0.015, 7, 5).translate(Math.cos((i * PI) / 3) * 0.021, 0.014, Math.sin((i * PI) / 3) * 0.021));
    c.pose("uni", p, g, { teinte: GATEAUX[1 + ((t >> 1) % 2)] });
    c.pose("uni", new THREE.SphereGeometry(0.014, 7, 5).translate(0, 0.024, 0), g, { teinte: "#d9b24c" });
  } else { // makrout
    c.pose("uni", boite(0.062, 0.028, 0.036), g, { teinte: GATEAUX[3] });
    c.pose("uni", boite(0.064, 0.009, 0.014, 0, 0.011), g, { teinte: "#5b2c14" });
  }
}

// Présentoir à deux étages, gâteaux rangés en couronne
export function presentoir(c, m, k = 1) {
  const g = m.clone().multiply(M4(0, 0, 0, 0, 0, 0, k));
  c.pose("dore", tourne([[0.07, 0], [0.05, 0.012], [0.014, 0.03], [0.012, 0.3], [0.02, 0.32], [0.006, 0.36], [0, 0.37]], 12), g);
  for (const [r, y, n] of [[0.17, 0.05, 11], [0.11, 0.2, 7]]) {
    c.pose("marbre", tourne([[0, y], [r * 0.8, y], [r, y + 0.018], [r * 0.99, y + 0.024], [r * 0.78, y + 0.008], [0, y + 0.008]], 22), g);
    c.pose("dore", new THREE.TorusGeometry(r, 0.003, 3, 22).rotateX(PI / 2).translate(0, y + 0.022, 0), g);
    for (let i = 0; i < n; i++) { const a = (i * 2 * PI) / n; unGateau(c, g.clone().multiply(M4(Math.cos(a) * r * 0.72, y + 0.01, Math.sin(a) * r * 0.72)), i + n); }
  }
}

export function assiette(c, m, n = 7) {
  c.pose("marbre", tourne([[0, 0.004], [0.07, 0.004], [0.115, 0.02], [0.112, 0.024], [0.07, 0.01], [0, 0.01]], 22), m);
  c.pose("dore", new THREE.TorusGeometry(0.113, 0.0025, 3, 22).rotateX(PI / 2).translate(0, 0.023, 0), m);
  for (let i = 0; i < n; i++) unGateau(c, m.clone().multiply(M4(i ? Math.cos(i * 1.047) * 0.062 : 0, i ? 0.011 : 0.036, i ? Math.sin(i * 1.047) * 0.062 : 0)), i, 0.95);
}

export function torchere(c, m, h = 1.35) { // chandelier de sol à trois branches
  c.pose("dore", tourne([[0.17, 0], [0.16, 0.03], [0.05, 0.07], [0.025, 0.14], [0.045, 0.2], [0.02, 0.26], [0.018, h * 0.55], [0.05, h * 0.6], [0.018, h * 0.65], [0.02, h - 0.03], [0.05, h]], 14), m);
  for (const [i, a] of [[0, 0], [1, 0.19], [2, -0.19]]) {
    if (i) c.pose("dore", new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new V3(0, h - 0.14, 0), new V3(a, h - 0.18, 0), new V3(a, h - 0.04, 0)), 8, 0.011, 6), m);
    const k = m.clone().multiply(M4(a, i ? h - 0.04 : h, 0));
    c.pose("dore", tourne([[0.012, 0], [0.05, 0.012], [0.046, 0.018], [0.02, 0.014]], 12), k);
    bougie(c, k.clone().multiply(M4(0, 0.012, 0)), 0.2 + (i ? 0 : 0.05), 0.018);
  }
}

export function applique(c, m) { // bras de lumière : platine, bras courbe, verrine
  c.pose("dore", [cadreArc(0.1, 0.3, 0.03, 0.015), new THREE.ShapeGeometry(new THREE.Shape(arc(0.1, 0.3, 0, 0, 8))).translate(0, 0, 0.008)], m);
  c.pose("dore", new THREE.TubeGeometry(new THREE.CubicBezierCurve3(new V3(0, 0.1, 0.01), new V3(0, 0.02, 0.1), new V3(0, 0.02, 0.17), new V3(0, 0.13, 0.17)), 10, 0.009, 6), m);
  const k = m.clone().multiply(M4(0, 0.13, 0.17));
  c.pose("dore", tourne([[0.012, 0], [0.055, 0.015], [0.05, 0.022]], 14), k);
  c.pose("verre", tourne([[0.04, 0.02], [0.055, 0.08], [0.04, 0.16], [0.048, 0.2]], 14), k, { teinte: "#ffe2ae" });
  bougie(c, k.clone().multiply(M4(0, 0.015, 0)), 0.08, 0.014);
  const o = new V3(0, 0.15, 0.03).applyMatrix4(k); c.lueur(o.x, o.y, o.z, 1.5, 1);
}

const VASES = [[[0.045, 0], [0.09, 0.05], [0.1, 0.13], [0.04, 0.22], [0.055, 0.27], [0.045, 0.27]], [[0.05, 0], [0.06, 0.02], [0.085, 0.09], [0.07, 0.15], [0.028, 0.2], [0.024, 0.28], [0.04, 0.31]], [[0.04, 0], [0.075, 0.03], [0.08, 0.12], [0.06, 0.16], [0.065, 0.17]]];
const EMAUX = ["#1f5f86", "#2c7a62", "#d8c69a", "#a8432f", "#24505f"];

export function niche(c, m, ton, i) {
  c.pose("stuc", cadreArc(0.92, 1.45, 0.12, 0.05), m, { trait: 40 });
  c.pose("dore", cadreArc(0.92, 1.45, 0.018, 0.062), m);
  c.pose(ton, FOND_NICHE, m.clone().multiply(M4(0, 0, 0.006)));
  for (const [y, w, d] of [[-0.03, 1.08, 0.2], [0.66, 0.9, 0.15]]) {
    c.pose("boisPeint", boite(w, 0.05, d, 0, y, d / 2 - 0.01), m, { trait: 35 });
    c.pose("dore", boite(w + 0.01, 0.012, 0.012, 0, y + 0.044, d - 0.008), m);
  }
  c.pose("uni", tourne(VASES[i % 3], 18), m.clone().multiply(M4(0.24, 0.02, 0.1, 0, 0, 0, 1.25)), { teinte: EMAUX[i % 5] });
  c.pose("laiton", tourne([[0.05, 0], [0.07, 0.015], [0.09, 0.07], [0.08, 0.13], [0.04, 0.18], [0.03, 0.24], [0.012, 0.28], [0, 0.31]], 18), m.clone().multiply(M4(-0.24, 0.02, 0.1, 0, 0, 0, 1.15)));
  c.pose("laiton", new THREE.TorusGeometry(0.07, 0.009, 6, 16, 3.6).rotateZ(-1.8).translate(-0.36, 0.16, 0.1), m);
  bougie(c, m.clone().multiply(M4(0, 0.02, 0.12)), 0.16, 0.024);
  for (let j = 0; j < 5; j++) if (j % 2) c.pose("uni", tourne(VASES[(i + j) % 3], 14), m.clone().multiply(M4(-0.3 + j * 0.15, 0.71, 0.07, 0, 0, 0, 0.72)), { teinte: EMAUX[(i + j) % 5] }); else unVerre(c, m.clone().multiply(M4(-0.3 + j * 0.15, 0.71, 0.08)), i + j, 1.5);
}

function tenture(c, m, l, h, ton) { // panneau brodé d'arcs, pendu à une tringle
  const g = new THREE.PlaneGeometry(l, h, 40, 6), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) a.setZ(i, 0.035 + Math.sin(a.getX(i) * 17) * 0.012 * (0.7 - a.getY(i) / h) + Math.sin(a.getX(i) * 5.3 + 1) * 0.008);
  g.computeVertexNormals();
  c.pose("haiti" + ton, g.translate(0, h / 2, 0), m, { uv: false });
  c.pose("dore", new THREE.CylinderGeometry(0.016, 0.016, l + 0.2, 8).rotateZ(PI / 2).translate(0, h + 0.015, 0.05), m);
  for (const s of [-1, 1]) c.pose("dore", new THREE.SphereGeometry(0.032, 10, 8), m.clone().multiply(M4(s * (l / 2 + 0.1), h + 0.015, 0.05)));
  for (let i = 0; i <= l / 0.115; i++) c.pose("dore", tourne([[0.014, -0.07], [0.008, -0.02], [0.012, -0.01], [0.004, 0]], 4), m.clone().multiply(M4(-l / 2 + i * 0.115, 0.005, 0.035)));
}

function etagere(c, m, L) { // planche peinte haute, plats dressés et dinanderie
  c.pose("boisPeint", boite(L, 0.045, 0.2, 0, 0, 0.09), m, { trait: 35 });
  c.pose("dore", boite(L, 0.012, 0.012, 0, 0.04, 0.19), m);
  const n = Math.round(L / 0.27);
  for (let i = 0; i < n; i++) {
    const x = -L / 2 + ((i + 0.5) * L) / n, k = m.clone().multiply(M4(x, 0.045, 0.08));
    if (i % 9 === 4) c.pose("laiton", tourne([[0.05, 0], [0.09, 0.05], [0.08, 0.12], [0.03, 0.17], [0.035, 0.21]], 16), k);
    else if (i % 3 === 2) c.pose("uni", tourne(VASES[i % 2 ? 0 : 2], 14), k.clone().multiply(M4(0, 0, 0, 0, 0, 0, 0.8)), { teinte: EMAUX[i % 5] });
    else c.pose(i % 3 ? "platCuivre" : "platPeint", tourne([[0, 0.018], [0.085, 0.012], [0.12, 0], [0.123, 0.006], [0.086, 0.022], [0, 0.028]], 22), k.clone().multiply(M4(0, 0.118, -0.03, 0, PI / 2 - 0.2)), { uv: "disque" });
  }
  for (let x = -L / 2 + 0.3; x < L / 2; x += 1.35) c.pose("boisPeint", new THREE.CylinderGeometry(0.018, 0.018, 0.2, 6).rotateX(0.8), m.clone().multiply(M4(x, -0.07, 0.07)));
}

// Un mur de fond entier : plus aucune surface nue au-dessus de la banquette
export function murDeFond(c, m, ton, style) {
  [-3, -1.5, 1.5, 3].forEach((s, i) => niche(c, m.clone().multiply(M4(s, 1.26, 0)), ton, i + style));
  if (style === 2) c.pose("tapis1", new THREE.PlaneGeometry(1.72, 1.46), m.clone().multiply(M4(0, 1.99, 0.03)), { uv: false }), c.pose("dore", new THREE.CylinderGeometry(0.018, 0.018, 1.86, 8).rotateZ(PI / 2), m.clone().multiply(M4(0, 2.74, 0.04)));
  else tenture(c, m.clone().multiply(M4(0, 1.34, 0)), 1.72, 1.4, style);
  for (const s of [-4.05, 4.05]) tenture(c, m.clone().multiply(M4(s, 1.34, 0)), 0.62, 1.4, style);
  for (const s of [-2.25, 2.25]) applique(c, m.clone().multiply(M4(s, 1.85, 0)));
  for (const s of [-2.25, 2.25]) c.pose("stuc", boite(0.2, 1.5, 0.025, s, 1.24, 0.004), m, { trait: 35 });
  etagere(c, m.clone().multiply(M4(0, 2.86, 0)), 8.6);
}

export function fauteuil(c, k) { // dossier arrondi et capitonné, bois doré sculpté
  const l = 0.8, h = 1.34, y = 0.52, z = -0.33, g = k.clone().multiply(M4(0, y, z, 0, -0.1)), { tissu, boutons, contour } = dossier(l, h);
  c.pose("ivoire", tissu, g);
  c.pose("dore", boutons.map((p) => new THREE.SphereGeometry(0.011, 7, 5).translate(...p)), g);
  c.pose("boisDore", new THREE.ShapeGeometry(new THREE.Shape(contour(0.03).map((p) => new THREE.Vector2(p.x, p.y)))).rotateY(PI).translate(0, 0, -0.01), g);
  c.pose("boisDore", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(contour(0.035)), 70, 0.036, 8), g);
  const perles = new THREE.CatmullRomCurve3(contour(0.002)).getSpacedPoints(46);
  c.pose("dore", perles.map((p) => new THREE.SphereGeometry(0.012, 5, 3).translate(p.x, p.y, 0.03)), g);
  // fleuron du sommet
  for (let i = -3; i <= 3; i++) c.pose("boisDore", new THREE.SphereGeometry(0.05, 9, 7).scale(0.42, 1.25 - Math.abs(i) * 0.12, 0.45).translate(0, 0.06, 0), g.clone().multiply(M4(0, h + 0.02, 0.01, 0, 0, -i * 0.42)));
  c.pose("dore", new THREE.SphereGeometry(0.026, 10, 8), g.clone().multiply(M4(0, h + 0.03, 0.035)));
  // assise, ceinture, pieds tournés, accoudoirs
  c.pose("ivoire", matelas(0.84, 0.19, 0.74), k.clone().multiply(M4(0, 0.4, 0.04)));
  c.pose("dore", cordon(0.86, 0.76, 0.011).rotateX(PI / 2), k.clone().multiply(M4(0, 0.41, 0.04)));
  c.pose("boisDore", [boite(0.92, 0.12, 0.06, 0, 0.28, 0.39), boite(0.06, 0.12, 0.76, -0.43, 0.28, 0.02), boite(0.06, 0.12, 0.76, 0.43, 0.28, 0.02)], k, { trait: 35 });
  for (let i = -2; i <= 2; i++) c.pose("dore", new THREE.SphereGeometry(0.03, 8, 6).scale(1.5, 0.8, 0.4), k.clone().multiply(M4(i * 0.17, 0.34, 0.425)));
  for (const [a, b] of [[-0.42, -0.33], [0.42, -0.33], [-0.42, 0.38], [0.42, 0.38]]) c.pose("boisDore", tourne([[0.03, 0], [0.045, 0.05], [0.02, 0.1], [0.045, 0.2], [0.035, 0.29]], 10), k.clone().multiply(M4(a, 0, b)));
  for (const s of [-1, 1]) {
    c.pose("boisDore", new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(s * 0.42, 0.98, -0.34), new V3(s * 0.45, 0.86, -0.1), new V3(s * 0.46, 0.83, 0.26), new V3(s * 0.46, 0.78, 0.4), new V3(s * 0.45, 0.6, 0.36), new V3(s * 0.43, 0.4, 0.38)]), 30, 0.03, 8), k);
    c.pose("ivoire", new THREE.SphereGeometry(1, 14, 8).scale(0.055, 0.04, 0.2), k.clone().multiply(M4(s * 0.456, 0.875, 0.06)));
  }
  unCoussin(c, "bordeaux", 0.42, 0.32, 0.2, k.clone().multiply(M4(0, 0.75, -0.1, 0, -0.28)), "dore", true);
}
