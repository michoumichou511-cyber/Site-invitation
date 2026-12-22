import * as THREE from "three";
import {
  alea,
  cuire,
  gravure,
  greffe,
  grille,
  pause,
  rad,
  tour,
  type Atelier,
} from "./ecrin3d-outils";

/** Le plateau gravé, les fleurs, puis le fond flou : table, bougies, roses. */
export async function construireDecor({ garde, pose, racine, arriere, commun }: Atelier) {
  const hz = alea(7);
  const entre = (a: number, b: number) => a + (b - a) * hz();
  // ---------- plateau ----------
  const RT = 1.08;
  const grav = garde(await gravure(1024));
  const laiton = garde(
    greffe(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(0.56, 0.47, 0.3),
        metalness: 1,
        roughness: 0.4,
        envMapIntensity: 1.05,
        side: THREE.DoubleSide,
      }),
      commun,
      `vec3 gv=texture2D(grav,vO.xy/${(2 * RT).toFixed(3)}+.5).rgb;
       float pat=fbm(vO*4.);
       diffuseColor.rgb*=mix(.62,1.12,smoothstep(.3,.68,pat));
       diffuseColor.rgb*=mix(vec3(.3,.22,.13),vec3(1.),smoothstep(.2,.95,gv.b));
       roughnessFactor=mix(.58,.36,smoothstep(.3,.7,pat));`,
      `vec2 gn=(gv.rg-.5)*2.;
       normal=normalize(normal+mat3(viewMatrix)*vec3(gn.x,0.,-gn.y)*.6+(vec3(vn(vO*46.),vn(vO*46.+5.),vn(vO*46.+9.))-.5)*.05);`,
      { grav: { value: grav } },
      true,
    ),
  );
  const plateau = pose(
    racine,
    tour(
      [
        [0, 0.02],
        [0.5, 0.02],
        [0.88, 0.02],
        [0.9, 0.021],
        [0.925, 0.027],
        [0.94, 0.042],
        [0.955, 0.052],
        [0.98, 0.056],
        [1.045, 0.06],
        [1.058, 0.066],
        [1.072, 0.069],
        [1.08, 0.064],
        [1.078, 0.056],
        [1.05, 0.048],
        [0.97, 0.038],
        [0.93, 0.01],
        [0.9, 0],
      ],
      160,
    ),
    laiton,
  );
  // vu de dessus : l'ombre de contact de la boîte garde ainsi toute sa finesse
  const uv = plateau.geometry.getAttribute("uv") as THREE.BufferAttribute;
  const ps = plateau.geometry.getAttribute("position");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / 2.2 + 0.5, ps.getY(i) / 2.2 + 0.5);
  cuire(plateau, 5);

  await pause();
  // ---------- pétales et feuilles ----------
  const petale = (
    L: number,
    l: number,
    creux: number,
    pointe: number,
    recourbe: number,
    nu = 8,
    nv = 10,
  ) =>
    grille(nu, nv, (u0, v) => {
      const u = u0 * 2 - 1,
        larg = l * Math.sin(Math.PI * Math.min(1, v ** 0.75 * 0.97 + 0.03)) ** pointe;
      return [
        (u * larg) / 2,
        v * L,
        (creux * u * u * larg) / l + recourbe * v * v + 0.012 * l * Math.sin(v * 9 + u * 4),
      ];
    });
  const M = () => new THREE.Matrix4();
  const T = (x: number, y: number, z: number) => M().makeTranslation(x, y, z);
  const RX = (d: number) => M().makeRotationX(rad(d)),
    RY = (d: number) => M().makeRotationY(rad(d)),
    RZ = (d: number) => M().makeRotationZ(rad(d)),
    E = (s: number) => M().makeScale(s, s, s);
  const X = (...m: THREE.Matrix4[]) => m.reduce((a, b) => a.multiply(b), M());
  const essaim = (
    parent: THREE.Object3D,
    g: THREE.BufferGeometry,
    m: THREE.Material,
    l: THREE.Matrix4[],
    teinte?: () => number,
  ) => {
    const o = new THREE.InstancedMesh(garde(g), m, l.length);
    l.forEach((k, i) => {
      o.setMatrixAt(i, k);
      if (teinte) o.setColorAt(i, new THREE.Color().setScalar(teinte()));
    });
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    garde(o);
  };
  const fleur = (c: number) =>
    garde(
      new THREE.MeshPhysicalMaterial({
        color: c,
        roughness: 0.6,
        sheen: 0.3,
        sheenColor: 0xffffff,
        side: THREE.DoubleSide,
      }),
    );
  const pj: THREE.Matrix4[] = [],
    etam: THREE.Matrix4[] = [];
  const jasmin = (x: number, y: number, z: number, incl: number, rot: number, s: number) => {
    const B = X(T(x, y, z), RZ(rot), RX(incl), E(s));
    for (let k = 0; k < 5; k++)
      pj.push(X(B, RZ(72 * k + entre(-5, 5)), T(0, 0.004, 0), RX(entre(10, 24))));
    for (let k = 0; k < 9; k++)
      etam.push(
        X(
          B,
          T(
            0.0032 * Math.sqrt(k) * Math.cos(k * 2.4),
            0.0032 * Math.sqrt(k) * Math.sin(k * 2.4),
            0.008 + 0.002 * (k % 3),
          ),
        ),
      );
  };
  jasmin(-0.6, 0.02, 0.04, 14, 20, 1.15);
  jasmin(0.72, -0.6, 0.045, 24, 70, 1.15);
  jasmin(-0.52, -0.62, 0.04, 8, 130, 0.95);
  for (const [x, y, a] of [
    [-0.7, -0.28, 30],
    [-0.22, -0.78, 100],
    [0.36, -0.86, 210],
    [0.12, -0.7, 300],
    [-0.4, 0.42, 10],
  ])
    pj.push(X(T(x, y, 0.028), RZ(a), RX(entre(2, 9))));
  essaim(racine, petale(0.088, 0.046, 0.007, 0.75, -0.014), fleur(0xf6f1e6), pj);
  essaim(
    racine,
    new THREE.IcosahedronGeometry(0.0035, 1),
    garde(new THREE.MeshStandardMaterial({ color: 0xd9a92c, roughness: 0.6 })),
    etam,
  );
  const feuille = garde(
    greffe(
      new THREE.MeshPhysicalMaterial({
        color: 0x647f62,
        roughness: 0.55,
        clearcoat: 0.12,
        side: THREE.DoubleSide,
      }),
      commun,
      `diffuseColor.rgb*=.75+.5*fbm(vO*22.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.5,.36),(1.-smoothstep(.0,.004,abs(vO.x)))*.5);`,
    ),
  );
  const pts = [
    [1.25, 0.18, 0.13],
    [1.02, -0.06, 0.12],
    [0.8, -0.27, 0.09],
    [0.6, -0.5, 0.07],
    [0.44, -0.72, 0.05],
  ].map((p) => new THREE.Vector3(...(p as [number, number, number])));
  const tige = new THREE.CatmullRomCurve3(pts);
  pose(
    racine,
    new THREE.TubeGeometry(tige, 40, 0.0055, 7),
    garde(new THREE.MeshStandardMaterial({ color: 0x8a7a55, roughness: 0.6 })),
  );
  const fe: THREE.Matrix4[] = [];
  [1.12, 1.05, 0.98, 0.85, 0.66].forEach((s, i) => {
    const c = tige.getPoint((i + 0.6) / 5),
      d = tige.getTangent((i + 0.6) / 5),
      cap = (Math.atan2(d.y, d.x) * 180) / Math.PI - 90;
    for (const cote of [1, -1])
      fe.push(
        X(
          T(c.x, c.y, c.z),
          RZ(cap + cote * entre(48, 70)),
          RX(entre(4, 22)),
          RY(cote * entre(-16, 16)),
          T(0, 0.012, 0),
          E(s * entre(0.9, 1.08)),
        ),
      );
    if (i === 4) fe.push(X(T(0.44, -0.72, 0.05), RZ(cap), RX(14), E(0.55)));
  });
  essaim(racine, petale(0.17, 0.165, 0.016, 0.5, 0.012), feuille, fe, () => entre(0.75, 1.15));

  await pause();
  // ---------- fond : table, bougies, roses ----------
  const bois = garde(
    greffe(
      new THREE.MeshStandardMaterial({ color: 0x4a2412, roughness: 0.5 }),
      commun,
      `vec3 wp=vec3(vO.x*1.1,vO.y*14.,0.);float ve=fbm(wp+fbm(vec3(vO.xy*1.6,2.))*3.);
       float pl=abs(fract(vO.y*1.5+.2)-.5);
       diffuseColor.rgb*=mix(.35,1.7,ve)*mix(.35,1.,smoothstep(0.,.012,.5-pl));`,
    ),
  );
  pose(arriere, new THREE.PlaneGeometry(30, 30), bois).castShadow = false;
  const plateau2 = pose(
    arriere,
    tour(
      [
        [0, 0.02],
        [0.9, 0.02],
        [1.08, 0.064],
        [0.95, 0],
      ],
      48,
    ),
    laiton,
  );
  const uv2 = plateau2.geometry.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < uv2.count; i++) uv2.setXY(i, 0.3, 0.3);
  // Fond de la pièce : mur chaud et lumières de fête hors de la zone nette
  const mur = new THREE.ShaderMaterial({
    depthWrite: false,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;
      float h(float n){return fract(sin(n*91.7)*4375.5);}
      void main(){vec2 p=(v-.5)*vec2(12.,6.);
        vec3 c=mix(vec3(.05,.03,.018),vec3(.17,.095,.045),exp(-dot(p*vec2(.3,.42),p*vec2(.3,.42))));
        for(int i=0;i<40;i++){float k=float(i);vec2 q=p-vec2((h(k)-.5)*5.,(h(k+40.)-.5)*2.4-.2);
          float r=.06+.1*h(k+80.),l=length(q);
          c+=mix(vec3(1.,.4,.1),vec3(1.,.62,.28),h(k+120.))*(.1+.5*h(k+160.))*(1.-smoothstep(r*.86,r,l))*(.7+.3*l/r);}
        gl_FragColor=vec4(c,1.);}`,
  });
  pose(
    arriere,
    new THREE.PlaneGeometry(12, 6),
    garde(mur),
    [0.3, 4.2, 1.6],
    [Math.PI / 2, 0, 0],
    false,
  );
  const cire = garde(
    greffe(
      new THREE.MeshStandardMaterial({
        color: 0xffeed6,
        roughness: 0.5,
        emissive: 0xffb878,
        emissiveIntensity: 0.4,
      }),
      commun,
      `diffuseColor.rgb*=.9+.1*vO.z;`,
    ),
  );
  const verre = garde(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.04,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      envMapIntensity: 2.5,
      depthWrite: false,
    }),
  );
  const feu = garde(new THREE.MeshBasicMaterial({ color: new THREE.Color(16, 7.5, 2.2) }));
  const flammes: THREE.Mesh[] = [],
    lueurs: THREE.PointLight[] = [];
  for (const [x, y, r, h] of [
    [-0.92, 1.18, 0.23, 0.5],
    [-0.45, 1.78, 0.27, 0.62],
  ]) {
    const z = h * 0.62;
    pose(
      arriere,
      tour(
        [
          [0, 0.042],
          [r * 0.93, 0.042],
          [r * 0.93, z],
          [r * 0.8, z - 0.008],
          [0, z - 0.014],
        ],
        40,
      ),
      cire,
      [x, y, 0],
    );
    pose(
      arriere,
      tour(
        [
          [0, 0],
          [r, 0],
          [r * 1.02, 0.02],
          [r * 1.02, h],
          [r * 0.97, h + 0.004],
          [r * 0.95, 0.04],
        ],
        48,
      ),
      verre,
      [x, y, 0.004],
      [0, 0, 0],
      false,
    );
    flammes.push(
      pose(
        arriere,
        tour(
          [
            [0, 0],
            [0.014, 0.014],
            [0.021, 0.036],
            [0.014, 0.068],
            [0.005, 0.1],
            [0, 0.115],
          ],
          16,
        ),
        feu,
        [x, y, z + 0.012],
        [0, 0, 0],
        false,
      ),
    );
    for (const s of [racine, arriere]) {
      const l = new THREE.PointLight(0xff8a3c, 0.55, 3.2, 1.8);
      l.position.set(x, y, h + 0.14);
      s.add(l);
      lueurs.push(l);
    }
  }
  const pr: THREE.Matrix4[] = [];
  for (const [x, y, z, s, a] of [
    [0.62, 1.1, 0.4, 1.05, -8],
    [1.16, 1.02, 0.36, 0.95, -30],
    [1, 1.42, 0.78, 1.1, -14],
    [0.38, 1.62, 0.7, 0.95, 10],
    [1.5, 1.36, 0.7, 1, -34],
  ])
    for (let k = 0; k < 40; k++) {
      const f = k / 40;
      pr.push(
        X(
          T(x, y, z),
          RZ(a),
          RX(48),
          E(s),
          RZ(k * 137.5),
          T(0, 0.01 + 0.075 * f, -0.1 * f),
          RX(88 - 74 * f ** 1.25),
          E(0.42 + 0.72 * f),
        ),
      );
    }
  // le bas de chaque pétale est dans l'ombre de la fleur : sans ça, la rose fond en une masse claire
  const rosee = garde(
    greffe(
      fleur(0xffeac8),
      commun,
      `diffuseColor.rgb*=mix(vec3(.45,.33,.2),vec3(1.),smoothstep(.03,.27,vO.y));`,
    ),
  );
  essaim(arriere, petale(0.3, 0.34, 0.1, 0.42, 0.05, 6, 8), rosee, pr, () => entre(0.8, 1.05));
  essaim(
    arriere,
    petale(0.17, 0.165, 0.016, 0.5, 0.012, 4, 6),
    feuille,
    Array.from({ length: 34 }, () =>
      X(
        T(entre(0.15, 1.7), entre(1, 1.7), entre(0.1, 0.75)),
        RZ(entre(-60, 60)),
        RX(entre(20, 80)),
        E(entre(0.9, 1.7)),
      ),
    ),
    () => entre(0.6, 1.1),
  );

  // Mèche, cire fondue et coulures ; halo doux autour de chaque flamme
  const halo = garde(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 v;void main(){v=position.xy*2.;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=position.xy*1.3;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `varying vec2 v;void main(){float r=length(v);gl_FragColor=vec4(vec3(1.,.5,.18)*.34*max(0.,exp(-r*r*7.)-.001),1.);}`,
    }),
  );
  const noir = garde(new THREE.MeshStandardMaterial({ color: 0x1a0d08, roughness: 0.9 }));
  for (const f of flammes) {
    const { x, y, z } = f.position;
    pose(
      arriere,
      new THREE.CylinderGeometry(0.004, 0.004, 0.034, 6),
      noir,
      [x, y, z - 0.006],
      [Math.PI / 2, 0, 0],
    );
    pose(
      arriere,
      new THREE.PlaneGeometry(1, 1),
      halo,
      [x, y, z + 0.05],
      [0, 0, 0],
      false,
    ).renderOrder = 4;
    for (let k = 0; k < 4; k++) {
      const a = -1.9 + k * 0.62,
        h = entre(0.05, 0.15);
      pose(
        arriere,
        new THREE.CapsuleGeometry(0.013, h, 4, 8),
        cire,
        [x + 0.2 * Math.cos(a), y + 0.2 * Math.sin(a), z - h / 2 - 0.02],
        [Math.PI / 2, 0, 0],
      );
    }
  }

  // Pétales de jasmin qui tombent en tournoyant
  const N = 12;
  const pluie = garde(
    new THREE.InstancedMesh(
      garde(petale(0.075, 0.042, 0.007, 0.75, -0.014, 4, 6)),
      fleur(0xfaf5ea),
      N,
    ),
  );
  pluie.frustumCulled = false;
  racine.add(pluie);
  const graines = Array.from({ length: N }, () => [
    entre(-1, 1),
    entre(-0.9, 0.7),
    hz(),
    hz() * 6.28,
    entre(0.6, 1),
  ]);
  const o3 = new THREE.Object3D();
  const tomber = (t: number) => {
    graines.forEach(([x, y, k0, a, v], i) => {
      const k = (k0 + t * 0.045 * v) % 1;
      o3.position.set(
        x + 0.13 * Math.sin(t * 0.9 * v + a),
        y + 0.1 * Math.cos(t * 0.7 * v + a),
        1.75 * (1 - k) + 0.03,
      );
      o3.rotation.set(t * 0.9 * v + a, t * 0.6 + a * 2, t * 0.5 * v);
      o3.scale.setScalar(Math.min(1, k * 9, (1 - k) * 9));
      o3.updateMatrix();
      pluie.setMatrixAt(i, o3.matrix);
    });
    pluie.instanceMatrix.needsUpdate = true;
  };
  return { flammes, lueurs, tomber };
}
