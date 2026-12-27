// Vraies rues d'Alger (© contributeurs OpenStreetMap) : trottoirs, bitume fissuré et rapiécé, marquage, lampadaires.
import * as THREE from "three";
import { BRUIT, MAT, ONDE, RELIEF } from "./matiere";
import { E, sol, type Plan, type Uniformes } from "./outils";

export type Routes = {
  /** Rues : classe (0 boulevard → 3 ruelle), points et demi-largeurs en décimètres. */
  r: [number, number[], number[]][];
  /** Trajets des voitures d'un bord du plateau à l'autre : deux sens ?, points en décimètres. */
  t: [number, number[]][];
};
export type Hauteur = (x: number, z: number) => number;

/** Hauteur exacte (mètres) du sol dessiné : mêmes triangles que plateau.ts, rien ne flotte ni ne s'enfonce. */
export function relief(D: Plan, m = 140, k = 60): Hauteur {
  const alt = sol(D);
  const pas = D.r / k;
  const tour = (2 * Math.PI) / m;
  const coin = (j: number, i: number) => {
    const x = Math.cos(i * tour) * j * pas;
    const z = Math.sin(i * tour) * j * pas;
    return [x, z, Math.max(alt(x, z), -0.6)];
  };
  return (x, z) => {
    const a = (Math.atan2(z, x) + 2 * Math.PI) % (2 * Math.PI);
    const i = Math.floor(a / tour);
    const j = Math.min(k - 1, Math.floor(Math.hypot(x, z) / pas));
    const [A, B, C, F] = [coin(j, i), coin(j, i + 1), coin(j + 1, i), coin(j + 1, i + 1)];
    const dans = (p: number[], q: number[], r: number[]) => {
      const d = (q[1] - r[1]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[1] - r[1]);
      if (Math.abs(d) < 1e-6) return null;
      const u = ((q[1] - r[1]) * (x - r[0]) + (r[0] - q[0]) * (z - r[1])) / d;
      const v = ((r[1] - p[1]) * (x - r[0]) + (p[0] - r[0]) * (z - r[1])) / d;
      return { u, v, y: u * p[2] + v * q[2] + (1 - u - v) * r[2] };
    };
    const t = dans(A, B, C);
    if (t && 1 - t.u - t.v <= 1 && t.u >= -0.001 && t.v >= -0.001) return t.y;
    return dans(B, F, C)?.y ?? C[2];
  };
}

const TROTTOIR = 1.5;
/** Un lampadaire tous les 26 m sur les boulevards. */
export const LAMPES = 26;

