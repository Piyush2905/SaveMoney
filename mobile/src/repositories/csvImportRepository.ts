import { dbGetAll, dbRun } from '../db/client';
import { nowIso } from '../utils/date';
import { createId } from '../utils/id';

type CsvImportRow = {
  id: string;
  user_id: string;
  source_file: string;
  rows_imported: number;
  created_at: string;
};

export const csvImportRepository = {
  async logImport(userId: string, sourceFile: string, rowsImported: number) {
    await dbRun(
      'INSERT INTO csv_imports (id, user_id, source_file, rows_imported, created_at) VALUES (?, ?, ?, ?, ?)',
      [createId(), userId, sourceFile, rowsImported, nowIso()]
    );
  },

  async listByUserId(userId: string) {
    return dbGetAll<CsvImportRow>(
      `SELECT * FROM csv_imports
       WHERE user_id = ?
       ORDER BY datetime(created_at) DESC`,
      [userId]
    );
  },

  async clearByUserId(userId: string) {
    await dbRun('DELETE FROM csv_imports WHERE user_id = ?', [userId]);
  },
};
