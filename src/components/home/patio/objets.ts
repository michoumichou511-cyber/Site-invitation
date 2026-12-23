// Les vrais objets 3D du patio : téléphone, main, pétales, lueurs, gouttes de la fontaine.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { halo, masqueEcran, photo } from "./matiere";

const alea = (i: number, k: number) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5;
  return s - Math.floor(s);
};
const borne = (x: number) => Math.min(1, Math.max(0, x));
const doux = (a: number, b: number, x: number) => {
  const t = borne((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Éclairage chaud du patio, réfléchi sur le métal et le verre du téléphone. */
function reflets(gl: THREE.WebGLRenderer) {
  const env = new THREE.Scene();
  env.background = new THREE.Color("#1a120c");
  const lampes: [number, number, number, string, number][] = [
    [0, 6, 3, "#fff1dd", 9],
    [-6, 0, 2, "#ffb060", 7],
    [6, 1, 1, "#ffe0b0", 5],
  ];
  for (const [x, y, z, c, k] of lampes) {
    const b = new THREE.Mesh(
      new THREE.PlaneGeometry(4, 4),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(c).multiplyScalar(k),
        side: THREE.DoubleSide,
      }),
    );
    b.position.set(x, y, z);
    b.lookAt(0, 0, 0);
    env.add(b);
  }
  const pm = new THREE.PMREMGenerator(gl);
  const t = pm.fromScene(env, 0.03).texture;
  pm.dispose();
  return t;
}

const ECRAN = [1.2, 2.56] as const;
/** Moments du geste, en secondes : la main arrive, touche, l'enveloppe laisse place à l'invitation, elle repart. */
const TOUCHE = 0.95;

export type Tel = Awaited<ReturnType<typeof telephone>>;
/** Téléphone du site, et la main au henné qui ouvre l'invitation. */
export async function telephone(gl: THREE.WebGLRenderer, urlMain: string) {
  const g = new THREE.Group();
  const [gltf, tMain] = await Promise.all([
    new GLTFLoader().loadAsync("/models/iphone.glb"),
    photo(gl, urlMain, false),
  ]);
  gltf.scene.updateWorldMatrix(true, true);
  const env = reflets(gl);
  const M = (o: THREE.MeshStandardMaterialParameters) =>
    new THREE.MeshStandardMaterial({ envMap: env, metalness: 0.9, roughness: 0.35, ...o });
  const mats: Record<string, THREE.Material> = {
    frame: M({ color: "#8a7a66" }),
    keys: M({ color: "#8a7a66" }),
    front: M({ color: "#07070b", metalness: 0.2, roughness: 0.12 }),
    back: M({ color: "#3c3b42", metalness: 0.3 }),
    island: new THREE.MeshBasicMaterial({ color: "#000" }),
  };
  for (const n of Object.keys(mats)) {
    const o = gltf.scene.getObjectByName("iph_" + n);
    const m = [o, ...(o?.children ?? [])].find((c) => (c as THREE.Mesh)?.isMesh) as
      THREE.Mesh | undefined;
    if (!m) continue;
    const geo = toCreasedNormals(m.geometry, 0.698);
    geo.applyMatrix4(m.matrixWorld);
    geo.rotateX(Math.PI / 2);
    g.add(new THREE.Mesh(geo, mats[n]));
  }
  // deux écrans superposés : l'enveloppe fermée, puis l'invitation ouverte
  const alphaMap = masqueEcran();
  const ecran = (z: number) => {
    // une image dès le départ : sinon la matière serait recompilée au moment de l'afficher
    const m = new THREE.MeshBasicMaterial({
      map: alphaMap,
      alphaMap,
      transparent: true,
      depthWrite: false,
    });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(...ECRAN), m);
    p.position.z = z;
    p.visible = false;
    g.add(p);
    return p as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  };
  const ferme = ecran(0.0752);
  const ouvert = ecran(0.0756);
  const onde = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: halo([
        [0, "rgba(255,240,210,.35)"],
        [0.55, "rgba(255,226,170,0)"],
        [0.8, "rgba(255,226,170,.9)"],
        [1, "rgba(255,226,170,0)"],
      ]),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  onde.position.set(0, -0.3, 0.078);
  g.add(onde);
  // la main : le bout de l'index est l'origine, elle pivote autour de lui
  const TM = 3.9;
  const main = new THREE.Mesh(
    new THREE.PlaneGeometry(TM, TM).translate(TM * 0.342, -TM * 0.418, 0),
    // toujours devant : la table ne doit pas couper le bras
    new THREE.MeshBasicMaterial({ map: tMain, transparent: true, depthTest: false }),
  );
  main.renderOrder = 3;
  g.add(main);
  g.visible = false;

  return {
    g,
    montre(a: THREE.Texture | undefined, b: THREE.Texture | undefined) {
      for (const [p, t] of [
        [ferme, a],
        [ouvert, b],
      ] as const) {
        p.visible = Boolean(t);
        if (t) p.material.map = t;
      }
    },
    /** `s` : secondes depuis que le téléphone est debout ; Infinity : geste déjà fait. */
    geste(s: number, large: boolean) {
      const vient = 1 - Math.pow(1 - borne(s / 0.85), 3);
      const part = doux(1.25, 2, s);
      const presse = doux(0.8, TOUCHE, s) * (1 - doux(TOUCHE + 0.06, 1.25, s));
      const loin = 1 - vient + part;
      main.visible = s > 0 && s < 2;
      main.position.set(loin * 1.5, -0.3 - loin * 2.9, 0.2 - presse * 0.1 + loin * 0.5);
      main.rotation.set(0, 0, (large ? -0.42 : -0.2) - loin * 0.25);
      main.scale.setScalar(1 - presse * 0.012);
      const v = borne((s - TOUCHE) / 0.7);
      onde.visible = v > 0 && v < 1;
      onde.scale.setScalar(0.25 + (1 - Math.pow(1 - v, 3)) * 1.5);
      onde.material.opacity = (1 - v) * 0.9;
      ouvert.material.opacity = doux(TOUCHE + 0.03, TOUCHE + 0.4, s);
      // l'invitation se lit : elle défile doucement, puis remonte
      const m = ouvert.material.map;
      if (m) {
        const im = m.image as ImageBitmap;
        m.repeat.y = Math.min(1, (im.width * (ECRAN[1] / ECRAN[0])) / im.height);
        const lu = s === Infinity ? 0 : 0.5 - 0.5 * Math.cos(Math.max(0, s - 2.4) / 3.4);
        m.offset.y = (1 - m.repeat.y) * (1 - lu);
      }
      return presse;
    },
  };
}

