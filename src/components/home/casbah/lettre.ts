// L'enveloppe, le cachet et la carte pliée ; le prénom est écrit en direct, rien n'est envoyé.
import * as THREE from "three";
import type { StyleCarte } from "./messages";
import {
  arche,
  Face,
  galon,
  medaillon,
  quatreCoins,
  rosace,
  zellige,
  type Crayon,
} from "./ornements";

/** Textes de la carte, dans la langue du prénom écrit. */
export type TextesCarte = {
  pour: string;
  ligne1: string;
  ligne2: string;
  maries: string;
  exemple: string;
  lieux: Record<StyleCarte, string>;
};
type Style = { velours: string; gaufre: string; papier: string; encre: string; cire: number };
const W = 2.7,
  H = 1.86,
  CW = 2.46,
  CH = 1.7;
const arabe = (s: string) => /[\u0600-\u06ff]/.test(s);
/** Velours de fête de chaque région, toujours brodé d'or. */
const STYLES: Record<StyleCarte, Style> = {
  alger: {
    velours: "#5a0f1d",
    gaufre: "#6d1a28",
    papier: "#fbf3e4",
    encre: "#4a0f1a",
    cire: 0xe8bd6c,
  },
  tlemcen: {
    velours: "#0c443e",
    gaufre: "#155850",
    papier: "#f8f3e6",
    encre: "#0f3f39",
    cire: 0xe8bd6c,
  },
  constantine: {
    velours: "#321143",
    gaufre: "#431d57",
    papier: "#faf3ea",
    encre: "#341047",
    cire: 0xeec678,
  },
  kabylie: {
    velours: "#6e2212",
    gaufre: "#833020",
    papier: "#fbf2e0",
    encre: "#5a2012",
    cire: 0xe0ad55,
  },
};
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
  let t = ar ? taille * (script ? 0.88 : 1.32) : taille;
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
  // un filet de la même encre épaissit les traits : vus de loin, les pleins et déliés s'effaçaient
  x.strokeStyle = x.fillStyle;
  x.lineJoin = "round";
  x.lineWidth = script ? t * 0.026 : t * (ar ? 0.03 : 0.045);
  x.strokeText(s, cx, y);
  x.fillText(s, cx, y);
};

