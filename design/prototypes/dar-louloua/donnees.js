// LE seul fichier de cotes. Tout en sort : dessin à l'encre, coupe, pièces, meubles, caméra.
// Mètres. x vers l'est, z vers l'entrée (sud), y vers le haut. « supposé » = à vérifier sur de vraies photos.
export const COTES = {
  patio: 9, // supposé
  galerie: 2.2, // supposé
  piece: 3, // profondeur des pièces, supposé
  hauteur: 3.6, // supposé
  mur: 0.45, // supposé
  arc: 1.45, // ouverture d'un arc, supposé
  travees: 5, // arcs par côté, supposé
  acrotere: 0.9, // garde-corps de la terrasse, supposé
};
const P = COTES.patio / 2;
const I = P + COTES.galerie + COTES.mur / 2; // axe du mur des pièces : 6,925
const O = I + COTES.mur + COTES.piece; // axe du mur extérieur : 10,375
export const REP = { P, I, O, bord: O + COTES.mur / 2 };

// Ouvertures : s = position le long du mur depuis le point a ; arc = outrepassé ; bas = hauteur d'appui.
const porte = (s, l = 1.5, h = 2.5) => ({ s, l, h, arc: true, bas: 0 });
const fenetre = (s, l = 0.8) => ({ s, l, h: 2.3, arc: false, bas: 1.35 });
const demi = I + COTES.mur / 2;
const Oe = O + COTES.mur / 2;

// Deux pièces voisines partagent un seul mur. zellige : [côté z local +, côté −] : pour l'extérieur, [dedans, dehors].
export const MURS = [
  // murs entre galerie et pièces
  { id: "nord", a: [-demi, -I], b: [demi, -I], trous: [fenetre(4.2), porte(demi), fenetre(2 * demi - 4.2)], zellige: [1, 1] },
  { id: "sud", a: [demi, I], b: [-demi, I], trous: [fenetre(3.4), porte(demi, 1.7, 2.7), fenetre(2 * demi - 3.4)], zellige: [1, 1] },
  { id: "est", a: [I, -demi + 0.45], b: [I, demi - 0.45], trous: [fenetre(3.6), porte(demi - 0.45, 1.8, 2.7), fenetre(2 * demi - 4.5)], zellige: [1, 1] },
  { id: "ouest", a: [-I, demi - 0.45], b: [-I, -demi + 0.45], trous: [fenetre(3.6), porte(demi - 0.45, 1.8, 2.7), fenetre(2 * demi - 4.5)], zellige: [1, 1] },
  // murs extérieurs : presque aveugles, comme dans la médina
  { id: "facade", a: [Oe, O], b: [-Oe, O], ext: true, trous: [fenetre(4.5, 0.6), porte(Oe, 1.6, 2.6), fenetre(2 * Oe - 4.5, 0.6)], zellige: [1, 0] },
  { id: "fond", a: [-Oe, -O], b: [Oe, -O], ext: true, trous: [], zellige: [1, 0] },
  { id: "flanc-e", a: [O, -Oe + 0.45], b: [O, Oe - 0.45], ext: true, trous: [], zellige: [1, 0] },
  { id: "flanc-o", a: [-O, Oe - 0.45], b: [-O, -Oe + 0.45], ext: true, trous: [], zellige: [1, 0] },
  // refends
  ...[-1, 1].flatMap((k) => [
    { id: `ref-n${k}`, a: [k * 4.725, -O + 0.225], b: [k * 4.725, -I - 0.225], trous: [porte(1.5, 0.95, 2.1)], zellige: [1, 1] },
    { id: `ref-n2${k}`, a: [k * demi, -4.725], b: [k * (O - 0.225), -4.725], trous: [porte(1.5, 0.95, 2.1)], zellige: [1, 1] },
    { id: `ref-s2${k}`, a: [k * demi, 4.725], b: [k * (O - 0.225), 4.725], trous: [porte(1.5, 0.95, 2.1)], zellige: [1, 1] },
    { id: `skifa${k}`, a: [k * 1.95, I + 0.225], b: [k * 1.95, O - 0.225], trous: [porte(1.5, 0.95, 2.1)], zellige: [1, 1] },
  ]),
];

