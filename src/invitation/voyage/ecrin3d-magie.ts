import * as THREE from "three";
import { alea, type Atelier } from "./ecrin3d-outils";

/** Lueur dorée qui sort de la boîte, éclats sur le diamant, poussière d'or qui monte. */
export function construireMagie(
  { garde, pose }: Atelier,
  boite: THREE.Group,
  eclats: { p: THREE.Vector3; sur: THREE.Object3D }[],
) {
  const lueur = new THREE.PointLight(0xffb45a, 0, 1.3, 1.6);
  lueur.position.set(0, 0.02, 0.42);
  boite.add(lueur);

  const lumineux = {
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  } as const;
  // Étoile à quatre branches, toujours face à la caméra.
  const etoile = garde(
    new THREE.ShaderMaterial({
      ...lumineux,
      depthTest: false,
      uniforms: { f: { value: 0 }, a: { value: 0 } },
      vertexShader: `varying vec2 v;uniform float a;void main(){v=position.xy*2.;float c=cos(a),s=sin(a);
        vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=mat2(c,s,-s,c)*position.xy*.42;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `varying vec2 v;uniform float f;void main(){vec2 p=abs(v);float r=length(v);
        float b=max(0.,1.-r);float i=.0035/(p.x*p.y*9.+.0035)*b*b*b+exp(-r*r*90.)*1.2;
        gl_FragColor=vec4(vec3(1.,.93,.8)*i*f,1.);}`,
    }),
  );
  for (const { p, sur } of eclats) {
    const m = pose(sur, new THREE.PlaneGeometry(1, 1), etoile, p.toArray(), [0, 0, 0], false);
    m.frustumCulled = false;
    m.renderOrder = 5;
  }

  const N = 46,
    hz = alea(23),
    pos = new Float32Array(N * 3),
    g = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (hz() - 0.5) * 0.62;
    pos[i * 3 + 1] = (hz() - 0.5) * 0.5;
    pos[i * 3 + 2] = hz();
    g[i] = hz();
  }
  const geo = garde(new THREE.BufferGeometry());
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("g", new THREE.BufferAttribute(g, 1));
  const or = garde(
    new THREE.ShaderMaterial({
      ...lumineux,
      uniforms: { t: { value: 0 }, f: { value: 0 }, h: { value: 1000 } },
      vertexShader: `attribute float g;uniform float t,f,h;varying float a;void main(){
        float k=fract(position.z+t*(.035+.03*g));
        vec3 p=vec3(position.x*(1.+k*.7)+.03*sin(t*.7+g*40.),position.y*(1.+k*.5)+.03*cos(t*.6+g*60.),.2+k*.95);
        a=f*smoothstep(0.,.15,k)*(1.-smoothstep(.55,1.,k))*(.45+.55*sin(t*2.+g*90.));
        vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=h*(.008+.012*g)/-m.z*2.;}`,
      fragmentShader: `varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(vec3(1.,.74,.36)*max(0.,a)*(exp(-r*r*5.)-.0067),1.);}`,
    }),
  );
  const poussiere = new THREE.Points(geo, or);
  poussiere.frustumCulled = false;
  boite.add(poussiere);

  const taille = new THREE.Vector4();
  poussiere.onBeforeRender = (rd) => {
    or.uniforms.h.value = rd.getCurrentViewport(taille).w;
  };
  return {
    animer(o: number, t: number, cam: THREE.Camera) {
      const ouvert = Math.max(0, (o - 0.12) / 0.88);
      // plus vive au moment où le couvercle se lève, puis elle se calme
      lueur.intensity = 0.5 * ouvert + 0.9 * Math.sin(Math.PI * Math.min(1, ouvert * 1.15)) ** 2;
      or.uniforms.t.value = t;
      or.uniforms.f.value = ouvert * 0.9;
      // l'éclat dépend de l'angle de vue, comme une vraie facette
      const angle = Math.atan2(cam.position.x, cam.position.z);
      const eclair = Math.max(0, Math.sin(angle * 26 + t * 1.1)) ** 6;
      etoile.uniforms.f.value = Math.max(0, (o - 0.45) / 0.55) * (0.45 + 1.7 * eclair);
      etoile.uniforms.a.value = 0.25 + angle * 0.8;
    },
  };
}
