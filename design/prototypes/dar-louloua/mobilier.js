// Meubles, plantes et eau. Les positions viennent de donnees.js.
import * as THREE from "three";
import { COTES, MEUBLES, REP } from "./donnees.js";
import { boite, M4, matelas, rideau, tourne } from "./formes.js";
import { assiette, bougie, fauteuil, murDeFond, presentoir, torchere, unCoussin, unVerre } from "./decor.js";
import { zoneDe } from "./maison.js";
import { hasard } from "./textures.js";
import { U, coupe } from "./matiere.js";

const { P, I, O } = REP, PI = Math.PI;
const boule = (r, a = 12, b = 8) => new THREE.SphereGeometry(r, a, b);
const PLATEAU = tourne([[0, 0], [0.86, 0], [0.9, 0.02], [0.98, 0.035], [1, 0.05], [0.985, 0.055], [0.95, 0.04], [0.9, 0.028], [0, 0.024]], 40);

const poser = {
  sedari(c, o, m) {
    c.pose("bois", [boite(o.l, 0.26, o.p), ...Array.from({ length: Math.round(o.l / 0.62) }, (_, i, n = Math.round(o.l / 0.62)) => boite(o.l / n - 0.09, 0.15, 0.03, -o.l / 2 + ((i + 0.5) * o.l) / n, 0.055, o.p / 2))], m, { trait: 35 });
    c.pose(o.ton, matelas(o.l, 0.21, o.p + 0.03), m.clone().multiply(M4(0, 0.26, 0)));
    c.pose("or", boite(o.l + 0.01, 0.025, o.p + 0.05, 0, 0.27), m);
    const n = Math.round(o.l / 0.56);
    for (let i = 0; i < n; i++) {
      const x = -o.l / 2 + ((i + 0.5) * o.l) / n;
      unCoussin(c, ["ivoire", o.ton, "or"][i % 3], 0.56, 0.46, 0.27, m.clone().multiply(M4(x, 0.7, -o.p / 2 + 0.16, 0, -0.2, (i % 2 ? 1 : -1) * 0.03)), "dore");
      if (i % 4 === 1) unCoussin(c, i % 8 === 1 ? "bordeaux" : "ivoire", 0.36, 0.31, 0.21, m.clone().multiply(M4(x + 0.24, 0.63, -o.p / 2 + 0.38, 0.25, -0.35, 0.1)), "dore", true);
    }
  },
  trone(c, o, m) {
    for (const s of [-1, 1]) { fauteuil(c, m.clone().multiply(M4(s * 0.54, 0, 0))); torchere(c, m.clone().multiply(M4(s * 1.36, 0, 0.05)), 1.42); }
    // guéridon : corbeille de dragées et deux verres
    c.pose("boisDore", tourne([[0.13, 0], [0.05, 0.05], [0.03, 0.25], [0.05, 0.45], [0.17, 0.55], [0.17, 0.57], [0, 0.57]], 18), m.clone().multiply(M4(0, 0, 0.5)));
    const t = m.clone().multiply(M4(0, 0.572, 0.5));
    presentoir(c, t.clone().multiply(M4(0, 0, -0.02)), 0.72);
  },
  tapis(c, o, m) {
    const g = new THREE.PlaneGeometry(o.l, o.p, 40, 8).rotateX(-PI / 2).translate(0, 0.034, 0);
    c.pose("tapis" + o.ton, g, m, { uv: false });
    for (const s of [-1, 1]) for (let i = 0; i < o.p / 0.035; i++) c.pose("ivoire", boite(0.09, 0.006, 0.012, s * (o.l / 2 + 0.045), 0.024, -o.p / 2 + 0.02 + i * 0.035), m);
  },
  pouf(c, o, m) {
    const g = new THREE.SphereGeometry(o.r, 32, 12), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const t = Math.atan2(a.getZ(i), a.getX(i)), k = 1 - 0.05 * Math.pow(Math.abs(Math.cos(t * 5)), 8); a.setXYZ(i, a.getX(i) * k, a.getY(i) * 0.62 + o.r * 0.6, a.getZ(i) * k); }
    g.computeVertexNormals();
    c.pose(o.x > 0 ? "bordeaux" : "vert", g, m);
    c.pose("or", new THREE.TorusGeometry(o.r * 0.98, 0.012, 6, 32).rotateX(PI / 2).translate(0, o.r * 0.6, 0), m);
  },
  plateau(c, o, m) {
    c.pose("bois", [0, 1, 2, 3].map((i) => boite(0.04, 0.42, 0.04, Math.cos((i * PI) / 2) * 0.2, 0, Math.sin((i * PI) / 2) * 0.2)), m, { trait: 35 });
    c.pose("laiton", PLATEAU, m.clone().multiply(M4(0, 0.42, 0, 0, 0, 0, [o.r, 0.7, o.r])), { trait: 30 });
    service(c, m.clone().multiply(M4(0, 0.445, 0)), 3, 0.55);
  },
  the(c, o, m) {
    c.pose("bois", tourne([[0.3, 0], [0.32, 0.05], [0.14, 0.1], [0.1, 0.22], [0.2, 0.34]], 8), m, { trait: 35 });
    c.pose("laiton", PLATEAU, m.clone().multiply(M4(0, 0.35, 0, 0, 0, 0, [o.r, 0.8, o.r])), { trait: 30 });
    service(c, m.clone().multiply(M4(0, 0.375, 0)), 8, 1);
  },
  henne(c, o, m) {
    c.pose("bois", tourne([[0.28, 0], [0.3, 0.05], [0.12, 0.1], [0.1, 0.24], [0.18, 0.32]], 8), m, { trait: 35 });
    c.pose("laiton", PLATEAU, m.clone().multiply(M4(0, 0.33, 0, 0, 0, 0, [o.r, 0.9, o.r])), { trait: 30 });
    const t = m.clone().multiply(M4(0, 0.36, 0));
    c.pose("laiton", tourne([[0.05, 0], [0.12, 0.02], [0.16, 0.09], [0.155, 0.095], [0.1, 0.05]], 20), t);
    c.pose("vert", tourne([[0.14, 0.06], [0.1, 0.085], [0.04, 0.115], [0, 0.12]], 16), t);
    gravure(c, 0.54, m.clone().multiply(M4(0, 0.3585, 0)));
    c.pose("dore", new THREE.TorusGeometry(0.157, 0.006, 5, 30).rotateX(PI / 2).translate(0, 0.092, 0), t);
    for (let i = 0; i < 9; i++) {
      const a = (i * 2 * PI) / 9, r = 0.45, k = t.clone().multiply(M4(Math.cos(a) * r, 0, Math.sin(a) * r));
      c.pose("dore", tourne([[0.05, 0], [0.055, 0.01], [0.018, 0.03], [0.016, 0.055], [0.034, 0.066], [0.03, 0.074], [0.02, 0.07]], 12), k);
      bougie(c, k.clone().multiply(M4(0, 0.066, 0)), 0.12 + (i % 3) * 0.05, 0.021);
    }
    for (const a of [0.35, 2.45, 4.55]) assiette(c, t.clone().multiply(M4(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3, a, 0, 0, 0.85)), 6);
    const r = hasard(3);
    for (let i = 0; i < 26; i++) { const a = r() * 7, d = 0.2 + r() * 0.16; c.pose(i % 3 ? "ivoire" : "bordeaux", new THREE.SphereGeometry(0.022, 6, 4).scale(1, 0.35, 0.7), t.clone().multiply(M4(Math.cos(a) * d, 0.012, Math.sin(a) * d, a))); }
  },
  coffre(c, o, m) {
    c.pose("bois", [boite(o.l, 0.5, o.p, 0, 0.08), boite(o.l + 0.06, 0.09, o.p + 0.05, 0, 0.58), boite(o.l + 0.04, 0.08, o.p + 0.04)], m, { trait: 35 });
    for (const x of [-0.5, 0, 0.5]) { c.pose("laiton", boite(0.06, 0.58, 0.012, x, 0.08, o.p / 2 + 0.004), m); for (let y = 0.13; y < 0.6; y += 0.09) c.pose("laiton", boule(0.013, 6, 4), m.clone().multiply(M4(x, y, o.p / 2 + 0.012))); }
    c.pose("bordeaux", [0, 1, 2].map((i) => matelas(0.5, 0.09, 0.36).translate(-0.3, 0.67 + i * 0.09, 0)), m);
    c.pose("laiton", tourne([[0.08, 0.67], [0.13, 0.75], [0.11, 0.86], [0.04, 0.95], [0.06, 1], [0.05, 1.01]], 18), m.clone().multiply(M4(0.35, 0, 0)));
  },
  pot(c, o, m) {
    const k = 0.75 + ((Math.abs(o.x * 7.3) % 1) * 0.6);
    c.pose("poterie", tourne([[0.12, 0], [0.2, 0.06], [0.29, 0.28], [0.28, 0.42], [0.17, 0.58], [0.12, 0.64], [0.16, 0.7], [0.155, 0.72], [0.1, 0.66]], 22), m.clone().multiply(M4(0, 0, 0, o.x, 0, 0, [1, k, 1])), { trait: 0 });
    for (const y of [0.3, 0.36]) c.pose("faience", new THREE.TorusGeometry(0.288, 0.012, 5, 24).rotateX(PI / 2).translate(0, y * k, 0), m);
  },
  jarre(c, o, m) {
    c.pose("poterie", tourne([[0.2, 0], [0.24, 0.05], [0.34, 0.2], [0.4, 0.42], [0.38, 0.55], [0.42, 0.6], [0.43, 0.64], [0.38, 0.65], [0.36, 0.58], [0, 0.57]], 26), m, { trait: 35 });
    c.pose("faience", new THREE.CylinderGeometry(0.405, 0.392, 0.13, 26, 1, true).translate(0, 0.42, 0), m);
  },
  fontaine(c, o, m) {
    const oct = (r) => Array.from({ length: 8 }, (_, i) => new THREE.Vector2(Math.sin((i * PI) / 4 + PI / 8) * r, Math.cos((i * PI) / 4 + PI / 8) * r));
    const bague = (r0, r1, h, y) => { const s = new THREE.Shape(oct(r0)); s.holes.push(new THREE.Path(oct(r1))); return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }).rotateX(-PI / 2).translate(0, y, 0); };
    c.pose("marbre", [bague(1.3, 1.02, 0.07, 0.02), bague(1.2, 0.98, 0.09, 0.46)], m, { trait: 35 });
    c.pose("faience", bague(1.13, 1, 0.36, 0.09), m, { trait: 35 });
    c.pose("zellige", new THREE.CylinderGeometry(1.02, 1.02, 0.02, 8).translate(0, 0.1, 0), m);
    c.pose("marbre", tourne([[0.2, 0.1], [0.21, 0.2], [0.11, 0.28], [0.075, 0.5], [0.1, 0.66], [0.08, 0.74], [0.12, 0.8], [0.36, 0.9], [0.46, 0.985], [0.45, 1.0], [0.34, 0.95], [0.06, 0.93], [0.045, 1.06], [0.07, 1.12], [0.03, 1.17]], 32), m, { trait: 0 });
    for (let i = 0; i < 16; i++) c.pose("marbre", new THREE.SphereGeometry(0.05, 8, 6).scale(1, 1.5, 0.6), m.clone().multiply(M4(Math.sin((i * PI) / 8) * 0.41, 0.93, Math.cos((i * PI) / 8) * 0.41, (i * PI) / 8)));
  },
};

