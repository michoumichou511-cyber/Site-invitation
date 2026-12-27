// Matières peintes au chargement (aucune image à télécharger). m = taille réelle du motif, en mètres.

export const hasard = (g) => () => ((g = (g * 1664525 + 1013904223) >>> 0) / 4294967296);
const toile = (n, h = n) => (globalThis.document ? Object.assign(document.createElement("canvas"), { width: n, height: h }) : new OffscreenCanvas(n, h));

// Bruit raccordable : octaves de grilles aléatoires interpolées
const NUAGES = new Map(); // les mêmes nuages servent à plusieurs matières
function nuage(...a) { const k = a.join(); if (!NUAGES.has(k)) NUAGES.set(k, calculer(...a)); return NUAGES.get(k); }
function calculer(n, base, octaves, graine) {
  const r = hasard(graine), out = new Float32Array(n * n);
  let amp = 0.5;
  for (let o = 0, k = base; o < octaves; o++, k *= 2, amp *= 0.5) {
    const g = Float32Array.from({ length: k * k }, r);
    const ix = new Int32Array(n), fx = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const u = (i * k) / n, f = u % 1;
      ix[i] = Math.floor(u);
      fx[i] = f * f * (3 - 2 * f);
    }
    for (let y = 0; y < n; y++) {
      const a = ix[y] * k, b = ((ix[y] + 1) % k) * k, v = fx[y];
      for (let x = 0; x < n; x++) {
        const c = ix[x], d = (c + 1) % k, u = fx[x];
        out[y * n + x] += amp * ((g[a + c] * (1 - u) + g[a + d] * u) * (1 - v) + (g[b + c] * (1 - u) + g[b + d] * u) * v);
      }
    }
  }
  return out;
}

