import type { Response } from "express";
import { Router } from "express";
import type { SignOptions } from "jsonwebtoken";
import type { SqliteDatabase } from "../db/database";
import { createAuthenticateMiddleware } from "../auth/auth.middleware";
import { createRequireAdminMiddleware } from "../auth/admin.middleware";
import { AuthError } from "../auth/auth.errors";
import {
  adminUserListSchema,
  adminUserUpdateSchema,
  createStudentSchema,
  resetPasswordSchema
} from "./admin.schemas";
import { AdminService } from "./admin.service";
import { PasswordPolicyService } from "./password-policy.service";
import { passwordPolicySchema } from "./password-policy.schemas";
import { SystemSettingsService } from "./system-settings.service";
import { systemSettingsSchema } from "./system-settings.schemas";

interface AdminRouterOptions {
  database: SqliteDatabase;
  jwtSecret: string;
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

function sendAuthError(response: Response, error: AuthError): void {
  response.status(error.statusCode).json({
    error: { code: error.code, message: error.message }
  });
}

export function createAdminRouter(options: AdminRouterOptions): Router {
  const router = Router();
  const service = new AdminService(options.database);
  const passwordPolicy = new PasswordPolicyService(options.database);
  const systemSettings = new SystemSettingsService(options.database);
  const authenticate = createAuthenticateMiddleware(options);
  const requireAdmin = createRequireAdminMiddleware();

  router.use(authenticate, requireAdmin);

  router.get("/settings/system", (_request, response) => {
    response.json({ settings: systemSettings.getSettings() });
  });

  router.get("/notifications", (_request, response) => {
    const notifications = options.database
      .prepare(
        `SELECT id, user_id AS userId, type, title, message,
                is_read AS isRead, created_at AS createdAt
         FROM notifications
         ORDER BY created_at DESC, id DESC
         LIMIT 100`
      )
      .all();
    response.json({ notifications });
  });

  router.patch("/notifications/:id/read", (request, response) => {
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      response.status(400).json({
        error: {
          code: "INVALID_NOTIFICATION_ID",
          message: "Geçersiz bildirim kimliği."
        }
      });
      return;
    }

    options.database
      .prepare("UPDATE notifications SET is_read = 1 WHERE id = ?")
      .run(id);
    response.json({ message: "Bildirim okundu olarak işaretlendi." });
  });

  router.patch("/settings/system", (request, response) => {
    const parsed = systemSettingsSchema.safeParse(request.body);
    if (!parsed.success) {
      sendValidationError(response, parsed.error.issues);
      return;
    }

    response.json({
      settings: systemSettings.updateSettings(parsed.data)
    });
  });

  router.get("/settings/password-policy", (_request, response) => {
    response.json({ policy: passwordPolicy.getPolicy() });
  });

  router.patch("/settings/password-policy", (request, response) => {
    const parsed = passwordPolicySchema.safeParse(request.body);
    if (!parsed.success) {
      sendValidationError(response, parsed.error.issues);
      return;
    }

    response.json({ policy: passwordPolicy.updatePolicy(parsed.data) });
  });

  router.get("/users/summary", (_request, response) => {
    response.json({ summary: service.getSummary() });
  });

  router.get("/users/export.csv", (_request, response) => {
    response.setHeader(
      "Content-Disposition",
      'attachment; filename="ai-edu-users.csv"'
    );
    response.type("text/csv");
    response.send(service.exportCsv());
  });

  router.post("/users", async (request, response, next) => {
    const parsed = createStudentSchema.safeParse(request.body);
    if (!parsed.success) {
      sendValidationError(response, parsed.error.issues);
      return;
    }

    try {
      const result = await service.createStudent(
        parsed.data,
        request.auth!.userId
      );
      response.status(201).json(result);
    } catch (error) {
      if (error instanceof AuthError) {
        sendAuthError(response, error);
        return;
      }
      next(error);
    }
  });

  router.get("/users", (request, response) => {
    const parsed = adminUserListSchema.safeParse(request.query);
    if (!parsed.success) {
      sendValidationError(response, parsed.error.issues);
      return;
    }

    const result = service.listUsers(
      parsed.data.search,
      parsed.data.status,
      parsed.data.role,
      parsed.data.page,
      parsed.data.pageSize
    );
    response.json(result);
  });

  router.post("/users/:id/reset-password", async (request, response, next) => {
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      response.status(400).json({
        error: {
          code: "INVALID_USER_ID",
          message: "Geçersiz kullanıcı kimliği."
        }
      });
      return;
    }

    const parsed = resetPasswordSchema.safeParse(request.body);
    if (!parsed.success) {
      sendValidationError(response, parsed.error.issues);
      return;
    }

    try {
      const result = await service.resetPassword(
        id,
        request.auth!.userId,
        parsed.data.temporaryPassword
      );
      response.json(result);
    } catch (error) {
      if (error instanceof AuthError) {
        sendAuthError(response, error);
        return;
      }
      next(error);
    }
  });

  router.get("/users/:id", (request, response) => {
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      response.status(400).json({
        error: {
          code: "INVALID_USER_ID",
          message: "Geçersiz kullanıcı kimliği."
        }
      });

      return;
    }

    try {
      response.json({ user: service.getUser(id) });
    } catch (error) {
      if (error instanceof AuthError) {
        sendAuthError(response, error);
        return;
      }
      throw error;
    }
  });

  router.get("/users/:id/development", (request, response) => {
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      response.status(400).json({
        error: {
          code: "INVALID_USER_ID",
          message: "Geçersiz kullanıcı kimliği."
        }
      });
      return;
    }

    try {
      response.json({ development: service.getUserDevelopment(id) });
    } catch (error) {
      if (error instanceof AuthError) {
        sendAuthError(response, error);
        return;
      }
      throw error;
    }
  });

  router.patch("/users/:id", (request, response) => {
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      response.status(400).json({
        error: {
          code: "INVALID_USER_ID",
          message: "Geçersiz kullanıcı kimliği."
        }
      });
      return;
    }

    const parsed = adminUserUpdateSchema.safeParse(request.body);
    if (!parsed.success) {
      sendValidationError(response, parsed.error.issues);
      return;
    }

    try {
      const user = service.updateUser(id, parsed.data, request.auth!.userId);
      response.json({ user });
    } catch (error) {
      if (error instanceof AuthError) {
        sendAuthError(response, error);
        return;
      }
      throw error;
    }
  });

  router.delete("/users/:id", (request, response) => {
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      response.status(400).json({
        error: {
          code: "INVALID_USER_ID",
          message: "Geçersiz kullanıcı kimliği."
        }
      });
      return;
    }

    try {
      service.deleteUser(id, request.auth!.userId);
      response.status(204).send();
    } catch (error) {
      if (error instanceof AuthError) {
        sendAuthError(response, error);
        return;
      }
      throw error;
    }
  });

  return router;
}
