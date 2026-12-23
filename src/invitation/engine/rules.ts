import type { RsvpState } from "./types";

const DAY = 86_400_000;

/** Démos du catalogue : la date affichée est aujourd'hui + 60 jours (même heure)… */
export const DEMO_OFFSET_DAYS = 60;

/** Mois et jour du calendrier musulman (calcul tabulaire, à un jour près). */
function hijri(ms: number) {
  let l = Math.floor(ms / DAY) + 2_440_588 - 1_948_440 + 10_632;
  const n = Math.floor((l - 1) / 10_631);
  l = l - 10_631 * n + 354;
  const j =
    Math.floor((10_985 - l) / 5316) * Math.floor((50 * l) / 17_719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15_238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17_719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15_238 * j) / 43) +
    29;
  const mois = Math.floor((24 * l) / 709);
  return { mois, jour: l - Math.floor((709 * mois) / 24) };
}

/** … sauf pendant le Ramadan, où l'on ne fait pas de fête : on passe une semaine après l'Aïd. */
export function demoDate(now: number) {
  let d = now + DEMO_OFFSET_DAYS * DAY;
  for (let h = hijri(d); h.mois === 9 || (h.mois === 10 && h.jour < 8); h = hijri(d)) d += DAY;
  return d;
}

export const isDemoSlug = (slug: string) => slug.startsWith("demo-");

/**
 * Décale les moments d'une démo pour que le premier tombe à la date de démonstration (60 jours, hors Ramadan),
 * en gardant l'heure et les écarts entre moments.
 */
export function shiftDemoDates<T extends { startsAt: number; endsAt: number | null }>(
  events: T[],
  now: number,
): T[] {
  if (events.length === 0) return events;
  const first = Math.min(...events.map((e) => e.startsAt));
  const target = new Date(demoDate(now));
  const firstDate = new Date(first);
  target.setUTCHours(
    firstDate.getUTCHours(),
    firstDate.getUTCMinutes(),
    firstDate.getUTCSeconds(),
    0,
  );
  const delta = target.getTime() - first;
  return events.map((e) => ({
    ...e,
    startsAt: e.startsAt + delta,
    endsAt: e.endsAt === null ? null : e.endsAt + delta,
  }));
}

/** L'événement est passé quand le dernier moment est terminé (ou commencé depuis 12 h sans fin). */
export function isEventPast(events: { startsAt: number; endsAt: number | null }[], now: number) {
  if (events.length === 0) return false;
  const end = Math.max(...events.map((e) => e.endsAt ?? e.startsAt + 12 * 3_600_000));
  return now > end;
}

export function rsvpState(input: {
  sectionEnabled: boolean;
  published: boolean;
  rsvpOpen: boolean;
  deadline: number | null;
  isPast: boolean;
  now: number;
}): RsvpState {
  if (!input.sectionEnabled) return { kind: "off" };
  if (!input.published) return { kind: "preview" };
  if (input.isPast) return { kind: "past" };
  if (!input.rsvpOpen) return { kind: "off" };
  if (input.deadline !== null && input.now > input.deadline)
    return { kind: "deadline", deadline: input.deadline };
  return { kind: "open" };
}

/** Places acceptées pour une réponse : 0 si absent, sinon entre 1 et le maximum du lien. */
export function clampSeats(answer: "oui" | "non" | "peut_etre", seats: number, max: number) {
  if (answer === "non") return 0;
  return Math.min(Math.max(1, Math.trunc(seats)), max);
}

export type CountdownParts = { days: number; hours: number; minutes: number; seconds: number };

export function countdownParts(target: number, now: number): CountdownParts | null {
  const ms = target - now;
  if (ms <= 0) return null;
  return {
    days: Math.floor(ms / DAY),
    hours: Math.floor((ms % DAY) / 3_600_000),
    minutes: Math.floor((ms % 3_600_000) / 60_000),
    seconds: Math.floor((ms % 60_000) / 1000),
  };
}
