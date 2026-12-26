import type { CookieOptions } from "express";

export const AUTH_COOKIE_NAME = "ai_edu_auth";
export const PASSWORD_CHANGE_COOKIE_NAME = "ai_edu_password_change";

export function createAuthCookieOptions(
  secure: boolean,
  expiresAt: number
): CookieOptions {
  const expires = new Date(expiresAt * 1000);

  return {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/api",
    expires,
    maxAge: Math.max(0, expires.getTime() - Date.now())
  };
}

export function createPasswordChangeCookieOptions(
  secure: boolean,
  expiresAt: number
): CookieOptions {
  const expires = new Date(expiresAt * 1000);

  return {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/api/auth",
    expires,
    maxAge: Math.max(0, expires.getTime() - Date.now())
  };
}
