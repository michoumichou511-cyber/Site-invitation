/**
 * Recherche de lieux sans clé ni abonnement : Photon (komoot), sur les données OpenStreetMap.
 * Le lien enregistré reste un lien Google Maps, celui que les invités connaissent.
 */
export type Point = { lat: number; lng: number };
/** `zone` : endroit étendu (parc, ville, rue), dont le centre n'est pas l'entrée de la fête. */
export type Lieu = Point & { nom: string; adresse: string; zone?: boolean };

const PHOTON = "https://photon.komoot.io";
export const ALGER: Point = { lat: 36.7538, lng: 3.0588 };
/** Ouest, sud, est, nord : l'Algérie. */
const ALGERIE = "-8.7,18.9,12,37.4";

type Trait = {
  geometry?: { coordinates?: [number, number] };
  properties?: Record<string, string | undefined> & { extent?: number[] };
};

const PARCS = /^(leisure=(park|garden|nature_reserve)|tourism=(attraction|theme_park))$/;
const TRANSPORT =
  /^(aerialway|railway|public_transport)=|^highway=bus_stop$|^amenity=(parking|parking_entrance|atm|fuel|taxi|bus_station)$/;
const type = (f: Trait) => `${f.properties?.osm_key}=${f.properties?.osm_value}`;

/** Les salles d'abord ; le parc du même nom ensuite ; téléphériques, arrêts et parkings à la fin. */
const rang = (f: Trait) => (TRANSPORT.test(type(f)) ? 2 : PARCS.test(type(f)) ? 1 : 0);

/** Vrai si le point renvoyé peut être loin de l'entrée (type étendu, ou plus de 300 m de large). */
function etendu(f: Trait) {
  const [o, n, e, s] = f.properties?.extent ?? [];
  const metres =
    o === undefined || n === undefined || e === undefined || s === undefined
      ? 0
      : 111_000 * Math.max(Math.abs(n - s), Math.abs(e - o) * Math.cos((n * Math.PI) / 180));
  return PARCS.test(type(f)) || /^(place|boundary|highway)=/.test(type(f)) || metres > 300;
}

export function lireLieu(f: Trait): Lieu | null {
  const [lng, lat] = f.geometry?.coordinates ?? [];
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  const p = f.properties ?? {};
  const rue = [p.housenumber, p.street].filter(Boolean).join(" ");
  const suite = [rue, p.district, p.city ?? p.county, p.state].filter(
    (x, i, tous): x is string => !!x && x !== p.name && tous.indexOf(x) === i,
  );
  const nom = p.name ?? (rue || suite[0] || "");
  return {
    lat,
    lng,
    nom: nom.slice(0, 120),
    adresse: suite.join(", ").slice(0, 200),
    zone: etendu(f),
  };
}

async function demander(chemin: string, signal: AbortSignal): Promise<Lieu[]> {
  const r = await fetch(PHOTON + chemin, { signal, referrerPolicy: "origin" });
  if (!r.ok) throw new Error(`photon ${r.status}`);
  const { features = [] } = (await r.json()) as { features?: Trait[] };
  const vus = new Set<string>();
  return [...features]
    .sort((a, b) => rang(a) - rang(b))
    .map(lireLieu)
    .filter((l): l is Lieu => {
      const cle = l && `${l.nom}|${l.adresse}`; // la base contient parfois le même lieu en double
      return !!cle && !vus.has(cle) && !!vus.add(cle);
    });
}

export function chercherLieux(texte: string, pres: Point, signal: AbortSignal) {
  const q = new URLSearchParams({
    q: texte.slice(0, 120),
    limit: "10",
    lang: "fr",
    bbox: ALGERIE,
    lat: pres.lat.toFixed(3),
    lon: pres.lng.toFixed(3),
  });
  return demander(`/api/?${q}`, signal);
}

export async function lieuAuPoint(p: Point, signal: AbortSignal) {
  const q = new URLSearchParams({ lat: String(p.lat), lon: String(p.lng), lang: "fr" });
  return (await demander(`/reverse?${q}&layer=house&layer=street`, signal))[0] ?? null;
}

export const lienGoogle = (p: Point) =>
  `https://www.google.com/maps/search/?api=1&query=${p.lat.toFixed(6)},${p.lng.toFixed(6)}`;

/** Coordonnées contenues dans un lien de carte (ou un texte « 36.75, 3.05 »), sinon null. */
export function pointDuLien(texte: string): Point | null {
  let t = texte.trim();
  try {
    t = decodeURIComponent(t);
  } catch {}
  const n = String.raw`(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)`;
  const m =
    /!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/.exec(t) ??
    new RegExp(`[?&](?:query|q|ll|destination)=${n}`).exec(t) ??
    new RegExp(`@${n}`).exec(t) ??
    new RegExp(`^${n}$`).exec(t);
  if (!m) return null;
  const p = { lat: Number(m[1]), lng: Number(m[2]) };
  return Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180 ? p : null;
}
