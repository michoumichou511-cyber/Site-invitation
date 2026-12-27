// Formes de base. Tout est en mètres ; les textures sont posées à l'échelle réelle.
import * as THREE from "three";

const V2 = THREE.Vector2;

// Contour d'un arc outrepassé : le cercle est plus large que les montants
export function arc(l, h, d = 0, bas = 0, n = 22) {
  const a = l / 2 + d, R = (l / 2) * 1.12 + d, cy = h - (l / 2) * 1.12, t0 = Math.asin(Math.min(1, a / R)), P = [new V2(-a, bas)];
  for (let i = 0; i <= n; i++) {
    const t = -Math.PI + t0 + (i / n) * (2 * Math.PI - 2 * t0);
    P.push(new V2(Math.sin(t) * R, cy + Math.cos(t) * R));
  }
  P.push(new V2(a, bas));
  return P;
}

// Mur percé de vrais trous. Repère : x le long du mur, y en hauteur, épaisseur centrée sur z.
export function mur(L, H, ep, trous) {
  const s = new THREE.Shape(), bas = trous.filter((t) => t.arc).sort((a, b) => a.s - b.s);
  s.moveTo(0, 0);
  for (const t of bas) for (const p of arc(t.l, t.h)) s.lineTo(t.s + p.x, p.y);
  s.lineTo(L, 0); s.lineTo(L, H); s.lineTo(0, H); s.closePath();
  for (const t of trous.filter((q) => !q.arc)) {
    const h = new THREE.Path();
    h.moveTo(t.s - t.l / 2, t.bas); h.lineTo(t.s - t.l / 2, t.h); h.lineTo(t.s + t.l / 2, t.h); h.lineTo(t.s + t.l / 2, t.bas); h.closePath();
    s.holes.push(h);
  }
  return new THREE.ExtrudeGeometry(s, { depth: ep, bevelEnabled: false }).translate(0, 0, -ep / 2);
}

// Encadrement qui suit l'arc
export function cadreArc(l, h, large, ep, bas = 0) {
  const a = arc(l, h, 0, bas), b = arc(l, h, large, bas).reverse();
  return new THREE.ExtrudeGeometry(new THREE.Shape([...a, ...b]), { depth: ep, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 });
}

// Doublure sculptée dans l'épaisseur du passage : pas de grande surface nue quand on franchit la porte
export function intrados(l, h, ep) {
  const a = arc(l, h, -0.006), v = [], uv = [];
  let s = 0;
  for (let i = 1; i < a.length; i++) {
    const p = a[i - 1], q = a[i], d = p.distanceTo(q), z = ep / 2;
    v.push(p.x, p.y, -z, p.x, p.y, z, q.x, q.y, z, p.x, p.y, -z, q.x, q.y, z, q.x, q.y, -z);
    uv.push(s, 0, s, ep, s + d, ep, s, 0, s + d, ep, s + d, 0);
    s += d;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return g;
}

export const boite = (l, h, p, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(l, h, p).translate(x, y + h / 2, z);
export const tourne = (prof, n = 20) => new THREE.LatheGeometry(prof.map(([r, y]) => new V2(Math.max(r, 0.0005), y)), n);

// Colonne torse en marbre, base et chapiteau
export function colonne(h) {
  const g = new THREE.CylinderGeometry(1, 1, h - 0.5, 20, 20, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), t = Math.atan2(p.getZ(i), p.getX(i)), r = 0.094 + 0.014 * Math.abs(Math.cos(2.5 * (t + y * 3.4)));
    p.setXYZ(i, Math.cos(t) * r, y + (h - 0.5) / 2 + 0.22, Math.sin(t) * r);
  }
  g.computeVertexNormals();
  return [
    g, boite(0.32, 0.09, 0.32), tourne([[0.15, 0.09], [0.16, 0.12], [0.15, 0.15], [0.115, 0.17], [0.135, 0.2], [0.11, 0.24]], 20),
    tourne([[0.1, h - 0.3], [0.125, h - 0.275], [0.105, h - 0.25], [0.12, h - 0.2], [0.19, h - 0.1], [0.2, h - 0.075]], 8), boite(0.35, 0.08, 0.35, 0, h - 0.08),
  ];
}

// Coussin : pincé aux coins, bien gonflé au milieu, un peu affaissé en bas
const bordCoussin = (x, y, l, h) => [((x * l) / 2) * (1 - 0.08 * (1 - y * y)), ((y * h) / 2) * (1 - 0.08 * (1 - x * x))];
export function coussin(l, h, p) {
  const g = new THREE.BoxGeometry(1, 1, 1, 8, 8, 1), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i) * 2, y = a.getY(i) * 2, z = a.getZ(i) * 2, b = Math.pow((1 - x ** 4) * (1 - y ** 4), 0.42), [X, Y] = bordCoussin(x, y, l, h);
    const pli = Math.sin(Math.atan2(y, x) * 14) * 0.006 * Math.min(1, x * x + y * y) * b;
    a.setXYZ(i, X, Y, ((z * p) / 2) * (0.04 + 0.96 * b) * (1 - 0.14 * y) + z * pli);
  }
  g.computeVertexNormals();
  return g;
}
export function cordon(l, h, r = 0.0085) {
  const P = [];
  for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) { const t = -1 + i / 3, [x, y] = k === 0 ? [t, -1] : k === 1 ? [1, t] : k === 2 ? [-t, 1] : [-1, -t]; P.push(new THREE.Vector3(...bordCoussin(x, y, l, h), 0)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, true, "catmullrom", 0.4), 28, r, 4, true);
}

