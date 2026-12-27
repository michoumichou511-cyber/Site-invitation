// Matières pour three.js : les images arrivent de peintre.js.
import * as THREE from "three";
import { FAIRE, hasard } from "./peinture.js";

export { hasard };

export function bruit() { // une petite texture de hasard remplace les calculs de bruit dans les matières
  const n = 256, r = hasard(33), t = new THREE.DataTexture(Uint8Array.from({ length: n * n }, () => r() * 255), n, n, THREE.RedFormat);
  Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
  return t;
}

function texture(image, srgb, m) {
  const t = new THREE.Texture(image);
  t.flipY = false; // déjà retournée par le Worker
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (m) t.repeat.set(1 / m, 1 / m);
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

// Deux Workers se partagent la liste
export function peindreMatieres(avance) {
  const noms = Object.keys(FAIRE), out = {};
  let faits = 0;
  return new Promise((ok, rate) => {
    for (const k of [0, 1]) {
      const w = new Worker(new URL("./peintre.js", import.meta.url), { type: "module" }), liste = noms.filter((_, i) => i % 2 === k);
      let reste = liste.length;
      w.onerror = (e) => rate(new Error(e.message || "peinture des matières"));
      w.onmessage = ({ data }) => {
        out[data.nom] = { map: texture(data.couleur, true, data.m), ...(data.relief && { bumpMap: texture(data.relief, false, data.m) }) };
        avance?.(++faits / noms.length);
        if (!--reste) w.terminate();
        if (faits === noms.length) ok(out);
      };
      w.postMessage(liste);
    }
  });
}