const THEIERE = [[0.05, 0], [0.075, 0.015], [0.1, 0.07], [0.09, 0.13], [0.05, 0.19], [0.055, 0.2], [0.03, 0.24], [0.012, 0.27], [0.02, 0.29], [0, 0.31]];
function theiere(c, q) {
  c.pose("laiton", tourne(THEIERE, 24), q);
  c.pose("dore", new THREE.TorusGeometry(0.099, 0.004, 5, 28).rotateX(PI / 2).translate(0, 0.075, 0), q);
  c.pose("dore", new THREE.TorusGeometry(0.065, 0.009, 6, 16, 3.6).rotateZ(-1.8).translate(-0.095, 0.125, 0), q);
  c.pose("laiton", new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.08, 0.06, 0), new THREE.Vector3(0.15, 0.08, 0), new THREE.Vector3(0.17, 0.2, 0)), 8, 0.013, 7), q);
}
// Dessus de plateau gravé : rosace centrée
const gravure = (c, r, m) => c.pose("grave", new THREE.CircleGeometry(r, 40).rotateX(-PI / 2), m, { uv: false });

function service(c, m, verres, k) {
  gravure(c, k === 1 ? 0.62 : 0.36, m.clone().multiply(M4(0, 0.003, 0)));
  theiere(c, m.clone().multiply(M4(k === 1 ? -0.14 : -0.12, 0, k === 1 ? 0.1 : 0, 0.6, 0, 0, k * 0.5 + 0.6)));
  if (k === 1) {
    presentoir(c, m.clone().multiply(M4(0.16, 0, -0.14)), 1.15);
    for (let i = 0; i < 3; i++) { const a = 0.35 + (i * 2 * PI) / 3; assiette(c, m.clone().multiply(M4(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45, a))); }
  }
  for (let i = 0; i < verres; i++) { const a = (k === 1 ? 0.95 : -0.7) + (i * (k === 1 ? 2 * PI : 2.2)) / verres, r = k === 1 ? 0.44 + (i % 2) * 0.08 : 0.24; unVerre(c, m.clone().multiply(M4(Math.cos(a) * r, 0, Math.sin(a) * r)), i, k === 1 ? 1.8 : 1.4); }
}

