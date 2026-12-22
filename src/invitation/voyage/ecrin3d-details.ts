import * as THREE from "three";
import { alea, contour, grille, rad, type Atelier } from "./ecrin3d-outils";

const W = 0.72,
  D = 0.62,
  HB = 0.25,
  RC = 0.085;

/** Points régulièrement espacés autour de la boîte (retrait `r`), avec la direction du bord. */
function chemin(n: number, r: number) {
  const pts = Array.from({ length: 52 }, (_, i) => contour(W, D, RC, r, i / 52));
  const long = [0];
  for (let i = 0; i < 52; i++) {
    const a = pts[i],
      b = pts[(i + 1) % 52];
    long.push(long[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  let k = 0;
  return Array.from({ length: n }, (_, i) => {
    const l = (i / n) * long[52];
    while (long[k + 1] < l) k++;
    const a = pts[k],
      b = pts[(k + 1) % 52],
      s = long[k + 1] - long[k] || 1,
      t = (l - long[k]) / s;
    return {
      x: a[0] + (b[0] - a[0]) * t,
      y: a[1] + (b[1] - a[1]) * t,
      a: Math.atan2(b[1] - a[1], b[0] - a[0]),
    };
  });
}

type Pieces = {
  boite: THREE.Group;
  pivot: THREE.Group;
  bague: THREE.Group;
  yc: number;
  or: THREE.Material;
  diamant: THREE.Material;
  pierre: THREE.BufferGeometry;
};

/** Tout ce qui se remarque de près : passementerie, coutures, charnières, perles, émaux, rosée. */
export function construireDetails({ garde, pose, racine }: Atelier, p: Pieces) {
  const { boite, pivot, bague, yc, or } = p;
  const hz = alea(91);
  const entre = (a: number, b: number) => a + (b - a) * hz();
  const o3 = new THREE.Object3D();
  const essaim = (
    parent: THREE.Object3D,
    g: THREE.BufferGeometry,
    m: THREE.Material,
    n: number,
    place: (o: THREE.Object3D, i: number) => number | void,
    ombre = true,
  ) => {
    const s = garde(new THREE.InstancedMesh(garde(g), m, n));
    for (let i = 0; i < n; i++) {
      o3.position.set(0, 0, 0);
      o3.rotation.set(0, 0, 0);
      o3.scale.set(1, 1, 1);
      const c = place(o3, i);
      o3.updateMatrix();
      s.setMatrixAt(i, o3.matrix);
      s.setColorAt(i, new THREE.Color(c ?? 0xffffff));
    }
    s.castShadow = s.receiveShadow = ombre;
    parent.add(s);
    return s;
  };
  const mat = (metalness: number, roughness: number, envMapIntensity = 1.2) =>
    garde(
      new THREE.MeshStandardMaterial({ color: 0xffffff, metalness, roughness, envMapIntensity }),
    );
  const fil = mat(0.6, 0.42),
    laque = mat(0, 0.12, 1.5),
    metal = mat(1, 0.22, 1.5);
  const OR = 0xe0a04c;

  // Cordelière torsadée au bord de la boîte et du couvercle
  const corde = () => {
    const c = chemin(420, -0.0015);
    return grille(
      420,
      8,
      (u, v) => {
        const i = Math.round(u * 420) % 420,
          q = c[i],
          a = v * 2 * Math.PI,
          r = 0.0052 * (1 + 0.3 * Math.cos(2 * a - (i / 420) * 2 * Math.PI * 105)),
          n = r * Math.cos(a);
        return [q.x + n * Math.sin(q.a), q.y - n * Math.cos(q.a), r * Math.sin(a)];
      },
      true,
    );
  };
  const fild = garde(
    new THREE.MeshStandardMaterial({
      color: OR,
      metalness: 0.75,
      roughness: 0.38,
      envMapIntensity: 1.4,
    }),
  );
  const g = corde();
  pose(boite, g, fild, [0, 0, HB - 0.012]);
  pose(pivot, g, fild, [0, yc, 0.014]);

  // Surpiqûres au fil d'or
  const pts = chemin(132, -0.0008);
  const piqure = (parent: THREE.Object3D, y: number, z: number) =>
    essaim(
      parent,
      new THREE.SphereGeometry(1, 6, 5),
      fil,
      132,
      (o, i) => {
        o.position.set(pts[i].x, pts[i].y + y, z);
        o.rotation.z = pts[i].a;
        o.scale.set(0.0062, 0.0016, 0.0017);
        return OR;
      },
      false,
    );
  piqure(boite, 0, HB - 0.032);
  piqure(boite, 0, 0.022);
  piqure(pivot, yc, 0.034);

  // Charnières à trois anneaux, vis du fermoir
  essaim(boite, new THREE.CylinderGeometry(0.0105, 0.0105, 0.03, 14), metal, 6, (o, i) => {
    o.position.set((i < 3 ? -0.2 : 0.2) + ((i % 3) - 1) * 0.032, D / 2 + 0.006, HB + 0.002);
    o.rotation.z = Math.PI / 2;
    return OR;
  });
  essaim(boite, new THREE.SphereGeometry(0.0036, 10, 6), metal, 4, (o, i) => {
    o.position.set(i % 2 ? 0.03 : -0.03, -D / 2 - 0.0065, HB - 0.045 + (i < 2 ? 0.022 : -0.022));
    return 0xf2c37a;
  });
  // Languette du fermoir : elle se soulève avant le couvercle
  const languette = new THREE.Group();
  languette.position.set(0, yc - D / 2 - 0.004, 0.03);
  pivot.add(languette);
  pose(languette, new THREE.BoxGeometry(0.03, 0.005, 0.066), or, [0, -0.004, -0.03]);
  pose(
    languette,
    new THREE.CylinderGeometry(0.006, 0.006, 0.04, 12),
    or,
    [0, -0.003, 0.003],
    [0, 0, Math.PI / 2],
  );

  // Alliance perlée sur ses deux bords
  essaim(boite, new THREE.SphereGeometry(0.0021, 8, 6), metal, 156, (o, i) => {
    const bord = i % 2 ? 1 : -1,
      a = (Math.floor(i / 2) / 78) * 2 * Math.PI;
    o3.position.set(0.1145 * Math.cos(a), bord * 0.0215, 0.1145 * Math.sin(a));
    o.position.applyEuler(new THREE.Euler(rad(-6), 0.3, rad(4)));
    o.position.add(new THREE.Vector3(-0.125, 0.045, HB - 0.006));
    return 0xf0b765;
  });
  // Petits diamants sertis de chaque côté de la bague
  for (let i = 0; i < 12; i++) {
    const c = i < 6 ? 1 : -1,
      a = Math.PI / 2 + c * (0.36 + (i % 6) * 0.135),
      s = 0.3 - (i % 6) * 0.022;
    const m = pose(
      bague,
      p.pierre,
      p.diamant,
      [0.1 * Math.cos(a), 0, 0.1 * Math.sin(a)],
      [0, Math.PI / 2 - a, 0],
      false,
    );
    m.scale.setScalar(s);
  }

  // Collier de perles posé sur le plateau : louloua veut dire perle
  const fildeperles = new THREE.CatmullRomCurve3(
    [
      [-0.97, 0.12],
      [-0.84, -0.06],
      [-0.7, -0.08],
      [-0.66, -0.26],
      [-0.52, -0.42],
      [-0.36, -0.47],
      [-0.2, -0.6],
      [-0.02, -0.58],
    ].map(([x, y]) => new THREE.Vector3(x, y, 0)),
  );
  const nacre = mat(0.05, 0.16, 1.7);
  essaim(racine, new THREE.SphereGeometry(1, 20, 14), nacre, 46, (o, i) => {
    const r = 0.0125 + 0.0075 * Math.sin((Math.PI * i) / 45);
    fildeperles.getPointAt(i / 45, o.position);
    o.position.z = 0.0215 + r;
    o.scale.setScalar(r);
    return [0xfff2e2, 0xffe9e0, 0xf6efe6][i % 3];
  });

  // Émaux kabyles sertis dans le plateau et perlage du bord
  const EMAIL = [0x0b4fa8, 0x0f8a5f, 0xd2452a, 0xe3a51c];
  essaim(racine, new THREE.SphereGeometry(1, 18, 10), laque, 32, (o, i) => {
    const a = ((i + 0.5) / 32) * 2 * Math.PI;
    o.position.set(0.795 * Math.cos(a), 0.795 * Math.sin(a), 0.021);
    o.rotation.z = a;
    o.scale.set(0.026, 0.015, 0.0085);
    return EMAIL[i % 4];
  });
  essaim(racine, new THREE.TorusGeometry(1, 0.11, 8, 28), metal, 32, (o, i) => {
    const a = ((i + 0.5) / 32) * 2 * Math.PI;
    o.position.set(0.795 * Math.cos(a), 0.795 * Math.sin(a), 0.0225);
    o.rotation.z = a;
    o.scale.set(0.028, 0.017, 0.022);
    return 0xe9b566;
  });
  essaim(racine, new THREE.SphereGeometry(0.0085, 10, 7), metal, 200, (o, i) => {
    const a = (i / 200) * 2 * Math.PI;
    o.position.set(1.062 * Math.cos(a), 1.062 * Math.sin(a), 0.0685);
    return 0xd99f52;
  });

  // Gouttes de rosée sur le plateau
  const rosee = garde(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.02,
      metalness: 0,
      envMapIntensity: 3,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  essaim(
    racine,
    new THREE.SphereGeometry(1, 12, 8),
    rosee,
    34,
    (o, i) => {
      const [x, y] = [
        [-0.6, 0.02],
        [0.72, -0.6],
        [0.45, -0.68],
      ][i % 3];
      const r = entre(0.003, 0.0085);
      o.position.set(x + entre(-0.17, 0.17), y + entre(-0.17, 0.17), 0.0215);
      o.scale.set(r, r, r * 0.6);
    },
    false,
  );

  return { languette };
}
