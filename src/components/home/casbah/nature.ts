// Arbres des boulevards et buissons des talus, semés à des angles et des tailles au hasard ; ciel et nuages.
import * as THREE from "three";
import { parQuartier } from "./decoupe";
import { BRUIT } from "./matiere";
import { dansPoly, E, rnd, type Bati, type Uniformes } from "./outils";
import type { Hauteur, Routes } from "./routes";

/** Petite branche de feuilles dessinée : chaque feuille d'arbre est une carte plate de ce dessin. */
function branche() {
  const c = new OffscreenCanvas(128, 128);
  const x = c.getContext("2d")!;
  for (let i = 0; i < 46; i++) {
    const r = Math.sqrt(rnd(i + 3)) * 50;
    const a = i * 2.4;
    x.save();
    x.translate(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
    x.rotate(a + rnd(i) * 1.6);
    x.fillStyle = `hsl(${78 + rnd(i * 5) * 26} ${34 + rnd(i * 7) * 16}% ${30 + rnd(i * 11) * 22}%)`;
    x.beginPath();
    x.ellipse(0, 0, 12, 5.4, 0, 0, 7);
    x.fill();
    x.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Couronne de n cartes ; les normales partent du centre, la lumière glisse dessus comme sur un vrai feuillage. */
function couronne(n: number, large: number, haut: number, centre: number, carte: number) {
  const [P, N, UV]: number[][] = [[], [], []];
  const v = new THREE.Vector3();
  const c = new THREE.Vector3(0, centre, 0);
  const q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const a = i * 2.39996;
    const r = Math.sqrt(1 - y * y);
    const p = new THREE.Vector3(
      Math.cos(a) * r * large,
      y * haut + centre,
      Math.sin(a) * r * large,
    );
    p.lerp(c, rnd(i * 3 + n) * 0.45);
    q.setFromEuler(new THREE.Euler(rnd(i) * 6, rnd(i + 50) * 6, rnd(i + 90) * 6));
    const t = carte * (0.8 + rnd(i + 20) * 0.5);
    for (const [a1, b1] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      v.set(a1 * t, b1 * t, 0)
        .applyQuaternion(q)
        .add(p);
      P.push(v.x, v.y, v.z);
      v.sub(c).normalize();
      N.push(v.x, v.y + 0.35, v.z);
      UV.push(a1 * 0.5 + 0.5, b1 * 0.5 + 0.5);
    }
  }
  return { P, N, UV };
}
const geometrie = (o: { P: number[]; N: number[]; UV: number[] }) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(o.P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(o.N, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(o.UV, 2));
  return g;
};

export function arbres(
  R: Routes,
  meta: Bati[],
  haut: Hauteur,
  rayon: number,
  loinDuVol: (x: number, z: number) => boolean,
) {
  const pts: [number, number, number][] = [];
  for (const [, p, l] of R.r)
    l.forEach((w, i) => pts.push([p[i * 2] / 10, p[i * 2 + 1] / 10, w / 10]));
  const libre = (x: number, z: number, m: number) =>
    Math.hypot(x, z) < rayon - 4 &&
    haut(x, z) > 2.6 &&
    !pts.some(([a, b, w]) => Math.abs(a - x) < 12 && Math.hypot(a - x, b - z) < w + m) &&
    ![
      [m, 0],
      [-m, 0],
      [0, m],
      [0, -m],
    ].some(([a, b]) =>
      meta.some(
        (q) => Math.abs(q.cx - x) < 60 && Math.abs(q.cz - z) < 60 && dansPoly(x + a, z + b, q.p),
      ),
    );
  const A: number[][] = [];
  const B: number[][] = [];
  // Platanes et ficus alignés au bord des boulevards
  for (const [rang, p, l] of R.r) {
    if (rang > 1) continue;
    for (let i = 3; i < l.length - 1; i += 4)
      for (const s of [-1, 1]) {
        const dx = p[i * 2 + 2] - p[i * 2 - 2];
        const dz = p[i * 2 + 3] - p[i * 2 - 1];
        const d = Math.hypot(dx, dz) || 1;
        const c = (l[i] / 10 + 1.9) * s;
        const [x, z] = [p[i * 2] / 10 - (dz / d) * c, p[i * 2 + 1] / 10 + (dx / d) * c];
        if (libre(x, z, 1.4) && loinDuVol(x, z))
          A.push([x, haut(x, z), z, rnd(i + s) * 6.28, 0.8 + rnd(i * 3 + s) * 0.45]);
      }
  }
  // Talus et terrains vides : arbres isolés et buissons
  for (let i = 0; i < 1500; i++) {
    const r = Math.sqrt(rnd(i + 0.3)) * rayon;
    const a = rnd(i + 700.7) * 6.2832;
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    const gros = rnd(i * 1.7) > 0.72;
    if (!libre(x, z, gros ? 3 : 1.5) || !loinDuVol(x, z)) continue;
    (gros ? A : B).push([x, haut(x, z), z, a * 9, gros ? 0.7 + rnd(i) * 0.6 : 0.6 + rnd(i) * 0.9]);
  }
  const mat = new THREE.MeshStandardMaterial({
    map: branche(),
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.8,
    envMapIntensity: 0.5,
  });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vO;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvO=instanceMatrix[3].xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vO;${BRUIT}`)
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(.50,.56,.42),vec3(.92,.78,.50),hh(vO.xz*7.));",
      )
      .replace(
        "#include <normal_fragment_begin>",
        "#include <normal_fragment_begin>\nnormal=normalize(vNormal);nonPerturbedNormal=normal;",
      )
      .replace(
        "#include <emissivemap_fragment>",
        // le soleil traverse les feuilles : la face à l'ombre s'éclaire en vert doré
        `#include <emissivemap_fragment>
  #if NUM_DIR_LIGHTS > 0
  {float tr=pow(max(0.,dot(normalize(vViewPosition),-directionalLights[0].direction)*.5+.5),2.)*max(0.,.6-.4*dot(normal,directionalLights[0].direction));
  totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.15,1.,.35)*directionalLights[0].color*tr*.16;}
  #endif`,
      );
  };
  const tronc = new THREE.CylinderGeometry(0.16, 0.26, 3.4, 6).translate(0, 1.7, 0);
  const bois = new THREE.MeshStandardMaterial({ color: 0x5a4634, roughness: 0.95 });
  const G = new THREE.Group();
  const O = new THREE.Object3D();
  const seme = (lot: number[][], pieces: [THREE.BufferGeometry, THREE.Material][]) => {
    for (const l of parQuartier(lot))
      for (const [g, m] of pieces) {
        const q = new THREE.InstancedMesh(g, m, l.length);
        l.forEach(([x, y, z, r, e], i) => {
          O.position.set(x * E, y * E, z * E);
          O.rotation.y = r;
          O.scale.setScalar(e * E);
          O.updateMatrix();
          q.setMatrixAt(i, O.matrix);
        });
        q.computeBoundingSphere();
        q.castShadow = lot === A; // les buissons touchent le sol : leur ombre ne se verrait pas
        q.receiveShadow = true;
        G.add(q);
      }
  };
  seme(A, [
    [geometrie(couronne(44, 2.4, 1.9, 4.9, 0.85)), mat],
    [tronc, bois],
  ]);
  seme(B, [[geometrie(couronne(13, 0.9, 0.55, 0.6, 0.6)), mat]]);
  return G;
}

