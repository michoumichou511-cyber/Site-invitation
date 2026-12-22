// Dorures du faire-part : dessinées deux fois, en couleur et en matière (relief, rugosité, métal).
import * as THREE from "three";

export type Crayon = OffscreenCanvasRenderingContext2D;
type Trace = (x: Crayon) => void;
const TAU = Math.PI * 2;

/** Une face du faire-part : l'image, et une seconde toile (rouge = relief, vert = rugosité, bleu = métal). */
export class Face {
  readonly x: Crayon;
  readonly m: Crayon;
  readonly image: THREE.Texture;
  readonly matiere: THREE.Texture;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    const a = new OffscreenCanvas(w, h);
    const b = new OffscreenCanvas(w / 2, h / 2);
    this.x = a.getContext("2d")!;
    this.m = b.getContext("2d")!;
    this.m.scale(0.5, 0.5);
    this.image = new THREE.CanvasTexture(a);
    this.image.colorSpace = THREE.SRGBColorSpace;
    this.matiere = new THREE.CanvasTexture(b);
    this.image.anisotropy = this.matiere.anisotropy = 8;
  }
  fond(couleur: string, rugosite = 200) {
    const { x, m, w, h } = this;
    x.fillStyle = couleur;
    x.fillRect(0, 0, w, h);
    m.fillStyle = `rgb(96,${rugosite},0)`;
    m.fillRect(0, 0, w, h);
    let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 4200; i++) {
      const clair = r() > 0.5;
      const [a, b, l] = [r() * w, r() * h, 2 + r() * 10];
      x.fillStyle = clair ? "rgba(255,255,255,.035)" : "rgba(40,15,10,.05)";
      x.fillRect(a, b, l, 1);
      m.fillStyle = clair ? `rgba(130,${rugosite},0,.35)` : `rgba(60,${rugosite},0,.35)`;
      m.fillRect(a, b, l, 2);
    }
  }
  /** Dorure à chaud : or réfléchissant et en relief. */
  or(trace: Trace, couleur = "#e8bd6c") {
    for (const [c, k] of [
      [this.x, couleur],
      [this.m, "rgb(255,66,255)"],
    ] as const) {
      c.save();
      c.strokeStyle = c.fillStyle = k;
      c.lineCap = c.lineJoin = "round";
      trace(c);
      c.restore();
    }
  }
  /** Gaufrage : relief sans dorure, à peine plus clair que le papier. */
  gaufre(trace: Trace, couleur: string) {
    for (const [c, k] of [
      [this.x, couleur],
      [this.m, "rgb(190,120,40)"],
    ] as const) {
      c.save();
      c.strokeStyle = c.fillStyle = k;
      trace(c);
      c.restore();
    }
  }
  /** Papier rapporté (médaillon, arche) : mat, posé au-dessus du velours. */
  papier(trace: Trace, couleur: string) {
    this.x.save();
    this.x.fillStyle = couleur;
    this.x.shadowColor = "rgba(20,4,4,.55)";
    this.x.shadowBlur = 18;
    this.x.shadowOffsetY = 5;
    trace(this.x);
    this.x.restore();
    this.m.save();
    this.m.fillStyle = "rgb(170,170,0)";
    trace(this.m);
    this.m.restore();
  }
  pret() {
    this.image.needsUpdate = this.matiere.needsUpdate = true;
  }
}

/** Étoiles à huit branches et croix : le réseau des zelliges. */
export function zellige(x: Crayon, w: number, h: number, pas: number, ep: number) {
  x.lineWidth = ep;
  const r = pas / 2;
  const k = r * Math.SQRT1_2;
  x.beginPath();
  for (let b = 0; b <= h / pas + 1; b++)
    for (let a = 0; a <= w / pas + 1; a++) {
      const cx = a * pas;
      const cy = b * pas;
      for (let i = 0; i <= 16; i++) {
        const t = (i / 16) * TAU;
        const q = i % 2 ? k * 1.0824 : r;
        x[i ? "lineTo" : "moveTo"](cx + Math.cos(t) * q, cy + Math.sin(t) * q);
      }
    }
  x.stroke();
}