// Feuillages en instances : une feuille pliée, répétée
function semis(mat, geo, liste, groupe) {
  const o = new THREE.InstancedMesh(geo, mat, liste.length), t = new THREE.Color();
  liste.forEach(([m, c], i) => { o.setMatrixAt(i, m); o.setColorAt(i, t.set(c)); });
  o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
  groupe.add(o);
  return o;
}
function feuille(l, w) {
  const g = new THREE.BufferGeometry();
  const v = [0, 0, 0, w, l * 0.45, 0.25 * w, 0, l, 0, 0, 0, 0, 0, l, 0, -w, l * 0.45, 0.25 * w];
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  return g;
}
function fleur() {
  const v = [];
  for (let i = 0; i < 5; i++) { const a = (i * 2 * PI) / 5, p = (d, r, z) => [Math.sin(a + d) * r, Math.cos(a + d) * r, z]; v.push(...p(0, 0, 0), ...p(0.36, 0.028, 0.006), ...p(0, 0.046, 0.012), ...p(0, 0, 0), ...p(0, 0.046, 0.012), ...p(-0.36, 0.028, 0.006)); }
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  return g;
}

export function planter(c, mats, groupe, petit = false) {
  const r = hasard(77), F = [], J = [], B = [], G = [], verts = ["#3f6b2a", "#54803a", "#2f5524", "#6d9444", "#476f33"], ton = () => verts[(r() * 5) | 0];
  const au = (x, y, z, s = 1) => M4(x, y, z, r() * 7, r() * 2.4 - 0.6, r() * 2 - 1, s * (0.7 + r() * 0.6));
  for (const o of MEUBLES.filter((q) => q.plante)) {
    c.zone = zoneDe(o.x, o.z);
    if (o.plante === "oranger") {
      c.pose("bois", new THREE.CylinderGeometry(0.028, 0.04, 0.95, 8).translate(o.x, 1, o.z));
      const boules = Array.from({ length: 9 }, () => [o.x + (r() - 0.5) * 0.62, 1.55 + r() * 0.55, o.z + (r() - 0.5) * 0.62, 0.2 + r() * 0.16]);
      for (let i = 0; i < 620; i++) {
        const [x, y, z, q] = boules[(r() * 9) | 0], a = r() * 7, e = Math.acos(2 * r() - 1), d = q * (0.65 + 0.45 * r());
        F.push([au(x + Math.sin(e) * Math.cos(a) * d, y + Math.cos(e) * d, z + Math.sin(e) * Math.sin(a) * d, 1.15), ton()]);
      }
      for (let i = 0; i < 15; i++) { const [x, y, z, q] = boules[i % 9], a = r() * 7; c.pose("orange", boule(0.042, 12, 8), M4(x + Math.cos(a) * q, y - q * 0.3, z + Math.sin(a) * q)); }
    } else {
      // jasmin : monte de la jarre jusqu'à l'avant-toit, puis file le long de l'arcade
      const dehors = Math.abs(o.z) > O, sx = Math.sign(o.x), sz = Math.sign(o.z);
      const but = dehors ? [[o.x, 3.2, REP.bord + 0.12], [o.x - sx * 1.6, 3.35, REP.bord + 0.12]] : [[sx * (P - 0.22), 2.9, sz * (P - 0.22)], [sx * 0.4, 3.32, sz * (P - 0.2)]];
      const chemins = [new THREE.CatmullRomCurve3([new THREE.Vector3(o.x, 0.6, o.z), new THREE.Vector3(o.x + 0.3 * sx, 1.35, o.z + 0.42 * sz), new THREE.Vector3(...but[0]), new THREE.Vector3((but[0][0] + but[1][0]) / 2, 3.42, but[1][2]), new THREE.Vector3(...but[1])])];
      if (!dehors) chemins.push(new THREE.CatmullRomCurve3([new THREE.Vector3(o.x, 0.6, o.z), new THREE.Vector3(o.x + 0.45 * sx, 1.5, o.z + 0.3 * sz), new THREE.Vector3(sx * (P - 0.2), 3.05, sz * (P - 0.3)), new THREE.Vector3(sx * (P - 0.2), 3.4, sz * 2.4), new THREE.Vector3(sx * (P - 0.2), 3.25, sz * 0.9)]));
      for (const ch of chemins) {
        for (const d of [0, 0.05]) c.pose("bois", new THREE.TubeGeometry(ch, 40, 0.011, 5).translate(d, 0, d));
        for (let i = 0; i < 1050; i++) {
          const u = r(), p = ch.getPoint(u), e = 0.09 + 0.13 * r() + (u < 0.2 ? 0.12 : 0), chute = r() < 0.3 ? r() * 0.42 : 0;
          const x = p.x + (r() - 0.5) * 2 * e, y = p.y + (r() - 0.5) * 2 * e - chute, z = p.z + (r() - 0.5) * 2 * e;
          F.push([au(x, y, z, 0.8), ton()]);
          if (r() < 0.2) J.push([au(x, y, z + 0.02, 1.15), "#fdfaf0"]);
        }
        const bout = ch.getPoint(0.6);
        for (let i = 0; i < 26; i++) B.push([M4(bout.x + (r() - 0.5) * 2.2 - (sx * 0.4), 0.036, bout.z - sz * (0.2 + r() * 1.1), r() * 7, -PI / 2 + r() * 0.3), "#f6f0de"]);
      }
    }
  }
  // bouquets de la salle des mariés et des tables
  const roses = ["#fdf6ec", "#f4c9c4", "#e79a9c", "#fffaf2"];
  for (const [x, y, z, k] of [[9.75, 1.28 + 0.36, 0, 0.8], [8.3, 0.62, -2.62, 0.75], [8.3, 0.62, 2.62, 0.75], [-9.95, 2.18, -0.0001, 0]]) {
    if (!k) continue;
    c.zone = "maries"; c.pose("uni", tourne([[0.05, 0], [0.09, 0.06], [0.1, 0.14], [0.05, 0.22], [0.07, 0.28]], 18), M4(x, y - 0.2, z, 0, 0, 0, 0.9), { teinte: "#e9e2d2" });
    for (let i = 0; i < 90; i++) { const a = r() * 7, e = r() * 1.5, d = 0.2 * k * (0.75 + 0.35 * r()), p = [x + Math.sin(e) * Math.cos(a) * d, y + 0.16 + Math.cos(e) * d, z + Math.sin(e) * Math.sin(a) * d]; if (i < 52) for (const t of [0, 0.6]) J.push([M4(...p, a, -e * 0.5, t, 1.3 - t * 0.7), roses[(r() * 4) | 0]]); else F.push([M4(...p, a, e, 0, 0.8), ton()]); }
  }
  // herbes entre les pavés et au pied des murs, dehors
  for (let i = 0; i < 420; i++) { const s = r() < 0.5 ? -1 : 1, x = s * (1.5 + r() * 8.5), z = REP.bord + 0.05 + r() * r() * 5; F.push([M4(x, 0, z, r() * 7, (r() - 0.5) * 0.9, 0, [0.35, 0.6 + r() * 1.2, 0.4]), r() < 0.6 ? "#7d8a48" : "#a39a58"]); }
  // arbres entre les maisons, vus de haut
  for (const [x, y, z, R] of [[-14.6, 3.6, 4.7, 1.7], [14.3, 4.2, -14.4, 1.9], [-4.8, 4.6, -14.6, 1.7], [-24, 5, -14.6, 2.1], [24, 5, -5, 2], [4.9, 5.4, -33.6, 2.2], [-14.4, 5.6, -33.8, 2.3], [33.6, 5.4, -24, 2.3]]) {
    c.zone = "medinaN"; c.pose("bois", new THREE.CylinderGeometry(0.12, 0.2, y, 7).translate(x, y / 2, z));
    for (let i = 0; i < (petit ? 170 : 420); i++) { const a = r() * 7, e = Math.acos(2 * r() - 1), d = R * (0.55 + 0.5 * r()) * (0.8 + 0.2 * Math.sin(a * 3)); G.push([au(x + Math.sin(e) * Math.cos(a) * d, y + Math.cos(e) * d * 0.72, z + Math.sin(e) * Math.sin(a) * d, 4.6), ton()]); }
  }
  c.zone = "";
  const arbres = semis(mats.feuille, feuille(0.1, 0.04), G, groupe); arbres.name = "arbres";
  semis(mats.feuille, feuille(0.1, 0.028), F, groupe);
  semis(mats.fleur, fleur(), [...J, ...B], groupe);
}

