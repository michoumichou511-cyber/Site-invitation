// Façades et terrasses en relief : pièces algériennes modélisées dans Blender et posées par Buildify
// sur les vraies maisons survolées (scripts/buildify_*.{mjs,py}). Tout est instancié, par quartier.
import * as THREE from "three";
import { indexe, parQuartier } from "./decoupe";
import { POUSSE } from "./matiere";
import { E, type Bati, type Uniformes } from "./outils";

/** s : sommets (mm) ; t : triangles (a, b, c, couleur) ; l : poses (x, y, z, rotation, largeur, hauteur, maison). */
type Piece = { s: number[]; t: number[]; l: number[] };
export type Pieces = {
  palette: string[];
  vitre: number;
  maisons: number[];
  pieces: Record<string, Piece>;
};

/** Portée (unités de scène) : au-delà, la façade dessinée prend le relais (voir facade.glsl.ts). */
const PRES = 9.5;
const TOITS = 17;
/** Trop plates pour que leur ombre se voie. */
const SANS_OMBRE = /fenetre|lucarne|arc$|pilastre|faitage|events/;

function forme({ s, t }: Piece, couleurs: THREE.Color[], vitre: number) {
  const n = t.length / 4;
  const P = new Float32Array(n * 9);
  const C = new Uint8Array(n * 9);
  const F = new Uint8Array(n * 3);
  for (let i = 0; i < n; i++) {
    const c = couleurs[t[i * 4 + 3]];
    for (let j = 0; j < 3; j++) {
      const v = t[i * 4 + j] * 3;
      for (let k = 0; k < 3; k++) P[i * 9 + j * 3 + k] = s[v + k] / 1000;
      C.set([c.r * 255, c.g * 255, c.b * 255], i * 9 + j * 3);
      F[i * 3 + j] = t[i * 4 + 3] === vitre ? 255 : 0;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  g.setAttribute("color", new THREE.BufferAttribute(C, 3, true));
  g.setAttribute("aV", new THREE.BufferAttribute(F, 1, true));
  g.computeVertexNormals();
  indexe(g);
  return g;
}

function matieres(u: Uniformes, portee: number) {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const d = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    side: THREE.DoubleSide,
  });
  const pose = (x: THREE.Material, loin: string) => {
    x.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nattribute vec4 aI;attribute float aV;uniform float uPousse,uLum;varying float vFeu;",
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>\n${POUSSE}q=clamp(q*3.-2.,0.,1.);transformed*=q${loin};
vFeu=aV*smoothstep(aI.z,aI.z+.035,uLum)*step(.3,aI.y)*(.35+.9*aI.y);`,
        );
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vFeu;")
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.56,.23)*vFeu;",
        );
    };
    x.customProgramCacheKey = () => `piece${loin}`;
  };
  pose(
    m,
    `*smoothstep(${portee.toFixed(1)},${(portee * 0.86).toFixed(1)},distance(cameraPosition,instanceMatrix[3].xyz))`,
  );
  pose(d, "");
  return { m, d };
}

export function habillage(
  F: Pieces,
  meta: Bati[],
  u: Uniformes,
  allume: (b: Bati) => number,
): THREE.InstancedMesh[] {
  const maison = new Map(meta.map((b) => [b.n, b]));
  const couleurs = F.palette.map((c) => new THREE.Color(c));
  const mats = { mur: matieres(u, PRES), toit: matieres(u, TOITS) };
  const O = new THREE.Object3D();
  O.rotation.order = "YXZ";
  const L: THREE.InstancedMesh[] = [];
  for (const [nom, piece] of Object.entries(F.pieces)) {
    const toit = nom.startsWith("terrasse");
    const { m, d } = toit ? mats.toit : mats.mur;
    const base = forme(piece, couleurs, F.vitre);
    const poses: number[][] = [];
    for (let i = 0; i < piece.l.length; i += 7) poses.push(piece.l.slice(i, i + 7));
    for (const l of parQuartier(poses)) {
      const g = new THREE.BufferGeometry();
      for (const a in base.attributes) g.setAttribute(a, base.attributes[a]);
      g.setIndex(base.index);
      const a = new Float32Array(l.length * 4);
      const q = new THREE.InstancedMesh(g, m, l.length);
      l.forEach(([x, y, z, r, sx, sy, n], i) => {
        const b = maison.get(n)!;
        O.position.set(x * E, y * E, z * E);
        O.rotation.y = r;
        O.scale.set(sx * E, sy * E, E);
        O.updateMatrix();
        q.setMatrixAt(i, O.matrix);
        // hasard propre à chaque fenêtre : toutes ne s'allument pas
        a.set(
          [b.o, Math.abs(Math.sin(x * 12.9 + y * 4.1 + z * 78.2) * 43758.5) % 1, allume(b), 0],
          i * 4,
        );
      });
      g.setAttribute("aI", new THREE.InstancedBufferAttribute(a, 4));
      q.computeBoundingSphere();
      q.customDepthMaterial = d;
      q.castShadow = !SANS_OMBRE.test(nom);
      q.receiveShadow = true;
      q.userData.portee = toit ? TOITS : PRES;
      L.push(q);
    }
  }
  return L;
}
