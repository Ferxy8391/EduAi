import { z } from "zod";
import { englishLevels } from "../auth/auth.types";

export const adminUserUpdateSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100).optional(),
    email: z
      .string()
      .trim()
      .email()
      .max(254)
      .transform((email) => email.toLowerCase())
      .optional(),
    englishLevel: z.enum(englishLevels).optional(),
    role: z.enum(["user", "admin"]).optional(),
    isActive: z.boolean().optional()
  })
  .refine((input) => Object.keys(input).length > 0, {
    message: "En az bir güncelleme alanı gönderilmelidir."
  });

export const createStudentSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((email) => email.toLowerCase()),
  englishLevel: z.enum(englishLevels)
  ,
  temporaryPassword: z.string().min(8).max(72).optional(),
  isActive: z.boolean().optional(),
  forceChangePassword: z.boolean().optional()
});

export const resetPasswordSchema = z.object({
  temporaryPassword: z
    .string()
    .min(8)
    .max(72)
    .optional()
});

export const adminUserListSchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(["all", "active", "inactive"]).default("all"),
  role: z.enum(["all", "user", "admin"]).default("all"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20)
});
