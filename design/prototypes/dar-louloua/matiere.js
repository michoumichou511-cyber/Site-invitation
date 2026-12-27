// Chaque matière existe deux fois : encre sur papier, puis réelle. Un rayon par pièce fait passer de l'une à l'autre.
import * as THREE from "three";
import { PIECES, REP } from "./donnees.js";
import { bruit } from "./textures.js";

export const U = {
  uFoyer: { value: ["skifa", "patio", "maries", "henne", "the"].map((k) => new THREE.Vector4(...PIECES[k].foyer, 0)) },
  uSoir: { value: 0 }, uPlan: { value: null }, uTrace: { value: 1.12 }, uTaille: { value: 27 }, uTemps: { value: 0 }, uBruit: { value: bruit() }, uFeuille: { value: 1 }, uPapier: { value: new THREE.Color("#f7f3ea").convertLinearToSRGB() }, uEncre: { value: new THREE.Color("#2b140a").convertLinearToSRGB() },
};
// Couleurs déjà affichables (sRGB) : elles sont mélangées après le tonemapping
U.uPapier.value.setRGB(247 / 255, 243 / 255, 234 / 255);
U.uEncre.value.setRGB(43 / 255, 20 / 255, 10 / 255);

export const coupe = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.02);

const BASE = `
varying vec3 vMonde; varying vec3 vNorm;
uniform vec4 uFoyer[5]; uniform float uSoir, uTemps; uniform vec3 uPapier, uEncre;
uniform sampler2D uPlan, uBruit; uniform float uTrace, uTaille, uFeuille;
float encrePlan(vec2 p){ vec2 u=p/uTaille+.5; if(min(u.x,u.y)<0.||max(u.x,u.y)>1.) return 0.; vec4 t=texture2D(uPlan,vec2(u.x,1.-u.y)); return t.a*smoothstep(-.012,.012,uTrace-(t.r+.012)/max(t.a,.004)+.012)*mix(1.,uFeuille,step(4.3,max(abs(p.x),abs(p.y)))); }
float br(vec2 p){ return texture2D(uBruit,p*.00390625).r; }
float revele(vec3 p){ float m=0., n=(br(p.xz*1.7+p.y)+br(p.xy*3.1+p.z)*.5-.75)*1.1;
  for(int i=0;i<5;i++){ float r=uFoyer[i].w; if(r>.01) m=max(m,1.-smoothstep(r-.55,r+.55,distance(p,uFoyer[i].xyz)+n+(i==1?3.6*step(6.95,max(abs(p.x),abs(p.z))):0.))); } return m; }
float dedans(vec3 p){ float d=max(abs(p.x),abs(p.z)); return smoothstep(4.35,6.1,d)*(1.-step(${REP.bord.toFixed(3)}-.02,d))*(1.-step(3.62,p.y)); }
`;
const SOMMET = `
vec4 pm = vec4(transformed,1.); vec3 nm = objectNormal;
#ifdef USE_INSTANCING
pm = instanceMatrix*pm; nm = mat3(instanceMatrix)*nm;
#endif
vMonde=(modelMatrix*pm).xyz; vNorm=normalize(mat3(modelMatrix)*nm);`;

