// Worker : peint les matières hors de la page, qui reste fluide pendant ce temps.
import { FAIRE } from "./peinture.js";

const image = (c) => createImageBitmap(c, { imageOrientation: "flipY" });
onmessage = async ({ data }) => {
  for (const nom of data) {
    const q = FAIRE[nom](), couleur = await image(q.couleur), relief = q.relief ? await image(q.relief) : null;
    postMessage({ nom, m: q.m, couleur, relief }, relief ? [couleur, relief] : [couleur]);
  }
};
