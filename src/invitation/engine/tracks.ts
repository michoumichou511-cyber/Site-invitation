/**
 * Musiques réelles (Pixabay, usage commercial autorisé, ou créées pour le site) : une par modèle, dans public/music/.
 * Détail des morceaux et des auteurs : public/music/CREDITS.md. Un modèle absent d'ici garde
 * la mélodie générée (synth.ts). Un MP3 choisi par le client passe toujours avant.
 */
const TRACKS = new Set([
  "baie-alger",
  "berceau-nuages",
  "bijoux-kabyles",
  "bordeaux-soie",
  "casbah",
  "ciel",
  "ciel-hortensia",
  "costume-brode",
  "emeraude-arche",
  "henne-safran",
  "jardin-andalou",
  "karakou",
  "lettre-arums",
  "lin-champetre",
  "livre-emeraude",
  "marbre-or",
  "menthe-eucalyptus",
  "noir-gala",
  "noir-ivoire",
  "nuit-celeste",
  "nuit-lanternes",
  "pop-diplome",
  "rose-pivoines",
  "rose-poudree",
  "safran-marigold",
  "sauge-orchidee",
  "tulipes-beurre",
  "univers-fete",
  "zellige-tlemcen",
]);

export const defaultTrack = (slug: string): string | null =>
  TRACKS.has(slug) ? `/music/${slug}.mp3` : null;