export function encrer(mat, { hachures = 1, plein = false, massif = false, libre = false, verre = false } = {}) {
  mat.clippingPlanes = libre ? [] : [coupe];
  mat.clipShadows = true;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = "varying vec3 vMonde; varying vec3 vNorm;\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>" + SOMMET);
    s.fragmentShader = BASE + s.fragmentShader
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\nfloat rv=revele(vMonde); if(rv<.004){ gl_FragColor=vec4(papier(),${verre ? ".35" : "1."}); return; }`)
      // sous les galeries, le ciel éclaire moins : dégradé doux au lieu d'un éclairage plat ; coins et bas de mur plus sombres
      // grandes taches à l'échelle du lieu : casse la répétition des motifs ; pluie et poussière en bas des façades
      .replace("#include <map_fragment>", `#include <map_fragment>
        vec2 pq=abs(vNorm.y)>.6?vMonde.xz:vec2(vMonde.x+vMonde.z,vMonde.y);
        float vieux=br(pq*.55)*.5+br(pq*1.7)*.3+br(pq*5.3)*.2; diffuseColor.rgb*=.78+.44*vieux; { float fin=fwidth(pq.x)+fwidth(pq.y); diffuseColor.rgb*=1.+(br(pq*62.)-.5)*.2*smoothstep(.02,.004,fin); }
        ${plein ? "float bas=exp(-max(vMonde.y,0.)*2.1)*step(abs(vNorm.y),.5); diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.52,.42),bas*(.35+.65*br(pq*2.3))); diffuseColor.rgb*=1.-.16*smoothstep(.55,.9,br(vec2(pq.x*3.4,pq.y*.35)))*step(abs(vNorm.y),.5);" : ""}`)
      .replace("#include <aomap_fragment>", `#include <aomap_fragment>
        float dd=dedans(vMonde); float ao=mix(1.,.5,dd)*(1.-.34*exp(-max(vMonde.y,0.)*3.2)*(1.-abs(vNorm.y)))*(1.-.3*dd*smoothstep(2.6,3.6,vMonde.y));
        reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao*mix(1.,.6,dd);`)
      .replace("#include <dithering_fragment>", `
        float loin=smoothstep(22.,120.,length(vViewPosition)); gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(vec3(.86,.80,.72),vec3(.72,.47,.42),uSoir),loin*.62);
        if(rv<.995){ vec3 pap=papier();
          float bord=smoothstep(0.,.5,rv)*(1.-smoothstep(.5,1.,rv));
          gl_FragColor.rgb=mix(pap,gl_FragColor.rgb,smoothstep(.25,.75,rv)); gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.72,.55,.3),bord*.45); }
        ${plein ? "if(!gl_FrontFacing) gl_FragColor.rgb=mix(uEncre,uEncre*1.4,.2);" : ""}
        #include <dithering_fragment>`);
    s.fragmentShader = s.fragmentShader.replace("void main() {", `vec3 papier(){
        vec3 nn=normalize(vNorm); float jour=dot(nn,normalize(vec3(-.45,.75,.5)));
        vec2 q=abs(nn.y)>.6?vMonde.xz:vec2(vMonde.x+vMonde.z,vMonde.y);
        float gr=br(q*38.)*.5+br(q*9.)*.5;
        float t=(q.x+q.y)*13.+br(q*2.)*1.3; float ep=fwidth(t); float trait=1.-smoothstep(.09,.09+ep*1.2,abs(fract(t)-.5));
        trait*=smoothstep(.9,.25,ep)*step(jour,.12)*${hachures.toFixed(1)}*.34;
        vec3 pap=uPapier*(.955+.05*gr)*(.93+.07*smoothstep(-.4,.6,jour)); pap=mix(pap,uEncre,trait); if(nn.y>.5&&vMonde.y<.07) pap=mix(pap,uEncre,encrePlan(vMonde.xz)*.92);
        ${plein ? "if(!gl_FrontFacing){ pap=uEncre; }" : ""}
        ${massif ? "if(!gl_FrontFacing){ float w=(vMonde.x+vMonde.z)*1.6, y=fwidth(w); pap=mix(uPapier*.985,uEncre,(1.-smoothstep(.05,.05+y*1.3,abs(fract(w)-.5)))*.2); }" : ""}
        return pap; }
void main() {`);
  };
  mat.customProgramCacheKey = () => `encre${hachures}${plein}${massif}${verre}`;
  return mat;
}

// Traits à l'encre sur les arêtes : ils pâlissent quand la matière arrive
export const TRAITS = new THREE.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false, clipping: true, clippingPlanes: [coupe],
  vertexShader: `varying vec3 vMonde;
#include <clipping_planes_pars_vertex>
void main(){ vec4 p=modelMatrix*vec4(position,1.); vMonde=p.xyz; vec4 mvPosition=viewMatrix*p; mvPosition.xyz*=.9992; gl_Position=projectionMatrix*mvPosition;
#include <clipping_planes_vertex>
}`,
  fragmentShader: `${BASE.replace("varying vec3 vNorm;", "")}
#include <clipping_planes_pars_fragment>
void main(){
#include <clipping_planes_fragment>
float a=.62+.38*br(vMonde.xz*5.+vMonde.y*4.); a*=mix(1.,uFeuille,step(4.3,max(abs(vMonde.x),abs(vMonde.z)))); gl_FragColor=vec4(uEncre,a*(1.-smoothstep(.2,.7,revele(vMonde)))); }`,
});

