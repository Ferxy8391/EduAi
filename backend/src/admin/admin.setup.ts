import bcrypt from "bcrypt";
import type { SqliteDatabase } from "../db/database";
import { AuthError } from "../auth/auth.errors";
import type { EnglishLevel } from "../auth/auth.types";

export interface InitialAdminInput {
  fullName: string;
  email: string;
  password: string;
  englishLevel: EnglishLevel;
}

function isSqliteConstraintError(error: unknown): boolean {
  return (
    error instanceof Error &&
    "code" in error &&
    typeof error.code === "string" &&
    error.code.startsWith("SQLITE_CONSTRAINT")
  );
}

export async function createInitialAdmin(
  database: SqliteDatabase,
  input: InitialAdminInput
): Promise<{ id: number; email: string }> {
  const existingAdmin = database
    .prepare(
      "SELECT 1 FROM users WHERE role = 'admin' LIMIT 1"
    )
    .get();

  if (existingAdmin) {
    throw new AuthError(
      409,
      "ADMIN_ALREADY_EXISTS",
      "Bu veritabanında zaten bir yönetici hesabı bulunuyor."
    );
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  try {
    const result = database
      .prepare(
        `INSERT INTO users (
          full_name, email, password_hash, english_level, role, is_active,
          password_updated_at
         ) VALUES (?, ?, ?, ?, 'admin', 1, CURRENT_TIMESTAMP)`
      )
      .run(
        input.fullName,
        input.email,
        passwordHash,
        input.englishLevel
      );

    return {
      id: Number(result.lastInsertRowid),
      email: input.email
    };
  } catch (error) {
    if (isSqliteConstraintError(error)) {
      throw new AuthError(
        409,
        "EMAIL_ALREADY_EXISTS",
        "Bu e-posta adresi başka bir hesap tarafından kullanılıyor."
      );
    }

    throw error;
  }
}
