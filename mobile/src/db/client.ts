import * as SQLite from 'expo-sqlite';

let dbInstancePromise: Promise<SQLite.SQLiteDatabase> | null = null;

export type DbParam = string | number | null;

export const getDb = async () => {
  if (!dbInstancePromise) {
    dbInstancePromise = SQLite.openDatabaseAsync('savemoney.db');
  }

  return dbInstancePromise;
};

export const dbRun = async (sql: string, params: DbParam[] = []) => {
  const db = await getDb();
  return db.runAsync(sql, params);
};

export const dbGetFirst = async <T>(sql: string, params: DbParam[] = []) => {
  const db = await getDb();
  return db.getFirstAsync<T>(sql, params);
};

export const dbGetAll = async <T>(sql: string, params: DbParam[] = []) => {
  const db = await getDb();
  return db.getAllAsync<T>(sql, params);
};

export const dbExec = async (sql: string) => {
  const db = await getDb();
  return db.execAsync(sql);
};

