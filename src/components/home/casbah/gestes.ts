// Ce que le visiteur déclenche en touchant la ville : une onde de lumière, un feu d'artifice, un coup de klaxon.
import * as THREE from "three";

const GRAINS = 130;
const FETES = 4;

export function feux() {
  const P = new Float32Array(GRAINS * FETES * 3);
  const V = new Float32Array(GRAINS * FETES * 4);
  const g = new THREE.BufferGeometry();
  for (let i = 0; i < GRAINS * FETES; i++) {
    const y = 1 - (2 * ((i % GRAINS) + 0.5)) / GRAINS;
    const a = i * 2.39996;
    const r = Math.sqrt(1 - y * y);
    const f = 0.75 + Math.random() * 0.35;
    P.set([Math.cos(a) * r * f, y * f, Math.sin(a) * r * f], i * 3);
    V.set([0, -50, 0, -99], i * 4);
  }
  g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  const attr = new THREE.BufferAttribute(V, 4).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute("aV", attr);
  const u = { uT: { value: 0 }, uEch: { value: 1 } };
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 aV;uniform float uT,uEch;varying vec3 c;
void main(){
  float t=uT-aV.w,m=.55;vec3 p=aV.xyz;float vie=0.;
  if(t>0.&&t<m){p.y+=(1.-pow(1.-t/m,2.))*3.4;p+=position*.03;vie=.55;}
  else if(t>=m&&t<2.9){float k=t-m;p.y+=3.4-k*k*.32;p+=position*2.3*(1.-exp(-k*2.6));vie=pow(1.-k/2.35,1.4)*(.75+.25*sin(uT*31.+position.x*90.));}
  float h=fract(aV.w*.37);vec3 or_=vec3(1.,.72,.30),rose=vec3(1.,.36,.48),blanc=vec3(1.,.92,.8);
  c=mix(h<.5?or_:rose,blanc,step(.72,fract(position.x*37.)))*vie;
  vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=vie>0.?max(2.5,uEch*.13/-q.z):0.;gl_Position=vie>0.?projectionMatrix*q:vec4(2.,2.,2.,1.);
}`,
      fragmentShader:
        "varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*(smoothstep(.5,.1,d)*1.6+pow(max(0.,1.-d),2.)*.7),1.);}",
    }),
  );
  m.frustumCulled = false;
  let k = 0;
  let fin = -1;
  return {
    m,
    lance(p: THREE.Vector3, T: number) {
      for (let i = 0; i < GRAINS; i++) attr.setXYZW(k * GRAINS + i, p.x, p.y, p.z, T);
      attr.needsUpdate = true;
      k = (k + 1) % FETES;
      fin = T + 3;
    },
    anime(T: number, ech: number) {
      u.uT.value = T;
      u.uEch.value = ech;
      m.visible = T < fin;
    },
  };
}
