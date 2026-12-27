// Chambres et écrans en mémoire : deux au plus, préparés avant d'être montrés.
import * as THREE from "three";
import { texture } from "../patio/matiere";
import { imageLieu, souffle, type Maison, type Sens } from "./donnees";
import { ecranAuNom, photoLieu } from "./images";
import { communs, monteLieu, type Communs } from "./lieux";
import { flammes, type Echelle } from "./vie";

export type Paire = readonly [THREE.Texture, THREE.Texture];
export type Chambre = {
  /** Posé sur sa porte par la scène. */
  g: THREE.Group;
  k: { value: number };
  t: THREE.Texture;
  /** Absents tant qu'ils se dessinent : la porte s'ouvre sans eux, le téléphone s'allume ensuite. */
  ecrans?: Paire;
};
type Options = {
  gl: THREE.WebGLRenderer;
  sc: THREE.Scene;
  cam: THREE.Camera;
  m: Maison;
  c: Communs;
  px: Echelle;
  ids: readonly string[];
  ecrans: readonly (readonly [string, string])[];
  langue: "fr" | "ar";
  prenom: () => string;
  trajets: readonly { M: THREE.Matrix4 }[];
  nettete: number;
};

/** Libère formes, matières et images d'un groupe (la mémoire d'un téléphone est comptée). */
export function vider(g: THREE.Object3D) {
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    for (const x of [m.material].flat()) {
      const u = x as (THREE.ShaderMaterial & { map?: THREE.Texture }) | undefined;
      for (const v of Object.values(u?.uniforms ?? {}))
        if ((v?.value as THREE.Texture | undefined)?.isTexture)
          (v.value as THREE.Texture).dispose();
      u?.map?.dispose();
      u?.dispose();
    }
  });
  g.clear();
}

export function chambres(op: Options) {
  const { gl, sc, cam, m, ids } = op;
  let mort = false;
  let sens: Sens = "p";
  const pretes: (Chambre | undefined)[] = [];
  const enCours = new Map<number, { p: Promise<void> }>();

  async function deuxEcrans(i: number): Promise<Paire> {
    // l'écran du téléphone 3D fait moins de la moitié de la hauteur de la fenêtre : une image longue
    // plus fine que cela arrêtait la carte graphique 200 ms sans rien ajouter à l'œil
    const L = innerHeight * op.nettete > 1400 ? 1080 : 720;
    const r: THREE.Texture[] = [];
    for (const [k, face] of (["ferme", "ouvert"] as const).entries()) {
      const cle = `${ids[i]}.${op.langue}`;
      r.push(texture(gl, await ecranAuNom(op.ecrans[i][k], cle, face, op.prenom(), L)));
      await souffle();
    }
    return r as unknown as Paire;
  }
  const libere = (q: Chambre) => {
    sc.remove(q.g);
    vider(q.g);
    q.t.dispose();
    q.ecrans?.forEach((t) => t.dispose());
  };
  function prepare(i: number) {
    const deja = enCours.get(i);
    if (deja) return deja.p;
    const mien = { p: Promise.resolve() };
    const perime = () => mort || enCours.get(i) !== mien;
    enCours.set(i, mien);
    mien.p = (async () => {
      const lieu = m.chambres[ids[i]]!;
      const t = await photoLieu(gl, imageLieu(ids[i], sens));
      await souffle();
      // la lumière de la porte et le passage du seuil ne concernent que la cour
      const { te, sou } = op.c;
      const { g, k } = monteLieu(
        lieu,
        lieu.vues[sens],
        t,
        { ...communs(), te, sou },
        { relief: 0.8, chambre: true },
      );
      op.trajets[i].M.decompose(g.position, g.quaternion, g.scale);
      if (lieu.flammes?.length) g.add(flammes(lieu.flammes, op.c, op.px));
      const q: Chambre = { g, k, t };
      // oubliée ou écran tourné pendant le chargement
      if (perime()) return libere(q);
      // préparée d'avance par la carte graphique : aucun arrêt quand la porte s'ouvre
      await gl.compileAsync(g, cam, sc).catch(() => {});
      if (perime()) return libere(q);
      g.visible = false;
      sc.add(g);
      pretes[i] = q;
      const ecrans = await deuxEcrans(i);
      if (perime() || pretes[i] !== q) ecrans.forEach((x) => x.dispose());
      else q.ecrans = ecrans;
    })();
    // réseau coupé : on oublie tout, on réessaiera
    mien.p.catch(() => {
      if (perime()) return;
      enCours.delete(i);
      const q = pretes[i];
      if (q) libere(q);
      pretes[i] = undefined;
    });
    return mien.p;
  }

  return {
    pretes,
    prepare,
    /** Paysage ou portrait : les chambres de l'autre format sont oubliées. */
    format(s: Sens) {
      if (s === sens) return false;
      sens = s;
      enCours.clear();
      pretes.forEach((q, i) => {
        if (q) libere(q);
        pretes[i] = undefined;
      });
      return true;
    },
    garde(liste: number[]) {
      for (const i of [...enCours.keys()])
        if (!liste.includes(i)) {
          enCours.delete(i);
          const q = pretes[i];
          if (q) libere(q);
          pretes[i] = undefined;
        }
    },
    /** Le visiteur a changé de prénom : les invitations déjà prêtes sont refaites. */
    async renomme() {
      for (let i = 0; i < ids.length; i++) {
        const q = pretes[i];
        if (!q) continue;
        const e = await deuxEcrans(i).catch(() => null);
        if (!e) continue;
        if (mort || pretes[i] !== q) e.forEach((t) => t.dispose());
        else {
          q.ecrans?.forEach((t) => t.dispose());
          q.ecrans = e;
        }
      }
    },
    /** Le reste arrive dans le cache du navigateur, sans toucher à la carte graphique. */
    async avance() {
      for (let i = 0; i < ids.length && !mort; i++) {
        if (!m.chambres[ids[i]]) continue;
        for (const u of [imageLieu(ids[i], sens), ...op.ecrans[i]])
          await fetch(u, { priority: "low" })
            .then((r) => r.blob())
            .catch(() => {});
      }
    },
    detruit() {
      mort = true;
      pretes.forEach((q) => q && libere(q));
      pretes.length = 0;
    },
  };
}
