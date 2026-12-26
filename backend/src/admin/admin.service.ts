import type { SqliteDatabase } from "../db/database";
import bcrypt from "bcrypt";
import { AuthError } from "../auth/auth.errors";
import type {
  EnglishLevel,
  UserRole
} from "../auth/auth.types";
import { generateTemporaryPassword } from "./password-generator";
import { PasswordPolicyService } from "./password-policy.service";

interface AdminUserRow {
  id: number;
  full_name: string;
  email: string;
  english_level: EnglishLevel;
  role: UserRole;
  is_active: number;
  must_change_password: number;
  password_updated_at: string;
  account_created_by: number | null;
  account_created_by_name: string | null;
  session_version: number;
  profile_image_url: string | null;
  last_login_at: string | null;
  completed_lessons: number;
  test_count: number;
  test_average: number;
  created_at: string;
  updated_at: string;
}

export interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  englishLevel: EnglishLevel;
  role: UserRole;
  isActive: boolean;
  mustChangePassword: boolean;
  passwordUpdatedAt: string;
  accountCreatedBy: number | null;
  accountCreatedByName: string | null;
  profileImageUrl: string | null;
  lastLoginAt: string | null;
  completedLessons: number;
  testCount: number;
  testAverage: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserUpdate {
  fullName?: string;
  email?: string;
  englishLevel?: EnglishLevel;
  role?: UserRole;
  isActive?: boolean;
}