// Pièces : centre, demi-dimensions, objet principal d'où part la matière.
const m = (I + O) / 2;
export const PIECES = {
  skifa: { c: [0, m], d: [1.725, 1.5], foyer: [0, 1.4, O] },
  patio: { c: [0, 0], d: [P, P], foyer: [0, 0.6, 0] },
  maries: { c: [m, 0], d: [1.5, 4.5], foyer: [m + 0.8, 0.8, 0] },
  henne: { c: [-m, 0], d: [1.5, 4.5], foyer: [-m, 0.5, 0] },
  the: { c: [0, -m], d: [4.5, 1.5], foyer: [0, 0.5, -m] },
  cuisine: { c: [6, m], d: [3.9, 1.5] },
  reserve: { c: [-6, m], d: [3.9, 1.5] },
  alcoves: { c: [7.6, -m], d: [2.6, 1.5] },
};

// Une seule liste de meubles : elle sert au dessin (contour) et à la 3D.
export const MEUBLES = [
  { t: "fontaine", x: 0, z: 0, r: 1.15 },
  ...[-1, 1].flatMap((i) => [-1, 1].map((j) => ({ t: "jarre", x: i * 3.65, z: j * 3.65, r: 0.42, plante: i * j > 0 ? "oranger" : "jasmin" }))),
  { t: "sedari", x: m + 1.08, z: 0, l: 7.6, p: 0.8, cap: -Math.PI / 2, ton: "vert" },
  { t: "trone", x: m + 0.55, z: 0, l: 1.9, p: 0.9, cap: -Math.PI / 2 },
  { t: "tapis", x: m - 0.35, z: 0, l: 6.4, p: 1.7, cap: Math.PI / 2, ton: 0 },
  { t: "plateau", x: m - 0.35, z: -2.3, r: 0.42 },
  { t: "plateau", x: m - 0.35, z: 2.3, r: 0.42 },
  { t: "tapis", x: -m, z: 0, l: 7, p: 2.3, cap: Math.PI / 2, ton: 1 },
  { t: "henne", x: -m, z: 0, r: 0.62 },
  { t: "sedari", x: -m - 1.08, z: 0, l: 7.6, p: 0.8, cap: Math.PI / 2, ton: "bordeaux" },
  ...[-1.35, 1.35].map((z) => ({ t: "pouf", x: -m + 0.25, z, r: 0.32 })),
  { t: "sedari", x: 0, z: -m - 1.08, l: 8.4, p: 0.8, cap: 0, ton: "bleu" },
  { t: "tapis", x: 0, z: -m + 0.1, l: 5.6, p: 1.6, cap: 0, ton: 2 },
  { t: "the", x: 0, z: -m + 0.15, r: 0.72 },
  ...[-1.6, 1.6].map((x) => ({ t: "pouf", x, z: -m + 0.3, r: 0.32 })),
  { t: "coffre", x: 5.2, z: O - 0.55, l: 1.3, p: 0.55, cap: Math.PI },
  { t: "coffre", x: -5.2, z: O - 0.55, l: 1.3, p: 0.55, cap: Math.PI },
  ...[3, 3.8, 7.4, 8.2, 9].flatMap((x) => [{ t: "pot", x, z: O - 0.62, r: 0.3 }, { t: "pot", x: -x, z: O - 0.62, r: 0.3 }]),
  ...[5.8, 7, 8.2].flatMap((x) => [{ t: "pot", x, z: -O + 0.62, r: 0.28 }, { t: "pot", x: -x, z: -O + 0.62, r: 0.28 }]),
  { t: "jarre", x: 2, z: REP.bord + 0.55, r: 0.42, plante: "jasmin" },
  { t: "jarre", x: -2, z: REP.bord + 0.55, r: 0.42, plante: "oranger" },
];

// Lanternes : x, y, z, vraie lumière ou non
const g = P + COTES.galerie / 2;
export const LAMPES = [
  ...[-3.6, 0, 3.6].flatMap((k) => [[k, 2.75, -g], [g, 2.75, k], [-g, 2.75, k]]),
  [-3.6, 2.75, g], [3.6, 2.75, g],
  [0, 2.85, m, 1], [m - 0.3, 2.75, 0, 1], [-m, 2.75, 0, 1], [0, 2.75, -m, 1], [m - 0.3, 2.8, 3], [m - 0.3, 2.8, -3], [-m, 2.8, 3], [-m, 2.8, -3], [3, 2.8, -m], [-3, 2.8, -m],
];

export const MINARET = [25, -38];

