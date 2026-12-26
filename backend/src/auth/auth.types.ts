export const englishLevels = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

export type EnglishLevel = (typeof englishLevels)[number];
export type UserRole = "user" | "admin";

export interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  englishLevel: EnglishLevel;
  role: UserRole;
  isActive: boolean;
  mustChangePassword: boolean;
  profileImageUrl: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AuthContext {
  userId: number;
  email: string;
  tokenId: string;
  expiresAt: number;
  role: UserRole;
  sessionVersion: number;
}

export interface AuthResult {
  token: string;
  user: AuthUser;
  expiresAt: number;
  passwordChangeRequired: boolean;
}

export interface PasswordChangeContext {
  userId: number;
  email: string;
  tokenId: string;
  expiresAt: number;
  sessionVersion: number;
}
