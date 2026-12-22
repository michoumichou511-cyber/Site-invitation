import { animer, GLSL_VIE, programme, VIE_PORTE } from "./room-vie";

/**
 * La porte de la rue : deux vrais battants 3D qui pivotent. Fermés, ils portent la photo 01 ; grands ouverts,
 * ils tombent exactement sur ceux de la photo 02. La cour (photo 02) est vue à travers l'ouverture, en retrait.
 */
const Z = -0.997,
  EP = 0.014,
  HAUT = 0.5444,
  BAS = 0.0403;
// charnière (x) et largeur, fermé → ouvert ; angle final. Mesures prises sur les deux photos.
const GAUCHE = { x: [-0.1794, -0.1353], l: [0.1794, 0.1625], fin: 1.74, s: 1 };
const DROITE = { x: [0.18, 0.1412], l: [0.18, 0.1637], fin: 1.785, s: -1 };

const VERT = `attribute vec3 p,q;attribute float n;uniform mat4 mvp;varying vec3 w,o;varying float fa;
void main(){w=p;o=q;fa=n;gl_Position=mvp*vec4(p,1.);}`;

/** Morceau commun : pixel de la photo pour un point du monde. */
const VERS = `vec2 vers(vec3 p){return vec2(830.+1700.*p.x/-p.z,1225.-1700.*(p.y-.275)/-p.z);}
bool dehors(vec2 P){vec2 a=P-vec2(830.,918.);return P.y<918.&&dot(a,a)>321.*321.;}`;

