/** Mots qui suivent le nom des familles dans une phrase d'invitation. */
const AFTER =
  /^(دعوت\S*|بدعوت\S*|إلى|لحضور|لمشارك\S*|للاحتفال|إعلام\S*|بإعلام\S*|أن|بأن|ب?مشارك\S*)$/;

/**
 * « عائلتي بن سعيد ومسلي », tiré de la phrase écrite par le client (« يسعد عائلتي … دعوتكم … »).
 * Rien n'est deviné : si la phrase a une autre tournure, on renvoie null.
 */
export function familiesFromHosts(hosts: string | undefined): string | null {
  const words = (hosts ?? "").trim().split(/\s+/);
  const at = words.findIndex((w) => /^(عائلة|عائلتي|عائلتا|آل)$/.test(w));
  if (at < 0) return null;
  const end = words.findIndex((w, i) => i > at && AFTER.test(w));
  if (end < at + 2 || end - at > 8) return null;
  // Après « من », le duel s'écrit « عائلتي ».
  const kind = words[at] === "عائلتا" ? "عائلتي" : words[at];
  return [kind, ...words.slice(at + 1, end)].join(" ");
}
