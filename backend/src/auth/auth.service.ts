import { randomUUID } from "node:crypto";
import bcrypt from "bcrypt";
import jwt, {
  type JwtPayload as JsonWebTokenPayload,
  type SignOptions
} from "jsonwebtoken";
import type { SqliteDatabase } from "../db/database";
import { AuthError } from "./auth.errors";
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  UpdatePasswordInput,
  UpdateProfileInput
} from "./auth.schemas";
import type {
  AuthContext,
  AuthResult,
  AuthUser,
  EnglishLevel,
  PasswordChangeContext,
  UserRole
} from "./auth.types";

interface UserRow {
  id: number;
  full_name: string;
  email: string;
  password_hash: string;
  english_level: EnglishLevel;
  role: UserRole;
  is_active: number;
  must_change_password: number;
  temporary_password_expires_at: string | null;
  password_updated_at: string;
  session_version: number;
  profile_image_url: string | null;
  last_login_at: string | null;
  created_at: string;
}

interface AuthServiceOptions {
  database: SqliteDatabase;
  jwtSecret: string;
  jwtExpiresIn: SignOptions["expiresIn"];
}

function isSqliteConstraintError(error: unknown): boolean {
  return (
    error instanceof Error &&
    "code" in error &&
    typeof error.code === "string" &&
    error.code.startsWith("SQLITE_CONSTRAINT")
  );
}

function toAuthUser(row: UserRow): AuthUser {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    englishLevel: row.english_level,
    role: row.role,
    isActive: row.is_active === 1,
    mustChangePassword: row.must_change_password === 1,
    profileImageUrl: row.profile_image_url,
    lastLoginAt: row.last_login_at,
    createdAt: row.created_at
  };
}

export class AuthService {
  constructor(private readonly options: AuthServiceOptions) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const passwordHash = await bcrypt.hash(input.password, 12);

    try {
      const result = this.options.database
        .prepare(
          `INSERT INTO users (
             full_name, email, password_hash, english_level,
             password_updated_at, accepted_terms_at
           )
           VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, ?)`
        )
        .run(
          input.fullName,
          input.email,
          passwordHash,
          input.englishLevel,
          input.termsAccepted ? new Date().toISOString() : null
        );

      const user = this.getUserById(Number(result.lastInsertRowid));
      return this.createAuthResult(user, 1);
    } catch (error) {
      if (isSqliteConstraintError(error)) {
        throw new AuthError(
          409,
          "EMAIL_ALREADY_EXISTS",
          "Bu e-posta adresi ile zaten bir hesap oluşturulmuş."
        );
      }

      throw error;
    }
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const row = this.options.database
      .prepare(
        `SELECT id, full_name, email, password_hash, english_level, role,
                is_active, must_change_password,
                temporary_password_expires_at, password_updated_at,
                session_version, profile_image_url, last_login_at, created_at
         FROM users WHERE email = ?`
      )
      .get(input.email) as UserRow | undefined;

    if (
      !row ||
      row.is_active !== 1 ||
      !(await bcrypt.compare(input.password, row.password_hash))
    ) {
      throw new AuthError(
        401,
        "INVALID_CREDENTIALS",
        "E-posta veya şifre hatalı."
      );
    }

    this.options.database
      .prepare("UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?")
      .run(row.id);

    const user = toAuthUser({
      ...row,
      last_login_at: new Date().toISOString()
    });
    if (row.must_change_password === 1) {
      if (
        !row.temporary_password_expires_at ||
        new Date(row.temporary_password_expires_at).getTime() <= Date.now()
      ) {
        throw new AuthError(
          401,
          "TEMPORARY_PASSWORD_EXPIRED",
          "Geçici şifre süresi dolmuş. Yöneticiye şifre sıfırlama isteyin."
        );
      }

      return this.createPasswordChangeResult(user, row.session_version);
    }

