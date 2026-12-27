// Le patio des fêtes : géométrie simple partagée par le rendu guide (prompts) et par la page en direct.
import * as THREE from "three";

export type Pose = { p: [number, number, number]; v: [number, number, number]; fov: number };
/** Caméras des photos : les images sont reprojetées exactement depuis ces points. */
export const CAM_PATIO: Pose = { p: [0, 3.7, 11.6], v: [0, 3.9, 0], fov: 52 };
export const CAM_SALLE: Pose = { p: [0, 1.55, 0.9], v: [0, 1.4, -5], fov: 76 };
export const LARG = 1.7, BAS = 2.0; // porte : largeur, hauteur du départ de l'arc
export const PORTES = [
  { id: "mariage", x: -1.45, y: 0 },
  { id: "henne", x: 1.45, y: 0 },
  { id: "naissance", x: -1.45, y: 4.05 },
  { id: "anniversaire", x: 1.45, y: 4.05 },
] as const;
export type Piece = { g: THREE.BufferGeometry; c: string; nom: string };

/** Arc outrepassé (en fer à cheval), typique des maisons d'Alger et de Tlemcen. */
export function arc(cx: number, cy: number, r = LARG / 2, h = BAS, chemin: THREE.Path = new THREE.Path()) {
  const R = r * 1.08, a = Math.acos(r / R);
  chemin.moveTo(cx - r, cy);
  chemin.lineTo(cx + r, cy);
  chemin.lineTo(cx + r, cy + h);
  chemin.absarc(cx, cy + h + R * Math.sin(a), R, -a, Math.PI + a, false);
  chemin.lineTo(cx - r, cy);
  return chemin;
}
const boite = (w: number, h: number, d: number, x: number, y: number, z: number, s = 1) =>
  new THREE.BoxGeometry(w, h, d, Math.ceil(w * s), Math.ceil(h * s), Math.ceil(d * s)).translate(x, y, z);

export function patio(): Piece[] {
  const L: Piece[] = [];
  const add = (nom: string, c: string, g: THREE.BufferGeometry) => L.push({ nom, c, g });
  const mur = new THREE.Shape([[-3, 0], [3, 0], [3, 8], [-3, 8]].map(([x, y]) => new THREE.Vector2(x, y)));
  PORTES.forEach((p) => mur.holes.push(arc(p.x, p.y)));
  add("mur", "#efe6d6", new THREE.ExtrudeGeometry(mur, { depth: 0.35, bevelEnabled: false, curveSegments: 32 }).translate(0, 0, -0.35));
  // encadrements de marbre
  PORTES.forEach((p) => {
    const s = new THREE.Shape(); arc(p.x, p.y, LARG / 2 + 0.16, BAS + 0.02, s); s.holes.push(arc(p.x, p.y));
    add("cadre", "#fffaf0", new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false, curveSegments: 32 }));
  });
  add("zellige", "#2f7f86", boite(0.9, 1.25, 0.04, 0, 0.63, 0.02));
  for (const s of [-1, 1]) {
    add("zellige", "#2f7f86", boite(0.5, 1.25, 0.04, s * 2.75, 0.63, 0.02));
    add("cote", "#e9dfcd", boite(0.3, 8, 10, s * 3.15, 4, 5));
    add("zellige", "#2f7f86", boite(0.04, 1.25, 10, s * 2.98, 0.63, 5));
    for (const z of [2.3, 5.2]) for (const y of [0, 4.05]) {
      const n = new THREE.ShapeGeometry(new THREE.Shape(arc(0, 0, 0.8).getPoints(24))); n.rotateY(-s * Math.PI / 2); n.translate(s * 2.955, y, z);
      add("niche", "#6b3f22", n);
    }
    add("galerie", "#f7efe0", boite(0.55, 0.26, 10, s * 2.73, 3.78, 5));
    add("tuiles", "#2f8f6a", boite(0.7, 0.24, 10, s * 2.7, 7.86, 5));
  }
  add("galerie", "#f7efe0", boite(6, 0.26, 0.55, 0, 3.78, 0.27));
  add("tuiles", "#2f8f6a", boite(6, 0.24, 0.7, 0, 7.86, 0.35));
  for (const x of [-2.78, 0, 2.78]) for (const y of [1.25, 4.05])
    add("colonne", "#fffdf6", new THREE.CylinderGeometry(0.11, 0.11, (y < 2 ? 3.65 : 7.7) - y, 20).translate(x, (y + (y < 2 ? 3.65 : 7.7)) / 2, 0.1));
  add("sol", "#c9b08a", new THREE.PlaneGeometry(6, 12, 6, 12).rotateX(-Math.PI / 2).translate(0, 0, 5.6));
  add("fontaine", "#f4efe4", new THREE.CylinderGeometry(0.72, 0.6, 0.5, 8).translate(0, 0.25, 3.1));
  add("eau", "#4fb6c4", new THREE.CircleGeometry(0.62, 32).rotateX(-Math.PI / 2).translate(0, 0.505, 3.1));
  add("ciel", "#22305e", new THREE.PlaneGeometry(90, 60).translate(0, 20, -20));
  return L;
}
/** Deux battants par porte ; `cote` : -1 gauche, 1 droite, charnière au bord de l'ouverture. */
export function battants() {
  return PORTES.flatMap((p, i) => [-1, 1].map((cote) => {
    const s = new THREE.Shape(), r = LARG / 2, pts = arc(0, 0).getPoints(40).filter((q) => q.x * cote >= -1e-4);
    pts.sort((a, b) => a.y - b.y || a.x - b.x);
    // contour : axe central puis bord extérieur
    const haut = Math.max(...pts.map((q) => q.y)), bord = pts.filter((q) => Math.abs(q.x) > 1e-3);
    s.moveTo(0, 0); bord.forEach((q) => s.lineTo(q.x, q.y)); s.lineTo(0, haut);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }).translate(-cote * r, 0, 0);
    return { g, cote, porte: i, x: p.x + cote * r, y: p.y, z: -0.2 };
  }));
}
/** Une salle derrière chaque porte : même volume partout, seule la photo change. */
export function salle(): Piece[] {
  const W = 4.2, H = 3.4, P = 4.7, z = -0.35;
  const plan = (w: number, h: number) => new THREE.PlaneGeometry(w, h, 12, 12);
  return [
    { nom: "fond", c: "#e9d8bd", g: plan(W, H).translate(0, H / 2, z - P) },
    { nom: "gauche", c: "#d8c3a3", g: plan(P, H).rotateY(Math.PI / 2).translate(-W / 2, H / 2, z - P / 2) },
    { nom: "droite", c: "#d8c3a3", g: plan(P, H).rotateY(-Math.PI / 2).translate(W / 2, H / 2, z - P / 2) },
    { nom: "sol", c: "#a9793f", g: plan(W, P).rotateX(-Math.PI / 2).translate(0, 0, z - P / 2) },
    { nom: "plafond", c: "#8a5a30", g: plan(W, P).rotateX(Math.PI / 2).translate(0, H, z - P / 2) },
    { nom: "table", c: "#c99b45", g: new THREE.CylinderGeometry(0.62, 0.5, 0.72, 40).translate(0, 0.36, -2.7) },
  ];
}
export function camera(q: Pose, aspect: number) {
  const c = new THREE.PerspectiveCamera(q.fov, aspect, 0.05, 80);
  c.position.set(...q.p); c.lookAt(...q.v); c.updateMatrixWorld(true); c.updateProjectionMatrix();
  return c;
}
