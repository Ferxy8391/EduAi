import { z } from "zod";

export const passwordPolicySchema = z.object({
  minimumLength: z.number().int().min(8).max(32),
  requireUppercase: z.boolean(),
  requireLowercase: z.boolean(),
  requireNumber: z.boolean(),
  requireSpecial: z.boolean(),
  forceChangeOnFirstLogin: z.boolean(),
  temporaryPasswordEnabled: z.boolean()
});