/** Pétales (ou confettis) : de vraies petites pièces courbes qui tournent en tombant. */
export function petales(n: number) {
  const f = new THREE.Shape();
  f.moveTo(0, -0.05);
  f.bezierCurveTo(0.045, -0.03, 0.04, 0.045, 0, 0.055);
  f.bezierCurveTo(-0.04, 0.045, -0.045, -0.03, 0, -0.05);
  const geo = new THREE.ShapeGeometry(f, 6);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getX(i) ** 2 * 9 + p.getY(i) ** 2 * 3);
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({
    side: THREE.DoubleSide,
    emissive: "#8a7f70",
  });
  const o = new THREE.InstancedMesh(geo, mat, n);
  o.frustumCulled = false;
  const M = new THREE.Object3D();
  const c = new THREE.Color();
  let teinte = "";
  return {
    o,
    teinte(t: readonly string[]) {
      if (teinte === t.join()) return;
      teinte = t.join();
      for (let i = 0; i < n; i++) o.setColorAt(i, c.set(t[i % t.length]));
      if (o.instanceColor) o.instanceColor.needsUpdate = true;
    },
    /** `salle` : place de la salle visitée (les pétales la suivent), ou null dans le patio. */
    bouge(t: number, salle: { x: number; y: number } | null) {
      for (let i = 0; i < n; i++) {
        const v = 0.14 + alea(i, 4) * 0.16;
        const H = salle ? 3.2 : 7.6;
        const y = H - ((alea(i, 2) * H + t * v) % H);
        const vent = Math.sin(t * 0.6 + i) * 0.22;
        if (salle)
          M.position.set(
            salle.x + (alea(i, 1) - 0.5) * 3.8 + vent,
            salle.y + y,
            -2.75 - alea(i, 3) * 2,
          );
        else M.position.set((alea(i, 1) - 0.5) * 5.4 + vent, y, 0.5 + alea(i, 3) * 7.5);
        M.rotation.set(t * v * 6 + i, t * v * 4 + i * 2, Math.sin(t * 0.8 + i));
        M.scale.setScalar(salle ? 0.62 : 1.1);
        M.updateMatrix();
        o.setMatrixAt(i, M.matrix);
      }
      o.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Lueurs qui montent dans l'air du soir et gouttes du jet d'eau. */
export function poussieres(n: number, gouttes: number) {
  const faire = (k: number, taille: number, couleur: string, opacity: number) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(k * 3), 3));
    const p = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        map: halo(),
        size: taille,
        color: couleur,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity,
      }),
    );
    p.frustumCulled = false;
    return p;
  };
  const lueurs = faire(n, 0.13, "#ffffff", 0.7);
  const jet = faire(gouttes, 0.045, "#cfeaff", 0.75);
  return {
    lueurs,
    jet,
    bouge(t: number) {
      const a = lueurs.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < n; i++)
        a.setXYZ(
          i,
          (alea(i, 1) - 0.5) * 5.6 + Math.sin(t / 2.4 + i) * 0.15,
          (alea(i, 2) * 8 + t * 0.12 * (0.5 + alea(i, 4))) % 8,
          0.4 + alea(i, 3) * 8,
        );
      a.needsUpdate = true;
      const b = jet.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < gouttes; i++) {
        const v = (alea(i, 5) + t * 1.15) % 1;
        const r = v * (0.1 + alea(i, 6) * 0.26);
        const w = i * 2.4;
        b.setXYZ(i, Math.cos(w) * r, 0.52 + 1.7 * v * (1 - v), 3.1 + Math.sin(w) * r);
      }
      b.needsUpdate = true;
    },
  };
}
