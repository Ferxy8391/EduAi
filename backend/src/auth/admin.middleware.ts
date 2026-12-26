import type { RequestHandler } from "express";

export function createRequireAdminMiddleware(): RequestHandler {
  return (request, response, next) => {
    if (!request.auth) {
      response.status(401).json({
        error: {
          code: "AUTH_REQUIRED",
          message: "Geçerli bir oturum bulunamadı."
        }
      });
      return;
    }

    if (request.auth.role !== "admin") {
      response.status(403).json({
        error: {
          code: "FORBIDDEN",
          message: "Bu işlem için yönetici yetkisi gereklidir."
        }
      });
      return;
    }

    next();
  };
}
