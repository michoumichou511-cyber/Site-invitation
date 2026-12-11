import { z } from "zod";
import { baseConfigSchema } from "../engine/config";

/** Schéma commun des modèles « scrapbook » (une seule palette par modèle). */
export const scrapSchema = baseConfigSchema.extend({
  variant: z.string().max(30).default("classique"),
});
