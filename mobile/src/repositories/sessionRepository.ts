import { dbGetFirst, dbRun } from '../db/client';
import { nowIso } from '../utils/date';
import { createId } from '../utils/id';

export const sessionRepository = {
  async create(userId: string, token: string) {
    await dbRun(
      'INSERT INTO sessions (id, user_id, token, created_at) VALUES (?, ?, ?, ?)',
      [createId(), userId, token, nowIso()]
    );
  },

  async getByToken(token: string) {
    return dbGetFirst<{ id: string; user_id: string; token: string }>(
      'SELECT * FROM sessions WHERE token = ? LIMIT 1',
      [token]
    );
  },

  async clearForUser(userId: string) {
    await dbRun('DELETE FROM sessions WHERE user_id = ?', [userId]);
  },
};

