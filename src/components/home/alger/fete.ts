// Le grand dîner de mariage devant la maison : tables, convives, guirlandes, flammes et vapeur des plats.
// Mêmes places que dans Blender (design/blender/ville-alger/fete.py) : la vue réaliste se pose dessus.
import * as THREE from "three";
import { E, rnd } from "../casbah/outils";
import { degonfle } from "./donnees";
import type { Reglages } from "./matiere";
import type { Suivre } from "./tri";

type Tete = {
  couleurs: string[];
  /** Par modèle : sommets, triangles, exemplaires. */
  modeles: [number, number, number][];
  ampoules: number;
  chaud: number;
  feux: number;
  /** Points des fils, 17 par guirlande. */
  fils: number;
};
export type Fete = { tete: Tete; v: Uint16Array };

export async function lireFete(charge: (url: string) => Promise<Response>): Promise<Fete> {
  const b = await degonfle(await charge("/alger/fete.bin.gz"));
  const l = new DataView(b).getUint32(0, true);
  const o = new Uint8Array(b, 4 + l);
  const n = o.length / 2;
  return {
    tete: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))) as Tete,
    v: Uint16Array.from({ length: n }, (_, i) => o[i] | (o[n + i] << 8)),
  };
}

/** Points de lumière : g = taille (m), force, rythme du scintillement, hasard. */
const LUEUR = `attribute vec4 g;uniform float uT,uSoir,uEch;varying float o;void main(){vec4 p=modelViewMatrix*vec4(position,1.);p.xyz*=.996;
float s=g.z>1.?.72+.28*sin(uT*(7.+g.w*5.)+g.w*60.)*sin(uT*(3.1+g.w)+g.w*20.):.86+.14*sin(uT*(.8+g.w)+g.w*40.);
o=uSoir*g.y*s;gl_PointSize=clamp(uEch*g.x*${E.toFixed(1)}/-p.z,1.5,120.);gl_Position=projectionMatrix*p;}`;