// Eau de la fontaine : rides concentriques sous huit filets
export function eau(groupe) {
  const f = `
varying vec3 vMonde; varying vec2 vUv2; uniform float uTemps, uSoir; uniform vec4 uFoyer[5];
#include <clipping_planes_pars_fragment>
void main(){
#include <clipping_planes_fragment>
  float r=length(vMonde.xz), t=uTemps; float rv=smoothstep(.2,.8,1.-smoothstep(uFoyer[1].w-.5,uFoyer[1].w+.5,r+.3)); if(rv<.01) discard;`;
  const commun = { uniforms: U, transparent: true, clipping: true, clippingPlanes: [coupe], side: THREE.DoubleSide, vertexShader: `varying vec3 vMonde; varying vec2 vUv2;
#include <clipping_planes_pars_vertex>
void main(){ vUv2=uv; vec4 p=modelMatrix*vec4(position,1.); vMonde=p.xyz; vec4 mvPosition=viewMatrix*p; gl_Position=projectionMatrix*mvPosition;
#include <clipping_planes_vertex>
}` };
  const nappe = new THREE.ShaderMaterial({ ...commun, fragmentShader: `${f}
  vec2 g=vec2(0.); for(int i=0;i<8;i++){ float a=float(i)*.7854+.39; vec2 d=vMonde.xz-vec2(cos(a),sin(a))*.72; float l=length(d)+.01; g+=d/l*cos(l*46.-t*7.+float(i))*exp(-l*4.5); }
  g+=vec2(sin(vMonde.x*17.+t*1.3),cos(vMonde.z*15.-t))*.12;
  vec3 n=normalize(vec3(g.x*.32,1.,g.y*.32)), v=normalize(cameraPosition-vMonde), k=reflect(-v,n);
  float fr=.05+.95*pow(1.-max(dot(n,v),0.),4.); vec3 ciel=mix(vec3(.62,.78,.9),vec3(.95,.6,.38),uSoir)*(.6+.5*k.y);
  vec3 col=mix(mix(vec3(.05,.27,.3),vec3(.06,.16,.2),uSoir),ciel,fr*.8); col+=pow(max(dot(k,normalize(vec3(-.45,.6,.5))),0.),60.)*.8;
  gl_FragColor=vec4(col,rv*mix(.72,.96,fr)); }` });
  const filet = new THREE.ShaderMaterial({ ...commun, depthWrite: false, fragmentShader: `${f}
  float s=.5+.5*sin(vUv2.x*60.-t*13.+sin(vUv2.y*6.)); gl_FragColor=vec4(mix(vec3(.93,.97,1.),vec3(1.,.8,.6),uSoir*.6),rv*(.22+.42*s*s)); }` });
  const m = new THREE.Mesh(new THREE.CircleGeometry(1.0, 48).rotateX(-PI / 2).translate(0, 0.43, 0), nappe);
  const h = new THREE.Mesh(new THREE.CircleGeometry(0.4, 32).rotateX(-PI / 2).translate(0, 0.968, 0), nappe);
  groupe.add(m, h);
  for (let i = 0; i < 8; i++) {
    const a = i * 0.7854 + 0.39, p = (r, y) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    groupe.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(p(0.44, 0.985), p(0.56, 0.98), p(0.7, 0.8), p(0.72, 0.43)), 14, 0.007, 5), filet));
  }
  groupe.add(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.012, 0.22, 6).translate(0, 1.27, 0), filet));
}

