/**
 * Exporte les formes de l'écrin codé (three.js) pour que Blender calcule sa lumière.
 * Usage : esbuild --bundle --platform=node scripts/ecrin_formes.ts puis `node <sortie> <dossier>`.
 */
import { writeFileSync } from "node:fs";
import * as THREE from "three";
import { construireBoite } from "../src/invitation/voyage/ecrin3d-boite";
import { construireDecor } from "../src/invitation/voyage/ecrin3d-decor";
import { construireDetails } from "../src/invitation/voyage/ecrin3d-details";
import type { Atelier } from "../src/invitation/voyage/ecrin3d-outils";

const racine = new THREE.Group();
const vide = { value: null };
const atelier: Atelier = {
  garde: (x) => x,
  pose: (parent, g, m, p = [0, 0, 0], r = [0, 0, 0]) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(p[0], p[1], p[2]);
    o.rotation.set(r[0], r[1], r[2]);
    parent.add(o);
    return o;
  },
  racine,
  arriere: new THREE.Group(),
  ciel: new THREE.CubeTexture(),
  commun: { bruit: vide, cuisson: vide, ouvert: { value: 0 } },
};

async function exporter() {
  const piece = await construireBoite(atelier);
  construireDetails(atelier, piece);
  await construireDecor(atelier);
  for (const ouvert of [0, 1]) {
    piece.pivot.rotation.x = -(106 * ouvert * Math.PI) / 180;
    racine.updateMatrixWorld(true);
    const sortie: object[] = [];
    racine.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material as THREE.MeshStandardMaterial;
      if (m.transparent || !m.color) return;
      const g = o.geometry as THREE.BufferGeometry;
      const pos = g.getAttribute("position"),
        v = new THREE.Vector3(),
        mat = new THREE.Matrix4();
      const p: number[] = [],
        idx: number[] = [];
      const n = o instanceof THREE.InstancedMesh ? o.count : 1;
      for (let k = 0; k < n; k++) {
        mat.copy(o.matrixWorld);
        if (o instanceof THREE.InstancedMesh) {
          const im = new THREE.Matrix4();
          o.getMatrixAt(k, im);
          if (Math.abs(im.determinant()) < 1e-14) continue;
          mat.multiply(im);
        }
        const base = p.length / 3;
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(mat);
          p.push(+v.x.toFixed(5), +v.y.toFixed(5), +v.z.toFixed(5));
        }
        const ix = g.index;
        for (let i = 0; i < (ix ? ix.count : pos.count); i++)
          idx.push(base + (ix ? ix.getX(i) : i));
      }
      if (!idx.length) return;
      const c = o.userData.cuisson as number | undefined;
      sortie.push({
        p,
        idx,
        c,
        uv: c === undefined ? undefined : Array.from(g.getAttribute("uv").array),
        rgb: m.color.toArray(),
        metal: m.metalness ?? 0,
      });
    });
    writeFileSync(`${process.argv[2]}/formes-${ouvert}.json`, JSON.stringify(sortie));
    console.log(ouvert, sortie.length);
  }
}
void exporter();