/** Traîne de satin : un ruban accroché au bord de l'enveloppe, qui ondule derrière elle. */
function ruban(cote: number, satin: THREE.Material) {
  const n = 26;
  const g = new THREE.PlaneGeometry(1, 1, 2, n);
  const p = g.attributes.position as THREE.BufferAttribute;
  const m = new THREE.Mesh(g, satin);
  m.frustumCulled = false;
  const anime = (T: number, vent: number) => {
    for (let i = 0; i <= n; i++) {
      const s = i / n;
      const o = T * (2.2 + vent * 3.4) - s * 6.5 + cote;
      const cx =
        cote * (W / 2 - 0.05 + 0.2 * Math.sin(s * 2.4) + s * (0.05 + vent * 0.1) * Math.sin(o));
      const y = 0.02 - s * (1.35 + vent * 0.5);
      const z = -0.04 + s * (0.05 + vent * 0.24) * Math.sin(o + 0.9) - s * 0.12;
      const tors = 0.5 * Math.sin(o * 0.7 + 1.3) * s;
      const l = 0.105 - 0.02 * s;
      for (let j = 0; j < 3; j++) {
        const k = (j - 1) * l;
        // bout taillé en queue d'hirondelle
        const fin = i === n && j === 1 ? 0.12 : 0;
        p.setXYZ(i * 3 + j, cx + k * Math.cos(tors), y + fin, z + k * Math.sin(tors));
      }
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
  };
  anime(0, 0);
  return { m, anime };
}

export function lettre(textes: { fr: TextesCarte; ar: TextesCarte }, reflets: THREE.Texture) {
  const G = new THREE.Group();
  const recto = new Face(1080, 744),
    verso = new Face(1080, 744),
    rabat = new Face(1080, 744),
    doublure = new Face(1080, 744),
    carte = new Face(1080, 1492),
    couverture = new Face(1080, 746);
  const tous: THREE.MeshStandardMaterial[] = [],
    lueur = (v: number) => tous.forEach((m) => (m.emissiveIntensity = v));
  const pap = (f: Face | null, o: THREE.MeshStandardMaterialParameters = {}) => {
    const m = new THREE.MeshStandardMaterial({ envMap: reflets, roughness: 0.8, ...o });
    if (f) {
      m.map = m.emissiveMap = f.image;
      m.roughnessMap = m.metalnessMap = m.bumpMap = f.matiere;
      m.roughness = m.metalness = 1;
      m.bumpScale = 2.4;
      m.emissive.set(0xffe2b8);
      m.emissiveIntensity = 0;
      tous.push(m);
    }
    return m;
  };
  const dore = new THREE.MeshStandardMaterial({
    color: 0xe0b260,
    metalness: 1,
    roughness: 0.3,
    envMap: reflets,
  });
  // corps : recto (nom) vers +z, verso vers -z
  const av = new THREE.Mesh(new THREE.PlaneGeometry(W, H), pap(recto));
  av.position.z = 0.034;
  G.add(av);
  const ar = new THREE.Mesh(new THREE.PlaneGeometry(W, H), pap(verso));
  ar.rotation.y = Math.PI;
  ar.position.z = -0.075;
  G.add(ar);
  const bord = new THREE.Mesh(
    new THREE.BoxGeometry(W * 0.998, H * 0.998, 0.03),
    dore, // tranche dorée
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
  const ext = new THREE.Mesh(fg, pap(rabat, { side: THREE.BackSide })),
    int = new THREE.Mesh(fg, pap(doublure, { side: THREE.FrontSide }));
  piv.add(ext, int);
  // cachet de cire en deux moitiés
  const cire = new THREE.MeshPhysicalMaterial({
      color: 0xe3b562,
      metalness: 0.6,
      roughness: 0.34,
      emissive: 0x6b4210,
      emissiveIntensity: 0.45,
      clearcoat: 0.7,
      clearcoatRoughness: 0.25,
      envMap: reflets,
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
  const bas = new THREE.Mesh(moitie(false), pap(carte));
  bas.rotation.y = Math.PI;
  C.add(bas);
  const dosb = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), pap(null, { color: 0xeee3cf }));
  dosb.position.z = 0.004;
  C.add(dosb);
  const pli = new THREE.Group();
  pli.position.set(0, CH / 2, -0.002);
  C.add(pli);
  const hau = new THREE.Mesh(moitie(true), pap(carte));
  hau.rotation.y = Math.PI;
  // les deux moitiés se recouvrent d'un cheveu : au pli, une fente d'un pixel laissait voir le fond
  hau.position.y = CH / 2 - 0.006;
  pli.add(hau);
  const cou = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), pap(couverture));
  cou.position.set(0, CH / 2, 0.004);
  pli.add(cou);
  (cou.geometry.attributes.uv.array as Float32Array).set(
    [0, 0, 1, 0, 0, 1, 1, 1].map((v, i) => (i % 2 ? v : 1 - v)),
  ); // lisible une fois plié
  const satin = new THREE.MeshPhysicalMaterial({
    color: 0xd8a95c,
    metalness: 0.35,
    roughness: 0.42,
    sheen: 1,
    sheenRoughness: 0.35,
    sheenColor: new THREE.Color(0xfff0d0),
    side: THREE.DoubleSide,
    envMap: reflets,
    emissive: 0x5a3408,
    emissiveIntensity: 0.35,
  });
  const rubans = [-1, 1].map((k) => ruban(k, satin));
  rubans.forEach((q) => G.add(q.m));
  G.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = true; // ne reçoit pas d'ombre : le prénom reste lisible
  });

  function dessine(nom: string, style: StyleCarte) {
    const st = STYLES[style],
      n = nom.trim(),
      mots = arabe(n) ? textes.ar : textes.fr;
    // recto : velours gaufré de zelliges, rinceaux d'or, bandeau de satin, médaillon de dentelle
    recto.fond(st.velours);
    recto.gaufre((x) => zellige(x, 1080, 744, 90, 3), st.gaufre);
    recto.or((x) => galon(x, 1080, 744, 22, 30));
    recto.or((x) => quatreCoins(x, 1080, 744, 58, 250, 4));
    const x = recto.x;
    const satine = x.createLinearGradient(0, 330, 0, 414);
    for (const [k, c] of [
      [0, "#8a5a1e"],
      [0.3, "#e9c27c"],
      [0.5, "#fbe6b6"],
      [0.72, "#c8944a"],
      [1, "#7a4c18"],
    ] as const)
      satine.addColorStop(k, c);
    x.fillStyle = satine;
    x.fillRect(0, 330, 1080, 84);
    recto.m.fillStyle = "rgb(150,95,120)";
    recto.m.fillRect(0, 330, 1080, 84);
    recto.papier((c) => {
      medaillon(c, 540, 372, 398, 208);
      c.fill();
    }, st.papier);
    recto.or((c) => {
      c.lineWidth = 9;
      medaillon(c, 540, 372, 398, 208);
      c.stroke();
      c.lineWidth = 2.5;
      medaillon(c, 540, 372, 372, 185);
      c.stroke();
      for (let i = 0; i < 56; i++) {
        const a = (i / 56) * Math.PI * 2;
        c.beginPath();
        c.arc(540 + Math.cos(a) * 385, 372 + Math.sin(a) * 196, 3.4, 0, 7);
        c.fill();
      }
    }, "#c8954a");
    x.fillStyle = st.encre;
    ecrire(x, mots.pour, 540, 246, 80, 340, false);
    ecrire(x, n, 540, 398, 228, 640, true);
    // verso et rabat fermé
    for (const f of [verso, rabat]) {
      f.fond(st.velours);
      f.gaufre((c) => zellige(c, 1080, 744, 90, 3), st.gaufre);
    }
    verso.or((c) => {
      galon(c, 1080, 744, 22, 30);
      rosace(c, 540, 235, 128, 16, 3);
      quatreCoins(c, 1080, 744, 58, 215, 4);
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(34, 710);
      c.lineTo(500, 400);
      c.lineTo(580, 400);
      c.lineTo(1046, 710);
      c.stroke();
    });
    rabat.or((c) => {
      for (const [k, ep] of [
        [0, 8],
        [26, 3],
      ]) {
        c.lineWidth = ep;
        c.beginPath();
        c.moveTo(26 + k * 2.4, 12 + k * 0.5);
        c.quadraticCurveTo(505, 425 - k, 540, 432 - k * 1.3);
        c.quadraticCurveTo(575, 425 - k, 1054 - k * 2.4, 12 + k * 0.5);
        c.stroke();
      }
      rosace(c, 540, 150, 92, 12, 2.6);
      c.save();
      c.translate(300, 40);
      c.scale(0.45, 0.45);
      quatreCoins(c, 1066, 0, 0, 250, 6);
      c.restore();
    });
    // doublure du rabat : or sur papier crème
    doublure.fond(st.papier, 170);
    doublure.or((c) => zellige(c, 1080, 744, 72, 3), "#d3a24f");
    // carte : velours, puis arche festonnée de papier où s'écrit l'invitation
    carte.fond(st.velours);
    carte.gaufre((c) => zellige(c, 1080, 1492, 90, 3), st.gaufre);
    carte.or((c) => {
      galon(c, 1080, 1492, 26, 32);
      quatreCoins(c, 1080, 1492, 62, 230, 4);
    });
    carte.papier((c) => {
      arche(c, 1080, 1492, 118, 150);
      c.fill();
    }, st.papier);
    carte.or((c) => {
      c.lineWidth = 10;
      arche(c, 1080, 1492, 118, 150);
      c.stroke();
      c.lineWidth = 3;
      c.translate(540, 780);
      c.scale(0.94, 0.955);
      c.translate(-540, -780);
      arche(c, 1080, 1492, 118, 150);
      c.stroke();
    }, "#c8954a");
    carte.or((c) => {
      rosace(c, 540, 345, 92, 16, 2.6);
      c.fillRect(400, 920, 280, 4);
      c.beginPath();
      c.arc(540, 922, 9, 0, 7);
      c.fill();
    }, "#c8954a");
    const y = carte.x;
    y.fillStyle = st.encre;
    ecrire(y, n, 540, 580, 214, 720, true);
    // l'arabe a de hautes lettres et des points au-dessus et au-dessous : plus petit, plus espacé
    const [l1, l2, corps] = arabe(n) ? [732, 846, 62] : [746, 836, 76];
    ecrire(y, mots.ligne1, 540, l1, corps, 730, false);
    ecrire(y, mots.ligne2, 540, l2, corps, 730, false);
    ecrire(y, mots.maries, 540, 1040, 160, 750, true);
    ecrire(y, mots.lieux[style], 540, 1184, 72, 700, false);
    ecrire(y, mots.exemple, 540, 1286, 52, 700, false);
    // couverture pliée : grande rosace de plafond
    couverture.fond(st.velours);
    couverture.gaufre((c) => zellige(c, 1080, 746, 90, 3), st.gaufre);
    couverture.or((c) => {
      galon(c, 1080, 746, 24, 32);
      quatreCoins(c, 1080, 746, 60, 220, 4);
      rosace(c, 540, 373, 205, 16, 4);
    });
    cire.color.set(st.cire);
    for (const f of [recto, verso, rabat, doublure, carte, couverture]) f.pret();
  }
  /** La carte seule, et la même posée sur un écran de téléphone : montrées dans la section suivante. */
  function apercu() {
    const image = (w: number, h: number, peint: (x: Crayon) => void) => {
      const c = new OffscreenCanvas(w, h);
      const x = c.getContext("2d")!;
      x.translate(0, h);
      x.scale(1, -1); // three.js ne retourne pas les ImageBitmap
      peint(x);
      return c.transferToImageBitmap();
    };
    const source = carte.x.canvas;
    return {
      carte: image(540, 746, (x) => x.drawImage(source, 0, 0, 540, 746)),
      ecran: image(600, 1280, (x) => {
        // le velours et ses zelliges continuent au-dessus et au-dessous de la carte
        const fond = couverture.x.canvas;
        for (const y of [0, 868]) x.drawImage(fond, 0, 0, 1080, 746, 0, y, 600, 414);
        x.fillStyle = "rgba(20,4,8,.35)";
        x.fillRect(0, 0, 600, 1280);
        x.shadowColor = "rgba(0,0,0,.6)";
        x.shadowBlur = 30;
        x.drawImage(source, 0, 0, 1080, 1492, 18, 250, 564, 779);
      }),
    };
  }
  /** Rubans : au repos ils pendent, en vol (vent = 1) ils claquent derrière l'enveloppe. */
  const flotte = (T: number, vent: number) => rubans.forEach((q) => q.anime(T, vent));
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
  ouvre(0);
  return { G, lueur, dessine, ouvre, flotte, apercu };
}