export function meubler(c) {
  for (const o of MEUBLES) { c.zone = zoneDe(o.x, o.z); poser[o.t](c, o, M4(o.x, 0.02, o.z, o.cap ?? 0)); }
  // murs du fond : niches, tentures, appliques, étagères
  [["maries", O - 0.225, 0, -PI / 2, "vert", 0], ["henne", -O + 0.225, 0, PI / 2, "bordeaux", 1], ["the", 0, -O + 0.225, 0, "bleu", 2]].forEach(([z0, x, z, ry, ton, style]) => { c.zone = z0; murDeFond(c, M4(x, 0, z, ry), ton, style); });
  c.zone = "henne"; for (const z of [-1.95, 1.95]) torchere(c, M4(-(I + O) / 2 - 0.35, 0.03, z, PI / 2), 1.2);
  c.zone = "the"; for (const x of [-2.15, 2.15]) torchere(c, M4(x, 0.03, -(I + O) / 2 - 0.35), 1.2);
  const D = I + 0.32;
  for (const [x, z, ry, ton] of [[D, 0, PI / 2, "voilage"], [-D, 0, -PI / 2, "voilage"], [0, -D, PI, "voilage"]]) for (const s of [-1, 1]) {
    const m = M4(x, 0, z, ry).multiply(M4(s * 1.22, 0.05, 0));
    c.zone = zoneDe(x, z);
    c.pose(ton, rideau(0.62, 2.75, -s), m);
    c.pose("or", new THREE.TorusGeometry(0.13, 0.018, 6, 18).scale(1, 0.5, 0.5).rotateX(PI / 2).translate(-s * 0.13, 1.1, 0), m);
    if (s > 0) c.pose("laiton", new THREE.CylinderGeometry(0.018, 0.018, 2.7, 8).rotateZ(PI / 2).translate(-1.22, 2.77, 0), m);
  }
  // terrasse : coin salon pour la soirée
  const Y = COTES.hauteur + 0.31;
  c.zone = "toit";
  for (const [x, z, ton] of [[-7.3, -7.4, 1], [6.9, 7.4, 2], [-6.9, 7.4, 0]]) {
    poser.tapis(c, { l: 3.6, p: 1.7, ton }, M4(x, Y, z));
    poser.plateau(c, { r: 0.45 }, M4(x, Y, z));
    for (const [a, b] of [[-1.05, 0.2], [1.05, -0.2], [0.1, 0.95], [-0.2, -0.95]]) poser.pouf(c, { r: 0.32, x: a }, M4(x + a, Y, z + b));
  }
  // terrasse : jarres
  for (const [x, z] of [[-9.4, 9.4], [9.4, 9.4], [8, 9.6], [-9.6, 7.8], [4.9, -9.6]]) poser.jarre(c, {}, M4(x, COTES.hauteur + 0.3, z));
}
