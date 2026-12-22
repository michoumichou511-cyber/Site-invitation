/**
 * Ce qui bouge dans les pièces du voyage : lanternes qui vacillent, eau, étoiles, plantes, pétales.
 * Toutes les positions sont en pixels de la photo ramenée à 1659 × 2212 (y vers le bas).
 */
export type Vie = {
  /** Lanternes et bougies : x, y, rayon de la lueur (10 au plus). */
  lampes: [number, number, number][];
  /** Bassin : centre x, haut y, demi-largeur haute, y des angles, demi-largeur des angles, bas y. */
  eau?: [number, number, number, number, number, number];
  /** Feuillages qui bougent : x, y, rayon (6 au plus). */
  plantes?: [number, number, number][];
  /** Ciel étoilé au-dessus de cette ligne. */
  ciel?: number;
  /** Pétales (blancs) ou poussière d'or, dans ce volume : demi-largeur, hauteur, z proche, z loin. */
  pluie: { or: boolean; vol: [number, number, number, number] };
};

/**
 * Fonction `photo(m, P)` : la photo lue au pixel P, avec tout ce qui bouge. Un seul programme pour toutes
 * les pièces (positions envoyées par `animer`) : il n'est préparé qu'une fois.
 */
export const GLSL_VIE = `
  uniform float T,ciel;uniform vec4 L[10];uniform vec3 F[6];uniform vec3 eau0,eau1;
  float hz(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*31.7);}
  vec3 photo(sampler2D m,vec2 P){
    vec2 d,Q=P;float g,s=0.,h=0.,vague=0.;
    for(int i=0;i<6;i++){d=(P-F[i].xy)*F[i].z;g=max(0.,1.-dot(d,d));s+=g;}
    if(s>0.)Q+=s*vec2(4.5*sin(T*1.1+P.y*.02+P.x*.004),1.6*sin(T*1.7+P.x*.03));
    s=0.;
    // bassin : eau0 = centre x, haut y, demi-largeur ; eau1 = angles y, demi-largeur, bas y
    if(P.y>eau0.y&&P.y<eau1.z){
      float ax=abs(P.x-eau0.x);
      float ml=smoothstep(0.,8.,mix(eau0.z,eau1.y,clamp((P.y-eau0.y)/(eau1.x-eau0.y),0.,1.))-ax)
        *smoothstep(0.,8.,P.y-eau0.y)*smoothstep(0.,8.,eau1.z-(eau1.z-eau1.x)*ax/eau1.y-P.y);
      if(ml>0.){
        // coordonnées à plat sur l'eau : les vagues se resserrent au loin
        float pr=(P.y-eau0.y)/(eau1.z-eau0.y);vec2 e=vec2((P.x-eau0.x)/eau1.y*(1.4-.4*pr),pr*pr*1.2+pr*1.4);
        float r=length(e-vec2(0.,.62)),a=r*38.-T*3.4;
        float o=sin(a)*exp(-r*2.2)+.5*sin(e.y*31.+e.x*7.+T*1.7)+.4*sin(e.y*19.-e.x*13.-T*1.2);
        Q+=ml*vec2(o*3.4,cos(a)*2.6)*(.35+.65*pr);
        vague=ml*o;
      }
    }
    vec3 c=texture2D(m,clamp(vec2(Q.x/1659.,1.-Q.y/2212.),0.,1.)).rgb;
    if(P.y<ciel&&c.b>c.r+.06&&c.r<.16){
      vec2 k=P/26.,ce=floor(k);float a=hz(ce);
      if(a>.86){vec2 q=fract(k)-.5-.6*(vec2(hz(ce+3.),hz(ce+7.))-.5);
        c+=vec3(.85,.92,1.)*(1.-smoothstep(0.,.12,length(q)))*(.55+.45*sin(T*(1.+a*2.)+a*90.))*(a-.8)*4.;}
      // étoile filante toutes les neuf secondes
      float n=floor(T/9.),x=fract(T/9.)*9.;
      if(x<1.1){vec2 de=vec2(380.+500.*hz(vec2(n,1.)),40.+120.*hz(vec2(n,5.))),di=normalize(vec2(1.,.42));
        vec2 q=P-de-di*x*520.;float l=dot(q,di),w=length(q-di*l);
        c+=vec3(1.,.97,.9)*(1.-smoothstep(0.,3.5,w))*smoothstep(-190.,0.,l)*step(l,0.)*sin(3.14*x/1.1);}
    }
    for(int i=0;i<10;i++){d=(P-L[i].xy)*L[i].z;g=max(0.,1.-dot(d,d));g*=g;s+=g*L[i].w;h+=g;}
    c*=1.+.17*s+.3*vague*smoothstep(.12,.6,c.r);
    return c+vec3(1.,.55,.2)*(h*.05+s*.02);
  }`;