function pixels(n, f) {
  const c = toile(n), x = c.getContext("2d"), im = x.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const p = f(i % n, (i / n) | 0, i);
    im.data[i * 4] = p[0]; im.data[i * 4 + 1] = p[1]; im.data[i * 4 + 2] = p[2]; im.data[i * 4 + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  return c;
}
const gris = (v) => [v, v, v];
const mele = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const borne = (v) => Math.min(1, Math.max(0, v));

// Vieillit un dessin déjà peint : taches et grain
function user(c, force, graine) {
  const x = c.getContext("2d"), n = c.width, im = x.getImageData(0, 0, n, n), b = nuage(n, 4, 6, graine), r = hasard(graine + 1);
  for (let i = 0; i < n * n; i++) {
    const k = 1 + (b[i] - 0.5) * force + (r() - 0.5) * force * 0.35;
    for (let j = 0; j < 3; j++) im.data[i * 4 + j] *= k;
  }
  x.putImageData(im, 0, 0);
  return c;
}

function chaux(teinte, sale) {
  const n = 512, a = nuage(n, 3, 7, 11), b = nuage(n, 24, 4, 12), f = nuage(n, 2, 3, 15);
  // coups de taloche : bruit étiré, plus quelques fissures là où le bruit passe par une crête
  const crete = (i) => borne(1 - Math.abs(f[i] - 0.45) * 420) * borne((a[i] - 0.5) * 9);
  return {
    m: 2.2,
    couleur: pixels(n, (x, y, i) => mele(mele(teinte, sale, borne((a[i] - 0.38) * 2.1) * 0.62), [92, 74, 56], crete(i) * 0.3)),
    relief: pixels(n, (x, y, i) => gris(255 * borne(a[i] * 0.7 + b[i] * 0.3 - crete(i) * 0.14))),
  };
}

function etoile(x, cx, cy, r, creux = 0.765) {
  x.beginPath();
  for (let i = 0; i < 16; i++) {
    const t = (i * Math.PI) / 8, q = i % 2 ? r * creux : r;
    x.lineTo(cx + Math.sin(t) * q, cy + Math.cos(t) * q);
  }
  x.closePath();
}

// Sol du patio : étoiles à huit branches et croix, chaque pièce coupée à la main (teinte et niveau différents)
function zellige() {
  const n = 1024, k = 4, p = n / k, r = hasard(5), c = toile(n), x = c.getContext("2d"), e = toile(n), y = e.getContext("2d");
  x.fillStyle = "#b9ab92"; x.fillRect(0, 0, n, n);
  y.fillStyle = "#303030"; y.fillRect(0, 0, n, n);
  const ton = (L) => { const [h, s, l] = L[(r() * L.length) | 0]; return `hsl(${h + r() * 8 - 4} ${s + r() * 10 - 5}% ${l + r() * 9 - 4.5}%)`; };
  const niveau = () => { const v = 165 + r() * 80; return `rgb(${v},${v},${v})`; };
  const bleus = [[203, 78, 30], [200, 70, 38], [172, 48, 26]], sable = [[40, 42, 82], [38, 36, 78]], coeur = [[36, 62, 58], [14, 52, 40], [203, 70, 34]];
  for (let j = 0; j < k; j++)
    for (let i = 0; i < k; i++) {
      // croix entre les étoiles, en quatre pointes séparées par un joint
      const X = i * p, Y = j * p;
      for (let q = 0; q < 4; q++) {
        const t1 = ton(sable), t2 = niveau();
        for (const [dx, dy] of [[0, 0], [n, 0], [0, n], [n, n]])
          for (const [g, t] of [[x, t1], [y, t2]]) {
            g.save(); g.translate((X + dx) % (n + 1), (Y + dy) % (n + 1)); g.rotate((q * Math.PI) / 2);
            g.fillStyle = t; g.beginPath(); g.moveTo(4, 5); g.lineTo(p * 0.145, p * 0.14); g.lineTo(p * 0.49, 5); g.lineTo(p * 0.49, -5); g.lineTo(p * 0.145, -p * 0.14 + 8); g.lineTo(4, -5 + 9); g.closePath(); g.fill();
            g.restore();
          }
      }
      const cx = X + p / 2, cy = Y + p / 2, pal = (i + j) % 2 ? bleus : [[168, 52, 27], [203, 78, 30]];
      // seize éclats autour d'une petite étoile
      for (let q = 0; q < 8; q++) {
        const a = (q * Math.PI) / 4, t1 = ton(pal), t2 = niveau();
        for (const [g, t] of [[x, t1], [y, t2]]) {
          g.save(); g.translate(cx, cy); g.rotate(a); g.fillStyle = t;
          g.beginPath(); g.moveTo(0, -p * 0.485); g.lineTo(p * 0.137, -p * 0.345); g.lineTo(p * 0.088, -p * 0.225); g.lineTo(0, -p * 0.262); g.lineTo(-p * 0.088, -p * 0.225); g.lineTo(-p * 0.137, -p * 0.345); g.closePath(); g.fill();
          g.restore();
        }
      }
      etoile(x, cx, cy, p * 0.24); x.fillStyle = ton(sable); x.fill();
      etoile(y, cx, cy, p * 0.24); y.fillStyle = niveau(); y.fill();
      x.strokeStyle = "#a99a80"; x.lineWidth = 4; etoile(x, cx, cy, p * 0.14); x.fillStyle = ton(coeur); x.fill(); x.stroke();
    }
  return { m: 1.15, couleur: user(c, 0.42, 21), relief: e };
}

// Carreaux de faïence carrés des maisons d'Alger : rinceaux bleus, jaune et vert sur blanc
function faience() {
  const n = 768, k = 6, p = n / k, r = hasard(8), c = toile(n), x = c.getContext("2d"), e = toile(n), y = e.getContext("2d");
  x.fillStyle = "#a39883"; x.fillRect(0, 0, n, n); y.fillStyle = "#222"; y.fillRect(0, 0, n, n);
  for (let j = 0; j < k; j++)
    for (let i = 0; i < k; i++) {
      const v = r() * 12, h = 185 + r() * 65;
      x.save(); x.translate(i * p, j * p); x.beginPath(); x.rect(2, 2, p - 4, p - 4); x.clip();
      x.fillStyle = `hsl(${42 + r() * 8} 34% ${83 - v}%)`; x.fillRect(0, 0, p, p);
      x.translate(p / 2, p / 2);
      const bleu = `hsl(${206 + r() * 8} ${66 + r() * 12}% ${27 + r() * 9}%)`;
      for (let q = 0; q < 4; q++) {
        x.save(); x.rotate((q * Math.PI) / 2);
        x.fillStyle = bleu; x.beginPath(); x.moveTo(p / 2, p / 2); x.arc(p / 2, p / 2, p * 0.3, Math.PI, 1.5 * Math.PI); x.closePath(); x.fill();
        x.fillStyle = `hsl(40 70% ${54 + r() * 8}%)`; x.beginPath(); x.moveTo(p / 2, p / 2); x.arc(p / 2, p / 2, p * 0.17, Math.PI, 1.5 * Math.PI); x.closePath(); x.fill();
        x.fillStyle = `hsl(${164 + r() * 12} 42% 28%)`; x.beginPath(); x.ellipse(0, -p * 0.31, p * 0.055, p * 0.14, 0, 0, 7); x.fill();
        x.strokeStyle = bleu; x.lineWidth = 3.4; x.beginPath(); x.moveTo(0, -p * 0.12); x.quadraticCurveTo(p * 0.2, -p * 0.2, p * 0.16, -p * 0.36); x.moveTo(0, -p * 0.12); x.quadraticCurveTo(-p * 0.2, -p * 0.2, -p * 0.16, -p * 0.36); x.stroke();
        x.restore();
      }
      etoile(x, 0, 0, p * 0.17); x.fillStyle = bleu; x.fill();
      x.fillStyle = "hsl(40 72% 60%)"; x.beginPath(); x.arc(0, 0, p * 0.06, 0, 7); x.fill();
      x.restore();
      y.fillStyle = `rgb(${h},${h},${h})`; y.fillRect(i * p + 2.5, j * p + 2.5, p - 5, p - 5);
    }
  return { m: 0.84, couleur: user(c, 0.36, 31), relief: e };
}

function tomettes() {
  const n = 768, r = hasard(13), c = toile(n), x = c.getContext("2d"), e = toile(n), y = e.getContext("2d");
  x.fillStyle = "#8f7a62"; x.fillRect(0, 0, n, n); y.fillStyle = "#222"; y.fillRect(0, 0, n, n);
  const L = n / 6, H = n / 4; // hexagones : 6 colonnes, rangs décalés
  const vus = {};
  for (let j = 0; j <= 8; j++)
    for (let i = -1; i <= 6; i++) {
      const cx = (i + (j % 2) / 2) * L, cy = (j * H) / 2, s = `${(i + 6) % 6},${j % 8}`;
      const [h, l, v] = (vus[s] ??= [15 + r() * 14, 42 + r() * 20, 140 + r() * 100]);
      const trace = (g) => { g.beginPath(); for (let q = 0; q < 6; q++) { const t = (q * Math.PI) / 3; g.lineTo(cx + Math.sin(t) * L * 0.555, cy + Math.cos(t) * H * 0.325); } g.closePath(); g.fill(); };
      x.fillStyle = `hsl(${h} ${27 + (l % 5) * 3}% ${l}%)`; trace(x);
      y.fillStyle = `rgb(${v},${v},${v})`; trace(y);
    }
  return { m: 1, couleur: user(c, 0.6, 41), relief: user(e, 0.5, 42) };
}

function bois() {
  const n = 512, a = nuage(n, 2, 5, 51), b = nuage(n, 16, 4, 52);
  const veine = (x, y) => { const d = a[((y >> 3) % n) * n + x] * 9 + b[((y >> 4) % n) * n + x] * 0.9; return Math.abs((d % 1) - 0.5) * 2; };
  return {
    m: 0.9,
    couleur: pixels(n, (x, y, i) => mele([74, 40, 21], [134, 82, 45], borne(veine(x, y) * 0.75 + (b[i] - 0.5) * 0.9))),
    relief: pixels(n, (x, y, i) => gris(110 + veine(x, y) * 90 + b[i] * 50)),
  };
}

function laiton() {
  const n = 256, r = hasard(61), pts = Array.from({ length: 150 }, () => [r() * n, r() * n]), a = nuage(n, 4, 5, 62);
  const d = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let m = 1e9;
    for (const [u, v] of pts) { const p = Math.abs(u - x), q = Math.abs(v - y), s = Math.min(p, n - p) ** 2 + Math.min(q, n - q) ** 2; if (s < m) m = s; }
    d[y * n + x] = Math.sqrt(m) / 16;
  }
  return { m: 0.3, couleur: pixels(n, (x, y, i) => mele([206, 160, 84], [112, 74, 34], borne((a[i] - 0.42) * 2.4) * 0.8)), relief: pixels(n, (x, y, i) => gris(255 * borne(d[i]))) };
}

