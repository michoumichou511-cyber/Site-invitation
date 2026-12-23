import * as THREE from "three";
import { sol, type Plan } from "./outils";

/** Petit ciel peint qui se reflète dans le cuivre. */
export function ciel(p: THREE.PMREMGenerator) {
  const c = new OffscreenCanvas(1024, 512); // même taille de reflet que le studio : programmes partagés
  const x = c.getContext("2d")!;
  x.scale(4, 4);
  const a = x.createLinearGradient(0, 0, 0, 128);
  a.addColorStop(0, "#24304f");
  a.addColorStop(0.45, "#5c4650");
  a.addColorStop(0.52, "#d99a5c");
  a.addColorStop(0.6, "#33231f");
  a.addColorStop(1, "#0a0808");
  x.fillStyle = a;
  x.fillRect(0, 0, 256, 128);
  x.fillStyle = "#fff3d8";
  x.fillRect(40, 30, 26, 14);
  x.fillRect(170, 20, 40, 10);
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  const env = p.fromEquirectangular(t).texture;
  t.dispose();
  return env;
}

export function lueur() {
  const c = new OffscreenCanvas(128, 128);
  const x = c.getContext("2d")!;
  const a = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  a.addColorStop(0, "rgba(255,255,255,1)");
  a.addColorStop(0.25, "rgba(255,255,255,.35)");
  a.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = a;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function etoiles() {
  const P: number[] = [];
  for (let i = 0; i < 900; i++) {
    const a = Math.random() * 6.283;
    const y = Math.random() * 0.9 + 0.04;
    const q = Math.sqrt(1 - y * y);
    P.push(Math.cos(a) * q * 180, y * 180, Math.sin(a) * q * 180);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  const m = new THREE.PointsMaterial({
    color: 0xdfe6ff,
    size: 1.6,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0,
    fog: false,
  });
  return new THREE.Points(g, m);
}

/** Lanternes des vraies ruelles : elles s'allument quand l'enveloppe approche. */
export function lanternes(
  L: number[],
  D: Plan,
  u: THREE.ShaderMaterialParameters["uniforms"],
  quand: (x: number, z: number) => number,
) {
  const alt = sol(D);
  const P: number[] = [];
  const A: number[] = [];
  for (let i = 0; i < L.length; i += 2) {
    const y = alt(L[i] / 10, L[i + 1] / 10);
    if (y < 1.5) continue;
    P.push(L[i] / 100, y / 10 + 0.32, L[i + 1] / 100);
    A.push(quand(L[i] / 100, L[i + 1] / 100), Math.random());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("l", new THREE.Float32BufferAttribute(A, 2));
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader:
      "attribute vec2 l;uniform float uLum,uT,uEch;varying float o;void main(){vec4 p=modelViewMatrix*vec4(position,1.);o=smoothstep(l.x,l.x+.04,uLum)*(.82+.18*sin(uT*(4.+l.y*5.)+l.y*40.));gl_PointSize=uEch*1.5/-p.z*(.8+l.y*.5);gl_Position=projectionMatrix*p;}",
    fragmentShader:
      "varying float o;void main(){float d=length(gl_PointCoord-.5)*2.;float c=smoothstep(.16,.05,d)+pow(max(0.,1.-d),2.6)*.5;gl_FragColor=vec4(vec3(1.,.55,.2)*c*o,1.);}",
  });
  const q = new THREE.Points(g, m);
  q.frustumCulled = false;
  return q;
}
