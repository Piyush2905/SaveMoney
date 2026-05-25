import { dbGetAll, dbGetFirst, dbRun } from '../db/client';
import { InternalUserRecord, User } from '../types/models';
import { nowIso } from '../utils/date';
import { createId } from '../utils/id';
import { fromDbBoolean, toDbBoolean } from './helpers';

type UserRow = {
  id: string;
  full_name: string;
  username: string | null;
  age: number;
  email: string;
  phone_number: string;
  password_hash: string;
  monthly_income: number;
  preferred_currency: string;
  onboarding_completed: number;
  created_at: string;
  updated_at: string;
};

const mapUser = (row: UserRow): User => ({
  id: row.id,
  fullName: row.full_name,
  username: row.username ?? '',
  age: row.age,
  email: row.email,
  phoneNumber: row.phone_number,
  monthlyIncome: row.monthly_income,
  preferredCurrency: row.preferred_currency,
  onboardingCompleted: fromDbBoolean(row.onboarding_completed),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapInternalUser = (row: UserRow): InternalUserRecord => ({
  ...mapUser(row),
  passwordHash: row.password_hash,
});

export interface CreateUserInput {
  fullName: string;
  username: string;
  age: number;
  email: string;
  phoneNumber: string;
  passwordHash: string;
}

export const userRepository = {
  async create(input: CreateUserInput): Promise<User> {
    const id = createId();
    const now = nowIso();

    await dbRun(
      `INSERT INTO users (
        id, full_name, username, age, email, phone_number, password_hash,
        monthly_income, preferred_currency, onboarding_completed, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.fullName,
        input.username.toLowerCase(),
        input.age,
        input.email.toLowerCase(),
        input.phoneNumber,
        input.passwordHash,
        0,
        'USD',
        0,
        now,
        now,
      ]
    );

    const user = await this.getById(id);
    if (!user) {
      throw new Error('Unable to load created user.');
    }

    return user;
  },

  async getByEmail(email: string): Promise<User | null> {
    const row = await dbGetFirst<UserRow>(
      'SELECT * FROM users WHERE lower(email) = ? LIMIT 1',
      [email.toLowerCase()]
    );
    return row ? mapUser(row) : null;
  },

  async getByUsername(username: string): Promise<User | null> {
    const row = await dbGetFirst<UserRow>(
      'SELECT * FROM users WHERE lower(username) = ? LIMIT 1',
      [username.toLowerCase()]
    );
    return row ? mapUser(row) : null;
  },

  async getByLoginIdentifier(identifier: string): Promise<User | null> {
    const normalized = identifier.trim().toLowerCase();
    const row = await dbGetFirst<UserRow>(
      `SELECT * FROM users
       WHERE lower(email) = ? OR lower(username) = ?
       LIMIT 1`,
      [normalized, normalized]
    );
    return row ? mapUser(row) : null;
  },

  async getAuthRecordByLoginIdentifier(identifier: string): Promise<InternalUserRecord | null> {
    const normalized = identifier.trim().toLowerCase();
    const row = await dbGetFirst<UserRow>(
      `SELECT * FROM users
       WHERE lower(email) = ? OR lower(username) = ?
       LIMIT 1`,
      [normalized, normalized]
    );
    return row ? mapInternalUser(row) : null;
  },

  async getById(id: string): Promise<User | null> {
    const row = await dbGetFirst<UserRow>(
      'SELECT * FROM users WHERE id = ? LIMIT 1',
      [id]
    );
    return row ? mapUser(row) : null;
  },

  async listAll(): Promise<User[]> {
    const rows = await dbGetAll<UserRow>(
      'SELECT * FROM users ORDER BY datetime(created_at) DESC'
    );
    return rows.map(mapUser);
  },

  async updateProfile(
    userId: string,
    payload: Partial<
      Pick<
        User,
        'fullName' | 'username' | 'age' | 'phoneNumber' | 'monthlyIncome' | 'preferredCurrency'
      >
    >
  ) {
    const existing = await this.getById(userId);
    if (!existing) {
      throw new Error('User not found.');
    }

    const now = nowIso();

    await dbRun(
      `UPDATE users
       SET full_name = ?,
           username = ?,
           age = ?,
           phone_number = ?,
           monthly_income = ?,
           preferred_currency = ?,
           updated_at = ?
       WHERE id = ?`,
      [
        payload.fullName ?? existing.fullName,
        (payload.username ?? existing.username).toLowerCase(),
        payload.age ?? existing.age,
        payload.phoneNumber ?? existing.phoneNumber,
        payload.monthlyIncome ?? existing.monthlyIncome,
        payload.preferredCurrency ?? existing.preferredCurrency,
        now,
        userId,
      ]
    );

    return this.getById(userId);
  },

  async setOnboardingCompleted(userId: string, completed: boolean) {
    await dbRun(
      `UPDATE users
       SET onboarding_completed = ?, updated_at = ?
       WHERE id = ?`,
      [toDbBoolean(completed), nowIso(), userId]
    );
  },

  async setPasswordHash(userId: string, passwordHash: string) {
    await dbRun(
      `UPDATE users
       SET password_hash = ?, updated_at = ?
       WHERE id = ?`,
      [passwordHash, nowIso(), userId]
    );
  },

  async updateMonthlyIncomeAndCurrency(
    userId: string,
    monthlyIncome: number,
    currency: string
  ) {
    await dbRun(
      `UPDATE users
       SET monthly_income = ?, preferred_currency = ?, updated_at = ?
       WHERE id = ?`,
      [monthlyIncome, currency, nowIso(), userId]
    );
  },
};