function marbre() {
  const n = 512, a = nuage(n, 3, 7, 71), b = nuage(n, 2, 5, 72);
  const v = (i) => borne(1 - Math.abs(a[i] - 0.5) * 22) * borne(b[i] * 2.2 - 0.5);
  return { m: 1.3, couleur: pixels(n, (x, y, i) => mele(mele([233, 226, 214], [206, 196, 182], borne((b[i] - 0.4) * 2.5)), [150, 140, 130], v(i) * 0.6)), relief: pixels(n, (x, y, i) => gris(150 + a[i] * 90 - v(i) * 60)) };
}

// Velours brodé d'or
function brocart() {
  const n = 512, c = toile(n), x = c.getContext("2d"), e = toile(n), y = e.getContext("2d"), k = 3, p = n / k;
  x.fillStyle = "#b9b9b9"; x.fillRect(0, 0, n, n); y.fillStyle = "#555"; y.fillRect(0, 0, n, n);
  for (let j = -1; j <= k; j++) for (let i = -1; i <= k; i++) {
    const cx = (i + 0.5 + (((j + 4) % 2) / 2) * 0) * p, cy = (j + 0.5) * p;
    for (const [g, t] of [[x, "#fff3c4"], [y, "#fff"]]) {
      g.save(); g.translate(cx, cy); g.strokeStyle = t; g.fillStyle = t; g.lineWidth = 4;
      etoile(g, 0, 0, p * 0.36); g.stroke(); etoile(g, 0, 0, p * 0.13); g.fill();
      for (let q = 0; q < 8; q++) { g.rotate(Math.PI / 4); g.beginPath(); g.ellipse(0, p * 0.225, p * 0.035, p * 0.07, 0, 0, 7); g.fill(); }
      g.beginPath(); g.arc(p / 2, p / 2, p * 0.1, 0, 7); g.stroke(); g.restore();
    }
  }
  // trame
  for (const g of [x, y]) { g.globalAlpha = 0.16; g.fillStyle = "#000"; for (let i = 0; i < n; i += 4) { g.fillRect(i, 0, 1.5, n); g.fillRect(0, i, n, 1.5); } g.globalAlpha = 1; }
  return { m: 0.62, couleur: user(c, 0.5, 81), relief: e };
}