export function fete({ tete, v }: Fete, matiere: THREE.Material, u: Reglages, suivre: Suivre) {
  const G = new THREE.Group();
  const teintes = tete.couleurs.map((c) => {
    const [genre, h] = c.includes(":") ? c.split(":") : ["", c];
    return { genre, c: [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) };
  });
  const place = (x: number, y: number, z: number) =>
    [(x / 50 - 600) * E, (z / 500) * E, -(y / 50 - 600) * E] as const;
  const total = tete.modeles.reduce((s, [a, f]) => s + a * 4 + f * 3, 0);
  let [k, e] = [0, total];
  for (const [ns, nf, n] of tete.modeles) {
    const P = new Float32Array(ns * 3);
    const B = new Float32Array(ns * 3);
    const V = new Float32Array(ns);
    for (let i = 0; i < ns; i++) {
      const m = (c: number) => v[k + c * ns + i] / 6000 - 3;
      P.set([m(0), m(2), -m(1)], i * 3);
      const t = teintes[v[k + 3 * ns + i]];
      B.set(t.c, i * 3);
      V[i] = t.genre === "feu" ? -1 : 0; // aV < 0 : la matière brille d'elle-même
    }
    k += ns * 4;
    const F = new Uint16Array(nf * 3);
    for (let i = 0; i < nf; i++) for (let c = 0; c < 3; c++) F[i * 3 + c] = v[k + c * nf + i];
    k += nf * 3;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(P, 3));
    g.setIndex(new THREE.BufferAttribute(F, 1));
    g.computeVertexNormals();
    g.setAttribute("aB", new THREE.BufferAttribute(B, 3));
    g.setAttribute("aV", new THREE.BufferAttribute(V, 1));
    const O = new Float32Array(n * 4);
    const T = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const m = (c: number) => v[e + c * n + i];
      O.set([...place(m(0), m(1), m(2)), m(3) / 1000], i * 4);
      T[i * 3] = m(4) / 1000; // taille
    }
    e += n * 5;
    g.setAttribute("aO", new THREE.InstancedBufferAttribute(O, 4));
    g.setAttribute("aT", new THREE.InstancedBufferAttribute(T, 3));
    g.instanceCount = n;
    const q = new THREE.Mesh(g, matiere);
    q.frustumCulled = false;
    q.renderOrder = -1; // avant les murs et le sol, qu'elles cachent
    G.add(q);
    suivre(q, (i) => T[i * 3], 0.1, [3.5, Infinity]);
  }

  const P: number[] = [];
  const L: number[] = [];
  const lit = (n: number, c: number, i: number) => v[e + c * n + i];
  for (let i = 0; i < tete.ampoules; i++) {
    P.push(
      ...place(...([0, 1, 2].map((c) => lit(tete.ampoules, c, i)) as [number, number, number])),
    );
    L.push(0.62, 0.95, 0, rnd(i));
  }
  e += tete.ampoules * 4;
  const plats: number[] = [];
  for (let i = 0; i < tete.chaud; i++) {
    const p = place(...([0, 1, 2].map((c) => lit(tete.chaud, c, i)) as [number, number, number]));
    for (let q = 0; q < 5; q++) plats.push(...p, q / 5 + rnd(i) * 0.2);
    // deux petites lanternes par table
    for (const s of [-1, 1]) {
      P.push(p[0] + s * 0.05, p[1], p[2] + s * 0.02);
      L.push(0.75, 0.4, 2, rnd(i * 2 + s + 9));
    }
  }
  e += tete.chaud * 3;
  for (let i = 0; i < tete.feux; i++) {
    P.push(...place(...([0, 1, 2].map((c) => lit(tete.feux, c, i)) as [number, number, number])));
    L.push(1.5, 0.5, 2, rnd(i + 70));
  }
  e += tete.feux * 3;
  const F: number[] = [];
  for (let i = 0; i < tete.fils - 1; i++) {
    if (i % 17 === 16) continue;
    for (const q of [i, i + 1])
      F.push(...place(...([0, 1, 2].map((c) => lit(tete.fils, c, q)) as [number, number, number])));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("g", new THREE.Float32BufferAttribute(L, 4));
  const vie = new THREE.Group();
  const fil = new THREE.BufferGeometry();
  fil.setAttribute("position", new THREE.Float32BufferAttribute(F, 3));
  vie.add(new THREE.LineSegments(fil, new THREE.LineBasicMaterial({ color: 0x120d0a })));
  const points = { uniforms: u, transparent: true, depthWrite: false };
  vie.add(
    new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        ...points,
        blending: THREE.AdditiveBlending,
        vertexShader: LUEUR,
        fragmentShader:
          "varying float o;void main(){float d=length(gl_PointCoord-.5)*2.,c=smoothstep(.20,.05,d)*.95+pow(max(0.,1.-d),3.)*.40;gl_FragColor=vec4(vec3(1.,.68,.34)*c*o,1.);}",
      }),
    ),
  );
  // vapeur au-dessus des plats : cinq bouffées qui montent, grossissent et s'effacent
  const w = new THREE.BufferGeometry();
  w.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      plats.filter((_, i) => i % 4 < 3),
      3,
    ),
  );
  w.setAttribute(
    "h",
    new THREE.Float32BufferAttribute(
      plats.filter((_, i) => i % 4 === 3),
      1,
    ),
  );
  vie.add(
    new THREE.Points(
      w,
      new THREE.ShaderMaterial({
        ...points,
        vertexShader: `attribute float h;uniform float uT,uSoir,uEch;varying float o;void main(){float a=fract(uT*.17+h);vec3 q=position;q.y+=a*.075;
q.x+=sin(uT*.8+h*40.+a*4.)*.012*a;vec4 p=modelViewMatrix*vec4(q,1.);o=uSoir*a*(1.-a)*(1.-a)*.75;gl_PointSize=clamp(uEch*(.012+a*.045)/-p.z,1.,90.);gl_Position=projectionMatrix*p;}`,
        fragmentShader:
          "varying float o;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.90,.78,o*pow(max(0.,1.-d),2.));}",
      }),
    ),
  );
  for (const q of vie.children) {
    q.frustumCulled = false;
    q.renderOrder = 9;
  }
  G.visible = vie.visible = false;
  return {
    G,
    vie,
  };
}