export function creerMatieres(T) {
  const std = (t, o, e) => encrer(new THREE.MeshStandardMaterial({ ...(T[t] ?? {}), ...o }), e);
  const D = THREE.DoubleSide;
  const tissu = (c) => std("brocart", { color: c, roughness: 0.85, bumpScale: 1.1 });
  return {
    chaux: std("chaux", { roughness: 0.94, bumpScale: 2.6, side: D }, { plein: true }),
    facade: std("crepi", { roughness: 0.95, bumpScale: 3, side: D }, { plein: true }),
    zellige: std("zellige", { roughness: 0.3, bumpScale: 1.6 }, { hachures: 0 }),
    faience: std("faience", { roughness: 0.24, bumpScale: 1.4 }, { hachures: 0 }),
    tomettes: std("tomettes", { roughness: 0.62, bumpScale: 2 }, { hachures: 0 }),
    bois: std("bois", { roughness: 0.58, bumpScale: 2 }),
    boisClair: std("bois", { color: "#ffd9ae", roughness: 0.62, bumpScale: 2 }),
    boisVert: std("bois", { color: "#4f9c88", roughness: 0.55, bumpScale: 2 }),
    laiton: std("laiton", { metalness: 1, roughness: 0.3, bumpScale: 0.45, side: D }),
    marbre: std("marbre", { roughness: 0.3, bumpScale: 0.6 }),
    stuc: std("stuc", { roughness: 0.9, bumpScale: 9 }),
    stucDouble: std("stuc", { roughness: 0.9, bumpScale: 6, side: D }),
    tuile: std("chaux", { color: "#2f7a63", roughness: 0.25, bumpScale: 3 }),
    poterie: std("tomettes", { color: "#e8b48c", roughness: 0.8, bumpScale: 0.6, map: T.chaux.map }),
    pierre: std("chaux", { color: "#c9b796", roughness: 0.9, bumpScale: 10 }),
    vert: tissu("#3f8f74"), bordeaux: tissu("#b32a3c"), bleu: tissu("#2f74a8"), ivoire: tissu("#f1e2c4"), or: tissu("#d9a24a"),
    voilage: std("brocart", { color: "#f6e6c6", roughness: 0.9, bumpScale: 0.6, side: D, emissive: "#8a5a2c", emissiveIntensity: 0.55 }),
    tapis: [0, 1, 2].map((i) => std("tapis" + i, { roughness: 1, bumpScale: 2 }, { hachures: 0 })),
    feuille: std("", { color: "#ffffff", roughness: 0.55, side: D }, { hachures: 0 }),
    fleur: std("", { color: "#ffffff", roughness: 0.7, side: D }, { hachures: 0 }),
    lampe: encrer(new THREE.MeshStandardMaterial({ color: "#7a4a1c", emissive: "#ff9a40", emissiveIntensity: 1.6, roughness: 0.4 })),
    flamme: encrer(new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffc46b", emissiveIntensity: 5 })),
    orange: std("", { color: "#e07b1f", roughness: 0.5 }),
    voisin: std("crepi", { roughness: 0.95, bumpScale: 3, side: D, vertexColors: true }, { massif: true }),
    uni: std("", { roughness: 0.6, side: D, vertexColors: true }, { hachures: 0 }), // petites pièces, teinte donnée pièce par pièce
    verre: std("", { roughness: 0.08, side: D, vertexColors: true, transparent: true, opacity: 0.58, depthWrite: false }, { hachures: 0, verre: true }),
    dore: std("", { color: "#e0a94c", metalness: 1, roughness: 0.27, side: D }),
    boisDore: std("", { color: "#c98f3a", metalness: 0.75, roughness: 0.42, bumpMap: T.bois.bumpMap, bumpScale: 0.8, side: D }),
    boisPeint: std("plafond", { roughness: 0.5 }),
    plafond: std("plafond", { roughness: 0.6 }, { hachures: 0 }),
    grave: std("grave", { metalness: 0.9, roughness: 0.3, bumpScale: 1.4 }, { hachures: 0 }),
    platCuivre: std("grave", { color: "#f0b890", metalness: 0.9, roughness: 0.3, side: D }, { hachures: 0 }),
    platPeint: std("platPeint", { roughness: 0.22, side: D }, { hachures: 0 }),
    haiti0: std("haiti0", { roughness: 0.85, bumpScale: 1.2, side: D }, { hachures: 0 }),
    haiti1: std("haiti1", { roughness: 0.85, bumpScale: 1.2, side: D }, { hachures: 0 }),
    haiti2: std("haiti2", { roughness: 0.85, bumpScale: 1.2, side: D }, { hachures: 0 }),
    tuileRouge: std("tuileRouge", { roughness: 0.85, bumpScale: 4 }),
    vitre: encrer(new THREE.MeshStandardMaterial({ color: "#2b2a30", roughness: 0.15 })),
    vitreAllumee: encrer(new THREE.MeshStandardMaterial({ color: "#4a3020", emissive: "#ffffff", emissiveMap: T.vitre.map, emissiveIntensity: 0, roughness: 0.3 })),
    sol: std("paves", { roughness: 1, bumpScale: 3 }, { hachures: 0, libre: true }),
  };
}

// Halos : un seul nuage de points, additif, allumé par le soir ou par le rayon de la pièce
export function halos(liste) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(liste.flatMap((l) => l.slice(0, 3)), 3));
  g.setAttribute("taille", new THREE.Float32BufferAttribute(liste.flatMap((l) => [l[3], l[4]]), 2));
  const p = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { ...U, uH: { value: 800 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 taille; uniform float uH, uSoir; uniform vec4 uFoyer[5]; varying float force;
void main(){ vec4 m=modelMatrix*vec4(position,1.), v=viewMatrix*m; float r=0.; for(int i=0;i<5;i++) r=max(r,smoothstep(-.6,.6,uFoyer[i].w-distance(m.xyz,uFoyer[i].xyz)));
 force=r*mix(uSoir*.55,.2+.25*uSoir,taille.y); v.xyz*=1.-min(.3,taille.x*.12)/max(.4,-v.z); gl_Position=projectionMatrix*v; gl_PointSize=force<.01?0.:min(420.,uH*projectionMatrix[1][1]*taille.x*.5/max(.1,-v.z)); }`,
    fragmentShader: "varying float force; void main(){ float d=1.-min(1.,length(gl_PointCoord-.5)*2.); gl_FragColor=vec4(vec3(1.,.62,.28)*(d*d*d+pow(d,9.)*.8)*force,1.); }",
  }));
  p.frustumCulled = false; p.renderOrder = 5;
  return p;
}
