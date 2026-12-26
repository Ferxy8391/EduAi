import cors from "cors";
import express, {
  type ErrorRequestHandler,
  type Express
} from "express";
import type { SignOptions } from "jsonwebtoken";
import { createAdminRouter } from "./admin/admin.routes";
import { createAuthRouter } from "./auth/auth.routes";
import { createTestRouter } from "./tests/test.routes";
import { createAdminContentRouter } from "./admin/content.routes";
import { createLearningRouter } from "./learning/learning.routes";
import type { SqliteDatabase } from "./db/database";

interface CreateAppOptions {
  database: SqliteDatabase;
  jwtSecret: string;
  jwtExpiresIn: SignOptions["expiresIn"];
  corsOrigin?: string;
  secureCookies?: boolean;
}

export function assertJwtSecret(secret: string): void {
  if (
    secret.length < 32 ||
    secret === "replace-with-a-long-random-secret"
  ) {
    throw new Error("JWT_SECRET must be at least 32 characters");
  }
}

export function createApp(options: CreateAppOptions): Express {
  assertJwtSecret(options.jwtSecret);

  const app = express();
  app.use(
    cors({
      origin: options.corsOrigin ?? false,
      credentials: true,
      allowedHeaders: ["Content-Type", "Authorization", "X-Auth-Mode"]
    })
  );
  app.use(express.json({ limit: "10kb" }));

  app.get("/api/health", (_request, response) => {
    response.json({
      status: "ok",
      service: "AI EDU API",
      database: "connected"
    });
  });

  app.get("/api/health/database", (_request, response) => {
    const result = options.database.prepare("SELECT 1 AS result").get() as {
      result: number;
    };

    response.json({
      status: "ok",
      database: result.result === 1 ? "connected" : "unavailable"
    });
  });

  app.use(
    "/api/auth",
    createAuthRouter({
      database: options.database,
      jwtSecret: options.jwtSecret,
      jwtExpiresIn: options.jwtExpiresIn,
      secureCookies: options.secureCookies ?? false
    })
  );

  app.use(
    "/api/admin",
    createAdminRouter({
      database: options.database,
      jwtSecret: options.jwtSecret
    })
  );

  app.use(
    "/api/tests",
    createTestRouter({
      database: options.database,
      jwtSecret: options.jwtSecret
    })
  );

  app.use(
    "/api/admin/content",
    createAdminContentRouter({
      database: options.database,
      jwtSecret: options.jwtSecret
    })
  );

  app.use(
    "/api/learning",
    createLearningRouter({
      database: options.database,
      jwtSecret: options.jwtSecret
    })
  );

  app.use((_request, response) => {
    response.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "İstenen API uç noktası bulunamadı."
      }
    });
  });

  const errorHandler: ErrorRequestHandler = (
    error,
    request,
    response,
    next
  ) => {
    if (response.headersSent) {
      next(error);
      return;
    }

    console.error("Unhandled API error", {
      method: request.method,
      path: request.path,
      errorName: error instanceof Error ? error.name : "Unknown"
    });

    response.status(500).json({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Beklenmeyen bir sunucu hatası oluştu."
      }
    });
  };

  app.use(errorHandler);
  return app;
}
