import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createDatabase, initializeDatabase } from "./database";

test("initial migration creates the core tables", () => {
  const temporaryDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), "ai-edu-test-")
  );
  const databasePath = path.join(temporaryDirectory, "test.sqlite");
  const database = createDatabase(databasePath);

  try {
    initializeDatabase(database);

    const tableNames = database
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
      )
      .all() as Array<{ name: string }>;

    assert.deepEqual(
      tableNames.map(({ name }) => name),
      [
        "ai_conversations",
        "ai_messages",
        "conversations",
        "learning_sessions",
        "lessons",
        "messages",
        "notifications",
        "revoked_tokens",
        "schema_migrations",
        "system_settings",
        "test_questions",
        "test_results",
        "user_progress",
        "user_vocabulary",
        "users",
        "vocabulary"
      ]
    );

    initializeDatabase(database);
    const migrationCount = database
      .prepare("SELECT COUNT(*) AS count FROM schema_migrations")
      .get() as { count: number };
    assert.equal(migrationCount.count, 9);

    const policyRow = database
      .prepare("SELECT value FROM system_settings WHERE key = 'password_policy'")
      .get() as { value: string };
    assert.ok(policyRow.value.includes("minimumLength"));

    const seedCounts = database
      .prepare(
        `SELECT
           (SELECT COUNT(*) FROM lessons) AS lessons,
           (SELECT COUNT(*) FROM vocabulary) AS vocabulary`
      )
      .get() as { lessons: number; vocabulary: number };
    assert.ok(seedCounts.lessons >= 3);
    assert.ok(seedCounts.vocabulary >= 2);

    const seedQuestionCount = database
      .prepare("SELECT COUNT(*) AS count FROM test_questions")
      .get() as { count: number };
    assert.ok(seedQuestionCount.count >= 8);

    const userColumns = database
      .prepare("PRAGMA table_info(users)")
      .all() as Array<{ name: string }>;
    assert.ok(userColumns.some(({ name }) => name === "role"));
    assert.ok(userColumns.some(({ name }) => name === "is_active"));
    assert.ok(userColumns.some(({ name }) => name === "must_change_password"));
    assert.ok(userColumns.some(({ name }) => name === "temporary_password_expires_at"));
    assert.ok(userColumns.some(({ name }) => name === "session_version"));
    assert.ok(userColumns.some(({ name }) => name === "last_login_at"));
    assert.ok(userColumns.some(({ name }) => name === "profile_image_url"));

    const learningTableNames = database
      .prepare(
        `SELECT name FROM sqlite_master
         WHERE type = 'table'
           AND name IN (
             'lessons', 'vocabulary', 'user_vocabulary', 'test_questions',
             'test_results', 'user_progress', 'learning_sessions',
             'ai_conversations', 'ai_messages'
           )
         ORDER BY name`
      )
      .all() as Array<{ name: string }>;

    assert.deepEqual(
      learningTableNames.map(({ name }) => name),
      [
        "ai_conversations",
        "ai_messages",
        "learning_sessions",
        "lessons",
        "test_questions",
        "test_results",
        "user_progress",
        "user_vocabulary",
        "vocabulary"
      ]
    );
  } finally {
    database.close();
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
});

test("migration 002 preserves existing user data", () => {
  const temporaryDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), "ai-edu-existing-test-")
  );
  const databasePath = path.join(temporaryDirectory, "existing.sqlite");
  const database = createDatabase(databasePath);

  try {
    database.exec(`
      CREATE TABLE schema_migrations (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const initialMigration = fs.readFileSync(
      path.resolve(__dirname, "migrations/001_initial.sql"),
      "utf8"
    );
    database.exec(initialMigration);
    database
      .prepare(
        "INSERT INTO schema_migrations (id, name) VALUES (?, ?)"
      )
      .run(1, "001_initial");
    database
      .prepare(
        `INSERT INTO users (full_name, email, password_hash, english_level)
         VALUES (?, ?, ?, ?)`
      )
      .run("Mevcut Kullanıcı", "mevcut@example.com", "$2b$hash", "B1");

    initializeDatabase(database);

    const existingUser = database
      .prepare("SELECT full_name, email, english_level FROM users WHERE id = 1")
      .get() as {
      full_name: string;
      email: string;
      english_level: string;
    };

    assert.deepEqual(existingUser, {
      full_name: "Mevcut Kullanıcı",
      email: "mevcut@example.com",
      english_level: "B1"
    });

    const existingUserRole = database
      .prepare("SELECT role, is_active FROM users WHERE id = 1")
      .get() as { role: string; is_active: number };
    assert.deepEqual(existingUserRole, { role: "user", is_active: 1 });

    const revokedTokensTable = database
      .prepare(
        "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'revoked_tokens'"
      )
      .get();
    assert.ok(revokedTokensTable);
  } finally {
    database.close();
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
});
