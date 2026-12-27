// Reflets du téléphone flottant, calculés une fois pour toutes par studio() (PhoneShowcase3D) et enregistrés.
// Les calculer sur place demandait de compiler de gros programmes graphiques : la page s'arrêtait 2 s.
// Si l'éclairage de studio() ou studio.hdr change, relever à nouveau la texture et refaire le fichier.
import * as THREE from "three";

const L = 768;
const H = 1024;
const N = L * H;
/** Codage : 96 pas par doublement de lumière (écart maximal de 0,4 %, invisible). */
const PAS = 96;
const souffle = () => new Promise<void>((ok) => setTimeout(ok, 0));

/** Texture prête à servir de `scene.environment`. Échoue si le navigateur ne sait pas lire le fichier. */
export async function refletsTelephone() {
  const r = await fetch("/hdr/reflets-telephone.bin");
  if (!r.ok || !r.body) throw new Error("reflets");
  const lu = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const o = new Uint8Array(lu);
  if (o.length !== N * 6) throw new Error("reflets");
  // vert, puis rouge et bleu en écart au vert ; chaque point en écart à ses voisins (Paeth)
  const plans: Int16Array[] = [];
  for (let k = 0; k < 3; k++) {
    const c = new Int16Array(N);
    const bas = k * 2 * N;
    for (let y = 0, i = 0; y < H; y++) {
      if (y % 128 === 0) await souffle(); // jamais un long calcul d'un seul bloc
      for (let x = 0; x < L; x++, i++) {
        const g = x ? c[i - 1] : 0;
        const h = y ? c[i - L] : 0;
        const d = x && y ? c[i - L - 1] : 0;
        const dg = Math.abs(h - d);
        const dh = Math.abs(g - d);
        const dd = Math.abs(g + h - 2 * d);
        const e = o[bas + i] | (o[bas + N + i] << 8);
        c[i] = (dg <= dh && dg <= dd ? g : dh <= dd ? h : d) + (e & 1 ? -(e + 1) / 2 : e / 2);
      }
    }
    plans.push(c);
  }
  const [vert, rouge, bleu] = plans;
  const lumiere = Uint16Array.from({ length: 1024 }, (_, i) =>
    THREE.DataUtils.toHalfFloat((2 ** (i / PAS) - 1) / 64),
  );
  await souffle();
  const px = new Uint16Array(N * 4);
  for (let i = 0; i < N; i++) {
    px[i * 4] = lumiere[rouge[i] + vert[i]];
    px[i * 4 + 1] = lumiere[vert[i]];
    px[i * 4 + 2] = lumiere[bleu[i] + vert[i]];
    px[i * 4 + 3] = 15360; // 1 en demi-précision
  }
  const t = new THREE.DataTexture(px, L, H, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = THREE.CubeUVReflectionMapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