const FRAG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 w,o;varying float fa;uniform sampler2D m1,m2;uniform vec3 eye;uniform float ouv;
${GLSL_VIE}
${VERS}
void main(){
  vec3 c;
  if(fa<.5){
    // rue et façade ; l'ouverture montre la cour, plus loin derrière
    vec2 P=vers(w);
    if(w.z<-.99&&P.x>529.&&P.x<1132.&&P.y>771.&&P.y<1621.&&!dehors(P)){
      vec3 r=w-eye;vec2 H=vers(eye+r*((-1.75-eye.z)/r.z));
      if(H.x<636.)H.x=1272.-H.x;
      if(H.x>1034.)H.x=2068.-H.x;
      if(H.y>1598.)H.y=3196.-H.y;
      H=clamp(H,vec2(636.,784.),vec2(1034.,1604.));
      c=photo(m2,H);
      // l'ombre de l'embrasure donne l'épaisseur du mur
      float b=min(P.x-525.,1136.-P.x);
      c*=.45+.55*smoothstep(0.,46.,b)*smoothstep(0.,40.,P.y-767.);
      c*=.8+.2*ouv;
    }else{
      c=photo(m1,P);
      // la lumière de la cour se répand sur les pavés et la pierre
      float d=w.z+1.,x=abs(w.x)/(.12+.16*ouv+.55*d);
      float l=ouv*max(0.,1.-x*x)*exp(-d*2.6)*step(w.y,.02);
      l+=ouv*.35*exp(-max(0.,abs(P.x-830.)-300.)/26.)*step(767.,P.y)*step(P.y,1640.)*step(300.,abs(P.x-830.));
      c+=c*vec3(1.25,.86,.48)*l;
    }
  }else{
    vec2 O=vers(o);
    if(dehors(O))discard;
    float fin=smoothstep(.86,1.,ouv);
    if(fa>2.5)c=texture2D(m1,vec2(.3375+.004*sin(O.y*.05),1.-O.y/2212.)).rgb*(.55+.4*ouv);
    else{
      c=texture2D(m1,vec2(O.x/1659.,1.-O.y/2212.)).rgb;
      c*=fa<1.5?vec3(1.)-vec3(.35,.38,.42)*sin(min(1.57,ouv*1.7)):vec3(1.12,1.02,.92);
    }
    vec2 P=vers(w);
    c=mix(c,texture2D(m2,vec2(P.x/1659.,1.-P.y/2212.)).rgb,fin);
  }
  gl_FragColor=vec4(c,1.);
}`;

type Battant = typeof GAUCHE;

/** Six faces d'un battant : position dans le monde, position fermée, numéro de face (1 devant, 2 derrière, 3 chant). */
function battant(b: Battant, o: number, v: number[]) {
  // le gond ne glisse qu'à la fin, quand le battant cache déjà le jambage
  const g = Math.max(0, (o - 0.55) / 0.45) ** 2;
  const a = o * b.fin,
    hx = b.x[0] + (b.x[1] - b.x[0]) * g,
    l = b.l[0] + (b.l[1] - b.l[0]) * g,
    ca = Math.cos(a),
    sa = Math.sin(a);
  const pt = (s: number, y: number, e: number, face: number) => {
    const yy = y ? HAUT : BAS;
    v.push(
      hx + b.s * (s * l * ca + e * EP * sa),
      yy,
      Z + s * l * sa - e * EP * ca,
      b.x[0] + b.s * s * b.l[0],
      yy,
      Z,
      face,
    );
  };
  const face = (n: number, c: [number, number, number][]) => {
    for (const i of [0, 1, 2, 0, 2, 3]) pt(c[i][0], c[i][1], c[i][2], n);
  };
  face(1, [
    [0, 0, 0],
    [1, 0, 0],
    [1, 1, 0],
    [0, 1, 0],
  ]);
  face(2, [
    [0, 0, 1],
    [1, 0, 1],
    [1, 1, 1],
    [0, 1, 1],
  ]);
  face(3, [
    [1, 0, 0],
    [1, 0, 1],
    [1, 1, 1],
    [1, 1, 0],
  ]);
  face(3, [
    [0, 1, 0],
    [1, 1, 0],
    [1, 1, 1],
    [0, 1, 1],
  ]);
}

const plan = (c: number[][], v: number[]) => {
  for (const i of [0, 1, 2, 0, 2, 3]) v.push(...c[i], 0, 0, 0, 0);
};

export async function creerPorte(
  gl: WebGLRenderingContext,
  fermee: WebGLTexture,
  ouverte: WebGLTexture,
) {
  const prog = await programme(gl, VERT, FRAG);
  if (!prog) return null;
  const vivre = animer(gl, prog, VIE_PORTE);
  const vb = gl.createBuffer()!;
  const fixe: number[] = [];
  plan(
    [
      [-3, 0, -1],
      [3, 0, -1],
      [3, 0, 1.6],
      [-3, 0, 1.6],
    ],
    fixe,
  );
  plan(
    [
      [-3, 0, -1],
      [3, 0, -1],
      [3, 3, -1],
      [-3, 3, -1],
    ],
    fixe,
  );
  const at = ["p", "q", "n"].map((n) => gl.getAttribLocation(prog, n));
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const [uM, uE, uO, u1, u2] = ["mvp", "eye", "ouv", "m1", "m2"].map(u);
  return {
    dessiner(mvp: Float32Array, eye: number[], t: number, ouvre: number) {
      const v = fixe.slice();
      battant(GAUCHE, ouvre, v);
      battant(DROITE, ouvre, v);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW);
      at.forEach((a, i) => {
        gl.enableVertexAttribArray(a);
        gl.vertexAttribPointer(a, i < 2 ? 3 : 1, gl.FLOAT, false, 28, i * 12);
      });
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, fermee);
      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D, ouverte);
      gl.uniform1i(u1, 4);
      gl.uniform1i(u2, 5);
      gl.uniformMatrix4fv(uM, false, mvp);
      gl.uniform3fv(uE, eye);
      gl.uniform1f(uO, ouvre);
      vivre(t);
      gl.drawArrays(gl.TRIANGLES, 0, v.length / 7);
      for (const a of at) gl.disableVertexAttribArray(a);
    },
    dispose() {
      gl.deleteBuffer(vb);
    },
  };
}