export function rues(
  R: Routes,
  haut: Hauteur,
  u: Uniformes,
  quand: (x: number, z: number) => number,
) {
  const P: number[] = [];
  const N: number[] = [];
  const A: number[] = [];
  const I: number[] = [];
  const lampes: number[][] = [];
  for (const [rang, p, larg] of R.r) {
    const n = larg.length;
    const long = (n - 1) * 3;
    for (let i = 0; i < n; i++) {
      const [a, b] = [Math.max(0, i - 1), Math.min(n - 1, i + 1)];
      const [x, z] = [p[i * 2] / 10, p[i * 2 + 1] / 10];
      const dx = p[b * 2] - p[a * 2];
      const dz = p[b * 2 + 1] - p[a * 2 + 1];
      const l = Math.hypot(dx, dz) || 1;
      const [nx, nz] = [-dz / l, dx / l];
      const w = larg[i] / 10;
      const bas = P.length / 3;
      const lum = quand(x, z);
      // trottoir, bitume (posé un peu plus haut : aux carrefours, il couvre les trottoirs), trottoir
      for (const [c, h] of [
        [-w - TROTTOIR, 0.1],
        [-w, 0.1],
        [-w, 0.24 - rang * 0.03],
        [0, 0.26 - rang * 0.03],
        [w, 0.24 - rang * 0.03],
        [w, 0.1],
        [w + TROTTOIR, 0.1],
      ]) {
        const [X, Z] = [x + nx * c, z + nz * c];
        P.push(X * E, (haut(X, Z) + h) * E, Z * E);
        N.push(0, 1, 0);
        A.push(c, i * 3, h > 0.1 ? w : -w, lum);
      }
      if (i)
        for (const q of [0, 2, 3, 5]) {
          const [a0, b0] = [bas - 7 + q, bas + q];
          I.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0);
        }
      const k = Math.round(LAMPES / 3);
      if (rang < 2 && w > 2.4 && i % k === k >> 1 && long > 30) {
        const c = (Math.floor(i / k) % 2 ? 1 : -1) * (w + 0.5);
        const [X, Z] = [x + nx * c, z + nz * c];
        lampes.push([X, haut(X, Z), Z, Math.atan2(-nx * c, -nz * c), lum]);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("aR", new THREE.Float32BufferAttribute(A, 4));
  g.setIndex(I);
  const m = new THREE.MeshStandardMaterial({
    roughness: 0.86,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec4 aR;varying vec4 vR;varying vec3 vP;",
      )
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvR=aR;vP=position;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec4 vR;varying vec3 vP;uniform float uLum;uniform vec4 uOnde;${BRUIT}${MAT}
float fissure(vec2 p,float l){float a=abs(nn(p)-.5),b=abs(nn(p*2.3+7.)-.5);return max(1.-smoothstep(0.,l,a),.7*(1.-smoothstep(0.,l*1.6,b)));}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
  ${ONDE("vP.xz")}vec2 p=vP.xz*10.;float bh=0.,w=abs(vR.z),c=vR.x,av=vR.y,pres=1.-smoothstep(12.,46.,length(vViewPosition)),us=nn(p*.11),lisse=0.;
  if(vR.z>0.){
    vec3 gr=T(2.,p,3.);float g=dot(gr,LU);
    // bitume : usé au passage des roues, rapiécé par endroits, puis fissuré
    vec3 bi=vec3(.115,.115,.122)*(.72+.5*us+.7*(g-.3)*pres);
    float roue=exp(-pow((abs(abs(c)-w*.5)-.75)/.28,2.));bi*=1.+roue*.16;
    vec2 ca=floor(p/vec2(5.3,4.1));float rap=step(.80,hh(ca))*step(max(abs(fract(p.x/5.3)-.5),abs(fract(p.y/4.1)-.5)),.40);bi=mix(bi,vec3(.055,.056,.062),rap*.75);
    float fi=fissure(p*.42,.010+.014*us)*smoothstep(.38,.66,nn(p*.07+3.))*(1.-rap)*pres;bi*=1.-fi*.55;bh=g*.004-fi*.008;
    // marquage à moitié effacé
    float aa=fwidth(c)+.02,ef=.45+.55*smoothstep(.25,.6,nn(p*1.1));
    float tr=(1.-smoothstep(.09,.09+aa,abs(c)))*step(fract(av/7.),.45)*step(2.5,w);
    float bd=(1.-smoothstep(.07,.07+aa,abs(abs(c)-w+.35)))*step(3.2,w);
    float ps=mod(av,96.),pi=step(3.,ps)*step(ps,6.4)*step(fract(c/1.1),.5)*step(abs(c),w-.5)*step(2.9,w);
    bi=mix(bi,vec3(.62,.60,.55),max(max(tr,bd),pi)*ef*(1.-fi));
    float hu=smoothstep(.62,.8,nn(p*.05+11.));lisse=hu*.55;bi*=1.-hu*.25;
    diffuseColor.rgb=bi;
  }else{
    // trottoir : dalles, bordure peinte rouge et blanc comme dans les rues d'Alger
    float o=abs(c)-w;vec2 q=abs(fract(p/.8)-.5);vec3 da=T(3.,p,2.4);
    diffuseColor.rgb=mix(vec3(.40,.37,.33),da,.25)*(.75+.45*us)*(1.-.35*smoothstep(.45,.5,max(q.x,q.y))*pres);
    if(o<.32)diffuseColor.rgb=mix(vec3(.62,.60,.55),vec3(.42,.075,.055),step(.5,fract(av/2.4)))*(.7+.4*us);
  }
  vec2 lu=vP.xz/70.+.5;vec3 l1=texture2D(tL1,lu).rgb,l2=texture2D(tL2,lu).rgb;float ao=mix(.22,1.,l1.r);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.24,lisse);",
      )
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${RELIEF}`)
      .replace(
        "#include <aomap_fragment>",
        "reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao;",
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
  float al=smoothstep(vR.w,vR.w+.04,lumi),z=mod(av,${LAMPES}.)-${LAMPES / 2}.;
  totalEmissiveRadiance+=(diffuseColor.rgb+.02)*vec3(1.,.56,.22)*al*(l2.r*2.4+step(2.4,w)*1.7*exp(-(z*z+c*c*1.4)*.035)+anneau*1.5);`,
      );
  };
  const route = new THREE.Mesh(g, m);
  route.receiveShadow = true;
  const G = new THREE.Group();
  G.add(route, lampadaires(lampes, u));
  return G;
}

