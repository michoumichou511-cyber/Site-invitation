// Programmes graphiques : confiés tous ensemble et d'avance à la carte, qui les fabrique pendant que le fil
// continue de bâtir. L'image finale est la même ; seule l'attente change.
import * as THREE from "three";

export function programmes(r: THREE.WebGLRenderer, cam: THREE.Camera) {
  r.debug.checkShaderErrors = false; // lire les messages de chaque programme oblige à attendre la carte
  const prepare = (o: THREE.Object3D, scene: THREE.Scene) => void r.compile(o, cam, scene);
  return {
    prepare,
    /** Les ombres ont leurs propres programmes : sans cela, ils se font un par un au premier dessin. */
    prepareOmbres(objets: THREE.Object3D, scene: THREE.Scene) {
      const cotes = {
        [THREE.FrontSide]: THREE.BackSide,
        [THREE.BackSide]: THREE.FrontSide,
        [THREE.DoubleSide]: THREE.DoubleSide,
      };
      const G = new THREE.Group();
      const vus = new Set<string>();
      objets.traverse((x) => {
        const o = x as THREE.InstancedMesh;
        if (!o.isMesh || !o.castShadow) return;
        const m = o.material as THREE.Material & { map?: THREE.Texture | null };
        const p = o.customDepthMaterial as THREE.MeshDepthMaterial | undefined;
        const cle = `${p?.uuid}${m.side}${!!m.map}${!!o.isInstancedMesh}`;
        if (vus.has(cle)) return;
        vus.add(cle);
        const d = p ?? new THREE.MeshDepthMaterial();
        d.side = cotes[m.side];
        d.map = m.map ?? null;
        d.alphaTest = m.alphaTest;
        G.add(
          o.isInstancedMesh
            ? new THREE.InstancedMesh(o.geometry, d, 1)
            : new THREE.Mesh(o.geometry, d),
        );
      });
      // mêmes réglages que la carte d'ombre (sans brume, hors écran), sinon three.js referait les programmes
      const cible = new THREE.WebGLRenderTarget(1, 1);
      const brume = scene.fog;
      scene.fog = null;
      r.setRenderTarget(cible);
      prepare(G, scene);
      r.setRenderTarget(null);
      scene.fog = brume;
      cible.dispose();
    },
    /** Attend que tous les programmes confiés soient prêts. */
    pretes: () =>
      new Promise<void>((ok) => {
        const reste = new Set(r.info.programs as unknown as { isReady(): boolean }[]);
        const voir = () => {
          for (const p of reste) if (p.isReady()) reste.delete(p);
          if (reste.size) setTimeout(voir, 10);
          else ok();
        };
        voir();
      }),
  };
}
