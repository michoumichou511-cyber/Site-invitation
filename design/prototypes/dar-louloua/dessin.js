// Le plan à l'encre, tiré des mêmes données que la 3D.
// Chaque trait porte son ordre d'arrivée dans le rouge (0 à 255) : la plume avance et recule avec le défilement.
import { COTES, MEUBLES, MURS, PIECES, REP } from "./donnees.js";

export const TAILLE = 27; // mètres couverts par la feuille dessinée
const { P, I, O, bord } = REP;

export function dessinerPlan(px, textes, polices, miroir) {
  const c = Object.assign(document.createElement("canvas"), { width: px, height: px }), g = c.getContext("2d"), k = px / TAILLE;
  g.setTransform(k * miroir, 0, 0, k, px / 2, px / 2);
  g.lineCap = "round"; g.lineJoin = "round";
  const encre = (o, a = 1) => `rgba(${Math.round(Math.min(1, o) * 255)},0,0,${a})`;
  let graine = 9;
  const r = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
  // trait tremblé, coupé en petits morceaux qui arrivent l'un après l'autre
  const trait = (pts, o0, o1, l = 0.03, a = 0.9) => {
    const L = [];
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]), n = Math.max(1, Math.ceil(d / 0.4)); for (let j = 0; j < n; j++) L.push([0, 1].map((q) => { const t = (j + q) / n; return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; })); }
    L.forEach(([p, q], i) => { g.strokeStyle = encre(o0 + ((o1 - o0) * i) / L.length, a); g.lineWidth = l * (0.8 + r() * 0.4); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); });
  };
  const cercle = (x, z, R, n = 40, d = 0) => Array.from({ length: n + 1 }, (_, i) => [x + Math.sin((i * 2 * Math.PI) / n + d) * R, z + Math.cos((i * 2 * Math.PI) / n + d) * R]);
  const rect = (x, z, l, p, cap = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]) => { const u = (a * l) / 2, v = (b * p) / 2; return [x + Math.cos(cap) * u + Math.sin(cap) * v, z - Math.sin(cap) * u + Math.cos(cap) * v]; });

  // 1. murs coupés : pleins et foncés
  MURS.forEach((w, i) => {
    const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, ep = /^(ref|skifa)/.test(w.id) ? 0.3 : COTES.mur, o = 0.22 + (i / MURS.length) * 0.3;
    let s = 0;
    for (const t of [...w.trous].sort((a, b) => a.s - b.s).concat({ s: L + 9, l: 0 })) {
      const f = Math.min(L, t.s - t.l / 2);
      for (let q = s; q < f - 0.001; q += 0.3) {
        const n = Math.min(0.31, f - q), mx = w.a[0] + ux * (q + n / 2), mz = w.a[1] + uz * (q + n / 2);
        g.save(); g.translate(mx, mz); g.rotate(Math.atan2(uz, ux)); g.fillStyle = encre(o + (q / L) * 0.05, 0.9 + r() * 0.08); g.fillRect(-n / 2, -ep / 2, n, ep); g.restore();
      }
      if (t.l) {
        const at = (u, v) => [w.a[0] + ux * u - uz * v, w.a[1] + uz * u + ux * v], a = t.s - t.l / 2, b = t.s + t.l / 2;
        if (t.arc) { trait([at(a, ep / 2), at(b, ep / 2)], o, o + 0.1, 0.018); trait([at(a, -ep / 2), at(b, -ep / 2)], o, o + 0.1, 0.018); }
        else for (const v of [-0.06, 0.06]) trait([at(a, v), at(b, v)], o, o + 0.1, 0.02);
        s = b;
      }
    }
  });
  // vantaux de l'entrée
  for (const s of [-1, 1]) trait([[s * 0.8, O], [s * 0.8, O - 0.8], ...Array.from({ length: 9 }, (_, i) => [s * (0.8 - Math.sin((i * Math.PI) / 16) * 0.8), O - Math.cos((i * Math.PI) / 16) * 0.8])], 0.5, 0.56, 0.022);

  // 2. arcades : colonnes et projection des arcs
  const e = COTES.patio / COTES.travees;
  for (let q = 0; q < 4; q++) for (let i = 0; i < COTES.travees; i++) {
    const tour = ([x, z]) => (q === 0 ? [x, z] : q === 1 ? [z, -x] : q === 2 ? [-x, -z] : [-z, x]), o = 0.56 + (q * 5 + i) * 0.006, x = -P + i * e;
    trait(rect(...tour([x, P]), 0.34, 0.34), o, o + 0.02, 0.028);
    g.fillStyle = encre(o, 0.9); g.beginPath(); g.arc(...tour([x, P]), 0.1, 0, 7); g.fill();
    for (const d of [-0.14, 0.14]) trait([tour([x + 0.2, P + d]), tour([x + e - 0.2, P + d])], o, o + 0.03, 0.013, 0.7);
    for (const u of [0.45, 0.9, 1.35]) trait([tour([x + u, P + 0.35]), tour([x + u, I - 0.4])], o + 0.1, o + 0.12, 0.009, 0.45);
  }
  // calepinage du patio : bordure d'étoiles, filets
  trait(rect(0, 0, 8.3, 8.3), 0.66, 0.7, 0.014); trait(rect(0, 0, 7.5, 7.5), 0.68, 0.72, 0.014);
  for (let q = 0; q < 4; q++) for (let i = -9; i <= 9; i++) {
    const x = i * 0.415, z = 3.95, [a, b] = q === 0 ? [x, z] : q === 1 ? [z, x] : q === 2 ? [x, -z] : [-z, x];
    trait(Array.from({ length: 17 }, (_, j) => { const R = j % 2 ? 0.105 : 0.155; return [a + Math.sin((j * Math.PI) / 8) * R, b + Math.cos((j * Math.PI) / 8) * R]; }), 0.7 + (q + i / 20) * 0.02, 0.71 + (q + i / 20) * 0.02, 0.01, 0.75);
  }

  // 3. meubles
  MEUBLES.forEach((m, i) => {
    const o = m.t === "fontaine" ? 0.12 : 0.76 + (i / MEUBLES.length) * 0.16;
    if (m.t === "fontaine") { for (const [R, l] of [[1.3, 0.02], [1.15, 0.032], [1, 0.014]]) trait(cercle(0, 0, R, 8, Math.PI / 8), 0.1, 0.15, l); return; }
    if (m.l) {
      trait(rect(m.x, m.z, m.l, m.p, m.cap), o, o + 0.04, 0.02);
      const n = m.t === "sedari" ? Math.round(m.l / 0.56) : m.t === "tapis" ? 9 : 2;
      for (let j = 1; j < n; j++) { const u = -m.l / 2 + (j * m.l) / n, at = (v) => [m.x + Math.cos(m.cap) * u + Math.sin(m.cap) * v, m.z - Math.sin(m.cap) * u + Math.cos(m.cap) * v]; trait([at(m.t === "tapis" ? -m.p / 2 + 0.12 : -m.p / 2), at(m.t === "tapis" ? m.p / 2 - 0.12 : -m.p / 6)], o + 0.02, o + 0.05, 0.011, 0.7); }
      if (m.t === "tapis") trait(rect(m.x, m.z, m.l - 0.24, m.p - 0.24, m.cap), o + 0.01, o + 0.04, 0.012, 0.7);
    } else {
      trait(cercle(m.x, m.z, m.r), o, o + 0.02, 0.018); trait(cercle(m.x, m.z, m.r * 0.62), o + 0.01, o + 0.03, 0.011, 0.7);
      if (m.plante) for (let j = 0; j < 26; j++) { const a = r() * 7, d = r() * 0.62; trait([[m.x + Math.cos(a) * d, m.z + Math.sin(a) * d], [m.x + Math.cos(a + 0.5) * (d + 0.1), m.z + Math.sin(a + 0.5) * (d + 0.1)]], o, o + 0.04, 0.012, 0.8); }
    }
  });
  // 4. ruelle : pavés et marches
  trait([[-1.3, bord + 0.5], [1.3, bord + 0.5], [1.3, bord]], 0.93, 0.95, 0.018); trait([[-1.3, bord + 0.5], [-1.3, bord]], 0.93, 0.95, 0.018);
  for (let i = 0; i < 90; i++) { const x = (r() - 0.5) * 9, z = bord + 0.8 + r() * 1.8; trait([[x, z], [x + 0.14 + r() * 0.2, z + (r() - 0.5) * 0.05]], 0.94, 0.97, 0.012, 0.55); }

  // 5. textes : jamais en miroir
  g.textAlign = "center"; g.textBaseline = "middle"; g.direction = textes.dir;
  const ecrire = (t, x, z, corps, police, o0, o1, a = 0.95) => {
    g.save(); g.setTransform(k / 100, 0, 0, k / 100, px / 2 + x * miroir * k, px / 2 + z * k); g.font = `${corps * 100}px ${police}`;
    const l = (g.measureText(t).width / 2) * miroir, d = g.createLinearGradient(-l, 0, l, 0);
    d.addColorStop(0, encre(o0, a)); d.addColorStop(1, encre(o1, a)); g.fillStyle = d; g.fillText(t, 0, 0); g.restore();
  };
  const ar = textes.dir === "rtl";
  ecrire(textes.prenoms[0], 0, ar ? -2.35 : -2.25, ar ? 1.7 : 2.1, polices.prenoms, 0, 0.04);
  ecrire(textes.et, 0, ar ? -0.12 : 0.05, ar ? 1.1 : 1.35, polices.prenoms, 0.05, 0.06);
  ecrire(textes.prenoms[1], 0, ar ? 1.95 : 2.1, ar ? 1.7 : 2.1, polices.prenoms, 0.06, 0.1);
  ecrire(textes.date, 0, 3.32, ar ? 0.5 : 0.42, polices.titre, 0.1, 0.13);
  for (const [n, x, z, rot] of [["maries", PIECES.maries.c[0] - 0.35, 0, 1], ["henne", PIECES.henne.c[0] + 0.95, 0, 1], ["the", 0, PIECES.the.c[1] + 1.15, 0], ["skifa", 0, PIECES.skifa.c[1], 0]]) {
    if (rot) continue;
    ecrire(textes.pieces[n], x, z, 0.4, polices.titre, 0.95, 0.98);
  }
  for (const [n, x] of [["maries", (P + I) / 2], ["henne", -(P + I) / 2]]) {
    g.save(); g.setTransform(1, 0, 0, 1, px / 2 + x * miroir * k, px / 2); g.rotate(-Math.PI / 2); g.font = `${0.42 * k}px ${polices.titre}`; g.fillStyle = encre(0.96); g.fillText(textes.pieces[n], 0, 0); g.restore();
  }
  ecrire(textes.pieces.patio, 0, -(P + I) / 2, 0.42, polices.titre, 0.95, 0.98);
  return c;
}
