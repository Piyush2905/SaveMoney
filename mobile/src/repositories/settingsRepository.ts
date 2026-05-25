import { dbGetFirst, dbRun } from '../db/client';
import { Settings, ThemeMode } from '../types/models';
import { nowIso } from '../utils/date';
import { createId } from '../utils/id';
import { fromDbBoolean, toDbBoolean } from './helpers';

type SettingsRow = {
  id: string;
  user_id: string;
  soft_alert_threshold: number;
  hard_alert_threshold: number;
  theme_mode: ThemeMode;
  currency: string;
  notifications_enabled: number;
  created_at: string;
  updated_at: string;
};

const mapSettings = (row: SettingsRow): Settings => ({
  id: row.id,
  userId: row.user_id,
  softAlertThreshold: row.soft_alert_threshold,
  hardAlertThreshold: row.hard_alert_threshold,
  themeMode: row.theme_mode,
  currency: row.currency,
  notificationsEnabled: fromDbBoolean(row.notifications_enabled),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const settingsRepository = {
  async ensureForUser(userId: string, currency = 'USD') {
    const current = await this.getByUserId(userId);
    if (current) {
      return current;
    }

    const now = nowIso();
    const id = createId();
    await dbRun(
      `INSERT INTO settings (
        id, user_id, soft_alert_threshold, hard_alert_threshold, theme_mode,
        currency, notifications_enabled, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, userId, 80, 100, 'system', currency, 1, now, now]
    );
    return this.getByUserId(userId);
  },

  async getByUserId(userId: string): Promise<Settings | null> {
    const row = await dbGetFirst<SettingsRow>(
      'SELECT * FROM settings WHERE user_id = ? LIMIT 1',
      [userId]
    );
    return row ? mapSettings(row) : null;
  },

  async update(
    userId: string,
    payload: Partial<
      Pick<
        Settings,
        | 'softAlertThreshold'
        | 'hardAlertThreshold'
        | 'themeMode'
        | 'currency'
        | 'notificationsEnabled'
      >
    >
  ) {
    const current = await this.ensureForUser(userId);
    if (!current) {
      return null;
    }

    await dbRun(
      `UPDATE settings
       SET soft_alert_threshold = ?,
           hard_alert_threshold = ?,
           theme_mode = ?,
           currency = ?,
           notifications_enabled = ?,
           updated_at = ?
       WHERE user_id = ?`,
      [
        payload.softAlertThreshold ?? current.softAlertThreshold,
        payload.hardAlertThreshold ?? current.hardAlertThreshold,
        payload.themeMode ?? current.themeMode,
        payload.currency ?? current.currency,
        toDbBoolean(payload.notificationsEnabled ?? current.notificationsEnabled),
        nowIso(),
        userId,
      ]
    );

    return this.getByUserId(userId);
  },
};

