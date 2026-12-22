import * as THREE from "three";
import {
  balayage,
  cuire,
  greffe,
  grille,
  pause,
  rad,
  type Atelier,
  type P2,
} from "./ecrin3d-outils";

const W = 0.72,
  D = 0.62,
  HB = 0.25,
  HL = 0.27,
  EP = 0.034,
  RC = 0.085,
  FENTE = 0.045;

/** La boîte de velours, son couvercle et les deux alliances. Renvoie la charnière à faire tourner. */
export async function construireBoite({ garde, pose, racine, ciel, commun }: Atelier) {
  // ---------- matières ----------
  const velours = (a: number, b: number) =>
    garde(
      greffe(
        new THREE.MeshPhysicalMaterial({
          color: a,
          roughness: 0.92,
          sheen: 1,
          sheenRoughness: 0.32,
          sheenColor: 0x8a3044,
          specularIntensity: 0.12,
          envMapIntensity: 0.9,
          side: THREE.DoubleSide,
        }),
        commun,
        `float nap=smoothstep(.12,.8,fbm(vO*6.+fbm(vO*4.)*1.6));
         float poil=vn(vO*420.)*.5+vn(vO*900.)*.5;
         diffuseColor.rgb=mix(diffuseColor.rgb,clair,nap)*(.62+.76*poil);`,
        `normal=normalize(normal+(vn3(vO*380.)-.5)*.2+(vn3(vO*11.)-.5)*.16);
         // duvet : les fibres prennent la lumière sur les bords, comme un vrai velours
         float bo=1.-abs(dot(normal,normalize(vViewPosition)));
         totalEmissiveRadiance+=vec3(.15,.02,.035)*(bo*bo*bo+.1*nap)*(.3+1.4*poil);`,
        { clair: { value: new THREE.Color(b) } },
        true,
      ),
    );
  const vel = velours(0x2b0511, 0x560f26),
    vel2 = velours(0x2a0511, 0x521026);
  const or = garde(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(1, 0.65, 0.3),
      metalness: 1,
      roughness: 0.13,
      envMapIntensity: 1.5,
    }),
  );
  const dorure = garde(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(0.95, 0.62, 0.28),
      metalness: 1,
      roughness: 0.34,
      envMapIntensity: 1.5,
      side: THREE.DoubleSide,
    }),
  );
  const platine = garde(
    new THREE.MeshStandardMaterial({
      color: 0xe8e4dc,
      metalness: 1,
      roughness: 0.12,
      envMapIntensity: 1.4,
    }),
  );
  const satin = garde(
    greffe(
      new THREE.MeshPhysicalMaterial({
        color: 0xf6e6cc,
        envMapIntensity: 1.7,
        roughness: 0.5,
        sheen: 0.4,
        sheenColor: 0xffffff,
        side: THREE.DoubleSide,
      }),
      commun,
      "",
      `normal=normalize(normal+(vec3(fbm(vO*9.),fbm(vO*9.+4.),0.)-.5)*.16);`,
      {},
      true,
    ),
  );

  // ---------- écrin ----------
  const boite = new THREE.Group();
  boite.rotation.z = rad(-24);
  boite.position.z = 0.022;
  racine.add(boite);
  const plein = Math.min(W, D) / 2;
  const coque = (h: number, creux: number) =>
    balayage(
      W,
      D,
      RC,
      [
        [plein, 0],
        [0, 0],
        [0, h],
        [EP, h],
        [EP, h - creux],
        [plein, h - creux],
      ],
      0.016,
    );
  cuire(pose(boite, coque(HB, 0.12), vel), 0);
  const coussin = (y0: number, y1: number, z1: number) =>
    grille(56, 26, (u0, v0) => {
      const u = u0 * 2 - 1,
        v = v0 * 2 - 1;
      const b =
        Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 22)) *
        Math.sqrt(Math.max(0, 1 - Math.abs(v) ** 8));
      const z =
        HB -
        0.075 +
        (z1 - HB + 0.075) * b +
        0.02 * (1 - u * u) * (1 - v * v) +
        0.0022 * Math.sin(u * 9 + v * 3) * b;
      return [(u * (W - 2 * EP + 0.004)) / 2, (y0 + y1) / 2 + (v * (y1 - y0)) / 2, z];
    });
  cuire(pose(boite, coussin(-D / 2 + EP, FENTE - 0.006, HB - 0.022), vel2), 1);
  cuire(pose(boite, coussin(FENTE + 0.006, D / 2 - EP, HB - 0.016), vel2), 2);

  const pivot = new THREE.Group();
  pivot.position.set(0, D / 2 - 0.004, HB + 0.003);
  boite.add(pivot);
  const yc = -D / 2 + 0.004;
  cuire(pose(pivot, coque(HL, HL - 0.034), vel, [0, yc, HL + 0.002], [Math.PI, 0, 0]), 3);
  const wd = W - 2 * EP - 0.03,
    dd = D - 2 * EP - 0.03;
  const doublure = pose(
    pivot,
    balayage(
      wd,
      dd,
      RC - EP * 0.6,
      [
        [0, 0],
        [0, 0.016],
        [Math.min(wd, dd) / 2, 0.016],
      ],
      0.012,
    ),
    satin,
    [0, yc, HL - 0.032],
    [Math.PI, 0, 0],
  );
  cuire(doublure, 4);

  const ruban = (pts: P2[], w: number, z: number) => {
    const n = pts.length,
      ext: P2[] = [],
      inn: P2[] = [];
    pts.forEach((b, i) => {
      const a = pts[(i + n - 1) % n],
        c = pts[(i + 1) % n];
      const n1 = new THREE.Vector2(a[1] - b[1], b[0] - a[0]).normalize(),
        n2 = new THREE.Vector2(b[1] - c[1], c[0] - b[0]).normalize();
      const m = n1.clone().add(n2).normalize();
      m.multiplyScalar(w / 2 / Math.max(0.35, m.dot(n1)));
      ext.push([b[0] + m.x, b[1] + m.y]);
      inn.push([b[0] - m.x, b[1] - m.y]);
    });
    return grille(n, 3, (t, v) => {
      const i = Math.round(t * n) % n,
        k = Math.round(v * 3);
      const p = k < 2 ? ext[i] : inn[i];
      return [p[0], p[1], k === 0 || k === 3 ? 0 : z];
    }).toNonIndexed();
  };
  // plus foncé que la dorure du couvercle, pour rester lisible sur le satin clair
  const passe = { value: 0 };
  const orFonce = garde(greffe(dorure.clone(), commun, "", "", { passe }));
  orFonce.color.setRGB(0.5, 0.27, 0.09);
  // un trait de lumière traverse l'étoile quand le couvercle finit de s'ouvrir
  const base = orFonce.onBeforeCompile;
  orFonce.onBeforeCompile = (sh, rd) => {
    base.call(orFonce, sh, rd);
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <opaque_fragment>",
      "float tr=vO.x+vO.y*.6-(passe*.8-.4);outgoingLight+=vec3(1.,.72,.34)*2.6*exp(-tr*tr*900.);\n#include <opaque_fragment>",
    );
  };
  const etoile = (R: number, w: number, z: number, p: number[], r: number[], m = dorure) => {
    const cerc = (n: number, f: (k: number) => number, dec = 0) =>
      Array.from({ length: n }, (_, k): P2 => [
        f(k) * Math.cos((2 * Math.PI * k) / n + dec),
        f(k) * Math.sin((2 * Math.PI * k) / n + dec),
      ]);
    for (const [pts, l] of [
      [cerc(4, () => R), w],
      [cerc(4, () => R, Math.PI / 4), w],
      [cerc(16, (k) => R * (k % 2 ? 0.5 : 0.31), Math.PI / 8), w * 0.75],
      [cerc(64, () => R * 1.13), w * 0.6],
    ] as [P2[], number][]) {
      const g = ruban(pts, l, z);
      g.computeVertexNormals();
      pose(pivot, g, m, p, r, false);
    }
  };
  etoile(0.135, 0.0075, 0.0025, [0, yc, HL - 0.048], [Math.PI, 0, 0], orFonce);
  etoile(0.15, 0.007, 0.003, [0, yc, HL + 0.0015], [0, 0, 0]);
  pose(
    boite,
    balayage(
      0.075,
      0.06,
      0.006,
      [
        [0, 0],
        [0, 0.007],
        [0.03, 0.007],
      ],
      0.003,
    ),
    or,
    [0, -D / 2 + 0.001, HB - 0.045],
    [Math.PI / 2, 0, 0],
  );
  pose(boite, new THREE.SphereGeometry(0.019, 24, 16), or, [0, -D / 2 - 0.008, HB - 0.045]);

  await pause();
  // ---------- alliances ----------
  const anneau = (R: number, larg: number, ep: number) =>
    grille(
      120,
      24,
      (t, v) => {
        const a = v * 2 * Math.PI,
          c = Math.cos(a),
          s = Math.sin(a);
        const r = R + ep / 2 + (ep / 2) * Math.sign(c) * Math.abs(c) ** 0.8 * (c > 0 ? 1 : 0.7);
        return [
          r * Math.cos(t * 2 * Math.PI),
          (larg / 2) * Math.sign(s) * Math.abs(s) ** 0.62,
          r * Math.sin(t * 2 * Math.PI),
        ];
      },
      true,
    );
  pose(boite, anneau(0.098, 0.05, 0.017), or, [-0.125, FENTE, HB - 0.006], [rad(-6), 0.3, rad(4)]);
  const bague = new THREE.Group();
  bague.position.set(0.105, FENTE, HB - 0.004);
  bague.rotation.set(rad(-5), 0, rad(-5));
  boite.add(bague);
  pose(bague, anneau(0.084, 0.03, 0.014), or);
  const Zd = 0.118,
    Rd = 0.031;
  const rg = (n: number, r: number, z: number, dec = 0) =>
    Array.from(
      { length: n },
      (_, k) =>
        new THREE.Vector3(
          r * Math.cos((2 * Math.PI * k) / n + dec),
          r * Math.sin((2 * Math.PI * k) / n + dec),
          z,
        ),
    );
  // facettes : table, couronne, ceinture, pavillon
  const tri: THREE.Vector3[] = [];
  const bande = (a: THREE.Vector3[], b: THREE.Vector3[]) =>
    a.forEach((p, i) => {
      const n = a.length,
        q = a[(i + 1) % n],
        r = b[i],
        s = b[(i + 1) % n];
      tri.push(p, r, s, p, s, q);
    });
  const c0 = rg(8, 0.53, 0.33, Math.PI / 8),
    c1 = rg(8, 0.79, 0.18, Math.PI / 4),
    c2 = rg(16, 1, 0.03, Math.PI / 8),
    c3 = rg(16, 1, 0, Math.PI / 8);
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    tri.push(new THREE.Vector3(0, 0, 0.33), c0[i], c0[j], c0[i], c1[i], c0[j]);
    tri.push(c1[i], c2[2 * i + 1], c2[(2 * i + 2) % 16], c1[i], c2[2 * i], c2[2 * i + 1]);
    tri.push(c0[j], c1[i], c2[(2 * i + 2) % 16], c0[j], c2[(2 * i + 2) % 16], c1[j]);
    tri.push(
      c3[2 * i],
      new THREE.Vector3(0, 0, -0.87),
      c3[2 * i + 1],
      c3[2 * i + 1],
      new THREE.Vector3(0, 0, -0.87),
      c3[(2 * i + 2) % 16],
    );
  }
  bande(c2, c3);
  const dg = new THREE.BufferGeometry().setFromPoints(tri).scale(Rd, Rd, Rd);
  dg.computeVertexNormals();
  const diamant = garde(
    new THREE.ShaderMaterial({
      uniforms: { ciel: { value: ciel }, t: { value: 0 } },
      side: THREE.DoubleSide,
      vertexShader: `varying vec3 vN,vP,vL;void main(){vL=position/${Rd.toFixed(4)};vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `uniform samplerCube ciel;varying vec3 vN,vP,vL;
        vec3 c(vec3 d,float b){return textureCube(ciel,vec3(-d.x,d.yz),b).rgb;}
        vec3 dedans(vec3 V,vec3 N,float eta){vec3 r=refract(V,N,eta);
          // facettes du pavillon : le rayon rebondit deux fois sur des normales quantifiées
          float a=atan(r.y+vL.y*.7,r.x+vL.x*.7);float q=floor(a*2.5465+.5)/2.5465;
          vec3 n1=normalize(vec3(cos(q),.75,sin(q)));r=reflect(r,n1);
          float q2=floor((a+1.7)*1.273+.5)/1.273;r=reflect(r,normalize(vec3(cos(q2),-.6,sin(q2))));return r;}
        void main(){vec3 N=normalize(vN),V=normalize(vP-cameraPosition);if(dot(N,V)>0.)N=-N;
          float f=.17+.83*pow(1.-max(0.,dot(-V,N)),5.);
          vec3 g=vec3(c(dedans(V,N,1./2.40),1.).r,c(dedans(V,N,1./2.43),1.).g,c(dedans(V,N,1./2.47),1.).b);
          vec3 col=mix(g*1.9+.06,c(reflect(V,N),0.),f);
          gl_FragColor=vec4(min(col,vec3(7.)),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  pose(bague, dg, diamant, [0, 0, Zd], [0, 0, 0], false);
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i,
      p = (k: number, z: number) =>
        new THREE.Vector3(Rd * k * Math.cos(a), Rd * k * Math.sin(a), Zd + z);
    pose(
      bague,
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          p(0.35, -0.026),
          p(0.8, -0.014),
          p(1.06, -0.001),
          p(0.88, 0.0075),
        ]),
        14,
        0.0031,
        8,
      ),
      platine,
    );
  }

  return {
    pivot,
    boite,
    bague,
    yc,
    or,
    diamant,
    pierre: dg,
    eclat: { p: new THREE.Vector3(0, 0, Zd + 0.01), sur: bague },
    passe,
  };
}
