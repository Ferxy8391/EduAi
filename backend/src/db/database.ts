import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { env } from "../config/env";

export type SqliteDatabase = Database.Database;

const migrations = [
  { id: 1, name: "001_initial", fileName: "001_initial.sql" },
  { id: 2, name: "002_auth_sessions", fileName: "002_auth_sessions.sql" },
  { id: 3, name: "003_admin_roles", fileName: "003_admin_roles.sql" },
  { id: 4, name: "004_account_management", fileName: "004_account_management.sql" },
  { id: 5, name: "005_learning_platform", fileName: "005_learning_platform.sql" },
  { id: 6, name: "006_test_seed", fileName: "006_test_seed.sql" },
  { id: 7, name: "007_system_settings", fileName: "007_system_settings.sql" },
  { id: 8, name: "008_learning_seed", fileName: "008_learning_seed.sql" },
  { id: 9, name: "009_admin_profile", fileName: "009_admin_profile.sql" }
] as const;

export function createDatabase(databasePath: string): SqliteDatabase {
  const resolvedPath = path.resolve(databasePath);
  fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });

  const database = new Database(resolvedPath);
  database.pragma("foreign_keys = ON");
  database.pragma("journal_mode = WAL");
  return database;
}

export function initializeDatabase(database: SqliteDatabase): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const appliedMigrationNames = new Set(
    (
      database
        .prepare("SELECT name FROM schema_migrations")
        .all() as Array<{ name: string }>
    ).map(({ name }) => name)
  );

  for (const migration of migrations) {
    if (appliedMigrationNames.has(migration.name)) {
      continue;
    }

    const migrationSql = fs.readFileSync(
      path.resolve(__dirname, "migrations", migration.fileName),
      "utf8"
    );

    const applyMigration = database.transaction(() => {
      database.exec(migrationSql);
      database
        .prepare(
          "INSERT INTO schema_migrations (id, name) VALUES (?, ?)"
        )
        .run(migration.id, migration.name);
    });

    applyMigration();
    appliedMigrationNames.add(migration.name);
  }
}

export function openDatabase(): SqliteDatabase {
  const database = createDatabase(env.databasePath);
  initializeDatabase(database);
  return database;
}
