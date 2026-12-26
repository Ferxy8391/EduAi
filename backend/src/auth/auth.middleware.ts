import type { RequestHandler, Response } from "express";
import jwt, { type JwtPayload as JsonWebTokenPayload } from "jsonwebtoken";
import type { SqliteDatabase } from "../db/database";
import { AUTH_COOKIE_NAME } from "./auth.cookies";
import type { AuthContext, UserRole } from "./auth.types";

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

interface AuthenticateOptions {
  database: SqliteDatabase;
  jwtSecret: string;
}

function sendUnauthorized(response: Response, code: string): void {
  response.status(401).json({
    error: {
      code,
      message: "Geçerli bir oturum bulunamadı."
    }
  });
}

export function createAuthenticateMiddleware(
  options: AuthenticateOptions
): RequestHandler {
  return (request, response, next) => {
    const authorization = request.headers.authorization;
    let token: string | undefined;

    if (authorization?.startsWith("Bearer ")) {
      token = authorization.slice("Bearer ".length).trim();
    } else {
      const cookieHeader = request.headers.cookie;
      const cookiePair = cookieHeader
        ?.split(";")
        .map((item) => item.trim())
        .find((item) => item.startsWith(`${AUTH_COOKIE_NAME}=`));

      if (cookiePair) {
        token = decodeURIComponent(cookiePair.slice(cookiePair.indexOf("=") + 1));
      }
    }

    if (!token) {
      sendUnauthorized(response, "AUTH_REQUIRED");
      return;
    }

    let payload: JsonWebTokenPayload;
    try {
      const verifiedPayload = jwt.verify(token, options.jwtSecret, {
        algorithms: ["HS256"]
      });

      if (typeof verifiedPayload === "string") {
        sendUnauthorized(response, "INVALID_TOKEN");
        return;
      }

      payload = verifiedPayload;
    } catch {
      sendUnauthorized(response, "INVALID_TOKEN");
      return;
    }

    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.jti !== "string" ||
      typeof payload.exp !== "number" ||
      (payload.sessionVersion !== undefined &&
        typeof payload.sessionVersion !== "number")
    ) {
      sendUnauthorized(response, "INVALID_TOKEN");
      return;
    }

    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      sendUnauthorized(response, "INVALID_TOKEN");
      return;
    }

    const revokedToken = options.database
      .prepare("SELECT 1 FROM revoked_tokens WHERE jti = ?")
      .get(payload.jti);

    if (revokedToken) {
      sendUnauthorized(response, "TOKEN_REVOKED");
      return;
    }

    const user = options.database
      .prepare(
        `SELECT id, email, role, is_active, session_version
         FROM users WHERE id = ?`
      )
      .get(userId) as
      | {
          id: number;
          email: string;
          role: UserRole;
          is_active: number;
          session_version: number;
        }
      | undefined;

    if (
      !user ||
      user.email !== payload.email ||
      user.is_active !== 1 ||
      (payload.sessionVersion !== undefined &&
        payload.sessionVersion !== user.session_version)
    ) {
      sendUnauthorized(response, "USER_NOT_FOUND");
      return;
    }

    request.auth = {
      userId,
      email: payload.email,
      tokenId: payload.jti,
      expiresAt: payload.exp,
      role: user.role,
      sessionVersion: user.session_version
    };
    next();
  };
}
