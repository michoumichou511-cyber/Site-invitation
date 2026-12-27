import * as THREE from "three";
import { BRUIT, MAT, ONDE, RELIEF } from "./matiere";
import { E, sol, type Plan, type Uniformes } from "./outils";
// Sol et plateau de cuivre gravé
export function plateau(D: Plan, u: Uniformes, quand: (x: number, z: number) => number) {
  const G = new THREE.Group(),
    alt = sol(D),
    R = D.r * E,
    m = 140,
    k = 60,
    P: number[] = [],
    I: number[] = [],
    Q: number[] = [];
  for (let j = 0; j <= k; j++)
    for (let i = 0; i < m; i++) {
      const a = (i / m) * 6.28318,
        r = (D.r * j) / k,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r;
      P.push(x * E, Math.max(alt(x, z), -0.6) * E, z * E);
      Q.push(quand(x, z));
      if (j < k) {
        const q = (i + 1) % m,
          A = j * m + i,
          B = j * m + q;
        I.push(A, B, A + m, B, B + m, A + m);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("l", new THREE.Float32BufferAttribute(Q, 1));
  g.setIndex(I);
  g.computeVertexNormals();
  const s = new THREE.MeshStandardMaterial({ color: 0x8a7a68, roughness: 0.95 });
  s.onBeforeCompile = (h) => {
    Object.assign(h.uniforms, u);
    h.vertexShader = h.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float l;varying float vL;varying vec3 vP,vN;",
      )
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvP=position;vN=normal;vL=l;");
    h.fragmentShader = h.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vP,vN;varying float vL;uniform float uLum,uT;uniform vec4 uOnde;${BRUIT}${MAT}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
    ${ONDE("vP.xz")}vec2 p=vP.xz*10.;float bh=0.,mer=1.-smoothstep(.08,.22,vP.y),pente=1.-normalize(vN).y,loin=smoothstep(12.,40.,length(vViewPosition));
    vec3 pv=T(4.,p,2.6),tr=T(2.,p,7.);float bout=smoothstep(.35,.7,nn(p*.05));diffuseColor.rgb=mix(pv*.62,tr*vec3(.52,.47,.40),bout*.55)*(.75+.4*nn(p*.3));bh=dot(pv,LU)*.005;
    // rues en pente : de vraies marches, une tous les 17 cm de dénivelé
    if(loin<.99&&mer<.99){float mar=smoothstep(.018,.034,pente),e=fract(vP.y*10./.34),ae=fwidth(vP.y*10./.34);float ar=(1.-smoothstep(.0,.16+ae,e))*mar*(1.-smoothstep(.25,.6,ae));diffuseColor.rgb=mix(diffuseColor.rgb,T(2.,p,2.)*.8,mar*.5*(1.-bout));diffuseColor.rgb*=1.-ar*.55;bh+=e*.004*mar;}
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.05,.075),mer);vec2 lu=vP.xz/70.+.5;vec3 l1=texture2D(tL1,lu).rgb,l2=texture2D(tL2,lu).rgb;float ao=mix(.10,1.,mix(l1.r,1.,mer));`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.55,.5),.18,mer);",
      )
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${RELIEF}`)
      .replace(
        "#include <aomap_fragment>",
        "reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao;",
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.50,.19)*l2.r*4.6*smoothstep(vL,vL+.04,lumi)*(1.-mer)+(diffuseColor.rgb+.03)*vec3(1.,.66,.28)*anneau*1.5;
    if(mer>0.){float vg=nn(vec2(vP.x*2.+uT*.3,vP.z*7.))*nn(vec2(vP.x*5.-uT*.2,vP.z*16.));totalEmissiveRadiance+=vec3(.5,.62,.8)*mer*smoothstep(.42,.75,vg)*.30;}`,
      );
  };
  const terre = new THREE.Mesh(g, s);
  terre.receiveShadow = true;
  G.add(terre);
  // tranche du terrain
  const J: number[] = [],
    K: number[] = [];
  for (let i = 0; i <= m; i++) {
    const a = (i / m) * 6.28318,
      x = Math.cos(a),
      z = Math.sin(a),
      y = Math.max(alt(x * D.r, z * D.r), -0.6) * E;
    J.push(x * R, y, z * R, x * R, -0.9, z * R);
    if (i < m) {
      const q = i * 2;
      K.push(q, q + 2, q + 1, q + 2, q + 3, q + 1);
    }
  }
  const t = new THREE.BufferGeometry();
  t.setAttribute("position", new THREE.Float32BufferAttribute(J, 3));
  t.setIndex(K);
  t.computeVertexNormals();
  G.add(
    new THREE.Mesh(t, new THREE.MeshStandardMaterial({ color: 0x4a3324, roughness: 1, side: 2 })),
  );
  // siniya
  const T = 1024,
    c = new OffscreenCanvas(T, T);
  const x = c.getContext("2d")!;
  x.fillStyle = "#808080";
  x.fillRect(0, 0, T, T);
  x.translate(T / 2, T / 2);
  const anneau = (r: number, n: number, d: () => void) => {
    for (let i = 0; i < n; i++) {
      x.save();
      x.rotate((i / n) * 6.28318);
      x.translate(r, 0);
      d();
      x.restore();
    }
  };
  x.lineWidth = 2.4;
  x.strokeStyle = "#202020";
  for (const r of [382, 388, 420, 462, 468, 500]) {
    x.beginPath();
    x.arc(0, 0, r, 0, 7);
    x.stroke();
  }
  anneau(404, 64, () => {
    x.beginPath();
    x.ellipse(0, 0, 12, 7, 0, 0, 7);
    x.stroke();
    x.beginPath();
    x.arc(0, 0, 2.5, 0, 7);
    x.fillStyle = "#202020";
    x.fill();
  });
  anneau(441, 40, () => {
    x.beginPath();
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * 6.28318,
        r = 17;
      x[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
      x.lineTo(Math.cos(a + 0.3927) * 8, Math.sin(a + 0.3927) * 8);
    }
    x.stroke();
  });
  anneau(484, 90, () => {
    x.beginPath();
    x.moveTo(-10, -12);
    x.quadraticCurveTo(12, 0, -10, 12);
    x.stroke();
  });
  const bt = new THREE.CanvasTexture(c);
  bt.anisotropy = 4;
  const pr = [
    [0, -1],
    [R + 0.6, -1],
    [R + 9, -0.9],
    [R + 10.2, -0.3],
    [R + 11, 0.5],
    [R + 11.5, 0.62],
    [R + 11.7, 0.4],
    [R + 10.6, -1.1],
    [R + 9, -1.7],
    [0, -1.8],
  ].map(([a, b]) => new THREE.Vector2(a, b));
  const L = new THREE.LatheGeometry(pr, 180),
    uv = L.attributes.uv,
    po = L.attributes.position;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, 0.5 + po.getX(i) / (2 * (R + 11.7)), 0.5 + po.getZ(i) / (2 * (R + 11.7)));
  const cu = new THREE.Mesh(
    L,
    new THREE.MeshStandardMaterial({
      color: 0xb87440,
      metalness: 1,
      roughness: 0.34,
      bumpMap: bt,
      bumpScale: 5,
      side: 2,
    }),
  );
  cu.receiveShadow = true;
  G.add(cu);
  return G;
}
