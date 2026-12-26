import assert from "node:assert/strict";
import fs from "node:fs";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import bcrypt from "bcrypt";
import { createApp } from "../app";
import { createDatabase, initializeDatabase } from "../db/database";

const jwtSecret = "test-only-jwt-secret-at-least-32-characters";

interface ApiResponse {
  status: number;
  body: Record<string, unknown>;
  setCookie?: string;
}

async function request(
  baseUrl: string,
  endpoint: string,
  options: {
    method?: string;
    token?: string;
    cookie?: string;
    authMode?: boolean;
    body?: unknown;
  } = {}
): Promise<ApiResponse> {
  const response = await fetch(`${baseUrl}${endpoint}`, {
    method: options.method ?? "GET",
    headers: {
      ...(options.body ? { "content-type": "application/json" } : {}),
      ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
      ...(options.cookie ? { cookie: options.cookie } : {}),
      ...(options.authMode ? { "x-auth-mode": "cookie" } : {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  return {
    status: response.status,
    body: (await response.json()) as Record<string, unknown>,
    setCookie: response.headers.get("set-cookie") ?? undefined
  };
}

test("auth API supports register, login, me, logout and revocation", async (context) => {
  const temporaryDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), "ai-edu-auth-test-")
  );
  const database = createDatabase(path.join(temporaryDirectory, "auth.sqlite"));
  initializeDatabase(database);

  const app = createApp({
    database,
    jwtSecret,
    jwtExpiresIn: "1h"
  });
  const server = app.listen(0);

  context.after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    database.close();
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  });

  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const registerResponse = await request(baseUrl, "/api/auth/register", {
    method: "POST",
    body: {
      fullName: "Test Öğrenci",
      email: "TEST@example.com",
      password: "StrongPass1",
      englishLevel: "A2"
    }
  });

  assert.equal(registerResponse.status, 201);
  const registerData = registerResponse.body as {
    token: string;
    user: { id: number; email: string; englishLevel: string };
  };
  assert.equal(registerData.user.email, "test@example.com");
  assert.equal(registerData.user.englishLevel, "A2");
  assert.ok(registerData.token);
  assert.match(registerResponse.setCookie ?? "", /ai_edu_auth=/);
  assert.match(registerResponse.setCookie ?? "", /HttpOnly/);
  assert.match(registerResponse.setCookie ?? "", /SameSite=Lax/);
  assert.match(registerResponse.setCookie ?? "", /Path=\/api/);

  const passwordHash = database
    .prepare("SELECT password_hash FROM users WHERE id = ?")
    .get(registerData.user.id) as { password_hash: string };
  assert.match(passwordHash.password_hash, /^\$2[aby]\$/);
  assert.notEqual(passwordHash.password_hash, "StrongPass1");

  const duplicateResponse = await request(baseUrl, "/api/auth/register", {
    method: "POST",
    body: {
      fullName: "Başka Kullanıcı",
      email: "test@example.com",
      password: "StrongPass2",
      englishLevel: "B1"
    }
  });
  assert.equal(duplicateResponse.status, 409);

  const invalidRegisterResponse = await request(baseUrl, "/api/auth/register", {
    method: "POST",
    body: {
      fullName: "",
      email: "not-an-email",
      password: "weak",
      englishLevel: "Z9"
    }
  });
  assert.equal(invalidRegisterResponse.status, 400);

  const injectionResponse = await request(baseUrl, "/api/auth/register", {
    method: "POST",
    body: {
      fullName: "Enjeksiyon Testi",
      email: "test@example.com' OR 1=1 --",
      password: "StrongPass3",
      englishLevel: "A1"
    }
  });
  assert.equal(injectionResponse.status, 400);

  const loginResponse = await request(baseUrl, "/api/auth/login", {
    method: "POST",
    body: {
      email: "TEST@example.com",
      password: "StrongPass1"
    }
  });
  assert.equal(loginResponse.status, 200);
  const loginData = loginResponse.body as { token: string };
  assert.ok(loginData.token);

  const cookieLoginResponse = await request(baseUrl, "/api/auth/login", {
    method: "POST",
    authMode: true,
    body: {
      email: "TEST@example.com",
      password: "StrongPass1"
    }
  });
  assert.equal(cookieLoginResponse.status, 200);
  assert.equal(Object.hasOwn(cookieLoginResponse.body, "token"), false);
  const loginCookie = cookieLoginResponse.setCookie?.split(";")[0];
  assert.ok(loginCookie);

  const wrongLoginResponse = await request(baseUrl, "/api/auth/login", {
    method: "POST",
    body: {
      email: "test@example.com",
      password: "WrongPass1"
    }
  });
  assert.equal(wrongLoginResponse.status, 401);

  const missingAuthResponse = await request(baseUrl, "/api/auth/me");
  assert.equal(missingAuthResponse.status, 401);

  const malformedAuthResponse = await request(baseUrl, "/api/auth/me", {
    token: "not-a-jwt"
  });
  assert.equal(malformedAuthResponse.status, 401);

  const meResponse = await request(baseUrl, "/api/auth/me", {
    cookie: loginCookie
  });
  assert.equal(meResponse.status, 200);
  const meData = meResponse.body as {
    user: { id: number; email: string };
  };
  assert.equal(meData.user.id, registerData.user.id);
  assert.equal(meData.user.email, "test@example.com");

  const logoutResponse = await request(baseUrl, "/api/auth/logout", {
    method: "POST",
    token: loginData.token
  });
  assert.equal(logoutResponse.status, 200);

  const revokedResponse = await request(baseUrl, "/api/auth/me", {
    token: loginData.token
  });
  assert.equal(revokedResponse.status, 401);

  const cookieMeResponse = await request(baseUrl, "/api/auth/me", {
    cookie: loginCookie
  });
  assert.equal(cookieMeResponse.status, 200);

  const cookieLogoutResponse = await request(baseUrl, "/api/auth/logout", {
    method: "POST",
    cookie: loginCookie
  });
  assert.equal(cookieLogoutResponse.status, 200);

  const cookieRevokedResponse = await request(baseUrl, "/api/auth/me", {
    cookie: loginCookie
  });
  assert.equal(cookieRevokedResponse.status, 401);

  const profileLogin = await request(baseUrl, "/api/auth/login", {
    method: "POST",
    body: {
      email: "test@example.com",
      password: "StrongPass1"
    }
  });
  assert.equal(profileLogin.status, 200);
  const profileCookie = profileLogin.setCookie?.split(";")[0];
  assert.ok(profileCookie);

  const profileUpdate = await request(baseUrl, "/api/auth/me", {
    method: "PATCH",
    cookie: profileCookie,
    body: {
      fullName: "Güncel Test Öğrenci",
      email: "profile-changed@example.com",
      profileImageUrl: "https://example.com/avatar.png",
      currentPassword: "StrongPass1"
    }
  });
  assert.equal(profileUpdate.status, 200);
  const profileUpdatedCookie = profileUpdate.setCookie?.split(";")[0];
  assert.ok(profileUpdatedCookie);

  const passwordUpdate = await request(baseUrl, "/api/auth/update-password", {
    method: "POST",
    cookie: profileUpdatedCookie,
    body: {
      currentPassword: "StrongPass1",
      newPassword: "StrongPass2"
    }
  });
  assert.equal(passwordUpdate.status, 200);

  const oldPasswordLogin = await request(baseUrl, "/api/auth/login", {
    method: "POST",
    body: {
      email: "profile-changed@example.com",
      password: "StrongPass1"
    }
  });
  assert.equal(oldPasswordLogin.status, 401);

  const newPasswordLogin = await request(baseUrl, "/api/auth/login", {
    method: "POST",
    body: {
      email: "profile-changed@example.com",
      password: "StrongPass2"
    }
  });
  assert.equal(newPasswordLogin.status, 200);
});