function tapis(g) {
  const c = toile(1024, 384), x = c.getContext("2d"), r = hasard(90 + g);
  const P = [["#7d1f22", "#1f3550", "#d9c08c", "#a5542f"], ["#6b1a2c", "#c49a4a", "#ead9b4", "#27493f"], ["#20415f", "#8a2a25", "#e0cda0", "#b98235"]][g];
  x.fillStyle = P[0]; x.fillRect(0, 0, 1024, 384);
  [[14, P[2]], [24, P[1]], [52, P[2]], [58, P[3]], [70, P[0]]].forEach(([d, t]) => { x.fillStyle = t; x.fillRect(d, d, 1024 - 2 * d, 384 - 2 * d); });
  for (let i = 34; i < 1000; i += 18) for (const y of [31, 339]) { x.fillStyle = (i / 18) & 1 ? P[2] : P[3]; x.beginPath(); x.moveTo(i, y); x.lineTo(i + 8, y + 7); x.lineTo(i, y + 14); x.lineTo(i - 8, y + 7); x.fill(); }
  for (let y = 60; y < 330; y += 18) for (const i of [38, 986]) { x.fillStyle = P[2]; x.beginPath(); x.moveTo(i, y); x.lineTo(i + 7, y + 8); x.lineTo(i, y + 16); x.lineTo(i - 7, y + 8); x.fill(); }
  for (let i = 0; i < 5; i++) {
    const cx = 512 + (i - 2) * 172;
    for (let q = 7; q > 0; q--) { x.fillStyle = P[(q + i) % 2 ? 2 : (q % 3) + 1] ?? P[1]; const w = q * 11.5, h = q * 16; x.beginPath(); for (let s = 0; s <= q; s++) { x.lineTo(cx - w + (s * w) / q, 192 - (s * h) / q); x.lineTo(cx - w + ((s + 1) * w) / q, 192 - (s * h) / q); } for (let s = q; s >= 0; s--) { x.lineTo(cx + w - (s * w) / q, 192 - (s * h) / q); } for (let s = 0; s <= q; s++) x.lineTo(cx + w - (s * w) / q, 192 + (s * h) / q); for (let s = q; s >= 0; s--) x.lineTo(cx - w + (s * w) / q, 192 + (s * h) / q); x.fill(); }
    if (i < 4) for (const y of [112, 272]) { x.fillStyle = P[1]; etoile(x, cx + 86, y, 26); x.fill(); x.fillStyle = P[2]; etoile(x, cx + 86, y, 12); x.fill(); }
  }
  for (let y = 0; y < 384; y += 3) { x.fillStyle = `rgba(0,0,0,${0.08 + r() * 0.16})`; x.fillRect(0, y, 1024, 1); }
  for (let i = 0; i < 9000; i++) { x.fillStyle = r() < 0.5 ? "rgba(255,240,210,.10)" : "rgba(20,8,4,.14)"; x.fillRect(r() * 1024, r() * 384, 2 + r() * 5, 1.4); }
  return { m: 0, couleur: c, relief: c };
}

