import type { PROGRAM_TYPES } from "@/db/schema";
import fr from "../../../messages/fr.json";
import ar from "../../../messages/ar.json";

type ProgramType = (typeof PROGRAM_TYPES)[number];

/**
 * Nom de chaque type de moment dans les deux langues. À lire dans une page serveur puis à passer
 * en prop : le navigateur ne reçoit que les textes de sa langue.
 */
export const PROGRAM_TITLES = Object.fromEntries(
  (Object.keys(fr.order.programTypes) as ProgramType[]).map((type) => [
    type,
    { fr: fr.order.programTypes[type], ar: ar.order.programTypes[type] },
  ]),
) as Record<ProgramType, { fr: string; ar: string }>;
