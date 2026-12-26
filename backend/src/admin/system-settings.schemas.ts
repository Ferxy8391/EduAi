import { z } from "zod";

export const systemSettingsSchema = z.object({
  language: z.enum(["tr", "en"]),
  dailyGoalMinutes: z.number().int().min(5).max(240),
  notificationsEnabled: z.boolean(),
  maintenanceMode: z.boolean()
});