    return this.createAuthResult(user, row.session_version);
  }

  getMe(userId: number): AuthUser {
    return this.getUserById(userId);
  }

  logout(context: AuthContext): void {
    this.options.database
      .prepare(
        `INSERT OR IGNORE INTO revoked_tokens (jti, user_id, expires_at)
         VALUES (?, ?, ?)`
      )
      .run(context.tokenId, context.userId, context.expiresAt);

    this.options.database
      .prepare("DELETE FROM revoked_tokens WHERE expires_at <= unixepoch()")
      .run();
  }

  private getUserById(userId: number): AuthUser {
    const row = this.options.database
      .prepare(
        `SELECT id, full_name, email, password_hash, english_level, role,
                is_active, must_change_password,
                temporary_password_expires_at, password_updated_at,
                session_version, profile_image_url, last_login_at, created_at
         FROM users WHERE id = ?`
      )
      .get(userId) as UserRow | undefined;

    if (!row) {
      throw new AuthError(401, "USER_NOT_FOUND", "Kullanıcı bulunamadı.");
    }

    return toAuthUser(row);
  }

  async changePassword(
    context: PasswordChangeContext,
    input: ChangePasswordInput
  ): Promise<AuthResult> {
    const row = this.options.database
      .prepare(
        `SELECT id, full_name, email, password_hash, english_level, role,
                is_active, must_change_password,
                temporary_password_expires_at, password_updated_at,
                session_version, profile_image_url, last_login_at, created_at
         FROM users WHERE id = ?`
      )
      .get(context.userId) as UserRow | undefined;

    if (
      !row ||
      row.email !== context.email ||
      row.is_active !== 1 ||
      row.must_change_password !== 1 ||
      row.session_version !== context.sessionVersion ||
      !row.temporary_password_expires_at ||
      new Date(row.temporary_password_expires_at).getTime() <= Date.now() ||
      !(await bcrypt.compare(input.currentPassword, row.password_hash))
    ) {
      throw new AuthError(
        401,
        "PASSWORD_CHANGE_NOT_ALLOWED",
        "Şifre değiştirme oturumu geçersiz veya süresi dolmuş."
      );
    }

    const passwordHash = await bcrypt.hash(input.newPassword, 12);
    const nextSessionVersion = row.session_version + 1;

    this.options.database
      .prepare(
        `UPDATE users
         SET password_hash = ?, must_change_password = 0,
             temporary_password_expires_at = NULL,
             password_updated_at = CURRENT_TIMESTAMP,
             session_version = ?
         WHERE id = ?`
      )
      .run(passwordHash, nextSessionVersion, row.id);

    return this.createAuthResult(
      toAuthUser({
        ...row,
        password_hash: passwordHash,
        must_change_password: 0,
        temporary_password_expires_at: null,
        session_version: nextSessionVersion
      }),
      nextSessionVersion
    );
  }

  async updateProfile(
    userId: number,
    input: UpdateProfileInput
  ): Promise<AuthResult> {
    const row = this.options.database
      .prepare(
        `SELECT id, full_name, email, password_hash, english_level, role,
                is_active, must_change_password,
                temporary_password_expires_at, password_updated_at,
                session_version, profile_image_url, last_login_at, created_at
         FROM users WHERE id = ?`
      )
      .get(userId) as UserRow | undefined;

    if (!row || row.is_active !== 1) {
      throw new AuthError(401, "USER_NOT_FOUND", "Kullanıcı bulunamadı.");
    }

    const emailChanged =
      input.email !== undefined && input.email !== row.email;

    if (
      emailChanged &&
      (!input.currentPassword ||
        !(await bcrypt.compare(input.currentPassword, row.password_hash)))
    ) {
      throw new AuthError(
        401,
        "CURRENT_PASSWORD_REQUIRED",
        "E-posta değiştirmek için mevcut şifre gereklidir."
      );
    }

    const assignments: string[] = [];
    const values: Array<string | number | null> = [];

    if (input.fullName !== undefined) {
      assignments.push("full_name = ?");
      values.push(input.fullName);
    }
    if (input.email !== undefined) {
      assignments.push("email = ?");
      values.push(input.email);
    }
    if (input.profileImageUrl !== undefined) {
      assignments.push("profile_image_url = ?");
      values.push(input.profileImageUrl);
    }

    if (assignments.length === 0) {
      return this.createAuthResult(toAuthUser(row), row.session_version);
    }

    assignments.push("updated_at = CURRENT_TIMESTAMP");
    if (emailChanged) {
      assignments.push("session_version = session_version + 1");
    }

    try {
      this.options.database
        .prepare(
          `UPDATE users SET ${assignments.join(", ")} WHERE id = ?`
        )
        .run(...values, userId);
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

    const updated = this.getUserById(userId);
    return this.createAuthResult(
      updated,
      emailChanged ? row.session_version + 1 : row.session_version
    );
  }

  async updateOwnPassword(
    userId: number,
    input: UpdatePasswordInput
  ): Promise<AuthResult> {
    const row = this.options.database
      .prepare(
        `SELECT id, full_name, email, password_hash, english_level, role,
                is_active, must_change_password,
                temporary_password_expires_at, password_updated_at,
                session_version, profile_image_url, last_login_at, created_at
         FROM users WHERE id = ?`
      )
      .get(userId) as UserRow | undefined;

    if (
      !row ||
      row.is_active !== 1 ||
      !(await bcrypt.compare(input.currentPassword, row.password_hash))
    ) {
      throw new AuthError(
        401,
        "CURRENT_PASSWORD_INVALID",
        "Mevcut şifre hatalı."
      );
    }

    const passwordHash = await bcrypt.hash(input.newPassword, 12);
    const nextSessionVersion = row.session_version + 1;

    this.options.database
      .prepare(
        `UPDATE users
         SET password_hash = ?, password_updated_at = CURRENT_TIMESTAMP,
             session_version = ?, must_change_password = 0,
             temporary_password_expires_at = NULL
         WHERE id = ?`
      )
      .run(passwordHash, nextSessionVersion, userId);

    return this.createAuthResult(
      this.getUserById(userId),
      nextSessionVersion
    );
  }

  private createAuthResult(
    user: AuthUser,
    sessionVersion: number
  ): AuthResult {
    const tokenId = randomUUID();
    const token = jwt.sign(
      {
        sub: String(user.id),
        email: user.email,
        role: user.role,
        sessionVersion
      },
      this.options.jwtSecret,
      {
        algorithm: "HS256",
        expiresIn: this.options.jwtExpiresIn,
        jwtid: tokenId
      }
    );

    const payload = jwt.verify(token, this.options.jwtSecret, {
      algorithms: ["HS256"]
    }) as JsonWebTokenPayload;

    if (typeof payload.exp !== "number") {
      throw new AuthError(
        500,
        "TOKEN_CREATION_FAILED",
        "Oturum oluşturulamadı."
      );
    }

    return {
      token,
      user,
      expiresAt: payload.exp,
      passwordChangeRequired: false
    };
  }

  private createPasswordChangeResult(
    user: AuthUser,
    sessionVersion: number
  ): AuthResult {
    const tokenId = randomUUID();
    const token = jwt.sign(
      {
        sub: String(user.id),
        email: user.email,
        purpose: "password_change",
        sessionVersion
      },
      this.options.jwtSecret,
      {
        algorithm: "HS256",
        expiresIn: "15m",
        jwtid: tokenId
      }
    );

    const payload = jwt.verify(token, this.options.jwtSecret, {
      algorithms: ["HS256"]
    }) as JsonWebTokenPayload;

    if (typeof payload.exp !== "number") {
      throw new AuthError(
        500,
        "TOKEN_CREATION_FAILED",
        "Şifre değiştirme oturumu oluşturulamadı."
      );
    }

    return {
      token,
      user,
      expiresAt: payload.exp,
      passwordChangeRequired: true
    };
  }
}
