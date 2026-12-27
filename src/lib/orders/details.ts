import type { EVENT_TYPES } from "@/db/schema";

type EventType = (typeof EVENT_TYPES)[number];

/** Fêtes de couple : deux prénoms obligatoires et des parents de chaque côté. */
export const COUPLE_EVENTS: readonly string[] = [
  "mariage",
  "fiancailles",
  "khotba",
  "henne",
  "tasdira",
  "walima",
] satisfies EventType[];

/** Fêtes où l'on nomme les parents de la personne à l'honneur (un seul champ). */
const ONE_FAMILY: readonly string[] = [
  "naissance",
  "aqiqa",
  "circoncision",
  "reussite",
] satisfies EventType[];

/** Précisions proposées selon la fête. Le repère et la date limite le sont toujours. */
export function detailFields(eventType: string) {
  const couple = COUPLE_EVENTS.includes(eventType);
  const isPrivate = eventType !== "entreprise";
  return {
    parentsFirst: couple || ONE_FAMILY.includes(eventType),
    parentsSecond: couple,
    audience: isPrivate,
    children: isPrivate,
    noPhotos: isPrivate,
    age: eventType === "anniversaire",
    endTime: eventType === "anniversaire",
    studies: eventType === "reussite",
  };
}

/** Date du jour à Alger (AAAA-MM-JJ). */
export const todayInAlgiers = () => new Date(Date.now() + 3_600_000).toISOString().slice(0, 10);

/** Date du premier moment (AAAA-MM-JJ), ou "" s'il n'y en a pas. */
export const firstDate = (events: { date: string }[]) => events.map((e) => e.date).sort()[0] ?? "";