function feuille(x: Crayon, px: number, py: number, a: number, l: number) {
  x.save();
  x.translate(px, py);
  x.rotate(a);
  x.beginPath();
  x.moveTo(0, 0);
  x.quadraticCurveTo(l * 0.42, -l * 0.44, l, 0);
  x.quadraticCurveTo(l * 0.42, l * 0.2, 0, 0);
  x.fill();
  x.restore();
}

/** Volute végétale : une spirale garnie de feuilles, terminée par une fleur. */
function volute(
  x: Crayon,
  cx: number,
  cy: number,
  r: number,
  a0: number,
  sens: number,
  tours: number,
  ep: number,
) {
  const n = Math.round(46 * tours);
  const rayon = (u: number) => r * (1 - u) ** 0.8 + r * 0.1;
  const p = (u: number) => {
    const a = a0 + sens * u * tours * TAU;
    return [cx + Math.cos(a) * rayon(u), cy + Math.sin(a) * rayon(u), a] as const;
  };
  x.lineWidth = ep;
  x.beginPath();
  for (let i = 0; i <= n; i++) {
    const [a, b] = p(i / n);
    x[i ? "lineTo" : "moveTo"](a, b);
  }
  x.stroke();
  const nf = Math.round(9 * tours);
  for (let i = 0; i < nf; i++) {
    const u = (i + 0.6) / (nf + 0.6);
    const [a, b, t] = p(u);
    const l = rayon(u) * 0.44;
    feuille(x, a, b, t + sens * 0.75, l);
    if (i % 2) feuille(x, a, b, t + sens * 2.5, l * 0.72);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    x.beginPath();
    x.ellipse(
      cx + Math.cos(a) * r * 0.11,
      cy + Math.sin(a) * r * 0.11,
      r * 0.1,
      r * 0.055,
      a,
      0,
      7,
    );
    x.fill();
  }
}

/** Écoinçon : rinceaux nés de l'angle ; à répéter en miroir aux quatre coins. */
export function coin(x: Crayon, t: number, ep: number) {
  volute(x, t * 0.4, t * 0.36, t * 0.25, Math.PI * 1.25, 1, 1.35, ep);
  volute(x, t * 0.83, t * 0.23, t * 0.15, Math.PI, 1, 1.2, ep * 0.8);
  volute(x, t * 0.24, t * 0.76, t * 0.13, Math.PI * 1.5, -1, 1.2, ep * 0.8);
  for (const [a, b, d, l] of [
    [0.1, 0.1, 0.78, 0.17],
    [1.02, 0.12, 0, 0.16],
    [0.12, 0.96, 1.57, 0.14],
    [0.62, 0.5, 0.7, 0.13],
  ])
    feuille(x, a * t, b * t, d, l * t);
}

export function quatreCoins(x: Crayon, w: number, h: number, marge: number, t: number, ep: number) {
  for (const [a, b] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ]) {
    x.save();
    x.translate(a ? w - marge : marge, b ? h - marge : marge);
    x.scale(a ? -1 : 1, b ? -1 : 1);
    coin(x, t, ep);
    x.restore();
  }
}

/** Galon : deux filets, une rangée de petits arcs de dentelle et des perles. */
export function galon(x: Crayon, w: number, h: number, m: number, pas: number) {
  x.lineWidth = 5;
  x.strokeRect(m, m, w - 2 * m, h - 2 * m);
  const cote = (l: number, f: (d: number, p: number) => void) => {
    const n = Math.round(l / pas);
    for (let i = 0; i < n; i++) f(((i + 0.5) * l) / n, l / n);
  };
  const i = m + 9;
  const arc = (cx: number, cy: number, a: number, p: number) => {
    x.lineWidth = 2.6;
    x.beginPath();
    x.arc(cx, cy, p * 0.46, a, a + Math.PI);
    x.stroke();
    x.beginPath();
    x.arc(
      cx + Math.cos(a + Math.PI / 2) * p * 0.2,
      cy + Math.sin(a + Math.PI / 2) * p * 0.2,
      p * 0.1,
      0,
      7,
    );
    x.fill();
  };
  cote(w - 2 * i, (d, p) => {
    arc(i + d, i, 0, p);
    arc(i + d, h - i, Math.PI, p);
  });
  cote(h - 2 * i, (d, p) => {
    arc(i, i + d, -Math.PI / 2, p);
    arc(w - i, i + d, Math.PI / 2, p);
  });
}

