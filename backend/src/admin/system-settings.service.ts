import type { SqliteDatabase } from "../db/database";

export interface SystemSettings {
  language: "tr" | "en";
  dailyGoalMinutes: number;
  notificationsEnabled: boolean;
  maintenanceMode: boolean;
}

const defaults: SystemSettings = {
  language: "tr",
  dailyGoalMinutes: 30,
  notificationsEnabled: true,
  maintenanceMode: false
};

export class SystemSettingsService {
  constructor(private readonly database: SqliteDatabase) {}

  getSettings(): SystemSettings {
    const row = this.database
      .prepare("SELECT value FROM system_settings WHERE key = 'system'")
      .get() as { value: string } | undefined;

    if (!row) {
      return { ...defaults };
    }

    try {
      return {
        ...defaults,
        ...(JSON.parse(row.value) as Partial<SystemSettings>)
      };
    } catch {
      return { ...defaults };
    }
  }

  updateSettings(settings: SystemSettings): SystemSettings {
    const normalized: SystemSettings = {
      language: settings.language,
      dailyGoalMinutes: Math.max(
        5,
        Math.min(240, settings.dailyGoalMinutes)
      ),
      notificationsEnabled: settings.notificationsEnabled,
      maintenanceMode: settings.maintenanceMode
    };

    this.database
      .prepare(
        `INSERT INTO system_settings (key, value, updated_at)
         VALUES ('system', ?, CURRENT_TIMESTAMP)
         ON CONFLICT(key) DO UPDATE SET
           value = excluded.value,
           updated_at = CURRENT_TIMESTAMP`
      )
      .run(JSON.stringify(normalized));

    return normalized;
  }
}
