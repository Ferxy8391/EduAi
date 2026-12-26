import type { Response } from "express";
import { Router } from "express";
import type { SignOptions } from "jsonwebtoken";
import type { SqliteDatabase } from "../db/database";
import {
  AUTH_COOKIE_NAME,
  PASSWORD_CHANGE_COOKIE_NAME,
  createAuthCookieOptions,
  createPasswordChangeCookieOptions
} from "./auth.cookies";
import { AuthError } from "./auth.errors";
import { createAuthenticateMiddleware } from "./auth.middleware";
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updatePasswordSchema,
  updateProfileSchema
} from "./auth.schemas";
import { AuthService } from "./auth.service";
import { createPasswordChangeMiddleware } from "./password-change.middleware";
import { PasswordPolicyService } from "../admin/password-policy.service";

interface AuthRouterOptions {
  database: SqliteDatabase;
  jwtSecret: string;
  jwtExpiresIn: SignOptions["expiresIn"];
  secureCookies: boolean;
}

function sendValidationError(
  response: Response,
  issues: Array<{ path: PropertyKey[]; message: string }>
): void {
  response.status(400).json({
    error: {
      code: "VALIDATION_ERROR",
      message: "Gönderilen bilgiler geçersiz.",
      details: issues.map(({ path, message }) => ({
        field: path.map(String).join("."),
        message
      }))
    }
  });
}

function sendAuthError(
  response: Response,
  error: AuthError
): void {
  response.status(error.statusCode).json({
    error: {
      code: error.code,
      message: error.message
    }
  });
}

