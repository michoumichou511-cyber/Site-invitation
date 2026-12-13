import { z } from "zod";
import { baseConfigSchema } from "../../engine/config";

/** Champs modifiables du modèle Parchemin du désert. */
export const schema = baseConfigSchema.extend({
  variant: z.enum(["classique"]).default("classique"),
});
