import { dbGetAll, dbGetFirst, dbRun } from '../db/client';
import { AlertLog, AlertType } from '../types/models';
import { nowIso } from '../utils/date';
import { createId } from '../utils/id';
import { fromDbBoolean, toDbBoolean } from './helpers';

type AlertLogRow = {
  id: string;
  user_id: string;
  alert_type: AlertType;
  threshold_percent: number;
  message: string;
  related_month: string;
  sent_notification: number;
  sent_sos: number;
  created_at: string;
};

const mapAlert = (row: AlertLogRow): AlertLog => ({
  id: row.id,
  userId: row.user_id,
  alertType: row.alert_type,
  thresholdPercent: row.threshold_percent,
  message: row.message,
  relatedMonth: row.related_month,
  sentNotification: fromDbBoolean(row.sent_notification),
  sentSos: fromDbBoolean(row.sent_sos),
  createdAt: row.created_at,
});

export const alertsRepository = {
  async listByUserId(userId: string) {
    const rows = await dbGetAll<AlertLogRow>(
      'SELECT * FROM alerts_log WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );
    return rows.map(mapAlert);
  },

  async hasTriggered(userId: string, alertType: AlertType, relatedMonth: string) {
    const row = await dbGetFirst<{ id: string }>(
      `SELECT id FROM alerts_log
       WHERE user_id = ? AND alert_type = ? AND related_month = ?
       LIMIT 1`,
      [userId, alertType, relatedMonth]
    );
    return Boolean(row?.id);
  },

  async log(
    userId: string,
    payload: {
      alertType: AlertType;
      thresholdPercent: number;
      message: string;
      relatedMonth: string;
      sentNotification: boolean;
      sentSos: boolean;
    }
  ) {
    await dbRun(
      `INSERT INTO alerts_log (
        id, user_id, alert_type, threshold_percent, message, related_month, sent_notification, sent_sos, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        createId(),
        userId,
        payload.alertType,
        payload.thresholdPercent,
        payload.message,
        payload.relatedMonth,
        toDbBoolean(payload.sentNotification),
        toDbBoolean(payload.sentSos),
        nowIso(),
      ]
    );
  },

  async clearByUserId(userId: string) {
    await dbRun('DELETE FROM alerts_log WHERE user_id = ?', [userId]);
  },
};

