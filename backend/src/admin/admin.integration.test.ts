import assert from "node:assert/strict";
import fs from "node:fs";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import bcrypt from "bcrypt";
import { createApp } from "../app";
import { createDatabase, initializeDatabase } from "../db/database";
import { createInitialAdmin } from "./admin.setup";
import { AdminService } from "./admin.service";

const jwtSecret = "admin-test-secret-at-least-32-characters";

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
    cookie?: string;
    body?: unknown;
  } = {}
): Promise<ApiResponse> {
  const response = await fetch(`${baseUrl}${endpoint}`, {
    method: options.method ?? "GET",
    headers: {
      ...(options.body ? { "content-type": "application/json" } : {}),
      ...(options.cookie ? { cookie: options.cookie } : {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const text = await response.text();
  return {
    status: response.status,
    body: text ? (JSON.parse(text) as Record<string, unknown>) : {},
    setCookie: response.headers.get("set-cookie") ?? undefined
  };
}

async function login(
  baseUrl: string,
  email: string,
  password: string
): Promise<string> {
  const response = await request(baseUrl, "/api/auth/login", {
    method: "POST",
    body: { email, password }
  });

  assert.equal(response.status, 200);
  const cookie = response.setCookie?.split(";")[0];
  assert.ok(cookie);
  return cookie;
}

test("initial admin setup creates only one secure admin", async () => {
  const temporaryDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), "ai-edu-admin-setup-test-")
  );
  const database = createDatabase(path.join(temporaryDirectory, "setup.sqlite"));
  initializeDatabase(database);

  try {
    const admin = await createInitialAdmin(database, {
      fullName: "İlk Yönetici",
      email: "first-admin@example.com",
      password: "StrongAdmin1",
      englishLevel: "C1"
    });

    assert.equal(admin.email, "first-admin@example.com");
    const row = database
      .prepare(
        "SELECT role, is_active, password_hash FROM users WHERE id = ?"
      )
      .get(admin.id) as {
      role: string;
      is_active: number;
      password_hash: string;
    };

    assert.equal(row.role, "admin");
    assert.equal(row.is_active, 1);
    assert.match(row.password_hash, /^\$2[aby]\$/);
    assert.notEqual(row.password_hash, "StrongAdmin1");

    await assert.rejects(
      createInitialAdmin(database, {
        fullName: "İkinci Yönetici",
        email: "second-admin@example.com",
        password: "StrongAdmin2",
        englishLevel: "B2"
      }),
      /zaten bir yönetici/
    );
  } finally {
    database.close();
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
});

test("admin API protects roles and manages users", async (context) => {
  const temporaryDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), "ai-edu-admin-api-test-")
  );
  const database = createDatabase(path.join(temporaryDirectory, "admin.sqlite"));
  initializeDatabase(database);

  await createInitialAdmin(database, {
    fullName: "Ana Yönetici",
    email: "admin@example.com",
    password: "StrongAdmin1",
    englishLevel: "C2"
  });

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

  const normalRegister = await request(baseUrl, "/api/auth/register", {
    method: "POST",
    body: {
      fullName: "Normal Kullanıcı",
      email: "normal@example.com",
      password: "StrongPass1",
      englishLevel: "A2"
    }
  });
  assert.equal(normalRegister.status, 201);
  const normalUser = normalRegister.body.user as { id: number };

  const normalCookie = await login(
    baseUrl,
    "normal@example.com",
    "StrongPass1"
  );
  const adminCookie = await login(
    baseUrl,
    "admin@example.com",
    "StrongAdmin1"
  );

  const policyResponse = await request(
    baseUrl,
    "/api/admin/settings/password-policy",
    { cookie: adminCookie }
  );
  assert.equal(policyResponse.status, 200);
  const policyData = policyResponse.body.policy as {
    minimumLength: number;
    forceChangeOnFirstLogin: boolean;
  };
  assert.equal(policyData.minimumLength, 8);
  assert.equal(policyData.forceChangeOnFirstLogin, true);

  const policyUpdate = await request(
    baseUrl,
    "/api/admin/settings/password-policy",
    {
      method: "PATCH",
      cookie: adminCookie,
      body: {
        minimumLength: 10,
        requireUppercase: true,
        requireLowercase: true,
        requireNumber: true,
        requireSpecial: true,
        forceChangeOnFirstLogin: true,
        temporaryPasswordEnabled: true
      }
    }
  );
  assert.equal(policyUpdate.status, 200);
  const updatedPolicy = policyUpdate.body.policy as {
    minimumLength: number;
    requireSpecial: boolean;
  };
  assert.equal(updatedPolicy.minimumLength, 10);
  assert.equal(updatedPolicy.requireSpecial, true);

  const systemSettingsResponse = await request(
    baseUrl,
    "/api/admin/settings/system",
    { cookie: adminCookie }
  );
  assert.equal(systemSettingsResponse.status, 200);

  const systemSettingsUpdate = await request(
    baseUrl,
    "/api/admin/settings/system",
    {
      method: "PATCH",
      cookie: adminCookie,
      body: {
        language: "tr",
        dailyGoalMinutes: 45,
        notificationsEnabled: true,
        maintenanceMode: false
      }
    }
  );
  assert.equal(systemSettingsUpdate.status, 200);
  const systemSettings = systemSettingsUpdate.body.settings as {
    dailyGoalMinutes: number;
  };
  assert.equal(systemSettings.dailyGoalMinutes, 45);

  const lessonsResponse = await request(
    baseUrl,
    "/api/admin/content/lessons",
    { cookie: adminCookie }
  );
  assert.equal(lessonsResponse.status, 200);
  const lessonsData = lessonsResponse.body.lessons as Array<{ title: string }>;
  assert.ok(lessonsData.some(({ title }) => title === "Am / Is / Are"));

  const createLesson = await request(
    baseUrl,
    "/api/admin/content/lessons",
    {
      method: "POST",
      cookie: adminCookie,
      body: {
        level: "A2",
        category: "Grammar",
        title: "API Ders Testi",
        description: "API üzerinden oluşturulan ders",
        content: "I am learning English.",
        sortOrder: 3,
        estimatedMinutes: 10
      }
    }
  );
  assert.equal(createLesson.status, 201);
  const createdLesson = createLesson.body.lesson as { id: number };

  const deleteLesson = await request(
    baseUrl,
    `/api/admin/content/lessons/${createdLesson.id}`,
    {
      method: "DELETE",
      cookie: adminCookie
    }
  );
  assert.equal(deleteLesson.status, 204);

  const createStudentResponse = await request(
    baseUrl,
    "/api/admin/users",
    {
      method: "POST",
      cookie: adminCookie,
      body: {
        fullName: "Otomatik Öğrenci",
        email: "created-by-admin@example.com",
        englishLevel: "B1"
      }
    }
  );
  assert.equal(createStudentResponse.status, 201);
  const createdStudent = createStudentResponse.body as {
    user: { id: number; role: string; mustChangePassword: boolean };
    temporaryPassword: string;
  };
  assert.equal(createdStudent.user.role, "user");
  assert.equal(createdStudent.user.mustChangePassword, true);
  assert.match(createdStudent.temporaryPassword, /[A-Z]/);
  assert.match(createdStudent.temporaryPassword, /[a-z]/);
  assert.match(createdStudent.temporaryPassword, /\d/);

  const createdHash = database
    .prepare("SELECT password_hash FROM users WHERE id = ?")
    .get(createdStudent.user.id) as { password_hash: string };
  assert.match(createdHash.password_hash, /^\$2[aby]\$/);
  assert.notEqual(createdHash.password_hash, createdStudent.temporaryPassword);

  const summaryResponse = await request(
    baseUrl,
    "/api/admin/users/summary",
    { cookie: adminCookie }
  );
  assert.equal(summaryResponse.status, 200);
  const summary = summaryResponse.body.summary as {
    students: number;
    active: number;
  };
  assert.equal(summary.students, 2);
  assert.equal(summary.active, 2);

  const csvResponse = await fetch(
    `${baseUrl}/api/admin/users/export.csv`,
    { headers: { cookie: adminCookie } }
  );
  assert.equal(csvResponse.status, 200);
  const csv = await csvResponse.text();
  assert.match(csv, /created-by-admin@example.com/);
  assert.doesNotMatch(csv, /password_hash|temporaryPassword|StrongPass/);

  const forbidden = await request(baseUrl, "/api/admin/users", {
    cookie: normalCookie
  });
  assert.equal(forbidden.status, 403);

  const list = await request(baseUrl, "/api/admin/users", {
    cookie: adminCookie
  });
  assert.equal(list.status, 200);
  const listData = list.body as {
    users: Array<{ id: number; role: string; lastLoginAt: string | null }>;
  };
  assert.equal(listData.users.length, 3);
  assert.ok(listData.users.some(({ role }) => role === "admin"));
  assert.ok(listData.users.some(({ role }) => role === "user"));
  assert.ok(
    listData.users.some(
      ({ role, lastLoginAt }) => role === "admin" && lastLoginAt
    )
  );

  const update = await request(
    baseUrl,
    `/api/admin/users/${normalUser.id}`,
    {
      method: "PATCH",
      cookie: adminCookie,
      body: {
        fullName: "Güncel Kullanıcı",
        englishLevel: "B2"
      }
    }
  );
  assert.equal(update.status, 200);
  const updatedUser = update.body.user as {
    fullName: string;
    englishLevel: string;
  };
  assert.equal(updatedUser.fullName, "Güncel Kullanıcı");
  assert.equal(updatedUser.englishLevel, "B2");

  const resetNormalUser = await request(
    baseUrl,
    `/api/admin/users/${normalUser.id}/reset-password`,
    {
      method: "POST",
      cookie: adminCookie,
      body: {
        temporaryPassword: "ResetTemp1!"
      }
    }
  );
  assert.equal(resetNormalUser.status, 200);

  const oldSessionResponse = await request(baseUrl, "/api/auth/me", {
    cookie: normalCookie
  });
  assert.equal(oldSessionResponse.status, 401);

  const deactivate = await request(
    baseUrl,
    `/api/admin/users/${normalUser.id}`,
    {
      method: "PATCH",
      cookie: adminCookie,
      body: { isActive: false }
    }
  );
  assert.equal(deactivate.status, 200);

  const inactiveLogin = await request(baseUrl, "/api/auth/login", {
    method: "POST",
    body: {
      email: "normal@example.com",
      password: "StrongPass1"
    }
  });
  assert.equal(inactiveLogin.status, 401);

  const deleteResponse = await request(
    baseUrl,
    `/api/admin/users/${normalUser.id}`,
    {
      method: "DELETE",
      cookie: adminCookie
    }
  );
  assert.equal(deleteResponse.status, 204);

  const resetResponse = await request(
    baseUrl,
    `/api/admin/users/${createdStudent.user.id}/reset-password`,
    {
      method: "POST",
      cookie: adminCookie,
      body: {
        temporaryPassword: "CustomTemp1!"
      }
    }
  );
  assert.equal(resetResponse.status, 200);
  const resetData = resetResponse.body as {
    temporaryPassword: string;
    expiresAt: string;
  };
  assert.ok(resetData.temporaryPassword);
  assert.ok(resetData.expiresAt);
  assert.equal(resetData.temporaryPassword, "CustomTemp1!");

  const resetState = database
    .prepare(
      "SELECT must_change_password, session_version FROM users WHERE id = ?"
    )
    .get(createdStudent.user.id) as {
    must_change_password: number;
    session_version: number;
  };
  assert.equal(resetState.must_change_password, 1);
  assert.ok(resetState.session_version >= 2);

  const oldPasswordLogin = await request(
    baseUrl,
    "/api/auth/login",
    {
      method: "POST",
      body: {
        email: "created-by-admin@example.com",
        password: createdStudent.temporaryPassword
      }
    }
  );
  assert.equal(oldPasswordLogin.status, 401);

  const temporaryPasswordLogin = await request(
    baseUrl,
    "/api/auth/login",
    {
      method: "POST",
      body: {
        email: "created-by-admin@example.com",
        password: "CustomTemp1!"
      }
    }
  );
  assert.equal(temporaryPasswordLogin.status, 200);
  assert.equal(
    temporaryPasswordLogin.body.passwordChangeRequired,
    true
  );

  const adminUser = database
    .prepare("SELECT id FROM users WHERE email = ?")
    .get("admin@example.com") as { id: number };

  const selfDeactivate = await request(
    baseUrl,
    `/api/admin/users/${adminUser.id}`,
    {
      method: "PATCH",
      cookie: adminCookie,
      body: { isActive: false }
    }
  );
  assert.equal(selfDeactivate.status, 400);

  const selfDelete = await request(
    baseUrl,
    `/api/admin/users/${adminUser.id}`,
    {
      method: "DELETE",
      cookie: adminCookie
    }
  );
  assert.equal(selfDelete.status, 400);

  const secondAdminHash = await bcrypt.hash("StrongAdmin2", 12);
  const secondAdmin = database
    .prepare(
      `INSERT INTO users (
        full_name, email, password_hash, english_level, role, is_active
      ) VALUES (?, ?, ?, 'C1', 'admin', 1)`
    )
    .run(
      "İkinci Yönetici",
      "second-admin@example.com",
      secondAdminHash
    );

  const service = new AdminService(database);
  service.updateUser(
    Number(secondAdmin.lastInsertRowid),
    { role: "user" },
    adminUser.id
  );

  assert.throws(
    () =>
      service.updateUser(
        adminUser.id,
        { isActive: false },
        Number(secondAdmin.lastInsertRowid)
      ),
    /En az bir aktif yönetici/
  );
});