// Plâtre sculpté : arabesques en creux, pour la frise au-dessus des arcs
function stuc() {
  const n = 512, c = toile(n), x = c.getContext("2d");
  x.fillStyle = "#d8d8d8"; x.fillRect(0, 0, n, n);
  const k = 4, p = n / k;
  for (let j = -1; j <= k; j++) for (let i = -1; i <= k; i++) {
    x.save(); x.translate((i + 0.5) * p, (j + 0.5) * p);
    x.strokeStyle = "#2a2a2a"; x.fillStyle = "#2a2a2a"; x.lineWidth = 5; etoile(x, 0, 0, p * 0.44); x.stroke();
    x.lineWidth = 3.2;
    for (let q = 0; q < 8; q++) { x.rotate(Math.PI / 4); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(p * 0.12, -p * 0.08, p * 0.1, -p * 0.26, 0, -p * 0.33); x.bezierCurveTo(-p * 0.06, -p * 0.24, 0, -p * 0.14, p * 0.05, -p * 0.17); x.stroke(); x.beginPath(); x.arc(p * 0.09, -p * 0.2, p * 0.02, 0, 7); x.fill(); }
    x.restore();
  }
  const coul = toile(n), y = coul.getContext("2d");
  y.fillStyle = "#e9decb"; y.fillRect(0, 0, n, n); y.globalAlpha = 0.5; y.globalCompositeOperation = "multiply"; y.drawImage(c, 0, 0);
  return { m: 0.5, couleur: user(coul, 0.25, 97), relief: c };
}

// Enduit de médina : lait de chaux, coulures, plaques tombées qui laissent voir la brique
function crepi() {
  const n = 512, a = nuage(n, 3, 7, 11), b = nuage(n, 24, 4, 12), f = nuage(n, 2, 5, 72);
  const mur = (x, y) => { const j = (y / 9) | 0, u = (x + (j % 2) * 13) % 26, t = ((Math.sin(j * 12.9 + ((x + (j % 2) * 13) / 26 | 0) * 78.2) * 43758.5) % 1 + 1) % 1; return y % 9 < 1.6 || u < 1.8 ? [176, 158, 134] : [158 + t * 34, 112 + t * 26, 82 + t * 20]; };
  const chute = (i) => borne((f[i] - 0.665) * 40);
  return {
    m: 4.2,
    couleur: pixels(n, (x, y, i) => { const e = chute(i), l = borne(1 - Math.abs(f[i] - 0.66) * 70); return mele(mele([244, 238, 228], [206, 190, 168], borne((a[i] - 0.42) * 1.8) * 0.7 + (b[i] - 0.5) * 0.25), l > 0.02 && e < 1 ? [150, 134, 114] : mur(x, y), Math.max(e, l * 0.5)); }),
    relief: pixels(n, (x, y, i) => gris(255 * borne(0.62 + (a[i] - 0.5) * 0.3 + (b[i] - 0.5) * 0.22 - chute(i) * 0.4 + (chute(i) > 0.5 && mur(x, y)[0] !== 176 ? 0.12 : 0)))),
  };
}

