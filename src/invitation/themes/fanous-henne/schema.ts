import { z } from "zod";
import { baseConfigSchema } from "../../engine/config";

/** Champs modifiables du modèle Fanous du henné. */
export const schema = baseConfigSchema.extend({
  variant: z.enum(["classique"]).default("classique"),
});