/** Prépare l'envoi des positions ; le vacillement de chaque lanterne est calculé ici, une fois par image. */
export function animer(gl: WebGLRenderingContext, prog: WebGLProgram, v: Vie) {
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const [uT, uL, uF, uC, e0, e1] = ["T", "L", "F", "ciel", "eau0", "eau1"].map(u);
  const L = new Float32Array(40),
    F = new Float32Array(18);
  v.lampes.forEach(([x, y, r], i) => L.set([x, y, 1 / r, 0], i * 4));
  v.plantes?.forEach(([x, y, r], i) => F.set([x, y, 1 / r], i * 3));
  // cases vides : très loin, donc sans effet
  for (let i = v.lampes.length; i < 10; i++) L.set([-1e4, 0, 1, 0], i * 4);
  for (let i = v.plantes?.length ?? 0; i < 6; i++) F.set([-1e4, 0, 1], i * 3);
  const e = v.eau ?? [0, 1, 1, 2, 1, 0];
  return (t: number) => {
    for (let i = 0; i < v.lampes.length; i++)
      L[i * 4 + 3] =
        0.6 * Math.sin(t * (6.1 + ((i * 1.7) % 3)) + i * 2.1) +
        0.4 * Math.sin(t * (13.3 + ((i * 2.3) % 5)) + i * 4.7);
    gl.uniform1f(uT, t);
    gl.uniform4fv(uL, L);
    gl.uniform3fv(uF, F);
    gl.uniform1f(uC, v.ciel ?? 0);
    gl.uniform3f(e0, e[0], e[1], e[2]);
    gl.uniform3f(e1, e[3], e[4], e[5]);
  };
}

export const VIE_PORTE: Vie = {
  lampes: [
    [825, 103, 210],
    [113, 1015, 260],
    [1538, 1016, 260],
    [1257, 1667, 230],
    [415, 1677, 230],
    [135, 1680, 120],
    [1468, 1683, 120],
    [220, 1722, 100],
    [1415, 1725, 100],
    [830, 1128, 150],
  ],
  eau: [850, 1376, 106, 1432, 156, 1461],
  plantes: [[1620, 1400, 150]],
  pluie: { or: false, vol: [0.55, 1.1, -0.35, -0.98] },
};

export const VIE_SEUIL: Vie = {
  lampes: [
    [831, 1086, 130],
    [832, 700, 110],
    [620, 725, 110],
    [615, 1093, 110],
    [1034, 725, 110],
    [1042, 1090, 110],
    [545, 1450, 130],
    [1120, 1460, 130],
    [667, 1385, 70],
    [992, 1388, 70],
  ],
  eau: [827, 1396, 184, 1465, 254, 1488],
  plantes: [
    [560, 1190, 80],
    [1090, 1195, 90],
  ],
  pluie: { or: false, vol: [0.5, 0.9, -0.5, -3.2] },
};

export const VIE_PATIO: Vie = {
  lampes: [
    [1478, 1099, 230],
    [178, 1101, 230],
    [830, 1175, 190],
    [830, 770, 150],
    [380, 1832, 240],
    [1278, 1832, 240],
    [1476, 400, 170],
    [184, 404, 170],
    [636, 1560, 100],
    [1022, 1560, 100],
  ],
  eau: [830, 1590, 192, 1860, 344, 1943],
  plantes: [
    [213, 1390, 150],
    [531, 1300, 90],
    [1123, 1330, 95],
    [1242, 1420, 90],
    [1446, 1465, 130],
    [419, 1430, 80],
  ],
  ciel: 500,
  pluie: { or: false, vol: [0.32, 0.95, -0.35, -1.65] },
};

export const VIE_SALON: Vie = {
  lampes: [
    [830, 530, 260],
    [830, 764, 170],
    [374, 800, 190],
    [1284, 800, 190],
    [832, 1481, 120],
    [922, 1372, 90],
    [763, 1320, 80],
    [789, 1232, 60],
    [867, 1224, 60],
    [830, 40, 260],
  ],
  pluie: { or: true, vol: [0.45, 0.8, -0.3, -2.3] },
};