/** Ciel : dégradé doré le jour, bleu nuit le soir, nuages qui avancent lentement. */
export function voute(u: Uniformes) {
  const c = {
    uJour: { value: 1 },
    uNoir: { value: 0 },
    uFond: { value: new THREE.Color() },
    uT: u.uT,
  };
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(200, 32, 16),
    new THREE.ShaderMaterial({
      uniforms: c as Record<string, THREE.IUniform>,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}",
      fragmentShader: `varying vec3 d;uniform float uJour,uNoir,uT;uniform vec3 uFond;${BRUIT}
float fb(vec2 p){return nn(p)*.5+nn(p*2.1+3.)*.27+nn(p*4.3+9.)*.15+nn(p*8.7)*.08;}
void main(){
  vec3 n=normalize(d);float h=max(0.,n.y+.52); // la ville se regarde d'en haut : le ciel descend derrière le plateau
  vec3 jour=mix(uFond,mix(vec3(.30,.47,.66),vec3(.11,.24,.45),smoothstep(.12,.6,h)),smoothstep(-.02,.2,h));
  vec3 nuit=mix(uFond,vec3(.005,.010,.034),smoothstep(0.,.4,h));
  vec3 c=mix(nuit,jour,uJour);
  if(h>.01){
    vec2 p=n.xz/(h+.16)*1.6+vec2(uT*.006,uT*.002);
    float a=fb(p+fb(p*.7)*.6),b=fb(p+vec2(.16,-.12)),k=smoothstep(.47,.74,a)*smoothstep(.01,.12,h);
    vec3 blanc=mix(vec3(.72,.55,.44),vec3(1.,.93,.82),clamp(.5+(a-b)*4.,0.,1.));
    c=mix(c,mix(vec3(.05,.06,.11)*(.7+a),blanc,uJour),k*mix(.55,.86,uJour));
  }
  gl_FragColor=vec4(c*(1.-uNoir),1.);
  #include <colorspace_fragment>
}`,
    }),
  );
  m.renderOrder = 900; // dessiné après la ville : seuls les pixels de ciel visibles sont calculés
  m.frustumCulled = false;
  return { m, c };
}
