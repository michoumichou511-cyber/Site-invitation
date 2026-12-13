import { z } from "zod";
import { baseConfigSchema } from "../../engine/config";

/** Champs modifiables du modèle Écrin de velours. */
export const schema = baseConfigSchema.extend({
  variant: z.enum(["classique"]).default("classique"),
});
