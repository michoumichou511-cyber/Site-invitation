// Le prénom écrit sur l'enveloppe, en haut de la page, se retrouve sur les invitations du patio.
import donnees from "./ecrans.json";

/** Texte effacé de la capture, à réécrire : milieu x et y, largeur mesurée, couleur, modèle, inclinaison, place. */
type Trou = { x: number; y: number; l: number; c: string; m: string; r?: number; p?: number };
type Ecran = { a: string; b?: string; ferme: Trou[]; ouvert: Trou[] };
const ECRANS = donnees as Record<string, Ecran | undefined>;
/** Largeur des captures, en points : toutes les mesures de ecrans.json s'y rapportent. */
const BASE = 360;

const arabe = (s: string) => /[\u0600-\u06ff]/.test(s);
let polices: Promise<unknown> | undefined;
const police = () =>
  (polices ??= Promise.all(
    [
      ["Patio Pinyon", "pinyon"],
      ["Patio Aref", "aref"],
    ].map(async ([nom, f]) =>
      document.fonts.add(await new FontFace(nom, `url(/casbah/${f}.woff2)`).load()),
    ),
  ).catch(() => {
    polices = undefined;
  }));

/**
 * Image d'écran prête pour la carte graphique (retournée verticalement), prénom compris.
 * Sans prénom écrit par le visiteur, on garde ceux de la démonstration.
 */
export async function ecranAuNom(
  url: string,
  cle: string,
  face: "ferme" | "ouvert",
  nom: string,
  largeur: number,
) {
  const [blob] = await Promise.all([fetch(url).then((r) => r.blob()), police()]);
  const im = await createImageBitmap(blob, { resizeWidth: largeur, resizeQuality: "high" });
  const c = document.createElement("canvas");
  c.width = im.width;
  c.height = im.height;
  const x = c.getContext("2d")!;
  x.translate(0, im.height);
  x.scale(1, -1);
  x.drawImage(im, 0, 0);
  im.close();
  const e = ECRANS[cle];
  if (!e) return c;
  const a = nom || e.a;
  // On ne devine pas si le visiteur est le marié ou la mariée : l'autre prénom reste à compléter.
  const b = nom ? "…" : e.b;
  const k = c.width / BASE;
  x.textAlign = "center";
  x.textBaseline = "alphabetic";
  const ecrit = (m: string, u: string, v = "") =>
    m
      .replace("{a}", u)
      .replace("{b}", v)
      .replace("{i}", u[0].toUpperCase())
      .replace("{j}", v[0]?.toUpperCase() ?? "");
  const corps = (t: number, s: string) => {
    x.font = `${t}px ${arabe(s) ? '"Patio Aref"' : '"Patio Pinyon"'}, serif`;
    return x.measureText(s);
  };
  for (const q of e[face]) {
    // même taille que le texte d'origine ; un prénom plus long rétrécit pour tenir
    const avant = ecrit(q.m, e.a, e.b);
    const s = ecrit(q.m, a, b);
    let t = (100 * q.l * k) / corps(100, avant).width;
    const large = corps(t, s).width / k;
    const place = Math.max(q.l, Math.min(q.l * 1.5, q.p ?? 300));
    if (large > place) t *= place / large;
    const n = corps(t, s);
    x.save();
    x.translate(q.x * k, q.y * k);
    x.rotate(q.r ?? 0);
    x.direction = arabe(s) ? "rtl" : "ltr";
    x.fillStyle = q.c;
    x.fillText(s, 0, (n.fontBoundingBoxAscent - n.fontBoundingBoxDescent) / 2);
    x.restore();
  }
  return c;
}
