import { runMigrations } from './migrations';

let initialized = false;

export const initializeDatabase = async () => {
  if (initialized) {
    return;
  }

  await runMigrations();
  initialized = true;
};