test("auth API rejects unsafe configuration", () => {
  const temporaryDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), "ai-edu-auth-config-test-")
  );
  const database = createDatabase(path.join(temporaryDirectory, "config.sqlite"));
  initializeDatabase(database);

  try {
    assert.throws(
      () =>
        createApp({
          database,
          jwtSecret: "",
          jwtExpiresIn: "1h"
        }),
      /JWT_SECRET/
    );
  } finally {
    database.close();
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
});

test("temporary password uses short-lived change-password cookie", async (context) => {
  const temporaryDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), "ai-edu-password-change-test-")
  );
  const database = createDatabase(path.join(temporaryDirectory, "change.sqlite"));
  initializeDatabase(database);

  const temporaryPassword = "TempPass1!";
  const passwordHash = await bcrypt.hash(temporaryPassword, 12);
  database
    .prepare(
      `INSERT INTO users (
         full_name, email, password_hash, english_level, role, is_active,
         must_change_password, temporary_password_expires_at, session_version
       ) VALUES (?, ?, ?, 'A1', 'user', 1, 1, datetime('now', '+24 hours'), 1)`
    )
    .run("Geçici Öğrenci", "temporary@example.com", passwordHash);

  const expiredHash = await bcrypt.hash("ExpiredPass1!", 12);
  database
    .prepare(
      `INSERT INTO users (
         full_name, email, password_hash, english_level, role, is_active,
         must_change_password, temporary_password_expires_at, session_version
       ) VALUES (?, ?, ?, 'A1', 'user', 1, 1, datetime('now', '-1 hour'), 1)`
    )
    .run("Süresi Dolmuş Öğrenci", "expired@example.com", expiredHash);

  const app = createApp({
    database,
    jwtSecret,
    jwtExpiresIn: "1h"
  });
  const server = app.listen(0);

  context.after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    database.close();
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  });

  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const expiredLoginResponse = await request(baseUrl, "/api/auth/login", {
    method: "POST",
    body: {
      email: "expired@example.com",
      password: "ExpiredPass1!"
    }
  });
  assert.equal(expiredLoginResponse.status, 401);

  const loginResponse = await request(baseUrl, "/api/auth/login", {
    method: "POST",
    authMode: true,
    body: {
      email: "temporary@example.com",
      password: temporaryPassword
    }
  });
  assert.equal(loginResponse.status, 200);
  assert.equal(loginResponse.body.passwordChangeRequired, true);
  assert.equal(Object.hasOwn(loginResponse.body, "token"), false);
  assert.match(loginResponse.setCookie ?? "", /ai_edu_password_change=/);
  assert.match(loginResponse.setCookie ?? "", /HttpOnly/);
  assert.match(loginResponse.setCookie ?? "", /Path=\/api\/auth/);

  const passwordChangeCookie = loginResponse.setCookie?.split(";")[0];
  assert.ok(passwordChangeCookie);

  const statusResponse = await request(
    baseUrl,
    "/api/auth/password-change-status",
    { cookie: passwordChangeCookie }
  );
  assert.equal(statusResponse.status, 200);

  const cancelResponse = await request(
    baseUrl,
    "/api/auth/cancel-password-change",
    {
      method: "POST",
      cookie: passwordChangeCookie
    }
  );
  assert.equal(cancelResponse.status, 200);

  const canceledStatusResponse = await request(
    baseUrl,
    "/api/auth/password-change-status",
    { cookie: passwordChangeCookie }
  );
  assert.equal(canceledStatusResponse.status, 401);

  const canceledChangeResponse = await request(
    baseUrl,
    "/api/auth/change-password",
    {
      method: "POST",
      cookie: passwordChangeCookie,
      body: {
        currentPassword: temporaryPassword,
        newPassword: "PermanentPass2"
      }
    }
  );
  assert.equal(canceledChangeResponse.status, 401);

  const secondLoginResponse = await request(baseUrl, "/api/auth/login", {
    method: "POST",
    authMode: true,
    body: {
      email: "temporary@example.com",
      password: temporaryPassword
    }
  });
  assert.equal(secondLoginResponse.status, 200);
  const secondPasswordChangeCookie =
    secondLoginResponse.setCookie?.split(";")[0];
  assert.ok(secondPasswordChangeCookie);

  const changeResponse = await request(
    baseUrl,
    "/api/auth/change-password",
    {
      method: "POST",
      authMode: true,
      cookie: secondPasswordChangeCookie,
      body: {
        currentPassword: temporaryPassword,
        newPassword: "PermanentPass2"
      }
    }
  );
  assert.equal(changeResponse.status, 200);
  assert.equal(Object.hasOwn(changeResponse.body, "token"), false);
  assert.match(changeResponse.setCookie ?? "", /ai_edu_auth=/);

  const updated = database
    .prepare(
      `SELECT password_hash, must_change_password, session_version,
              temporary_password_expires_at
       FROM users WHERE email = ?`
    )
    .get("temporary@example.com") as {
    password_hash: string;
    must_change_password: number;
    session_version: number;
    temporary_password_expires_at: string | null;
  };

  assert.equal(updated.must_change_password, 0);
  assert.equal(updated.session_version, 2);
  assert.equal(updated.temporary_password_expires_at, null);
  assert.notEqual(updated.password_hash, passwordHash);
  assert.equal(
    await bcrypt.compare("PermanentPass2", updated.password_hash),
    true
  );
});
