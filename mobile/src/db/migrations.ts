import { dbExec, dbGetFirst } from './client';

const migrations: string[] = [
  `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY NOT NULL,
    full_name TEXT NOT NULL,
    age INTEGER NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone_number TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    monthly_income REAL NOT NULL DEFAULT 0,
    preferred_currency TEXT NOT NULL DEFAULT 'USD',
    onboarding_completed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS goals (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    product_name TEXT,
    target_amount REAL NOT NULL,
    saved_amount REAL NOT NULL DEFAULT 0,
    timeframe_type TEXT NOT NULL,
    target_date TEXT,
    product_url TEXT,
    fetched_price REAL,
    notes TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    amount REAL NOT NULL,
    category TEXT NOT NULL,
    date TEXT NOT NULL,
    note TEXT,
    merchant TEXT,
    source TEXT NOT NULL DEFAULT 'manual',
    recurring INTEGER NOT NULL DEFAULT 0,
    fingerprint TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS budget_categories (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    plan_id TEXT,
    category_name TEXT NOT NULL,
    allocated_amount REAL NOT NULL,
    spent_amount REAL NOT NULL DEFAULT 0,
    percentage REAL NOT NULL DEFAULT 0,
    rationale TEXT,
    editable INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sos_contacts (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    phone_number TEXT,
    email_to_sms_address TEXT,
    relationship TEXT,
    is_primary INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS alerts_log (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    alert_type TEXT NOT NULL,
    threshold_percent REAL NOT NULL,
    message TEXT NOT NULL,
    related_month TEXT NOT NULL,
    sent_notification INTEGER NOT NULL DEFAULT 0,
    sent_sos INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS settings (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL UNIQUE,
    soft_alert_threshold REAL NOT NULL DEFAULT 80,
    hard_alert_threshold REAL NOT NULL DEFAULT 100,
    theme_mode TEXT NOT NULL DEFAULT 'system',
    currency TEXT NOT NULL DEFAULT 'USD',
    notifications_enabled INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS ai_plans (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    monthly_income REAL NOT NULL,
    total_budget REAL NOT NULL,
    summary TEXT NOT NULL,
    saving_recommendation TEXT NOT NULL,
    raw_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS onboarding_state (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL UNIQUE,
    current_step INTEGER NOT NULL DEFAULT 1,
    monthly_income REAL,
    preferred_currency TEXT,
    first_goal_name TEXT,
    first_goal_target REAL,
    completed INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    token TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS csv_imports (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    source_file TEXT NOT NULL,
    rows_imported INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_goals_user_id ON goals(user_id);
  CREATE INDEX IF NOT EXISTS idx_expenses_user_id ON expenses(user_id);
  CREATE INDEX IF NOT EXISTS idx_expenses_user_date ON expenses(user_id, date);
  CREATE INDEX IF NOT EXISTS idx_expenses_fingerprint ON expenses(user_id, fingerprint);
  CREATE INDEX IF NOT EXISTS idx_alerts_user_month ON alerts_log(user_id, related_month);
  CREATE INDEX IF NOT EXISTS idx_budget_user_plan ON budget_categories(user_id, plan_id);
  `,
  `
  ALTER TABLE users ADD COLUMN username TEXT;
  UPDATE users
  SET username = 'user_' || substr(id, 1, 8)
  WHERE username IS NULL OR trim(username) = '';
  CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(username);
  `,
  `
  CREATE TABLE IF NOT EXISTS ai_plan_inputs (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    trigger_type TEXT NOT NULL,
    monthly_income REAL NOT NULL,
    currency TEXT NOT NULL,
    fixed_payments_json TEXT NOT NULL,
    goals_json TEXT NOT NULL,
    recent_spending_json TEXT NOT NULL,
    budget_preferences TEXT,
    request_payload_json TEXT NOT NULL,
    response_plan_json TEXT,
    success INTEGER NOT NULL DEFAULT 0,
    error_message TEXT,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_ai_plan_inputs_user_created
    ON ai_plan_inputs(user_id, created_at);
  `,
];

export const runMigrations = async () => {
  const versionRow = await dbGetFirst<{ user_version: number }>(
    'PRAGMA user_version;'
  );
  const currentVersion = versionRow?.user_version ?? 0;

  for (let index = currentVersion; index < migrations.length; index += 1) {
    await dbExec('BEGIN TRANSACTION;');

    try {
      await dbExec(migrations[index]);
      await dbExec(`PRAGMA user_version = ${index + 1};`);
      await dbExec('COMMIT;');
    } catch (error) {
      await dbExec('ROLLBACK;');
      throw error;
    }
  }
};
