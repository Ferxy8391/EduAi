import type { SqliteDatabase } from "../db/database";
import { AuthError } from "../auth/auth.errors";

export interface PasswordPolicy {
  minimumLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumber: boolean;
  requireSpecial: boolean;
  forceChangeOnFirstLogin: boolean;
  temporaryPasswordEnabled: boolean;
}

const defaults: PasswordPolicy = {
  minimumLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecial: false,
  forceChangeOnFirstLogin: true,
  temporaryPasswordEnabled: true
};

export class PasswordPolicyService {
  constructor(private readonly database: SqliteDatabase) {}

  getPolicy(): PasswordPolicy {
    const row = this.database
      .prepare("SELECT value FROM system_settings WHERE key = 'password_policy'")
      .get() as { value: string } | undefined;

    if (!row) {
      return { ...defaults };
    }

    try {
      return {
        ...defaults,
        ...(JSON.parse(row.value) as Partial<PasswordPolicy>)
      };
    } catch {
      return { ...defaults };
    }
  }

  updatePolicy(policy: PasswordPolicy): PasswordPolicy {
    const normalized: PasswordPolicy = {
      minimumLength: Math.max(8, Math.min(32, policy.minimumLength)),
      requireUppercase: policy.requireUppercase,
      requireLowercase: policy.requireLowercase,
      requireNumber: policy.requireNumber,
      requireSpecial: policy.requireSpecial,
      forceChangeOnFirstLogin: policy.forceChangeOnFirstLogin,
      temporaryPasswordEnabled: policy.temporaryPasswordEnabled
    };

    this.database
      .prepare(
        `INSERT INTO system_settings (key, value, updated_at)
         VALUES ('password_policy', ?, CURRENT_TIMESTAMP)
         ON CONFLICT(key) DO UPDATE SET
           value = excluded.value,
           updated_at = CURRENT_TIMESTAMP`
      )
      .run(JSON.stringify(normalized));

    return normalized;
  }

  validatePassword(password: string): void {
    const policy = this.getPolicy();
    const errors: string[] = [];

    if (password.length < policy.minimumLength) {
      errors.push(`Şifre en az ${policy.minimumLength} karakter olmalıdır.`);
    }
    if (policy.requireUppercase && !/[A-Z]/.test(password)) {
      errors.push("Şifre en az bir büyük harf içermelidir.");
    }
    if (policy.requireLowercase && !/[a-z]/.test(password)) {
      errors.push("Şifre en az bir küçük harf içermelidir.");
    }
    if (policy.requireNumber && !/\d/.test(password)) {
      errors.push("Şifre en az bir rakam içermelidir.");
    }
    if (policy.requireSpecial && !/[!@#$%^&*(),.?":{}|<>_\-+=[\];'/\\]/.test(password)) {
      errors.push("Şifre en az bir özel karakter içermelidir.");
    }

    if (errors.length > 0) {
      throw new AuthError(400, "PASSWORD_POLICY_ERROR", errors.join(" "));
    }
  }
}