function toAdminUser(row: AdminUserRow): AdminUser {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    englishLevel: row.english_level,
    role: row.role,
    isActive: row.is_active === 1,
    mustChangePassword: row.must_change_password === 1,
    passwordUpdatedAt: row.password_updated_at,
    accountCreatedBy: row.account_created_by,
    accountCreatedByName: row.account_created_by_name,
    profileImageUrl: row.profile_image_url,
    lastLoginAt: row.last_login_at,
    completedLessons: row.completed_lessons,
    testCount: row.test_count,
    testAverage: row.test_average,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function isSqliteConstraintError(error: unknown): boolean {
  return (
    error instanceof Error &&
    "code" in error &&
    typeof error.code === "string" &&
    error.code.startsWith("SQLITE_CONSTRAINT")
  );
}

export class AdminService {
  private readonly passwordPolicy: PasswordPolicyService;

  constructor(private readonly database: SqliteDatabase) {
    this.passwordPolicy = new PasswordPolicyService(database);
  }

  listUsers(
    search: string | undefined,
    status: "all" | "active" | "inactive",
    role: "all" | "user" | "admin",
    page: number,
    pageSize: number
  ) {
    const conditions: string[] = [];
    const parameters: Array<string | number> = [];

    if (search) {
      const searchPattern = `%${search}%`;
      conditions.push(
        "(u.full_name LIKE ? ESCAPE '\\' OR u.email LIKE ? ESCAPE '\\')"
      );
      parameters.push(searchPattern, searchPattern);
    }

    if (status !== "all") {
      conditions.push("u.is_active = ?");
      parameters.push(status === "active" ? 1 : 0);
    }

    if (role !== "all") {
      conditions.push("u.role = ?");
      parameters.push(role);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const countRow = this.database
      .prepare(`SELECT COUNT(*) AS count FROM users u ${where}`)
      .get(...parameters) as { count: number };

    const rows = this.database
      .prepare(
        `SELECT u.id, u.full_name, u.email, u.english_level, u.role,
                u.is_active, u.must_change_password, u.password_updated_at,
                u.account_created_by, creator.full_name AS account_created_by_name,
                u.session_version, u.profile_image_url, u.last_login_at,
                (SELECT COUNT(*) FROM user_progress up
                  WHERE up.user_id = u.id AND up.status = 'completed'
                ) AS completed_lessons,
                (SELECT COUNT(*) FROM test_results tr
                  WHERE tr.user_id = u.id
                ) AS test_count,
                (SELECT ROUND(AVG(tr.score * 100.0 / tr.max_score))
                  FROM test_results tr WHERE tr.user_id = u.id
                ) AS test_average,
                u.created_at, u.updated_at
         FROM users u
         LEFT JOIN users creator ON creator.id = u.account_created_by
         ${where}
         ORDER BY u.created_at DESC, u.id DESC
         LIMIT ? OFFSET ?`
      )
      .all(...parameters, pageSize, (page - 1) * pageSize) as AdminUserRow[];

    return {
      users: rows.map(toAdminUser),
      pagination: {
        page,
        pageSize,
        total: countRow.count,
        totalPages: Math.ceil(countRow.count / pageSize)
      }
    };
  }

  getUser(id: number): AdminUser {
    const row = this.database
      .prepare(
        `SELECT u.id, u.full_name, u.email, u.english_level, u.role,
                u.is_active, u.must_change_password, u.password_updated_at,
                u.account_created_by, creator.full_name AS account_created_by_name,
                u.session_version, u.profile_image_url, u.last_login_at,
                (SELECT COUNT(*) FROM user_progress up
                  WHERE up.user_id = u.id AND up.status = 'completed'
                ) AS completed_lessons,
                (SELECT COUNT(*) FROM test_results tr
                  WHERE tr.user_id = u.id
                ) AS test_count,
                (SELECT ROUND(AVG(tr.score * 100.0 / tr.max_score))
                  FROM test_results tr WHERE tr.user_id = u.id
                ) AS test_average,
                u.created_at, u.updated_at
         FROM users u
         LEFT JOIN users creator ON creator.id = u.account_created_by
         WHERE u.id = ?`
      )
      .get(id) as AdminUserRow | undefined;

    if (!row) {
      throw new AuthError(404, "USER_NOT_FOUND", "Kullanıcı bulunamadı.");
    }

    return toAdminUser(row);
  }

  getSummary() {
    const summary = this.database
      .prepare(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN role = 'user' THEN 1 ELSE 0 END) AS students,
           SUM(CASE WHEN role = 'user' AND is_active = 1 THEN 1 ELSE 0 END) AS active,
           SUM(CASE WHEN role = 'user' AND is_active = 0 THEN 1 ELSE 0 END) AS inactive
         FROM users`
      )
      .get() as {
      total: number;
      students: number;
      active: number;
      inactive: number;
    };

    return {
      total: summary.total,
      students: summary.students,
      active: summary.active,
      inactive: summary.inactive
    };
  }

  getUserDevelopment(id: number) {
    const user = this.getUser(id);
    const testResults = this.database
      .prepare(
        `SELECT id, test_key AS testKey, score, max_score AS maxScore,
                correct_count AS correctCount,
                wrong_count AS wrongCount,
                completed_at AS completedAt
         FROM test_results
         WHERE user_id = ?
         ORDER BY completed_at DESC, id DESC`
      )
      .all(id);

    const learningSessions = this.database
      .prepare(
        `SELECT id, activity_type AS activityType, duration_seconds AS durationSeconds,
                activity_date AS activityDate, metadata_json AS metadataJson
         FROM learning_sessions
         WHERE user_id = ?
         ORDER BY activity_date DESC, id DESC
         LIMIT 50`
      )
      .all(id);

    const learnedVocabulary = this.database
      .prepare(
        `SELECT COUNT(*) AS count
         FROM user_vocabulary
         WHERE user_id = ? AND learned = 1`
      )
      .get(id) as { count: number };

    return {
      user,
      testResults,
      learningSessions,
      learnedVocabulary: learnedVocabulary.count,
      completedLessons: user.completedLessons,
      testAverage: user.testAverage
    };
  }

  async createStudent(
    input: {
      fullName: string;
      email: string;
      englishLevel: EnglishLevel;
      temporaryPassword?: string;
      isActive?: boolean;
      forceChangePassword?: boolean;
    },
    adminId: number
  ): Promise<{ user: AdminUser; temporaryPassword: string }> {
    const temporaryPassword =
      input.temporaryPassword ?? generateTemporaryPassword();
    this.passwordPolicy.validatePassword(temporaryPassword);
    const passwordHash = await bcrypt.hash(temporaryPassword, 12);
    const forceChange =
      input.forceChangePassword ??
      this.passwordPolicy.getPolicy().forceChangeOnFirstLogin;

    try {
      const result = this.database
        .prepare(
          `INSERT INTO users (
             full_name, email, password_hash, english_level, role,
             is_active, must_change_password, temporary_password_expires_at,
             account_created_by, password_updated_at
           ) VALUES (
             ?, ?, ?, ?, 'user', ?, ?, datetime('now', '+24 hours'), ?,
             CURRENT_TIMESTAMP
           )`
        )
        .run(
          input.fullName,
          input.email,
          passwordHash,
          input.englishLevel,
          input.isActive === false ? 0 : 1,
          forceChange ? 1 : 0,
          adminId
        );

      return {
        user: this.getUser(Number(result.lastInsertRowid)),
        temporaryPassword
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

  async resetPassword(
    id: number,
    adminId: number,
    temporaryPasswordInput?: string
  ): Promise<{ temporaryPassword: string; expiresAt: string }> {
    const current = this.getUser(id);
    if (id === adminId) {
      throw new AuthError(
        400,
        "SELF_PASSWORD_RESET_FORBIDDEN",
        "Kendi şifrenizi bu işlemle sıfırlayamazsınız."
      );
    }

    if (current.role === "admin") {
      throw new AuthError(
        400,
        "ADMIN_PASSWORD_RESET_FORBIDDEN",
        "Yönetici şifreleri bu işlemle sıfırlanamaz."
      );
    }

    const temporaryPassword =
      temporaryPasswordInput ?? generateTemporaryPassword();
    this.passwordPolicy.validatePassword(temporaryPassword);
    const passwordHash = await bcrypt.hash(temporaryPassword, 12);

    this.database
      .prepare(
        `UPDATE users
         SET password_hash = ?, must_change_password = ?,
             temporary_password_expires_at = datetime('now', '+24 hours'),
             password_updated_at = CURRENT_TIMESTAMP,
             session_version = session_version + 1
         WHERE id = ?`
      )
      .run(
        passwordHash,
        1,
        id
      );

    const expiry = this.database
      .prepare(
        "SELECT temporary_password_expires_at FROM users WHERE id = ?"
      )
      .get(id) as { temporary_password_expires_at: string };

    return {
      temporaryPassword,
      expiresAt: expiry.temporary_password_expires_at
    };
  }

  exportCsv(): string {
    const rows = this.database
      .prepare(
        `SELECT u.full_name, u.email, u.english_level, u.is_active,
                u.created_at, creator.email AS created_by_email
         FROM users u
         LEFT JOIN users creator ON creator.id = u.account_created_by
         ORDER BY u.created_at DESC, u.id DESC`
      )
      .all() as Array<{
      full_name: string;
      email: string;
      english_level: EnglishLevel;
      is_active: number;
      created_at: string;
      created_by_email: string | null;
    }>;

    const escapeCsv = (value: string | number | boolean): string => {
      const text = String(value);
      return `"${text.replace(/"/g, '""')}"`;
    };

    const lines = [
      [
        "Ad Soyad",
        "E-posta",
        "İngilizce Seviyesi",
        "Durum",
        "Oluşturma Tarihi",
        "Oluşturan Admin"
      ].map(escapeCsv).join(","),
      ...rows.map((row) =>
        [
          row.full_name,
          row.email,
          row.english_level,
          row.is_active === 1 ? "Aktif" : "Pasif",
          row.created_at,
          row.created_by_email ?? ""
        ].map(escapeCsv).join(",")
      )
    ];

    return `\ufeff${lines.join("\r\n")}`;
  }

  updateUser(
    id: number,
    update: AdminUserUpdate,
    adminId: number
  ): AdminUser {
    const current = this.getUser(id);

    if (id === adminId && update.isActive === false) {
      throw new AuthError(
        400,
        "SELF_DEACTIVATION_FORBIDDEN",
        "Kendi hesabınızı pasif hale getiremezsiniz."
      );
    }

    if (
      id === adminId &&
      update.role === "user"
    ) {
      throw new AuthError(
        400,
        "SELF_ROLE_CHANGE_FORBIDDEN",
        "Kendi yönetici yetkinizi kaldırmazsınız."
      );
    }

    if (
      current.role === "admin" &&
      update.role === "user"
    ) {
      this.assertAnotherActiveAdmin(id);
    }

    if (
      current.role === "admin" &&
      update.isActive === false
    ) {
      this.assertAnotherActiveAdmin(id);
    }

    const assignments: string[] = [];
    const values: Array<string | number> = [];

    if (update.fullName !== undefined) {
      assignments.push("full_name = ?");
      values.push(update.fullName);
    }
    if (update.email !== undefined) {
      assignments.push("email = ?");
      values.push(update.email);
    }
    if (update.englishLevel !== undefined) {
      assignments.push("english_level = ?");
      values.push(update.englishLevel);
    }
    if (update.role !== undefined) {
      assignments.push("role = ?");
      values.push(update.role);
    }
    if (update.isActive !== undefined) {
      assignments.push("is_active = ?");
      values.push(update.isActive ? 1 : 0);
    }

    assignments.push("updated_at = CURRENT_TIMESTAMP");

    try {
      this.database
        .prepare(
          `UPDATE users SET ${assignments.join(", ")} WHERE id = ?`
        )
        .run(...values, id);
    } catch (error) {
      if (isSqliteConstraintError(error)) {
        throw new AuthError(
          409,
          "EMAIL_ALREADY_EXISTS",
          "Bu e-posta adresi başka bir kullanıcı tarafından kullanılıyor."
        );
      }
      throw error;
    }

    return this.getUser(id);
  }

  deleteUser(id: number, adminId: number): void {
    const current = this.getUser(id);

    if (id === adminId) {
      throw new AuthError(
        400,
        "SELF_DELETION_FORBIDDEN",
        "Kendi hesabınızı silemezsiniz."
      );
    }

    if (current.role === "admin") {
      this.assertAnotherActiveAdmin(id);
    }

    this.database.prepare("DELETE FROM users WHERE id = ?").run(id);
  }

  private assertAnotherActiveAdmin(excludedUserId: number): void {
    const activeAdmin = this.database
      .prepare(
        `SELECT 1 FROM users
         WHERE role = 'admin' AND is_active = 1 AND id != ?
         LIMIT 1`
      )
      .get(excludedUserId);

    if (!activeAdmin) {
      throw new AuthError(
        400,
        "LAST_ACTIVE_ADMIN",
        "En az bir aktif yönetici hesabı korunmalıdır."
      );
    }
  }
}