/** Mâts en fonte et leur ampoule : elle s'allume avec la rue. */
function lampadaires(L: number[][], u: Uniformes) {
  const cyl = (r: number, R: number, h: number, y: number) =>
    new THREE.CylinderGeometry(r, R, h, 6).translate(0, y + h / 2, 0).toNonIndexed();
  const bras = new THREE.BoxGeometry(0.09, 0.09, 1.5).translate(0, 6.9, 0.7).toNonIndexed();
  const tete = new THREE.BoxGeometry(0.34, 0.16, 0.62).translate(0, 6.8, 1.4).toNonIndexed();
  const morceaux = [cyl(0.16, 0.24, 1.1, 0), cyl(0.07, 0.11, 6, 1), bras, tete];
  const g = new THREE.BufferGeometry();
  for (const [nom, t] of [
    ["position", 3],
    ["normal", 3],
  ] as const)
    g.setAttribute(
      nom,
      new THREE.Float32BufferAttribute(
        morceaux.flatMap((q) => [...q.attributes[nom].array]),
        t,
      ),
    );
  const m = new THREE.InstancedMesh(
    g,
    new THREE.MeshStandardMaterial({ color: 0x23302e, roughness: 0.5, metalness: 0.4 }),
    L.length,
  );
  const O = new THREE.Object3D();
  const P: number[] = [];
  const A: number[] = [];
  L.forEach(([x, y, z, r, l], i) => {
    O.position.set(x * E, y * E, z * E);
    O.rotation.y = r;
    O.scale.setScalar(E);
    O.updateMatrix();
    m.setMatrixAt(i, O.matrix);
    P.push((x + Math.sin(r) * 1.4) * E, (y + 6.65) * E, (z + Math.cos(r) * 1.4) * E);
    A.push(l);
  });
  m.computeBoundingSphere();
  const h = new THREE.BufferGeometry();
  h.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  h.setAttribute("l", new THREE.Float32BufferAttribute(A, 1));
  const points = new THREE.Points(
    h,
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader:
        "attribute float l;uniform float uLum,uEch;varying float o;void main(){vec4 p=modelViewMatrix*vec4(position,1.);o=smoothstep(l,l+.04,uLum);gl_PointSize=max(3.,uEch*1.7/-p.z);gl_Position=o<.01?vec4(2.,2.,2.,1.):projectionMatrix*p;}",
      fragmentShader:
        "varying float o;void main(){float d=length(gl_PointCoord-.5)*2.,c=smoothstep(.2,.05,d)*1.4+pow(max(0.,1.-d),2.8)*.5;gl_FragColor=vec4(vec3(1.,.68,.36)*c*o,1.);}",
    }),
  );
  points.frustumCulled = false;
  const G = new THREE.Group();
  G.add(m, points);
  return G;
}
