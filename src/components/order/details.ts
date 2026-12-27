import type { BaseConfig, Details, I18n } from "@/invitation/engine/config";
import type { PROGRAM_TYPES } from "@/db/schema";
import type { DraftEvent } from "@/lib/orders/draft";
import { detailFields, firstDate } from "@/lib/orders/details";

const ageOf = (text: string) => {
  const age = Number(text);
  return Number.isInteger(age) && age >= 1 && age <= 120 ? age : undefined;
};

/** Moment saisi dans un formulaire : le repère part ensuite dans la config (pas de colonne en base). */
export type MomentDraft = DraftEvent & { landmark?: I18n };

/** Précisions facultatives telles que saisies ("" = non précisé). */
export type DetailsDraft = {
  parents: { first: I18n; second: I18n };
  replyBy: string;
  audience: Details["audience"] | "";
  children: Details["children"] | "";
  noPhotos: boolean;
  age: string;
  endTime: string;
  diploma: I18n;
  institution: I18n;
};

const blank = (): I18n => ({ fr: "", ar: "" });

/** Champs du formulaire, vides pour les brouillons et invitations d'avant ces précisions. */
export function toDetailsDraft(d?: Details): DetailsDraft {
  return {
    parents: { first: d?.parents?.first ?? blank(), second: d?.parents?.second ?? blank() },
    replyBy: d?.replyBy ?? "",
    audience: d?.audience ?? "",
    children: d?.children ?? "",
    noPhotos: d?.noPhotos ?? false,
    age: d?.age ? String(d.age) : "",
    endTime: d?.endTime ?? "",
    diploma: d?.diploma ?? blank(),
    institution: d?.institution ?? blank(),
  };
}

/** Une seule langue remplie : elle sert aussi pour l'autre. */
const both = (t?: I18n): I18n | undefined => {
  const fr = t?.fr.trim() ?? "";
  const ar = t?.ar.trim() ?? "";
  return fr || ar ? { fr: fr || ar, ar: ar || fr } : undefined;
};

function landmarksOf(events: MomentDraft[]) {
  const byVenue = new Map<string, I18n>();
  for (const e of events) {
    const text = both(e.landmark);
    const venue = e.venueName.trim();
    if (text && venue && !byVenue.has(venue)) byVenue.set(venue, text);
  }
  return byVenue.size ? [...byVenue].map(([venue, text]) => ({ venue, text })) : undefined;
}

/**
 * Saisie → config.details. Seuls les champs qui conviennent à la fête sont présents : un champ
 * vidé vaut undefined, un champ non proposé est absent (voir editedConfig).
 */
export function toDetails(
  d: DetailsDraft = toDetailsDraft(),
  events: MomentDraft[],
  eventType: string,
): Details {
  const show = detailFields(eventType);
  return {
    landmarks: landmarksOf(events),
    replyBy: d.replyBy || undefined,
    ...(show.parentsFirst && {
      parents: {
        first: both(d.parents.first),
        ...(show.parentsSecond && { second: both(d.parents.second) }),
      },
    }),
    ...(show.audience && { audience: d.audience || undefined }),
    ...(show.children && { children: d.children || undefined }),
    ...(show.noPhotos && { noPhotos: d.noPhotos || undefined }),
    ...(show.age && { age: ageOf(d.age) }),
    ...(show.endTime && { endTime: d.endTime || undefined }),
    ...(show.studies && { diploma: both(d.diploma), institution: both(d.institution) }),
  };
}

/** Config enregistrée + modifications : ce que l'éditeur ne montre pas est gardé tel quel. */
export function editedConfig(
  stored: Partial<BaseConfig>,
  edited: Record<string, unknown>,
): Record<string, unknown> {
  const details = edited.details as Details | undefined;
  return {
    ...stored,
    ...edited,
    details: {
      ...stored.details,
      ...details,
      parents: { ...stored.details?.parents, ...details?.parents },
    },
  };
}

/** Le repère décrit la salle : les moments au même endroit le partagent. */
export function withLandmark(events: MomentDraft[], index: number, landmark: I18n) {
  const venue = events[index].venueName.trim();
  return events.map((e, i) =>
    i === index || (venue && e.venueName.trim() === venue) ? { ...e, landmark } : e,
  );
}

export type DetailErrors = Partial<Record<"age" | "endTime" | "replyBy", string>>;

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** Erreurs de saisie : clés de traduction sous order.more. `today` au format AAAA-MM-JJ. */
export function detailErrors(
  d: DetailsDraft = toDetailsDraft(),
  events: MomentDraft[],
  eventType: string,
  today: string,
): DetailErrors {
  const show = detailFields(eventType);
  const errors: DetailErrors = {};
  if (show.age && d.age.trim() && !ageOf(d.age)) errors.age = "ageError";
  if (show.endTime && d.endTime && events[0]) {
    // Une soirée peut finir après minuit : au-delà de 14 h de fête, c'est une erreur de saisie.
    const length = (minutes(d.endTime) - minutes(events[0].time) + 1440) % 1440;
    if (length === 0 || length > 14 * 60) errors.endTime = "endTimeError";
  }
  const lastDay = firstDate(events);
  if (d.replyBy && (d.replyBy < today || (lastDay && d.replyBy > lastDay)))
    errors.replyBy = "replyByError";
  return errors;
}

export type ProgramTitles = Record<(typeof PROGRAM_TYPES)[number], I18n>;

/** Nom du premier moment d'un nouveau brouillon. */
export const FIRST_TITLE: I18n = { fr: "La fête", ar: "الحفل" };

/** Nouveau type de moment : son nom dans les deux langues, sauf là où le client a écrit le sien. */
export function retitle(title: I18n, type: keyof ProgramTitles, titles: ProgramTitles): I18n {
  const automatic = new Set(
    [FIRST_TITLE, ...Object.values(titles)].flatMap((name) => [name.fr, name.ar]),
  );
  const pick = (lang: "fr" | "ar") => {
    const typed = title[lang].trim();
    return typed && !automatic.has(typed) ? title[lang] : titles[type][lang];
  };
  return { fr: pick("fr"), ar: pick("ar") };
}
