import { db } from "@/config/database";
import { Setting, UpdateSettingsRequest } from "@/types";

export class SettingsService {
  async getAllSettings(): Promise<Record<string, any>> {
    const result = await db.query("SELECT key, value FROM settings");

    const settings: Record<string, any> = {};
    result.rows.forEach((row) => {
      settings[row.key] = row.value;
    });

    return settings;
  }

  async getSetting(key: string): Promise<any> {
    const result = await db.query("SELECT value FROM settings WHERE key = $1", [
      key,
    ]);
    return result.rows[0]?.value || null;
  }

  async updateSettings(
    settings: UpdateSettingsRequest,
    updatedBy: string
  ): Promise<void> {
    const client = await db.getClient();

    try {
      await client.query("BEGIN");

      for (const [key, value] of Object.entries(settings)) {
        await client.query(
          `INSERT INTO settings (key, value, updated_by)
           VALUES ($1, $2, $3)
           ON CONFLICT (key) DO UPDATE SET
           value = EXCLUDED.value,
           updated_by = EXCLUDED.updated_by,
           updated_at = CURRENT_TIMESTAMP`,
          [key, JSON.stringify(value), updatedBy]
        );
      }

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async updateSetting(
    key: string,
    value: any,
    updatedBy: string
  ): Promise<void> {
    await db.query(
      `INSERT INTO settings (key, value, updated_by)
       VALUES ($1, $2, $3)
       ON CONFLICT (key) DO UPDATE SET
       value = EXCLUDED.value,
       updated_by = EXCLUDED.updated_by,
       updated_at = CURRENT_TIMESTAMP`,
      [key, JSON.stringify(value), updatedBy]
    );
  }

  async deleteSetting(key: string): Promise<boolean> {
    const result = await db.query("DELETE FROM settings WHERE key = $1", [key]);
    return result.rowCount > 0;
  }

  async getDefaultSettings(): Promise<Record<string, any>> {
    return {
      system_name: "Markaziy Bank - Integratsiyalar Reestri",
      admin_email: "admin@cbu.uz",
      auto_archive: true,
      audit_logging: true,
      email_notifications: true,
      error_alerts: true,
      weekly_reports: false,
      session_timeout: 30,
      max_login_attempts: 3,
      two_factor_auth: false,
      ip_restriction: false,
      monitoring_interval: 5,
      alert_threshold: 95,
      auto_monitoring: true,
      performance_logging: true,
      backup_frequency: "daily",
      log_retention_days: 30,
    };
  }

  async initializeDefaultSettings(): Promise<void> {
    const defaultSettings = await this.getDefaultSettings();
    const existingSettings = await this.getAllSettings();

    for (const [key, value] of Object.entries(defaultSettings)) {
      if (!(key in existingSettings)) {
        await this.updateSetting(key, value, "system");
      }
    }
  }
}

export const settingsService = new SettingsService();