function paves() { // pierres de ruelle, usées, joints de terre
  const n = 768, r = hasard(17), c = toile(n), x = c.getContext("2d"), e = toile(n), y = e.getContext("2d"), R = 12, h = n / R;
  x.fillStyle = "#7c6a52"; x.fillRect(0, 0, n, n); y.fillStyle = "#2a2a2a"; y.fillRect(0, 0, n, n);
  for (let j = 0; j < R; j++) { let u = r() * 40; const fin = u + n; while (u < fin - 20) { const w = Math.min(fin - u, 58 + r() * 56), v = 130 + r() * 110, t = `hsl(${32 + r() * 12} ${14 + r() * 12}% ${48 + r() * 20}%)`; for (const d of [0, -n]) for (const [g, k] of [[x, t], [y, `rgb(${v},${v},${v})`]]) { g.fillStyle = k; g.beginPath(); g.roundRect(u + d + 3, j * h + 3 + r() * 2, w - 6, h - 7, 11); g.fill(); } u += w; } }
  return { m: 3.4, couleur: user(c, 0.7, 41), relief: user(e, 0.6, 42) };
}

function tuileRouge() { // tuiles canal : bosses et rangs décalés
  const n = 384, b = nuage(512, 4, 6, 21), k = 8, p = n / k, q = n / 5;
  const f = (x, y) => { const c = (x / p) | 0, u = ((x % p) / p - 0.5) * 2, v = (y + c * 7) % q / q; return [Math.sqrt(Math.max(0, 1 - u * u)) * (0.72 + 0.28 * v), ((Math.sin(c * 91.7 + (((y + c * 7) / q) | 0) * 47.3) * 9301) % 1 + 1) % 1]; };
  return { m: 1.5, couleur: pixels(n, (x, y) => { const [h, t] = f(x, y); return mele([88, 44, 30], mele([186, 98, 62], [214, 146, 98], t), borne(h * 0.95 + (b[y * 512 + x] - 0.5) * 0.7)); }), relief: pixels(n, (x, y) => gris(f(x, y)[0] * 235)) };
}

function plafond() { // bois peint : étoiles et entrelacs
  const n = 512, k = 2, p = n / k, c = toile(n), x = c.getContext("2d");
  x.fillStyle = "#1f4b40"; x.fillRect(0, 0, n, n);
  for (let j = -1; j <= k; j++) for (let i = -1; i <= k; i++) {
    x.save(); x.translate((i + 0.5) * p, (j + 0.5) * p);
    for (const [d, t] of [[0.5, "#d2a24a"], [0.47, "#7d2420"], [0.36, "#d2a24a"], [0.34, "#1d4668"], [0.22, "#e9d6a4"], [0.19, "#2c6a55"], [0.09, "#d2a24a"]]) { etoile(x, 0, 0, p * d); x.fillStyle = t; x.fill(); }
    x.fillStyle = "#e9d6a4"; for (let q = 0; q < 8; q++) { x.rotate(Math.PI / 4); x.beginPath(); x.ellipse(0, p * 0.275, p * 0.018, p * 0.045, 0, 0, 7); x.fill(); x.beginPath(); x.arc(0, p * 0.415, p * 0.018, 0, 7); x.fill(); }
    x.translate(p / 2, p / 2); for (const [d, t] of [[0.17, "#d2a24a"], [0.145, "#a9452b"], [0.07, "#e9d6a4"]]) { x.save(); x.rotate(Math.PI / 8); etoile(x, 0, 0, p * d); x.fillStyle = t; x.fill(); x.restore(); }
    x.restore();
  }
  return { m: 0.84, couleur: user(c, 0.4, 21) };
}