// La médina autour : maisons serrées, inventées (pas le vrai plan d'Alger). [x, z, largeur, profondeur, hauteur]
export const VOISINS = (() => {
  let g = 41;
  const r = () => (g = (g * 16807) % 2147483647) / 2147483647, L = [];
  for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) {
    const x = i * 9.6 + (r() - 0.5) * 1.2, z = j * 9.6 + (r() - 0.5) * 1.2, l = 7.2 + r() * 1.7, p = 7.2 + r() * 1.7, d = Math.hypot(x, z);
    const dar = Math.abs(x) < 10.6 + l / 2 + 1.2 && Math.abs(z) < 10.6 + p / 2 + 1.2;
    const placette = Math.abs(x) < 8.5 && z > 8 && z < 29; // petite place devant la porte
    const tour = Math.abs(x - MINARET[0] - 1.5) < 6 + l / 2 && Math.abs(z - MINARET[1]) < 4 + p / 2;
    if (dar || placette || tour || d > 68) continue;
    L.push([x, z, l, p, (z > 6 ? 3.4 + r() * 1.6 : 3.7 + r() * 3) + (d > 40 ? r() * 1.6 : 0)]);
  }
  return L;
})();

// Le téléphone occupe un côté de l'écran (ordinateur) ou le bas (téléphone) : le décor est décalé d'autant.
export const PLACE = { dx: -0.1, dy: 0.17 };

// dx / dy = décalage de l'image (écran large / téléphone). arret / trajet : part du défilement.
// feuille, plan et murs : une seule étape brève. Le miroir arabe est appliqué dans camera.js.
export const ARRETS = [
  { id: "feuille", arret: 0.7, trajet: 0.35, orbite: { cible: [0, 0, 0], az: 0, pol: 0.1, l: 24, h: 25, f: 3, dx: -0.09, dy: 0.13 } },
  { id: "plan", arret: 0.05, trajet: 0.6, orbite: { cible: [0, 0, 0], az: 4, pol: 8, l: 24, h: 25, f: 4, dx: -0.09, dy: 0.13 } },
  { id: "murs", arret: 0.1, trajet: 0.95, orbite: { cible: [0, 0.6, 0.4], az: 26, pol: 47, l: 28, h: 23, f: 14, dx: -0.09, dy: 0.15 } },
  { id: "porte", arret: 0.9, trajet: 0.8, orbite: { cible: [0, 1.75, O], az: 0, pol: 88.5, l: 4.2, h: 5.4, f: 42, ...PLACE } },
  { id: "skifa", arret: 0.05, trajet: 0.8, pas: [[0, 1.6, 9.7]], vers: [0, 1.5, 0], f: 52 },
  { id: "patio", arret: 1.2, trajet: 0.6, pas: [[0, 1.62, 7.4], [0, 1.65, 5.9]], vers: [0, 1.55, -1], f: 58 },
  { id: "arcs", arret: 0.05, trajet: 1, pas: [[0, 1.63, 4.5], [-0.25, 1.62, 3.6], [-1.5, 1.58, 3.0], [-2.7, 1.5, 2.6]], vers: [2.6, 1.95, -3.2], f: 52 },
  { id: "maries", arret: 1.2, trajet: 1.2, pas: [[-1.6, 1.6, 1.9], [0.4, 1.62, 2.1], [2.2, 1.62, 0.7], [4.2, 1.62, 0.05], [5.75, 1.62, 0]], vers: [9.6, 1.25, 0], f: 58 },
  { id: "henne", arret: 1.2, trajet: 1.2, pas: [[4.2, 1.62, 0.05], [2.0, 1.62, -1.6], [-1.6, 1.62, -1.7], [-4.2, 1.6, -0.05], [-5.75, 1.6, 0]], vers: [-9.4, 0.85, 0], f: 58 },
  { id: "the", arret: 1.2, trajet: 1.2, pas: [[-4.2, 1.6, -0.05], [-2.4, 1.6, -1.3], [-0.4, 1.6, -3], [0, 1.6, -4.4], [0, 1.55, -5.75]], vers: [0, 0.85, -9.4], f: 58 },
  { id: "terrasse", arret: 1.2, trajet: 0.9, pas: [[0, 1.6, -4.2], [0, 2.4, -1.4], [0, 6.2, 1.8], [-1.5, 13, 8], [-12, 16.5, 25]], vers: [0, 6.4, 0], f: 46 },
  { id: "fin", arret: 1.2, trajet: 0, pas: [[0, 0, 0]], vers: [1, 9, -8], f: 46 },
];
