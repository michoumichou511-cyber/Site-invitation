// Reflets du laiton : petit décor lumineux fabriqué ici, calculé dans un Worker (2 s de compilation qui figeraient la page).
// Un Worker ne lit pas l'importmap : adresse complète.
import * as THREE from "/three/build/three.module.js";

export function calculer(rendu) {
  const studio = new THREE.Scene(), pm = new THREE.PMREMGenerator(rendu);
  studio.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: "varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "varying vec3 d; void main(){ vec3 n=normalize(d); vec3 c=mix(vec3(.30,.19,.11),vec3(.62,.70,.78),smoothstep(-.15,.55,n.y)); c+=vec3(3.,2.2,1.3)*smoothstep(.93,.985,dot(n,normalize(vec3(-.45,.5,.5)))); c+=vec3(1.1,.75,.4)*smoothstep(.02,.0,abs(fract(atan(n.x,n.z)*1.6)-.5)-.12)*step(abs(n.y),.35)*.6; gl_FragColor=vec4(c,1.); }" })));
  return pm.fromScene(studio, 0.03);
}

if (typeof document === "undefined") {
  const rendu = new THREE.WebGLRenderer({ canvas: new OffscreenCanvas(4, 4) }), r = calculer(rendu), { width: l, height: h } = r, pixels = new Uint16Array(l * h * 4);
  rendu.readRenderTargetPixels(r, 0, 0, l, h, pixels);
  postMessage({ l, h, pixels }, [pixels.buffer]);
  rendu.dispose(); rendu.forceContextLoss(); close();
}
