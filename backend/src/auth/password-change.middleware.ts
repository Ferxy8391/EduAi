import type { RequestHandler, Response } from "express";
import jwt, { type JwtPayload as JsonWebTokenPayload } from "jsonwebtoken";
import type { SqliteDatabase } from "../db/database";
import { PASSWORD_CHANGE_COOKIE_NAME } from "./auth.cookies";
import type { PasswordChangeContext } from "./auth.types";

declare global {
  namespace Express {
    interface Request {
      passwordChange?: PasswordChangeContext;
    }
  }
}

function sendUnauthorized(response: Response): void {
  response.status(401).json({
    error: {
      code: "PASSWORD_CHANGE_REQUIRED",
      message: "Geçerli bir şifre değiştirme oturumu bulunamadı."
    }
  });
}

export function createPasswordChangeMiddleware(
  database: SqliteDatabase,
  jwtSecret: string
): RequestHandler {
  return (request, response, next) => {
    const cookieHeader = request.headers.cookie;
    const cookiePair = cookieHeader
      ?.split(";")
      .map((item) => item.trim())
      .find((item) => item.startsWith(`${PASSWORD_CHANGE_COOKIE_NAME}=`));

    if (!cookiePair) {
      sendUnauthorized(response);
      return;
    }

    const token = decodeURIComponent(
      cookiePair.slice(cookiePair.indexOf("=") + 1)
    );

    let payload: JsonWebTokenPayload;
    try {
      const verified = jwt.verify(token, jwtSecret, {
        algorithms: ["HS256"]
      });

      if (typeof verified === "string") {
        sendUnauthorized(response);
        return;
      }
      payload = verified;
    } catch {
      sendUnauthorized(response);
      return;
    }

    if (
      payload.purpose !== "password_change" ||
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.jti !== "string" ||
      typeof payload.exp !== "number" ||
      typeof payload.sessionVersion !== "number"
    ) {
      sendUnauthorized(response);
      return;
    }

    const userId = Number(payload.sub);
    const revokedToken = database
      .prepare("SELECT 1 FROM revoked_tokens WHERE jti = ?")
      .get(payload.jti);

    if (revokedToken) {
      sendUnauthorized(response);
      return;
    }

    const user = database
      .prepare(
        `SELECT id, email, is_active, must_change_password, session_version
         FROM users WHERE id = ?`
      )
      .get(userId) as
      | {
          id: number;
          email: string;
          is_active: number;
          must_change_password: number;
          session_version: number;
        }
      | undefined;

    if (
      !user ||
      user.email !== payload.email ||
      user.is_active !== 1 ||
      user.must_change_password !== 1 ||
      user.session_version !== payload.sessionVersion
    ) {
      sendUnauthorized(response);
      return;
    }

    request.passwordChange = {
      userId,
      email: payload.email,
      tokenId: payload.jti,
      expiresAt: payload.exp,
      sessionVersion: payload.sessionVersion
    };
    next();
  };
}
