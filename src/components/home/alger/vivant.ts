// Ce qui bouge dans la ville : voitures sur les vraies rues, mouettes, bateaux, et les lampadaires du plan au crépuscule.
import * as THREE from "three";
import { E, rnd } from "../casbah/outils";
import { voitures } from "../casbah/voitures";
import { feux } from "../casbah/gestes";
import type { Donnees } from "./donnees";
import { trierVoitures } from "./loin";
import type { Reglages } from "./matiere";

/** Mouettes en rond au-dessus du port et des toits : deux ailes articulées, animées par la carte graphique. */
function mouettes(u: Reglages) {
  const P = [
    [0, 0, 0.32, 0, 0, -0.3, 0.55, 0, 0.02],
    [0.55, 0, 0.02, 0, 0, -0.3, 0.6, 0, -0.16],
    [0.55, 0, 0.02, 0.6, 0, -0.16, 1.15, 0, -0.2],
  ].flatMap((t) => [...t, ...t.map((v, i) => (i % 3 ? v : -v))]);
  P.push(-0.07, 0.02, 0.3, 0.07, 0.02, 0.3, 0, 0.02, -0.5);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  const n = 28;
  const A = new Float32Array(n * 4);
  const C = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const port = i % 3 > 0;
    A.set([rnd(i) * 6.28, (port ? 3 : 2) + rnd(i + 40) * 9, rnd(i + 80), i % 2 ? 1 : -1], i * 4);
    C.set(
      port
        ? [34 + rnd(i + 7) * 22, 4 + rnd(i + 9) * 7, 8 + rnd(i + 11) * 22]
        : [4 + rnd(i + 7) * 20, 8 + rnd(i + 9) * 4, -8 + rnd(i + 11) * 20],
      i * 3,
    );
  }
  g.setAttribute("aA", new THREE.InstancedBufferAttribute(A, 4));
  g.setAttribute("aC", new THREE.InstancedBufferAttribute(C, 3));
  g.instanceCount = n;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: u,
      side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aA;attribute vec3 aC;uniform float uT,uVie;varying float c;
void main(){
  float v=.42/sqrt(aA.y),a=aA.x+uT*v*aA.w,b=sin(uT*(5.+aA.z*3.)+aA.x*9.)*smoothstep(-.3,.5,sin(uT*.5+aA.z*40.));
  vec3 p=position;float w=abs(p.x);p.y+=w*(.12+b*.55)-max(0.,w-.55)*b*.5;p*=.105*uVie;
  vec2 d=vec2(-sin(a),cos(a))*aA.w,r=vec2(cos(a),sin(a));
  vec3 q=aC+vec3(r.x*aA.y,sin(uT*.23+aA.z*20.)*.8,r.y*aA.y)+vec3(d.x,0.,d.y)*p.z+vec3(-d.y,0.,d.x)*p.x+vec3(0.,p.y,0.);
  c=.72+.28*step(w,.6);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
}`,
      fragmentShader:
        "varying float c;uniform float uSoir;void main(){gl_FragColor=vec4(mix(vec3(.96,.95,.92)*c,vec3(.62,.50,.50)*c,uSoir),1.);}",
    }),
  );
  m.frustumCulled = false;
  return m;
}

/** Bateaux de pêche qui traversent la baie, chacun avec son sillage. */
function bateaux(u: Reglages) {
  const P: number[] = [];
  const C: number[] = [];
  const ajoute = (g0: THREE.BufferGeometry, couleur: string) => {
    const g = g0.index ? g0.toNonIndexed() : g0;
    g.computeVertexNormals();
    const c = new THREE.Color(couleur).convertLinearToSRGB();
    const [p, n] = [g.attributes.position, g.attributes.normal];
    for (let i = 0; i < p.count; i++) {
      P.push(p.getX(i), p.getY(i), p.getZ(i));
      const l = 0.55 + 0.45 * Math.max(0, n.getX(i) * 0.6 + n.getY(i) * 0.5 - n.getZ(i) * 0.3);
      C.push(c.r * l, c.g * l, c.b * l);
    }
  };
  const coque = new THREE.CylinderGeometry(1.7, 1, 1.5, 14, 1).scale(1, 1, 3).translate(0, 0.45, 0);
  const q = coque.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const z = q.getZ(i);
    if (z > 0) q.setX(i, q.getX(i) * (1 - z / 9)); // l'avant se resserre
    q.setY(i, q.getY(i) + (z > 2 ? (z - 2) * 0.16 : 0));
  }
  ajoute(coque, "#f1eee6");
  ajoute(new THREE.BoxGeometry(1.9, 1.7, 2.2).translate(0, 2, -1.2), "#2f6f95");
  ajoute(new THREE.BoxGeometry(2.2, 0.16, 2.6).translate(0, 2.95, -1.2), "#f4f1ea");
  ajoute(new THREE.CylinderGeometry(0.05, 0.07, 4.6, 5).translate(0, 3.8, 0.6), "#6d5a44");
  const n = 9;
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("aT", new THREE.Float32BufferAttribute(C, 3));
  const A = new Float32Array(n * 4);
  for (let i = 0; i < n; i++)
    A.set(
      [48 + rnd(i) * 60, 14 + (i / n) * 62 + rnd(i + 5) * 5, rnd(i + 9) * 6.28, i % 2 ? 1 : -1],
      i * 4,
    );
  const pose = `attribute vec4 aA;uniform float uT,uVie;