/** Médaillon festonné, pointu à gauche et à droite. */
export function medaillon(x: Crayon, cx: number, cy: number, a: number, b: number, lobes = 28) {
  const p = (t: number) => {
    const c = Math.cos(t);
    const s = Math.sin(t);
    const pointe = 1 + 0.13 * Math.abs(c) ** 14;
    return [cx + a * c * pointe, cy + b * Math.sign(s) * Math.abs(s) ** 0.86] as const;
  };
  x.beginPath();
  for (let i = 0; i < lobes; i++) {
    const [x0, y0] = p((i / lobes) * TAU);
    const [x1, y1] = p(((i + 1) / lobes) * TAU);
    if (!i) x.moveTo(x0, y0);
    const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
    const l = Math.hypot(x1 - x0, y1 - y0) * 0.42;
    const d = Math.hypot((mx - cx) / a, (my - cy) / b) || 1;
    x.quadraticCurveTo(mx + ((mx - cx) / a / d) * l, my + ((my - cy) / b / d) * l, x1, y1);
  }
  x.closePath();
}

/** Rosace : étoile rayonnante entrelacée, comme au centre d'un plafond de palais. */
export function rosace(x: Crayon, cx: number, cy: number, r: number, n: number, ep: number) {
  x.save();
  x.translate(cx, cy);
  x.lineWidth = ep;
  for (const [q, s] of [
    [1, Math.floor(n / 2) - 1],
    [0.66, Math.floor(n / 2) - 2],
  ]) {
    x.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const b = ((i + s) / n) * TAU;
      x.moveTo(Math.cos(a) * r * q, Math.sin(a) * r * q);
      x.lineTo(Math.cos(b) * r * q, Math.sin(b) * r * q);
    }
    x.stroke();
  }
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU;
    feuille(x, Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02, a, r * 0.2);
    x.beginPath();
    x.arc(Math.cos((i / n) * TAU) * r * 1.09, Math.sin((i / n) * TAU) * r * 1.09, r * 0.026, 0, 7);
    x.fill();
  }
  x.beginPath();
  x.arc(0, 0, r * 0.07, 0, 7);
  x.fill();
  x.restore();
}

/** Arche polylobée d'Alger : le cadre du texte de la carte. */
export function arche(x: Crayon, w: number, h: number, m: number, haut: number) {
  const base = h - m;
  const r = (w - 2 * m) / 2;
  const cy = haut + r * 0.92;
  const lobes = 9;
  x.beginPath();
  x.moveTo(m, base);
  x.lineTo(m, cy);
  for (let i = 0; i < lobes; i++) {
    const p = (k: number) => {
      const a = Math.PI + (k / lobes) * Math.PI;
      return [w / 2 + Math.cos(a) * r, cy + Math.sin(a) * r * 0.92] as const;
    };
    const [x1, y1] = p(i + 1);
    const [mx, my] = p(i + 0.5);
    x.quadraticCurveTo(w / 2 + (mx - w / 2) * 1.12, cy + (my - cy) * 1.14, x1, y1);
  }
  x.lineTo(w - m, base);
  x.closePath();
}

/** Éclairage de studio pour l'or : des panneaux lumineux qui glissent en reflets quand la lettre tourne. */
export function studio(r: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x2a1a14);
  const p = (w: number, h: number, c: number, k: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(c).multiplyScalar(k),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  p(12, 5, 0xffe2b4, 3.2, 0, 9, 2);
  p(3, 10, 0xffc27a, 4, -9, 1, 3);
  p(2, 10, 0xfff0d8, 5, 8, 2, 5);
  p(9, 2, 0xffd9a0, 2.4, 2, 0, 9);
  p(9, 3, 0xffb560, 2, -2, 1, -9);
  p(14, 6, 0x7a4a2c, 1, 0, -9, 0);
  const g = new THREE.PMREMGenerator(r);
  const t = g.fromScene(s, 0.03).texture;
  g.dispose();
  return t;
}