const PV = `attribute vec4 a;uniform mat4 mvp;uniform float T,H;uniform vec4 vol;uniform mediump float dor;varying vec3 v;
void main(){
  float s=mix(.028,-.012,dor)*(.6+.8*a.w),k=fract(a.y+T*abs(s));
  if(s>0.)k=1.-k;
  vec3 p=vec3((a.x*2.-1.)*vol.x+.035*sin(T*(.5+a.w)+a.x*40.),k*vol.y,mix(vol.z,vol.w,a.z)+.02*cos(T*.4+a.y*30.));
  gl_Position=mvp*vec4(p,1.);
  gl_PointSize=min(H*mix(.0145,.006,dor)*(.6+.7*a.w)/gl_Position.w,H*.03);
  v=vec3(mod(T*(.7+a.w)+a.x*50.,6.28318),min(1.,min(k,1.-k)*8.)*mix(1.,.55+.45*sin(T*2.+a.x*60.),dor),abs(cos(T*(.9+a.w*.8)+a.z*30.)));
}`;
const PF = `precision mediump float;varying vec3 v;uniform mediump float dor;
void main(){
  vec2 q=gl_PointCoord*2.-1.;
  if(dor>.5){float r=dot(q,q);gl_FragColor=vec4(vec3(1.,.72,.34),max(0.,1.-r)*max(0.,1.-r)*v.y*.75);return;}
  float c=cos(v.x),s=sin(v.x);q=mat2(c,s,-s,c)*q;q.y/=.25+.75*v.z;
  // pétale en amande, un peu plus clair au bout
  float w=.5*(1.-q.x*q.x)*(1.+.35*q.x),m=1.-smoothstep(-.06,.06,abs(q.y)-w);
  gl_FragColor=vec4(vec3(.93,.86,.78)*(.62+.3*v.z+.12*q.x),m*v.y*.92);
}`;

/** Pétales ou poussière d'or, dans le volume de la pièce (cachés par les murs). */
export async function semer(gl: WebGLRenderingContext, vie: Vie) {
  const N = vie.pluie.or ? 44 : 26;
  const prog = await programme(gl, PV, PF);
  if (!prog) return null;
  const d = new Float32Array(N * 4);
  for (let i = 0; i < d.length; i++) {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    d[i] = x - Math.floor(x);
  }
  const vb = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, "a");
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const [uM, uT, uH, uV, uD] = [u("mvp"), u("T"), u("H"), u("vol"), u("dor")];
  return {
    dessiner(mvp: Float32Array, t: number, h: number) {
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(uM, false, mvp);
      gl.uniform1f(uT, t);
      gl.uniform1f(uH, h);
      gl.uniform4fv(uV, vie.pluie.vol);
      gl.uniform1f(uD, vie.pluie.or ? 1 : 0);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
      gl.depthMask(false);
      gl.drawArrays(gl.POINTS, 0, N);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    },
    dispose() {
      gl.deleteBuffer(vb);
    },
  };
}

const prets = new WeakMap<WebGLRenderingContext, Map<string, Promise<WebGLProgram | null>>>();

/** Prépare un programme (une seule fois par contexte) sans bloquer la page quand le navigateur le permet. */
export function programme(gl: WebGLRenderingContext, vs: string, fs: string) {
  let m = prets.get(gl);
  if (!m) prets.set(gl, (m = new Map()));
  let p = m.get(vs + fs);
  if (!p) m.set(vs + fs, (p = compiler(gl, vs, fs)));
  return p;
}

async function compiler(gl: WebGLRenderingContext, vs: string, fs: string) {
  const ext = gl.getExtension("KHR_parallel_shader_compile");
  const prog = gl.createProgram()!;
  for (const [t, s] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ] as [number, string][]) {
    const sh = gl.createShader(t)!;
    gl.shaderSource(sh, s);
    gl.compileShader(sh);
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  while (ext && !gl.isContextLost() && !gl.getProgramParameter(prog, ext.COMPLETION_STATUS_KHR))
    await new Promise((f) => setTimeout(f, 25));
  return gl.getProgramParameter(prog, gl.LINK_STATUS) ? prog : null;
}
