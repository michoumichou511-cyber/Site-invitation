// L'enveloppe, le cachet et la carte pliée ; le prénom est écrit en direct, rien n'est envoyé.
import * as THREE from "three";
import type { StyleCarte } from "./messages";

/** Textes de la carte, dans la langue du prénom écrit. */
export type TextesCarte = {
  pour: string;
  ligne1: string;
  ligne2: string;
  maries: string;
  exemple: string;
  lieux: Record<StyleCarte, string>;
};
type Style = { fond: string; encre: string; or: string; papier: string; motif: string };
type Crayon = OffscreenCanvasRenderingContext2D;
const W = 2.7,
  H = 1.86,
  CW = 2.46,
  CH = 1.7;
const arabe = (s: string) => /[\u0600-\u06ff]/.test(s);
const STYLES: Record<StyleCarte, Style> = {
  alger: { fond: "#4d1919", encre: "#4d1919", or: "#b49068", papier: "#f6eee0", motif: "volute" },
  tlemcen: { fond: "#16544e", encre: "#16443f", or: "#a88861", papier: "#f3ede1", motif: "etoile" },
  constantine: {
    fond: "#2a1433",
    encre: "#35183f",
    or: "#c39a4c",
    papier: "#f7f0e6",
    motif: "fetla",
  },
  kabylie: {
    fond: "#a8452f",
    encre: "#4f2a1e",
    or: "#578993",
    papier: "#f7efe2",
    motif: "losange",
  },
};
const toile = (w: number, h: number): [OffscreenCanvas, Crayon] => {
  const c = new OffscreenCanvas(w, h);
  return [c, c.getContext("2d")!];
};
const tex = (c: OffscreenCanvas) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const grain = (x: Crayon, w: number, h: number, a = 0.05) => {
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5200; i++) {
    x.fillStyle = r() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(80,50,20,${a})`;
    x.fillRect(r() * w, r() * h, 1 + r() * 9, 1);
  }
};

function motif(x: Crayon, genre: string, t: number) {
  // un motif centré, taille t
  x.beginPath();
  if (genre === "etoile") {
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * 6.2832,
        r = i % 2 ? t * 0.38 : t * 0.54;
      x[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    x.moveTo(t * 0.2, 0);
    x.arc(0, 0, t * 0.2, 0, 7);
  } else if (genre === "losange") {
    for (const k of [0.5, 0.32, 0.14]) {
      x.moveTo(0, -t * k);
      x.lineTo(t * k, 0);
      x.lineTo(0, t * k);
      x.lineTo(-t * k, 0);
      x.closePath();
    }
  } else if (genre === "fetla") {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.2832;
      x.moveTo(0, 0);
      x.quadraticCurveTo(
        Math.cos(a - 0.5) * t * 0.4,
        Math.sin(a - 0.5) * t * 0.4,
        Math.cos(a) * t * 0.52,
        Math.sin(a) * t * 0.52,
      );
      x.quadraticCurveTo(Math.cos(a + 0.5) * t * 0.4, Math.sin(a + 0.5) * t * 0.4, 0, 0);
    }
  } else {
    for (const s of [1, -1])
      for (const q of [1, -1]) {
        x.moveTo(0, q * t * 0.5);
        x.bezierCurveTo(
          s * t * 0.6,
          q * t * 0.45,
          s * t * 0.5,
          -q * t * 0.05,
          s * t * 0.18,
          q * t * 0.08,
        );
        x.bezierCurveTo(
          s * t * 0.02,
          q * t * 0.16,
          s * t * 0.16,
          q * t * 0.3,
          s * t * 0.25,
          q * t * 0.2,
        );
      }
  }
  x.stroke();
}
function frise(x: Crayon, w: number, h: number, marge: number, pas: number, st: Style, ep: number) {
  x.strokeStyle = st.or;
  x.lineWidth = ep;
  const nx = Math.round((w - 2 * marge) / pas),
    ny = Math.round((h - 2 * marge) / pas);
  for (let i = 0; i <= nx; i++)
    for (const y of [marge, h - marge]) {
      x.save();
      x.translate(marge + ((w - 2 * marge) * i) / nx, y);
      motif(x, st.motif, pas * 0.86);
      x.restore();
    }
  for (let i = 1; i < ny; i++)
    for (const X of [marge, w - marge]) {
      x.save();
      x.translate(X, marge + ((h - 2 * marge) * i) / ny);
      motif(x, st.motif, pas * 0.86);
      x.restore();
    }
  const m = marge + pas * 0.72;
  x.lineWidth = ep * 1.2;
  x.strokeRect(m, m, w - 2 * m, h - 2 * m);
  x.lineWidth = ep * 0.6;
  const q = marge - pas * 0.66;
  x.strokeRect(q, q, w - 2 * q, h - 2 * q);
}
const ecrire = (
  x: Crayon,
  s: string,
  cx: number,
  y: number,
  taille: number,
  max: number,
  script: boolean,
) => {
  const ar = arabe(s);
  x.direction = ar ? "rtl" : "ltr";
  x.textAlign = "center";
  x.textBaseline = "middle";
  let t = ar ? taille * 0.78 : taille;
  const f = () =>
    (x.font = script
      ? ar
        ? `700 ${t}px "Aref Ruqaa"`
        : `${t}px "Pinyon Script"`
      : ar
        ? `400 ${t}px "Aref Ruqaa"`
        : `${t}px Marcellus`);
  f();
  while (x.measureText(s).width > max && t > 12) {
    t *= 0.94;
    f();
  }
  x.fillText(s, cx, y);
};

export function lettre(textes: { fr: TextesCarte; ar: TextesCarte }) {
  const G = new THREE.Group();
  const [cf, xf] = toile(1080, 744),
    [cb, xb] = toile(1080, 744),
    [cr, xr] = toile(1080, 744),
    [cc, xc] = toile(1080, 1492),
    [cv, xv] = toile(1080, 746);
  const tf = tex(cf),
    tb = tex(cb),
    tr = tex(cr),
    tc = tex(cc),
    tv = tex(cv);
  const tous: THREE.MeshStandardMaterial[] = [],
    lueur = (v: number) => tous.forEach((m) => (m.emissiveIntensity = v));
  const pap = (map: THREE.Texture | null, o: THREE.MeshStandardMaterialParameters = {}) => {
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.78, ...o });
    if (map) {
      m.emissiveMap = map;
      m.emissive.set(0xffe2b8);
      m.emissiveIntensity = 0;
      tous.push(m);
    }
    return m;
  };
  // corps : recto (nom) vers +z, verso vers -z
  const av = new THREE.Mesh(new THREE.PlaneGeometry(W, H), pap(tf));
  av.position.z = 0.034;
  G.add(av);
  const ar = new THREE.Mesh(new THREE.PlaneGeometry(W, H), pap(tb));
  ar.rotation.y = Math.PI;
  ar.position.z = -0.075;
  G.add(ar);
  const bord = new THREE.Mesh(
    new THREE.BoxGeometry(W * 0.998, H * 0.998, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xd9ccb2, roughness: 0.9 }),
  );
  bord.position.z = 0.012;
  G.add(bord);
  // rabat
  const piv = new THREE.Group();
  piv.position.set(0, H / 2, -0.082);
  G.add(piv);
  const s = new THREE.Shape();
  s.moveTo(-W / 2, 0);
  s.lineTo(W / 2, 0);
  s.quadraticCurveTo(W * 0.08, -H * 0.6, 0, -H * 0.61);
  s.quadraticCurveTo(-W * 0.08, -H * 0.6, -W / 2, 0);
  const fg = new THREE.ShapeGeometry(s, 16),
    p = fg.attributes.position,
    uv = fg.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 - p.getX(i) / W, 1 + p.getY(i) / H);
  const ext = new THREE.Mesh(fg, pap(tr, { side: THREE.BackSide })),
    int = new THREE.Mesh(
      fg,
      new THREE.MeshStandardMaterial({ color: 0x4d1919, roughness: 0.7, side: THREE.FrontSide }),
    );
  piv.add(ext, int);
  // cachet de cire en deux moitiés
  const cire = new THREE.MeshPhysicalMaterial({
      color: 0x7a1420,
      roughness: 0.38,
      clearcoat: 0.6,
      clearcoatRoughness: 0.3,
    }),
    sceau: THREE.Mesh[] = [];
  for (const k of [0, 1]) {
    const f = new THREE.Shape(),
      n = 26,
      a0 = k * Math.PI;
    for (let i = 0; i <= n; i++) {
      const a = a0 + (i / n) * Math.PI,
        r = 0.235 + 0.018 * Math.sin(a * 5 + 1) + 0.011 * Math.sin(a * 9);
      f[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    f.lineTo(0.05, 0.02);
    f.lineTo(-0.04, -0.02);
    f.closePath();
    const g = new THREE.ExtrudeGeometry(f, {
        depth: 0.03,
        bevelSize: 0.025,
        bevelThickness: 0.02,
        bevelSegments: 3,
        curveSegments: 6,
      }),
      m = new THREE.Mesh(g, cire);
    m.rotation.y = Math.PI;
    m.position.set(0, -H * 0.58, -0.012);
    piv.add(m);
    sceau.push(m);
    for (let i = 0; i < 4; i++) {
      const a = a0 + ((i + 0.5) / 4) * Math.PI,
        q = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 6, 16), cire);
      q.position.set(Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.052);
      m.add(q);
    }
  }
  // carte pliée en deux
  const C = new THREE.Group();
  C.position.z = -0.024;
  G.add(C);
  const moitie = (haut: boolean) => {
    const g = new THREE.PlaneGeometry(CW, CH),
      u = g.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) / 2 + (haut ? 0.5 : 0));
    return g;
  };
  const bas = new THREE.Mesh(moitie(false), pap(tc));
  bas.rotation.y = Math.PI;
  C.add(bas);
  const dosb = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), pap(null, { color: 0xeee3cf }));
  dosb.position.z = 0.004;
  C.add(dosb);
  const pli = new THREE.Group();
  pli.position.set(0, CH / 2, -0.002);
  C.add(pli);
  const hau = new THREE.Mesh(moitie(true), pap(tc));
  hau.rotation.y = Math.PI;
  hau.position.y = CH / 2;
  pli.add(hau);
  const cou = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), pap(tv));
  cou.position.set(0, CH / 2, 0.004);
  pli.add(cou);
  (cou.geometry.attributes.uv.array as Float32Array).set(
    [0, 0, 1, 0, 0, 1, 1, 1].map((v, i) => (i % 2 ? v : 1 - v)),
  ); // lisible une fois plié
  G.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });

  function dessine(nom: string, style: StyleCarte) {
    const st = STYLES[style],
      n = nom.trim(),
      ar = arabe(n),
      mots = ar ? textes.ar : textes.fr;
    // recto
    xf.fillStyle = "#f3e9d6";
    xf.fillRect(0, 0, 1080, 744);
    grain(xf, 1080, 744);
    xf.strokeStyle = "#b08a4a";
    xf.lineWidth = 3;
    xf.strokeRect(34, 34, 1012, 676);
    xf.lineWidth = 1.2;
    xf.strokeRect(44, 44, 992, 656);
    xf.strokeStyle = "#b08a4a";
    xf.lineWidth = 2.4;
    for (const [a, b] of [
      [104, 104],
      [976, 104],
      [104, 640],
      [976, 640],
    ]) {
      xf.save();
      xf.translate(a, b);
      motif(xf, "volute", 74);
      xf.restore();
    }
    xf.fillStyle = "#5a4326";
    ecrire(xf, mots.pour, 540, 214, 46, 400, false);
    xf.fillStyle = "#2b140a";
    ecrire(xf, n, 540, 390, 236, 860, true);
    // verso
    xb.fillStyle = "#efe3cc";
    xb.fillRect(0, 0, 1080, 744);
    grain(xb, 1080, 744);
    xb.strokeStyle = "rgba(90,60,25,.28)";
    xb.lineWidth = 3;
    xb.beginPath();
    xb.moveTo(0, 744);
    xb.lineTo(500, 400);
    xb.lineTo(580, 400);
    xb.lineTo(1080, 744);
    xb.stroke();
    xr.fillStyle = "#f3e8d3";
    xr.fillRect(0, 0, 1080, 744);
    grain(xr, 1080, 744);
    xr.strokeStyle = "#b08a4a";
    xr.lineWidth = 5;
    xr.beginPath();
    xr.moveTo(26, 12);
    xr.quadraticCurveTo(505, 425, 540, 432);
    xr.quadraticCurveTo(575, 425, 1054, 12);
    xr.stroke();
    // carte
    const w = 1080,
      h = 1492;
    xc.fillStyle = st.papier;
    xc.fillRect(0, 0, w, h);
    grain(xc, w, h, 0.035);
    frise(xc, w, h, 74, 78, st, 2.6);
    xc.strokeStyle = st.or;
    xc.lineWidth = 3;
    xc.save();
    xc.translate(540, 290);
    motif(xc, st.motif, 170);
    xc.restore();
    xc.fillStyle = st.encre;
    ecrire(xc, n, 540, 540, 200, 800, true);
    ecrire(xc, mots.ligne1, 540, 730, 62, 780, false);
    ecrire(xc, mots.ligne2, 540, 812, 62, 780, false);
    xc.fillStyle = st.or;
    xc.fillRect(440, 902, 200, 3);
    xc.fillStyle = st.encre;
    ecrire(xc, mots.maries, 540, 1030, 136, 800, true);
    ecrire(xc, mots.lieux[style], 540, 1172, 50, 780, false);
    xc.globalAlpha = 0.75;
    ecrire(xc, mots.exemple, 540, 1258, 36, 700, false);
    xc.globalAlpha = 1;
    // couverture pliée
    xv.fillStyle = st.fond;
    xv.fillRect(0, 0, 1080, 746);
    frise(xv, 1080, 746, 70, 76, { ...st, or: style === "kabylie" ? "#f1d9a5" : st.or }, 2.8);
    xv.strokeStyle = style === "kabylie" ? "#f1d9a5" : st.or;
    xv.lineWidth = 4;
    xv.save();
    xv.translate(540, 373);
    motif(xv, st.motif, 330);
    xv.restore();
    int.material.color.set(st.fond);
    for (const t of [tf, tb, tr, tc, tv]) t.needsUpdate = true;
  }
  // o : ouverture 0..1 (cachet, rabat, carte qui sort, carte qui se déplie)
  const pas = (a: number, b: number, x: number) => {
    const q = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return q * q * (3 - 2 * q);
  };
  function ouvre(o: number) {
    const c = pas(0, 0.16, o),
      r = pas(0.12, 0.38, o),
      m = pas(0.34, 0.66, o),
      d = pas(0.66, 1, o);
    sceau.forEach((q, i) => {
      const k = i ? -1 : 1;
      q.position.y = -H * 0.58 + k * c * 0.05;
      q.position.x = k * c * 0.03;
      q.rotation.z = k * c * 0.16;
    });
    piv.rotation.x = r * 3.22;
    piv.position.z = r > 0.5 ? 0.0 : -0.082;
    int.visible = true;
    C.position.y = m * (H * 0.98);
    C.position.z = -0.026;
    C.visible = r > 0.3;
    pli.rotation.x = Math.PI * (1 - d);
    pli.rotation.x *= -1;
    pli.position.z = -0.004;
    return { m, d };
  }
  return { G, lueur, dessine, ouvre };
}