vec3 place(vec3 p){float a=aA.z+uT*.035*aA.w;vec2 c=aA.xy+vec2(cos(a)*7.,sin(a)*4.),d=normalize(vec2(-sin(a)*7.,cos(a)*4.)*aA.w);
return vec3(c.x,0.,c.y)+vec3(d.x,0.,d.y)*p.z+vec3(-d.y,0.,d.x)*p.x+vec3(0.,p.y,0.);}`;
  const inst = new THREE.InstancedBufferAttribute(A, 4);
  g.setAttribute("aA", inst);
  g.instanceCount = n;
  const bateau = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: u,
      side: THREE.DoubleSide,
      vertexShader: `${pose}attribute vec3 aT;varying vec3 c;void main(){vec3 p=position*.1*uVie;p.y+=.02*sin(uT*1.1+aA.z*5.)+p.x*.05*sin(uT*.9+aA.z);c=aT;gl_Position=projectionMatrix*viewMatrix*vec4(place(p),1.);}`,
      fragmentShader:
        "varying vec3 c;uniform float uSoir;void main(){gl_FragColor=vec4(c*mix(vec3(1.05,.98,.88),vec3(.15,.18,.29),uSoir),1.);}",
    }),
  );
  const s = new THREE.InstancedBufferGeometry();
  const T = [-1, 0, 0, 1, 0, 0, 1, 0, -1, -1, 0, 0, 1, 0, -1, -1, 0, -1];
  s.setAttribute("position", new THREE.Float32BufferAttribute(T, 3));
  s.setAttribute("aA", inst);
  s.instanceCount = n;
  const sillage = new THREE.Mesh(
    s,
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `${pose}varying vec2 q;void main(){q=position.xz;vec3 p=vec3(position.x*(.18-position.z*.9),.03,position.z*4.2+.3)*uVie;gl_Position=projectionMatrix*viewMatrix*vec4(place(p),1.);}`,
      fragmentShader: `varying vec2 q;uniform float uSoir,uT;void main(){float z=-q.y,b=abs(q.x);float e=(smoothstep(.55,.95,b)*(1.-smoothstep(.95,1.,b))+.35*(1.-b))*pow(max(0.,1.-z),1.6);
gl_FragColor=vec4(mix(vec3(.93,.96,.97),vec3(.30,.36,.50),uSoir),e*.55*(.8+.2*sin(z*60.-uT*5.)));}`,
    }),
  );
  sillage.renderOrder = 6;
  bateau.frustumCulled = sillage.frustumCulled = false;
  return [bateau, sillage];
}

/** Lampadaires et lanternes à leur vraie place : ils s'allument l'un après l'autre. */
function lampes(D: Donnees, u: Reglages) {
  const L = D.lampes;
  const n = L.length / 4;
  const P = new Float32Array(n * 3);
  const A = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const mur = L[3 * n + i] === 65535;
    const a = L[3 * n + i] / 1000;
    const x = L[i] / 20 - 600 + (mur ? 0 : Math.cos(a) * 1.4);
    const y = L[n + i] / 20 - 600 + (mur ? 0 : Math.sin(a) * 1.4);
    P.set([x * E, (L[2 * n + i] / 10 + (mur ? 3.1 : 6.8)) * E, -y * E], i * 3);
    // comme quartier() dans photos.ts : le port d'abord, la colline en dernier
    const loin = Math.min(1, Math.max(0, (46 - x * E) / 92));
    A.set([(loin * 0.78 + rnd(i) * 0.2) * 0.62, mur ? 0.55 : 1], i * 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  g.setAttribute("l", new THREE.BufferAttribute(A, 2));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader:
        "attribute vec2 l;uniform float uSoir,uEch;varying float o;void main(){vec4 p=modelViewMatrix*vec4(position,1.);p.xyz*=.997;o=smoothstep(l.x,l.x+.25,uSoir)*l.y;gl_PointSize=clamp(uEch*.85/-p.z,2.2,90.);gl_Position=o<.01?vec4(2.,2.,2.,1.):projectionMatrix*p;}",
      fragmentShader:
        "varying float o;void main(){float d=length(gl_PointCoord-.5)*2.,c=smoothstep(.22,.04,d)*.9+pow(max(0.,1.-d),3.)*.34;gl_FragColor=vec4(vec3(1.,.66,.33)*c*o,1.);}",
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 10;
  return m;
}

/** Altitude des chaussées, sans marche ni bosse : au bord d'un quai, une voiture se dressait à la verticale. */
function chaussees(D: Donnees) {
  const H = new Map<string, number>();
  for (const [, q] of D.meta.routes) {
    const h = Array.from({ length: q.length / 2 }, (_, i) =>
      D.haut(q[i * 2] / 10, q[i * 2 + 1] / 10),
    );
    // pente limitée à 14 % : les points font 4 m
    for (let i = 1; i < h.length; i++) h[i] = Math.max(h[i], h[i - 1] - 0.56);
    for (let i = h.length - 2; i >= 0; i--) h[i] = Math.max(h[i], h[i + 1] - 0.56);
    h.forEach((v, i) => H.set(`${q[i * 2] / 10},${q[i * 2 + 1] / 10}`, v));
  }
  return (x: number, z: number) => H.get(`${x},${z}`) ?? D.haut(x, z);
}

export function vivant(D: Donnees, u: Reglages, telephone: boolean) {
  const autos = voitures({ r: [], t: D.meta.routes }, chaussees(D), u, telephone);
  const trie = trierVoitures(autos);
  const f = feux();
  const lum = lampes(D, u);
  const G = new THREE.Group();
  G.add(autos.G, mouettes(u), ...bateaux(u), lum, f.m);
  const rayon = new THREE.Raycaster();
  const p = new THREE.Vector3();
  return {
    G,
    anime(T: number, soir: number, ech: number, loin: number, cam: THREE.Camera) {
      lum.visible = soir > 0.01;
      // vues de très loin, les voitures sont un peu grossies pour rester visibles
      autos.roule(T, u.uVie.value * (1 + 0.5 * Math.min(1, Math.max(0, (loin - 30) / 50))), soir);
      trie(cam, ech);
      f.anime(T, ech);
    },
    /** Le visiteur touche la ville : les voitures proches klaxonnent, un feu d'artifice monte. */
    touche(x: number, y: number, cam: THREE.Camera, T: number) {
      rayon.setFromCamera(new THREE.Vector2(x, y), cam);
      const { origin: o, direction: d } = rayon.ray;
      for (let s = 1; s < 180; s += Math.max(0.15, s * 0.01)) {
        p.copy(o).addScaledVector(d, s);
        const dedans = Math.max(Math.abs(p.x), Math.abs(p.z)) < D.meta.r * E;
        if (p.y > (dedans ? D.haut(p.x / E, p.z / E) * E + 0.6 : 0)) continue;
        f.lance(autos.klaxonne(p, 5, T) ?? p, T);
        return;
      }
    },
  };
}
