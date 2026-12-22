/**
 * Projection de photo sur une pièce 3D simple (« camera mapping »), sans librairie.
 * La photo est projetée depuis la position exacte de l'appareil sur des blocs (murs, sol, plafond, table, canapés) :
 * quand la caméra avance, les murs et le plafond gardent leur détail avec une vraie perspective.
 * Unités : la hauteur de la pièce vaut 1. L'appareil regarde vers -Z ; Y vers le haut.
 */

import { creerPorte } from "./room-porte";
import {
  animer,
  GLSL_VIE,
  programme,
  semer,
  VIE_PATIO,
  VIE_PORTE,
  VIE_SALON,
  VIE_SEUIL,
  type Vie,
} from "./room-vie";

export type Box = {
  x: [number, number];
  y: [number, number];
  z: [number, number];
  /** Faces tournées vers l'intérieur (la pièce elle-même). */
  inside?: boolean;
};

export type RoomDef = {
  /** Taille de la photo en pixels (repère de mesure) et point principal. */
  w: number;
  h: number;
  cx: number;
  cy: number;
  /** Focale en pixels, hauteur de l'appareil, blocs. */
  f: number;
  camH: number;
  boxes: Box[];
  /** Lanternes, eau, plantes, pétales. */
  vie: Vie;
  /** Recul maximal de la caméra (avance vers -Z), balancement et hauteur du point visé. */
  dolly: number;
  /** Point visé en fin d'avance (x, y, z). */
  aim: [number, number, number];
};

type M4 = Float32Array;

/** Projection à point principal décentré : pixel = c + f * X / -Z. Colonnes (WebGL). */
export function proj(
  f: number,
  w: number,
  h: number,
  cx: number,
  cy: number,
  near = 0.02,
  far = 40,
): M4 {
  const m = new Float32Array(16);
  m[0] = (2 * f) / w;
  m[5] = (2 * f) / h;
  m[8] = 1 - (2 * cx) / w;
  m[9] = (2 * cy) / h - 1;
  m[10] = -(far + near) / (far - near);
  m[11] = -1;
  m[14] = (-2 * far * near) / (far - near);
  return m;
}

export function mul(a: M4, b: M4): M4 {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
  return o;
}

export function lookAt(e: number[], t: number[]): M4 {
  let zx = e[0] - t[0],
    zy = e[1] - t[1],
    zz = e[2] - t[2];
  let l = Math.hypot(zx, zy, zz) || 1;
  zx /= l;
  zy /= l;
  zz /= l;
  // haut = +Y
  const xy = 0;
  let xx = zz,
    xz = -zx;
  l = Math.hypot(xx, xz) || 1;
  xx /= l;
  xz /= l;
  const yx = zy * xz - zz * xy,
    yy = zz * xx - zx * xz,
    yz = zx * xy - zy * xx;
  const m = new Float32Array(16);
  m[0] = xx;
  m[1] = yx;
  m[2] = zx;
  m[4] = xy;
  m[5] = yy;
  m[6] = zy;
  m[8] = xz;
  m[9] = yz;
  m[10] = zz;
  m[12] = -(xx * e[0] + xy * e[1] + xz * e[2]);
  m[13] = -(yx * e[0] + yy * e[1] + yz * e[2]);
  m[14] = -(zx * e[0] + zy * e[1] + zz * e[2]);
  m[15] = 1;
  return m;
}

/** Sommets (3 flottants) et index d'un bloc. `inside` inverse l'orientation des faces. */
function boxMesh(b: Box, v: number[], idx: number[]) {
  const [x0, x1] = b.x,
    [y0, y1] = b.y,
    [z0, z1] = b.z;
  const base = v.length / 3;
  v.push(
    x0,
    y0,
    z0,
    x1,
    y0,
    z0,
    x1,
    y1,
    z0,
    x0,
    y1,
    z0,
    x0,
    y0,
    z1,
    x1,
    y0,
    z1,
    x1,
    y1,
    z1,
    x0,
    y1,
    z1,
  );
  const f = [
    [0, 1, 2, 3], // z0
    [5, 4, 7, 6], // z1
    [4, 0, 3, 7], // x0
    [1, 5, 6, 2], // x1
    [3, 2, 6, 7], // y1
    [4, 5, 1, 0], // y0
  ];
  void b.inside;
  for (const q of f)
    idx.push(base + q[0], base + q[1], base + q[2], base + q[0], base + q[2], base + q[3]);
}