function grave() { // cuivre gravé : rosace et frises
  const n = 512, c = toile(n), x = c.getContext("2d"), e = toile(n), y = e.getContext("2d");
  x.fillStyle = "#dcae5c"; x.fillRect(0, 0, n, n); y.fillStyle = "#c8c8c8"; y.fillRect(0, 0, n, n);
  for (const [g, t] of [[x, "rgba(96,58,20,.8)"], [y, "#333"]]) {
    g.translate(n / 2, n / 2); g.strokeStyle = t; g.fillStyle = t; g.lineWidth = 3;
    for (const R of [250, 238, 196, 188, 118, 110]) { g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke(); }
    for (let q = 0; q < 32; q++) { g.save(); g.rotate((q * Math.PI) / 16); g.beginPath(); g.ellipse(0, 217, 9, 17, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(20.5, 217, 2.6, 0, 7); g.fill(); g.restore(); }
    for (let q = 0; q < 16; q++) { g.save(); g.rotate((q * Math.PI) / 8); g.beginPath(); g.moveTo(0, 118); g.bezierCurveTo(26, 138, 20, 166, 0, 186); g.bezierCurveTo(-20, 166, -26, 138, 0, 118); g.stroke(); g.beginPath(); g.moveTo(0, 128); g.lineTo(0, 172); g.stroke(); g.restore(); }
    for (const R of [104, 76, 46]) { etoile(g, 0, 0, R); g.stroke(); }
    etoile(g, 0, 0, 22); g.fill();
  }
  return { m: 0, couleur: user(c, 0.5, 81), relief: e };
}

function platPeint() { // plat de céramique, bleu et vert sur blanc
  const n = 256, c = toile(n), x = c.getContext("2d");
  x.fillStyle = "#f3ead6"; x.fillRect(0, 0, n, n); x.translate(n / 2, n / 2);
  x.lineWidth = 7; x.strokeStyle = "#1f5b8c"; x.beginPath(); x.arc(0, 0, 118, 0, 7); x.stroke(); x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 78, 0, 7); x.stroke();
  for (let q = 0; q < 12; q++) { x.rotate(Math.PI / 6); x.fillStyle = q % 2 ? "#1f5b8c" : "#2f7a5c"; x.beginPath(); x.ellipse(0, 97, 9, 14, 0, 0, 7); x.fill(); }
  for (const [R, t] of [[66, "#1f5b8c"], [50, "#f3ead6"], [40, "#c9632f"], [22, "#e5b84e"]]) { etoile(x, 0, 0, R, 0.6); x.fillStyle = t; x.fill(); }
  return { m: 0, couleur: c };
}