// Dossier arrondi capitonné : losanges creusés, un bouton à chaque croisement
export function dossier(l, h) {
  const nx = 34, ny = 48, V0 = 0.66, A = 0.2, B = 0.24, larg = (v) => (v < V0 ? 1 : Math.sqrt(Math.max(0, 1 - ((v - V0) / (1 - V0)) ** 2)));
  const pli = (x, y) => { const a = x / A + y / B, b = x / A - y / B, da = a - Math.round(a), db = b - Math.round(b); return Math.exp(-((da / 0.13) ** 2)) * 0.6 + Math.exp(-((db / 0.13) ** 2)) * 0.6; };
  const epais = (x, y) => { const v = y / h, w = (l / 2) * larg(v) || 1e-6, u = Math.min(1, Math.abs(x) / w); return 0.085 * Math.sqrt(Math.max(0, 1 - u ** 5)) * Math.sqrt(Math.max(0, 1 - v ** 9)) * Math.min(1, 0.4 + v * 5) - 0.02 * pli(x, y); };
  const g = new THREE.PlaneGeometry(1, 1, nx, ny), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const v = a.getY(i) + 0.5, x = a.getX(i) * l * larg(v), y = v * h; a.setXYZ(i, x, y, Math.max(0, epais(x, y))); }
  g.computeVertexNormals();
  const boutons = [];
  for (let i = -9; i < 10; i++) for (let j = -9; j < 10; j++) { const x = (A * (i + j)) / 2, y = (B * (i - j)) / 2; if (y > 0.1 && y < h * 0.95 && Math.abs(x) < (l / 2) * larg(y / h) - 0.05) boutons.push([x, y, epais(x, y) + 0.004]); }
  const contour = (d) => { const L = []; for (let i = 0; i <= 40; i++) { const t = i / 40, v = t < 0.4 ? (t / 0.4) * V0 : V0 + (1 - V0) * Math.sin(((t - 0.4) / 0.6) * Math.PI / 2); L.push([v, larg(v)]); } const c = L.map(([v, w]) => new THREE.Vector3((l / 2 + d) * w, v * (h + d), 0)); return [...c.map((p) => new THREE.Vector3(-p.x, p.y, 0)), ...c.reverse().slice(1)]; };
  return { tissu: g, boutons, contour };
}

// Matelas : creux de piquage tous les 45 cm
export function matelas(l, h, p) {
  const n = Math.round(l / 0.09), g = new THREE.BoxGeometry(l, h, p, n, 3, 10), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i), z = a.getZ(i), c = Math.min(1, Math.min(Math.abs(Math.sin((x * Math.PI) / 0.45)), Math.abs(Math.cos((z * Math.PI) / p))) * 3), haut = y > 0 ? 1 : 0;
    a.setY(i, y - haut * (1 - c) * 0.022 + haut * 0.014 * Math.sin(x * 2.3));
    a.setZ(i, z * (1 + 0.03 * (1 - ((2 * y) / h) ** 2)));
  }
  g.computeVertexNormals();
  return g.translate(0, h / 2, 0);
}

// Rideau retenu par une embrasse
export function rideau(l, h, cote) {
  const g = new THREE.PlaneGeometry(1, h, 40, 26), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const u = a.getX(i) + 0.5, y = a.getY(i) + h / 2, k = y / h, serre = 1 - 0.6 * Math.exp(-(((k - 0.4) / 0.2) ** 2)) - 0.12 * (1 - k);
    a.setXYZ(i, cote * (u * l * serre), y, Math.sin(u * 38) * 0.035 * (0.5 + 0.5 * serre) + Math.sin(u * 13 + 1) * 0.02);
  }
  g.computeVertexNormals();
  return g;
}