export function createAuthRouter(options: AuthRouterOptions): Router {
  const router = Router();
  const service = new AuthService(options);
  const passwordPolicy = new PasswordPolicyService(options.database);
  const authenticate = createAuthenticateMiddleware(options);
  const passwordChangeAuthenticate = createPasswordChangeMiddleware(
    options.database,
    options.jwtSecret
  );

  router.post("/register", async (request, response, next) => {
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) {
      sendValidationError(response, parsed.error.issues);
      return;
    }

    try {
      passwordPolicy.validatePassword(parsed.data.password);
      const result = await service.register(parsed.data);
      response.cookie(
        AUTH_COOKIE_NAME,
        result.token,
        createAuthCookieOptions(options.secureCookies, result.expiresAt)
      );
      response.status(201).json(
        request.headers["x-auth-mode"] === "cookie"
          ? { user: result.user }
          : { token: result.token, user: result.user }
      );
    } catch (error) {
      if (error instanceof AuthError) {
        sendAuthError(response, error);
        return;
      }

      next(error);
    }
  });

  router.post("/login", async (request, response, next) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      sendValidationError(response, parsed.error.issues);
      return;
    }

    try {
      const result = await service.login(parsed.data);
      if (result.passwordChangeRequired) {
        response.cookie(
          PASSWORD_CHANGE_COOKIE_NAME,
          result.token,
          createPasswordChangeCookieOptions(
            options.secureCookies,
            result.expiresAt
          )
        );
      } else {
        response.cookie(
          AUTH_COOKIE_NAME,
          result.token,
          createAuthCookieOptions(options.secureCookies, result.expiresAt)
        );
      }
      response.status(200).json(
        request.headers["x-auth-mode"] === "cookie"
          ? {
              user: result.user,
              passwordChangeRequired: result.passwordChangeRequired
            }
          : {
              token: result.token,
              user: result.user,
              passwordChangeRequired: result.passwordChangeRequired
            }
      );
    } catch (error) {
      if (error instanceof AuthError) {
        sendAuthError(response, error);
        return;
      }

      next(error);
    }
  });

  router.get("/password-policy", (_request, response) => {
    response.json({ policy: passwordPolicy.getPolicy() });
  });

  router.post(
    "/change-password",
    passwordChangeAuthenticate,
    async (request, response, next) => {
      const parsed = changePasswordSchema.safeParse(request.body);
      if (!parsed.success) {
        sendValidationError(response, parsed.error.issues);
        return;
      }

      if (!request.passwordChange) {
        response.status(401).json({
          error: {
            code: "PASSWORD_CHANGE_REQUIRED",
            message: "Geçerli bir şifre değiştirme oturumu bulunamadı."
          }
        });
        return;
      }

      try {
        passwordPolicy.validatePassword(parsed.data.newPassword);
        const result = await service.changePassword(
          request.passwordChange,
          parsed.data
        );

        response.clearCookie(PASSWORD_CHANGE_COOKIE_NAME, {
          httpOnly: true,
          secure: options.secureCookies,
          sameSite: "lax",
          path: "/api/auth"
        });
        response.cookie(
          AUTH_COOKIE_NAME,
          result.token,
          createAuthCookieOptions(options.secureCookies, result.expiresAt)
        );
        response.status(200).json(
          request.headers["x-auth-mode"] === "cookie"
            ? { user: result.user }
            : { token: result.token, user: result.user }
        );
      } catch (error) {
        if (error instanceof AuthError) {
          sendAuthError(response, error);
          return;
        }
        next(error);
      }
    }
  );

  router.get(
    "/password-change-status",
    passwordChangeAuthenticate,
    (request, response) => {
      if (!request.passwordChange) {
        response.status(401).json({
          error: {
            code: "PASSWORD_CHANGE_REQUIRED",
            message: "Geçerli bir şifre değiştirme oturumu bulunamadı."
          }
        });
        return;
      }

      response.json({ user: service.getMe(request.passwordChange.userId) });
    }
  );

  router.post(
    "/cancel-password-change",
    passwordChangeAuthenticate,
    (request, response) => {
      if (!request.passwordChange) {
        response.status(401).json({
          error: {
            code: "PASSWORD_CHANGE_REQUIRED",
            message: "Geçerli bir şifre değiştirme oturumu bulunamadı."
          }
        });
        return;
      }

      options.database
        .prepare(
          `INSERT OR IGNORE INTO revoked_tokens (jti, user_id, expires_at)
           VALUES (?, ?, ?)`
        )
        .run(
          request.passwordChange.tokenId,
          request.passwordChange.userId,
          request.passwordChange.expiresAt
        );
      response.clearCookie(PASSWORD_CHANGE_COOKIE_NAME, {
        httpOnly: true,
        secure: options.secureCookies,
        sameSite: "lax",
        path: "/api/auth"
      });
      response.json({ message: "Şifre değiştirme oturumu kapatıldı." });
    }
  );

  router.patch("/me", authenticate, async (request, response, next) => {
    const parsed = updateProfileSchema.safeParse(request.body);
    if (!parsed.success) {
      sendValidationError(response, parsed.error.issues);
      return;
    }

    try {
      const result = await service.updateProfile(
        request.auth!.userId,
        parsed.data
      );
      if (parsed.data.email !== undefined) {
        response.cookie(
          AUTH_COOKIE_NAME,
          result.token,
          createAuthCookieOptions(options.secureCookies, result.expiresAt)
        );
      }
      response.json({ user: result.user });
    } catch (error) {
      if (error instanceof AuthError) {
        sendAuthError(response, error);
        return;
      }
      next(error);
    }
  });

  router.post(
    "/update-password",
    authenticate,
    async (request, response, next) => {
      const parsed = updatePasswordSchema.safeParse(request.body);
      if (!parsed.success) {
        sendValidationError(response, parsed.error.issues);
        return;
      }

      try {
        const result = await service.updateOwnPassword(
          request.auth!.userId,
          parsed.data
        );
        response.cookie(
          AUTH_COOKIE_NAME,
          result.token,
          createAuthCookieOptions(options.secureCookies, result.expiresAt)
        );
        response.json({ user: result.user });
      } catch (error) {
        if (error instanceof AuthError) {
          sendAuthError(response, error);
          return;
        }
        next(error);
      }
    }
  );

  router.get("/me", authenticate, (request, response) => {
    if (!request.auth) {
      response.status(401).json({
        error: { code: "AUTH_REQUIRED", message: "Oturum bulunamadı." }
      });
      return;
    }

    response.json({ user: service.getMe(request.auth.userId) });
  });

  router.post("/logout", authenticate, (request, response) => {
    if (!request.auth) {
      response.status(401).json({
        error: { code: "AUTH_REQUIRED", message: "Oturum bulunamadı." }
      });
      return;
    }

    service.logout(request.auth);
    response.clearCookie(AUTH_COOKIE_NAME, {
      httpOnly: true,
      secure: options.secureCookies,
      sameSite: "lax",
      path: "/api"
    });
    response.json({ message: "Çıkış yapıldı." });
  });

  return router;
}
