import { z } from "zod";
import { englishLevels } from "./auth.types";

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z
    .string()
    .min(8)
    .max(72)
    .regex(/[a-z]/, "En az bir küçük harf içermelidir")
    .regex(/[A-Z]/, "En az bir büyük harf içermelidir")
    .regex(/\d/, "En az bir rakam içermelidir"),
  englishLevel: z.enum(englishLevels),
  termsAccepted: z.boolean().optional()
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(1).max(72)
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(72),
    newPassword: z
      .string()
      .min(8)
      .max(72)
      .regex(/[a-z]/, "En az bir küçük harf içermelidir")
      .regex(/[A-Z]/, "En az bir büyük harf içermelidir")
      .regex(/\d/, "En az bir rakam içermelidir")
  })
  .refine(
    ({ currentPassword, newPassword }) => currentPassword !== newPassword,
    {
      message: "Yeni şifre geçici şifreden farklı olmalıdır."
    }
  );

export const updatePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(72),
    newPassword: z
      .string()
      .min(8)
      .max(72)
      .regex(/[a-z]/, "En az bir küçük harf içermelidir")
      .regex(/[A-Z]/, "En az bir büyük harf içermelidir")
      .regex(/\d/, "En az bir rakam içermelidir")
  })
  .refine(
    ({ currentPassword, newPassword }) => currentPassword !== newPassword,
    { message: "Yeni şifre mevcut şifreden farklı olmalıdır." }
  );

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  email: z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((email) => email.toLowerCase())
    .optional(),
  profileImageUrl: z.string().trim().url().max(500).nullable().optional(),
  currentPassword: z.string().min(1).max(72).optional()
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type UpdatePasswordInput = z.infer<typeof updatePasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
