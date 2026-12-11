import { z } from "zod";
import { baseConfigSchema } from "../../engine/config";

export const schema = baseConfigSchema.extend({
  variant: z.enum(["chocolat"]).default("chocolat"),
});
