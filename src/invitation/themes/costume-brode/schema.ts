import { z } from "zod";
import { baseConfigSchema } from "../../engine/config";

/** Champs modifiables du modèle Costume brodé. */
export const schema = baseConfigSchema.extend({
  variant: z.enum(["classique"]).default("classique"),
});