// Pose la texture à l'échelle, selon la face la plus proche
export function uvMetres(g) {
  g = g.index ? g.toNonIndexed() : g;
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    const nx = Math.abs(n.getX(i) + n.getX(i + 1) + n.getX(i + 2)), ny = Math.abs(n.getY(i) + n.getY(i + 1) + n.getY(i + 2)), nz = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2));
    for (let j = i; j < i + 3; j++) {
      const [a, b] = ny >= nx && ny >= nz ? [p.getX(j), p.getZ(j)] : nx > nz ? [p.getZ(j), p.getY(j)] : [p.getX(j), p.getY(j)];
      uv[j * 2] = a; uv[j * 2 + 1] = b;
    }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

export const M4 = (x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));

// Pièces tournées : la texture s'enroule sans couture visible
export function uvTour(g, tour, h) {
  const u = g.attributes.uv;
  for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * tour, u.getY(i) * h);
  return g;
}

// Assiette ou plateau : le dessin est centré sur le disque
const uvDisque = (g, r = 0.124) => { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = 0.5 + p.getX(i) / r / 2; uv[i * 2 + 1] = 0.5 + p.getZ(i) / r / 2; } g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return g; };

// Range les pièces par zone et par matière, puis les fond en un seul maillage pour chaque couple :
// peu d'appels de dessin, et tout ce qui est hors champ est écarté d'un coup.
export class Chantier {
  constructor() { this.lots = {}; this.traits = {}; this.zone = ""; this.lueurs = []; }
  lueur(x, y, z, r, dedans = 0) { this.lueurs.push([x, y, z, r, dedans]); } // halo doux autour d'une lampe
  pose(mat, geo, m = null, { trait = 0, uv = true, teinte = null } = {}) {
    for (let g of Array.isArray(geo) ? geo : [geo]) {
      if (uv === "disque") g = uvDisque(g.clone(), g.boundingBox?.max.x);
      g = g.index ? g.toNonIndexed() : g.clone();
      if (m) g.applyMatrix4(m);
      if (trait) (this.traits[this.zone] ??= []).push(new THREE.EdgesGeometry(g, trait).attributes.position.array);
      if (uv === true) g = uvMetres(g);
      g.userData = { teinte };
      (this.lots[`${this.zone}|${mat}`] ??= []).push(g);
    }
  }
  finir(matieres, TRAITS) {
    const groupe = new THREE.Group(), zones = {}, zone = (z) => (zones[z] ??= groupe.add((zones[z] = Object.assign(new THREE.Group(), { name: z }))) && zones[z]);
    const teintes = {}, lire = (t) => (teintes[t] ??= new THREE.Color(t ?? "#ffffff").toArray());
    for (const [cle, L] of Object.entries(this.lots)) {
      const [z, k] = cle.split("|"), mat = k.startsWith("tapis") ? matieres.tapis[+k[5]] : matieres[k];
      if (!mat) throw new Error("matière inconnue : " + k);
      const n = L.reduce((s, g) => s + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
      for (const [nom, t] of [["position", 3], ["normal", 3], ["uv", 2]]) {
        const a = new Float32Array(n * t);
        let i = 0;
        for (const g of L) { a.set(g.attributes[nom].array, i); i += g.attributes[nom].array.length; }
        out.setAttribute(nom, new THREE.BufferAttribute(a, t));
      }
      if (mat.vertexColors) {
        const a = new Uint8Array(n * 4);
        let i = 0;
        for (const g of L) { const t = lire(g.userData.teinte).map((v) => Math.round(v * 255)); for (let j = 0; j < g.attributes.position.count; j++, i += 4) { a[i] = t[0]; a[i + 1] = t[1]; a[i + 2] = t[2]; a[i + 3] = 255; } }
        out.setAttribute("color", new THREE.BufferAttribute(a, 4, true));
      }
      out.computeBoundingSphere();
      for (const a of Object.values(out.attributes)) a.onUpload(function () { this.array = null; }); // la carte graphique a sa copie : on rend la mémoire
      const o = new THREE.Mesh(out, mat);
      o.castShadow = !/lampe|flamme|verre|vitre/.test(k); o.receiveShadow = true; o.name = cle; o.matrixAutoUpdate = false;
      zone(z).add(o);
    }
    for (const [z, L] of Object.entries(this.traits)) {
      const t = new Float32Array(L.reduce((s, a) => s + a.length, 0));
      let i = 0;
      for (const a of L) { t.set(a, i); i += a.length; }
      const lignes = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(t, 3)), TRAITS);
      lignes.renderOrder = 2; lignes.name = "traits";
      zone(z).add(lignes);
    }
    this.lots = {}; this.traits = {};
    groupe.zones = zones;
    return groupe;
  }
}
