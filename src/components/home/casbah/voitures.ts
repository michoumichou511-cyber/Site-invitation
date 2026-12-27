// Petites voitures qui roulent dans les vraies rues d'Alger, dont un cortège de mariage décoré de fleurs et de rubans.
import * as THREE from "three";
import { E, rnd, type Uniformes } from "./outils";
import type { Hauteur, Routes } from "./routes";

type Lot = [THREE.BufferGeometry, string, number][];
/** Sortes de matière : 0 fixe, 1 peinture (teinte de la voiture), 2 phares, 3 feux arrière, 4 clignotants, 5 vitre. */
function fusion(L: Lot) {
  const [P, N, C, S]: number[][] = [[], [], [], []];
  for (const [q, couleur, sorte] of L) {
    const g = q.index ? q.toNonIndexed() : q;
    const c = new THREE.Color(couleur);
    P.push(...g.attributes.position.array);
    N.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) {
      C.push(c.r, c.g, c.b);
      S.push(sorte);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("teinte", new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute("sorte", new THREE.Float32BufferAttribute(S, 1));
  return g;
}
const boite = (x: number, y: number, z: number, a: number, b: number, c: number) =>
  new THREE.BoxGeometry(a, b, c).translate(x, y, z);
/** Profil vu de côté (avant de la voiture vers +z), épaissi et arrondi sur les bords. */
function profil(p: [number, number][], large: number, rond: number) {
  const s = new THREE.Shape(p.map(([z, y]) => new THREE.Vector2(z, y)));
  return new THREE.ExtrudeGeometry(s, {
    depth: large - rond * 2,
    bevelThickness: rond,
    bevelSize: rond * 0.7,
    bevelSegments: 2,
    curveSegments: 4,
  })
    .translate(0, 0, rond - large / 2)
    .rotateY(-Math.PI / 2);
}
const roues = (z1: number, z2: number, x: number): Lot =>
  [z1, z2].flatMap((z) =>
    [-x, x].flatMap((c): Lot => [
      [
        new THREE.CylinderGeometry(0.33, 0.33, 0.24, 12).rotateZ(Math.PI / 2).translate(c, 0.33, z),
        "#0d0d0f",
        0,
      ],
      [
        new THREE.CylinderGeometry(0.19, 0.19, 0.26, 8).rotateZ(Math.PI / 2).translate(c, 0.33, z),
        "#a9adb3",
        0,
      ],
    ]),
  );
const feux = (av: number, ar: number, y: number, x: number): Lot =>
  [-x, x].flatMap((c): Lot => [
    [boite(c, y, av, 0.36, 0.16, 0.1), "#fff6e2", 2],
    [boite(c * 0.98, y + 0.05, ar, 0.3, 0.2, 0.08), "#8c0f12", 3],
    [boite(c * 1.24, y - 0.02, av - 0.12, 0.1, 0.12, 0.2), "#e88b1c", 4],
    [boite(c * 1.24, y + 0.05, ar + 0.1, 0.1, 0.14, 0.16), "#e88b1c", 4],
  ]);

const berline = () =>
  fusion([
    [
      profil(
        [
          [-2, 0.3],
          [2, 0.3],
          [2.08, 0.55],
          [1.95, 0.8],
          [1.05, 0.95],
          [-1.6, 1],
          [-2.02, 0.92],
          [-2.08, 0.6],
        ],
        1.74,
        0.1,
      ),
      "#fff",
      1,
    ],
    [
      profil(
        [
          [-1.72, 0.94],
          [1.16, 0.92],
          [0.42, 1.42],
          [-0.95, 1.45],
        ],
        1.5,
        0.08,
      ),
      "#10161c",
      5,
    ],
    [
      profil(
        [
          [-1.02, 1.42],
          [0.44, 1.39],
          [0.3, 1.5],
          [-0.86, 1.53],
        ],
        1.42,
        0.05,
      ),
      "#fff",
      1,
    ],
    // montants : la vitre se lit en trois morceaux
    ...[-0.76, 0.76].map((x): Lot[number] => [boite(x, 1.18, -0.28, 0.05, 0.52, 0.1), "#fff", 1]),
    ...[-0.93, 0.93].map((x): Lot[number] => [boite(x, 0.98, 0.72, 0.18, 0.13, 0.12), "#fff", 1]),
    [boite(0, 0.42, 2.1, 1.3, 0.2, 0.05), "#121316", 0],
    [boite(0, 0.55, 2.14, 0.46, 0.11, 0.02), "#e9e6da", 0],
    [boite(0, 0.6, -2.13, 0.46, 0.11, 0.02), "#d9b13a", 0],
    ...feux(2.03, -2.08, 0.7, 0.66),
    ...roues(1.28, -1.25, 0.78),
  ]);
const minibus = () =>
  fusion([
    [
      profil(
        [
          [-2.6, 0.34],
          [2.45, 0.34],
          [2.6, 0.7],
          [2.5, 1.12],
          [2.05, 1.28],
          [-2.62, 1.28],
        ],
        1.96,
        0.1,
      ),
      "#fff",
      1,
    ],
    [
      profil(
        [
          [-2.56, 1.24],
          [2.12, 1.24],
          [1.5, 2.02],
          [-2.5, 2.06],
        ],
        1.84,
        0.08,
      ),
      "#10161c",
      5,
    ],
    [
      profil(
        [
          [-2.6, 2],
          [1.55, 1.98],
          [1.36, 2.2],
          [-2.5, 2.24],
        ],
        1.9,
        0.07,
      ),
      "#fff",
      1,
    ],
    ...[-1.9, -0.8, 0.4].flatMap((z) =>
      [-0.93, 0.93].map((x): Lot[number] => [boite(x, 1.64, z, 0.05, 0.8, 0.14), "#fff", 1]),
    ),
    ...feux(2.56, -2.66, 0.86, 0.74),
    ...roues(1.6, -1.6, 0.88),
  ]);
/** Décor du cortège : deux rubans tendus sur le capot, un bouquet, des nœuds aux portières. */
function parure() {
  const L: Lot = [];
  for (const c of [-1, 1]) {
    const g = new THREE.PlaneGeometry(0.14, 1.32).rotateX(-Math.PI / 2).rotateY(c * 0.46);
    L.push([g.translate(c * 0.36, 1.03, 1.44), "#fffaf0", 0]);
    L.push([boite(c * 0.93, 0.93, -0.35, 0.06, 0.2, 0.3), "#e9a7b4", 0]);
  }
  const fleurs = ["#fff5ee", "#e58fa3", "#fff5ee", "#c8405f", "#f3c6cf"];
  for (let i = 0; i < 17; i++) {
    const [a, r] = [i * 2.4, Math.sqrt(i / 17) * 0.5];
    const f = new THREE.IcosahedronGeometry(0.15 - r * 0.08, 0);
    L.push([
      f.translate(Math.cos(a) * r, 1.12 - r * 0.12, 1.1 + Math.sin(a) * r * 0.8),
      fleurs[i % 5],
      0,
    ]);
  }
  for (let i = 0; i < 7; i++) {
    const f = new THREE.IcosahedronGeometry(0.11, 0);
    L.push([f.translate((i - 3) * 0.2, 1.09, -1.78), fleurs[i % 5], 0]);
  }
  return fusion(L);
}

type Trajet = { p: Float32Array; long: number; n: number };
type Auto = {
  t: Trajet;
  s: number;
  v: number;
  cote: number;
  sens: 1 | -1;
  lot: number;
  i: number;
  fete: number;
  saut: number;
  pos: THREE.Vector3;
};

// Couleurs qu'on croise vraiment : beaucoup de blanc et de gris, quelques taxis jaunes.
const PEINTURES = [
  "#eceae4",
  "#eceae4",
  "#a9adb2",
  "#5c6066",
  "#1c1e23",
  "#7d1a1e",
  "#23405f",
  "#e9b52c",
  "#d8d2c2",
];
const CORTEGE = ["#fbfaf6", "#eceae4", "#1c1e23", "#a9adb2", "#eceae4", "#6d1f2a", "#d8d2c2"];

export type Voitures = {
  G: THREE.Group;
  /** Avance toutes les voitures au temps T ; ech grossit un peu les voitures vues de très haut. */
  roule(T: number, ech: number, nuit: number): void;
  /** Voiture la plus proche d'un point : elle bondit et fait ses appels de phares. Rend sa place. */
  klaxonne(p: THREE.Vector3, rayon: number, T: number): THREE.Vector3 | null;
};

export function voitures(R: Routes, haut: Hauteur, u: Uniformes, telephone: boolean): Voitures {
  const trajets = R.t.map(([, q]): Trajet => {
    const n = q.length / 2;
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const [x, z] = [q[i * 2] / 10, q[i * 2 + 1] / 10];
      p.set([x * E, (haut(x, z) + 0.25) * E, z * E], i * 3);
    }
    return { p, n, long: (n - 1) * 0.4 };
  });
  const autos: Auto[] = [];
  const compte = [0, 0];
  const teintes: string[][] = [[], []];
  const ajoute = (
    a: Pick<Auto, "t" | "s" | "v" | "cote" | "sens" | "fete">,
    lot: number,
    c: string,
  ) => {
    teintes[lot].push(c);
    autos.push({ ...a, lot, i: compte[lot]++, saut: -9, pos: new THREE.Vector3() });
  };
  // Le cortège : la voiture des mariés en tête, sept voitures qui se suivent sur le grand boulevard.
  const mariage = trajets[1];
  CORTEGE.forEach((c, i) =>
    ajoute({ t: mariage, s: 26 - i * 0.92, v: 0.42, cote: 0.17, sens: 1, fete: i ? 2 : 1 }, 0, c),
  );
  const ecart = telephone ? 5.4 : 3.6;
  trajets.forEach((t, k) => {
    const double = R.t[k][0] === 1;
    for (const sens of double ? ([1, -1] as const) : ([1] as const)) {
      if (k === 1 && sens === 1) continue; // la voie est au cortège
      const v = 0.42 + rnd(k * 3 + sens) * 0.22;
      // sens unique : chaque trajet garde sa file, deux trajets du même boulevard ne se croisent pas
      const cote = double ? 0.17 : k % 2 ? 0.16 : -0.16;
      for (let s = rnd(k + 5) * ecart; s < t.long; s += ecart * (0.6 + rnd(s * 7 + k) * 0.8)) {
        const h = rnd(s * 13 + k * 31);
        ajoute(
          { t, s, v, cote, sens, fete: 0 },
          h > 0.86 ? 1 : 0,
          PEINTURES[Math.floor(h * 97) % PEINTURES.length],
        );
      }
    }
  });

  const uV = { uNuit: { value: 0 }, uT: u.uT as { value: number } };
  const m = new THREE.MeshStandardMaterial({
    roughness: 0.32,
    metalness: 0.15,
    envMapIntensity: 2.2,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uV);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec3 teinte;attribute float sorte;attribute vec4 aV;varying vec3 vT;varying float vS;varying vec4 vV;",
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvS=sorte;vV=aV;vT=sorte>.5&&sorte<1.5?aV.rgb:teinte;",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vT;varying float vS;varying vec4 vV;uniform float uNuit,uT;",
      )
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb=vT;")
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nif(vS>4.5)roughnessFactor=.06;else if(vS<.5)roughnessFactor=.75;",
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
  float appel=step(.5,vV.w)*step(.45,fract(uT*1.6));
  if(vS>1.5&&vS<2.5)totalEmissiveRadiance+=vec3(1.,.88,.62)*(.25+uNuit*2.6+step(1.5,vV.w)*appel*3.);
  else if(vS>2.5&&vS<3.5)totalEmissiveRadiance+=vec3(1.,.05,.03)*(.12+uNuit*1.5);
  else if(vS>3.5&&vS<4.5)totalEmissiveRadiance+=vec3(1.,.42,.05)*appel*2.6;
  else if(vS<1.5)totalEmissiveRadiance+=vT*uNuit*.05;`,
      );
  };
  const G = new THREE.Group();
  const etats: THREE.InstancedBufferAttribute[] = [];
  const lots = [berline(), minibus()].map((g, k) => {
    const n = compte[k];
    const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    teintes[k].forEach((t, i) => {
      const c = new THREE.Color(t);
      a.setXYZW(i, c.r, c.g, c.b, 0);
    });
    for (const o of autos) if (o.lot === k && o.fete) a.setW(o.i, 1);
    g.setAttribute("aV", a);
    etats.push(a);
    return new THREE.InstancedMesh(g, m, n);
  });
  const decor = parure();
  decor.setAttribute(
    "aV",
    new THREE.InstancedBufferAttribute(new Float32Array(CORTEGE.length * 4), 4),
  );
  const noeuds = new THREE.InstancedMesh(decor, m, CORTEGE.length);
  // Au sol : ombre douce sous chaque voiture et, la nuit, le faisceau de ses phares.
  const tapis = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(5, 17).rotateX(-Math.PI / 2).translate(0, 0, 5),
    new THREE.ShaderMaterial({
      uniforms: uV,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -6,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader:
        "varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 p;uniform float uNuit;void main(){
  vec2 q=max(abs(p)-vec2(.5,1.6),0.);float o=exp(-dot(q,q)*3.2)*.62;
  float z=p.y-2.2,l=.45+z*.16,f=step(0.,z)*exp(-z*.26)*(exp(-pow((p.x-.65)/l,2.))+exp(-pow((p.x+.65)/l,2.)))*smoothstep(2.5,1.7,abs(p.x));
  gl_FragColor=vec4(vec3(1.,.78,.45)*f*uNuit*.5,o);}`,
    }),
    autos.length,
  );
  G.add(...lots, noeuds, tapis);
  for (const o of G.children as THREE.InstancedMesh[]) {
    o.frustumCulled = false;
    o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }

  const [avant, ici, droite, dessus, face] = Array.from({ length: 5 }, () => new THREE.Vector3());
  const M = new THREE.Matrix4();
  const taille = new THREE.Vector3();
  const place = (t: Trajet, s: number, v: THREE.Vector3) => {
    const q = Math.min(t.n - 1.001, Math.max(0, s / 0.4));
    const i = q | 0;
    const f = q - i;
    const p = t.p;
    const k = i * 3;
    return v.set(
      p[k] + (p[k + 3] - p[k]) * f,
      p[k + 1] + (p[k + 4] - p[k + 1]) * f,
      p[k + 2] + (p[k + 5] - p[k + 2]) * f,
    );
  };
  return {
    G,
    roule(T, ech, nuit) {
      uV.uNuit.value = nuit;
      autos.forEach((a, k) => {
        const s = (((a.s + a.v * T * a.sens) % a.t.long) + a.t.long) % a.t.long;
        place(a.t, s - 0.16, ici);
        place(a.t, s + 0.16, avant);
        face.subVectors(avant, ici).multiplyScalar(a.sens).normalize();
        droite.set(-face.z, 0, face.x).normalize(); // on roule à droite
        dessus.crossVectors(droite, face).normalize();
        place(a.t, s, a.pos).addScaledVector(droite, a.cote);
        const b = T - a.saut;
        const saute = b < 1.4 ? Math.abs(Math.sin(b * 6.7)) * Math.exp(-b * 2.4) * 0.35 : 0;
        // elles arrivent et repartent au bord du plateau en changeant doucement de taille
        const bord = Math.min(1, s / 0.6, (a.t.long - s) / 0.6);
        M.makeBasis(droite.negate(), dessus, face).scale(
          taille.setScalar(E * ech * Math.max(0.001, bord)),
        );
        M.setPosition(a.pos);
        tapis.setMatrixAt(k, M);
        M.setPosition(a.pos.x, a.pos.y + saute, a.pos.z);
        lots[a.lot].setMatrixAt(a.i, M);
        if (a.fete) noeuds.setMatrixAt(a.i, M);
        const w = b < 3 ? 2 : a.fete ? 1 : 0;
        if (etats[a.lot].getW(a.i) !== w) {
          etats[a.lot].setW(a.i, w);
          etats[a.lot].needsUpdate = true;
        }
      });
      for (const o of G.children as THREE.InstancedMesh[]) o.instanceMatrix.needsUpdate = true;
    },
    klaxonne(p, rayon, T) {
      let gagne: Auto | null = null;
      let m2 = rayon;
      for (const a of autos) {
        const d = Math.hypot(a.pos.x - p.x, a.pos.z - p.z);
        if (d < m2) {
          m2 = d;
          gagne = a;
        }
      }
      if (!gagne) return null;
      // une voiture du cortège entraîne tout le cortège
      for (const a of autos)
        if (a === gagne || (gagne.fete && a.fete)) a.saut = a === gagne ? T : T + 0.12 * a.i;
      return gagne.pos;
    },
  };
}
