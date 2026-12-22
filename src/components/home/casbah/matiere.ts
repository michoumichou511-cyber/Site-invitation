// Façades : matières photographiées (Poly Haven, CC0), fenêtres en profondeur, lumière précalculée.
import * as THREE from "three";
import { FACADE } from "./facade.glsl";
import type { Uniformes } from "./outils";
export const BRUIT = `float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y);}`;
export const POUSSE = `float q=clamp((uPousse*1.12+.14-aI.x)*5.,0.,1.);q=1.-pow(1.-q,3.);q*=1.+.06*sin(q*3.1416);`;
export const MAT = `uniform mediump sampler2DArray tMat;uniform sampler2D tL1,tL2;vec3 T(float l,vec2 p,float t){return texture(tMat,vec3(p/t,l)).rgb;}
const vec3 LU=vec3(.3,.59,.11);`;
export const RELIEF = `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),R1=cross(sy,normal),R2=cross(normal,sx);float det=dot(sx,R1);vec2 dh=vec2(dFdx(bh),dFdy(bh));vec3 gr=sign(det)*(dh.x*R1+dh.y*R2);normal=normalize(abs(det)*normal-gr*clamp(1.6-length(vViewPosition)*.045,0.,1.));}`;

/** Six matières (Poly Haven, CC0) empilées dans une texture en couches, et la lumière des ruelles calculée d'avance. */
export function textures(couches: ImageBitmap[], l1: ImageBitmap, l2: ImageBitmap) {
  const t = 512,
    x = new OffscreenCanvas(t, t).getContext("2d", { willReadFrequently: true })!,
    d = new Uint8Array(t * t * 4 * couches.length);
  couches.forEach((c, k) => {
    x.drawImage(c, 0, 0, t, t);
    d.set(x.getImageData(0, 0, t, t).data, k * t * t * 4);
  });
  const m = new THREE.DataArrayTexture(d, t, t, couches.length);
  m.format = THREE.RGBAFormat;
  m.colorSpace = THREE.SRGBColorSpace;
  m.wrapS = m.wrapT = THREE.RepeatWrapping;
  m.minFilter = THREE.LinearMipmapLinearFilter;
  m.magFilter = THREE.LinearFilter;
  m.generateMipmaps = true;
  m.anisotropy = 4;
  m.needsUpdate = true;
  const [a, b] = [l1, l2].map((i) => {
    const q = new THREE.Texture(i);
    q.flipY = false;
    q.generateMipmaps = true;
    q.minFilter = THREE.LinearMipmapLinearFilter;
    q.needsUpdate = true;
    return q;
  });
  return { tMat: { value: m }, tL1: { value: a }, tL2: { value: b } };
}

const CACHE = "#include <project_vertex>\nif(q<.004)gl_Position=vec4(2.,2.,2.,1.);";
export function matiereVille(u: Uniformes) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
    p = POUSSE + "transformed.y=mix(aI.y-1.6,transformed.y,q);";
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec4 aU,aI;uniform float uPousse;varying vec4 vU;varying vec4 vI;varying float vQ;varying vec3 vW,vN;",
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\n${p}vU=aU;vI=aI;vQ=q;vW=transformed;vN=normal;`,
      )
      .replace("#include <project_vertex>", CACHE);
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec4 vU,vI;varying float vQ;varying vec3 vW,vN;uniform float uLum,uT,uPalais;${BRUIT}${MAT}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>\nfloat bh,brillant,ao;\n${FACADE}`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.16,brillant);",
      )
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${RELIEF}`)
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=lit;",
      )
      .replace(
        "#include <aomap_fragment>",
        "reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao;reflectedLight.directDiffuse*=mix(.55,1.,ao);",
      );
  };
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  d.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 aI;uniform float uPousse;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${p}`);
  };
  // passe de profondeur : la façade détaillée n'est calculée que là où elle se voit
  const z = new THREE.MeshBasicMaterial({
    colorWrite: false,
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 2,
  });
  z.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 aI;uniform float uPousse;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${p}`)
      .replace("#include <project_vertex>", CACHE);
  };
  return { m, d, z };
}