const VERT = `attribute vec3 p;uniform mat4 mvp;varying vec3 w;void main(){w=p;gl_Position=mvp*vec4(p,1.);}`;
// highp : en demi-précision, un vrai téléphone Android arrondit les coordonnées et la photo devient floue.
const FRAG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 w;uniform sampler2D map;uniform mat4 pv;
${GLSL_VIE}
void main(){vec4 c=pv*vec4(w,1.);vec2 u=c.xy/c.w*.5+.5;
gl_FragColor=vec4(photo(map,vec2(u.x*1659.,(1.-u.y)*2212.)),1.);}`;

export type RoomRenderer = {
  /** Dessine la pièce dans la cible courante. `zoom` agrandit autour du point (fx, fy) de l'écran (0..1, y vers le haut). */
  draw: (o: {
    aspect: number;
    zoom: number;
    focus: [number, number];
    dolly: number;
    sway: [number, number];
    /** Secondes, et ouverture de la porte (0 à 1). */
    t: number;
    ouvre?: number;
  }) => void;
  dispose: () => void;
};

/** `fermee` : photo de la porte fermée ; la pièce devient alors la porte qui s'ouvre. */
export async function makeRoom(
  gl: WebGLRenderingContext,
  def: RoomDef,
  tex: WebGLTexture,
  fermee?: WebGLTexture,
): Promise<RoomRenderer | null> {
  const porte = fermee ? await creerPorte(gl, fermee, tex) : null;
  // la porte a son propre programme : inutile d'en préparer un second
  const prog = porte ? null : await programme(gl, VERT, FRAG);
  if (!porte && !prog) return null;
  const vivre = prog && animer(gl, prog, def.vie);
  const pluie = await semer(gl, def.vie);

  const v: number[] = [];
  const idx: number[] = [];
  def.boxes.forEach((b) => boxMesh(b, v, idx));
  const vb = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  const ib = gl.createBuffer()!;
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const loc = prog ? gl.getAttribLocation(prog, "p") : 0;
  const uMvp = prog && gl.getUniformLocation(prog, "mvp");
  const uPv = prog && gl.getUniformLocation(prog, "pv");
  const uMap = prog && gl.getUniformLocation(prog, "map");

  // Caméra de la photo (le projecteur)
  const photoP = proj(def.f, def.w, def.h, def.cx, def.cy);
  const photoV = lookAt([0, def.camH, 0], [0, def.camH, -1]);
  const pv = mul(photoP, photoV);

  return {
    draw({ aspect, zoom, focus, dolly, sway, t, ouvre = 0 }) {
      // Même hauteur de champ que la photo ; on garde la hauteur et on ajuste la largeur à l'écran.
      const H = def.h;
      const Wv = H * aspect;
      const f = def.f * zoom;
      // Agrandir de `zoom` autour du point (fx, fy) de l'écran : le point principal glisse vers ce point.
      const c0x = (def.cx / def.w) * Wv;
      const c0y = def.cy;
      const cx = focus[0] * Wv * (1 - zoom) + c0x * zoom;
      const cy = (1 - focus[1]) * H * (1 - zoom) + c0y * zoom;
      const P = proj(f, Wv, H, cx, cy);
      const eye = [sway[0], def.camH + sway[1], -dolly * def.dolly];
      const V = lookAt(eye, [eye[0], eye[1], eye[2] - 1]);
      const mvp = mul(P, V);
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
      if (porte) porte.dessiner(mvp, eye, t, ouvre);
      else {
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, vb);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
        gl.activeTexture(gl.TEXTURE4);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(uMap, 4);
        vivre?.(t);
        gl.uniformMatrix4fv(uMvp, false, mvp);
        gl.uniformMatrix4fv(uPv, false, pv);
        gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      }
      pluie?.dessiner(mvp, t, gl.drawingBufferHeight);
      gl.disable(gl.DEPTH_TEST);
    },
    dispose() {
      gl.deleteBuffer(vb);
      gl.deleteBuffer(ib);
      porte?.dispose();
      pluie?.dispose();
    },
  };
}

/**
 * Patio (photo 04). L'appareil est à décalage vertical (verticales parallèles) : l'horizon est à y = 1380 px,
 * pas au centre de l'image. Façade du fond : sol à y = 1525, toit à y = 520. Focale supposée 1700 px.
 */
export const PATIO: RoomDef = {
  vie: VIE_PATIO,
  w: 1659,
  h: 2212,
  cx: 830,
  cy: 1380,
  f: 1700,
  camH: 0.144,
  dolly: 0.7,
  aim: [0, 0.2, -1.6],
  boxes: [
    { x: [-0.3285, 0.3285], y: [0, 1], z: [-1.69, 0.9], inside: true },
    // bassin : un socle bas qui reçoit le carrelage et l'eau
    { x: [-0.12, 0.12], y: [0, 0.012], z: [-1.4, 0.35] },
  ],
};

/**
 * Seuil (photo 03). Façade de pierre à z = -1 avec une ouverture, cour derrière jusqu'à z = -5,1.
 * Horizon estimé à y = 1250 px.
 */
export const SEUIL: RoomDef = {
  vie: VIE_SEUIL,
  w: 1659,
  h: 2212,
  cx: 830,
  cy: 1250,
  f: 1700,
  camH: 0.3,
  dolly: 0.75,
  aim: [0, 0.3, -4],
  boxes: [
    // sol de la rue, puis de la cour
    { x: [-0.9, 0.9], y: [-0.01, 0], z: [-5.1, 1.6] },
    // façade : deux piliers, linteau
    { x: [-0.9, -0.2265], y: [0, 1.4], z: [-1.15, -1.0] },
    { x: [0.2265, 0.9], y: [0, 1.4], z: [-1.15, -1.0] },
    { x: [-0.9, 0.9], y: [0.77, 1.4], z: [-1.15, -1.0] },
    // cour
    { x: [-1.2, 1.2], y: [0, 1.4], z: [-5.1, -1.0], inside: true },
  ],
};

/** Salon (photo 06) : mesures prises sur l'image affichée à 1659 × 2212. */
const HW = 0.6215;
export const SALON: RoomDef = {
  vie: VIE_SALON,
  w: 1659,
  h: 2212,
  cx: 830,
  cy: 1106,
  f: 1700,
  camH: 0.309,
  dolly: 0.5,
  aim: [0, 0.3, -2.5],
  boxes: [
    { x: [-HW, HW], y: [0, 1], z: [-2.576, 1.2], inside: true },
    { x: [-0.095, 0.095], y: [0, 0.17], z: [-1.35, 0.45] },
    { x: [-HW, -HW + 0.16], y: [0, 0.115], z: [-2.35, 0.8] },
    { x: [HW - 0.16, HW], y: [0, 0.115], z: [-2.35, 0.8] },
  ],
};

/**
 * Façade de la porte (photos 01 et 02) : mur à z = -1, pavés devant.
 * Mesures sur l'image affichée à 1659 × 2212 : seuil à y = 1690, porte haute de ≈ 3,5 m sur 1090 px,
 * donc l'horizon (œil à 1,5 m) tombe vers y = 1225.
 */
export const PORTE: RoomDef = {
  vie: VIE_PORTE,
  w: 1659,
  h: 2212,
  cx: 830,
  cy: 1225,
  f: 1700,
  camH: 0.275,
  dolly: 0.5,
  aim: [0, 0.3, -1],
  boxes: [
    { x: [-3, 3], y: [-0.01, 0], z: [-1, 1.6] },
    { x: [-3, 3], y: [0, 3], z: [-1.02, -1] },
  ],
};