// Haïti : tenture murale faite d'arcs de velours cousus et brodés
function haiti(g) {
  const w = 1024, h = 768, c = toile(w, h), x = c.getContext("2d"), N = 3, p = w / N, or = "#dcb25a";
  const [fond, A, B, C] = [["#f1e4c8", "#1f5b4a", "#7f2230", "#ead7ae"], ["#7a1a28", "#1f5a49", "#e2c48c", "#8f2434"], ["#1d4a6b", "#8a2a30", "#e6cf9c", "#24597f"]][g];
  x.fillStyle = fond; x.fillRect(0, 0, w, h);
  x.fillStyle = B; x.fillRect(0, 0, w, 74); x.fillRect(0, h - 64, w, 64);
  x.fillStyle = or; for (const y of [0, 66, 74 + 14, h - 70, h - 12]) x.fillRect(0, y, w, 6);
  for (let i = 0; i < 26; i++) { const X = (i + 0.5) * (w / 26); etoile(x, X, 38, 15); x.fillStyle = or; x.fill(); etoile(x, X, 38, 7); x.fillStyle = A; x.fill(); x.fillStyle = or; x.beginPath(); x.moveTo(X - 17, h - 18); x.lineTo(X, h - 58); x.lineTo(X + 17, h - 18); x.fill(); x.fillStyle = A; x.beginPath(); x.moveTo(X - 9, h - 20); x.lineTo(X, h - 42); x.lineTo(X + 9, h - 20); x.fill(); }
  for (let i = 0; i < N; i++) {
    const X = (i + 0.5) * p, ton = i % 2 ? A : B === "#e2c48c" ? "#2b5874" : B, trace = (d) => { const a = p * 0.3 + d, R = p * 0.345 + d, cy = 300, t = Math.acos(a / R); x.beginPath(); x.moveTo(X - a, h - 78); x.lineTo(X - a, cy + Math.sin(t) * R); x.arc(X, cy, R, Math.PI - t, t); x.lineTo(X + a, h - 78); x.closePath(); };
    trace(26); x.fillStyle = or; x.fill(); trace(19); x.fillStyle = C; x.fill();
    for (let q = 0; q < 25; q++) { const t = Math.PI * 0.86 + (q / 24) * Math.PI * 1.28, R = p * 0.345 + 10; x.fillStyle = q % 2 ? A : or; x.beginPath(); x.arc(X + Math.cos(t) * R, 300 + Math.sin(t) * R, 6.5, 0, 7); x.fill(); }
    trace(0); x.fillStyle = or; x.fill(); trace(-7); x.fillStyle = ton; x.fill();
    // bouquet brodé dans l'arc
    x.strokeStyle = or; x.fillStyle = or; x.lineWidth = 5; x.lineCap = "round";
    x.beginPath(); x.moveTo(X - 34, 640); x.quadraticCurveTo(X - 48, 570, X - 16, 548); x.lineTo(X + 16, 548); x.quadraticCurveTo(X + 48, 570, X + 34, 640); x.closePath(); x.fill();
    for (const [a, b] of [[0, 235], [-52, 290], [52, 290], [-64, 380], [64, 380], [-40, 455], [40, 455]]) { x.beginPath(); x.moveTo(X, 548); x.quadraticCurveTo(X + a * 0.2, (548 + b) / 2 + 30, X + a, b); x.stroke(); x.save(); x.translate(X + a, b); for (let q = 0; q < 7; q++) { x.rotate((2 * Math.PI) / 7); x.fillStyle = or; x.beginPath(); x.ellipse(0, -17, 7.5, 13, 0, 0, 7); x.fill(); } x.fillStyle = C; x.beginPath(); x.arc(0, 0, 8, 0, 7); x.fill(); x.restore(); }
    // colonnes brodées entre deux arcs
    for (const X2 of [i * p, (i + 1) * p]) { x.fillStyle = or; x.fillRect(X2 - 8, 330, 16, h - 408); x.fillStyle = A; for (let y = 344; y < h - 92; y += 24) { x.beginPath(); x.moveTo(X2 - 6, y); x.lineTo(X2 + 6, y + 9); x.lineTo(X2 - 6, y + 18); x.fill(); } etoile(x, X2, 178, 40); x.fillStyle = or; x.fill(); etoile(x, X2, 178, 24); x.fillStyle = A; x.fill(); }
  }
  const r = hasard(7); // trame et reflets de velours
  for (let y = 0; y < h; y += 3) { x.fillStyle = `rgba(20,8,4,${0.05 + r() * 0.1})`; x.fillRect(0, y, w, 1); }
  for (let i = 0; i < w; i += 4) { x.fillStyle = `rgba(255,240,210,${r() * 0.07})`; x.fillRect(i, 0, 2, h); }
  return { m: 0, couleur: c, relief: c };
}

function vitre() { // fenêtre éclairée : rideau et lampe derrière
  const n = 128, c = toile(n), x = c.getContext("2d"), d = x.createRadialGradient(64, 54, 4, 64, 60, 92);
  d.addColorStop(0, "#fff0c4"); d.addColorStop(0.35, "#ffb45c"); d.addColorStop(1, "#7a3412"); x.fillStyle = d; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 128; i += 5) { x.fillStyle = `rgba(90,34,10,${0.12 + 0.2 * Math.abs(Math.sin(i * 0.4))})`; if (i < 38 || i > 88) x.fillRect(i, 0, 3, n); }
  return { m: 0, couleur: c };
}

export const FAIRE = {
  chaux: () => chaux([240, 231, 214], [206, 184, 150]),
  crepi, paves, tuileRouge, plafond, grave, platPeint, haiti0: () => haiti(0), haiti1: () => haiti(1), haiti2: () => haiti(2), vitre,
  zellige, faience, tomettes, bois, laiton, marbre, brocart, stuc, tapis0: () => tapis(0), tapis1: () => tapis(1), tapis2: () => tapis(2),
};
