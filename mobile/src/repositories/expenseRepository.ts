import { dbGetAll, dbGetFirst, dbRun } from '../db/client';
import { CategorySpend, Expense, MonthlySpendPoint } from '../types/models';
import { monthKey, toMonthRange } from '../utils/date';
import { createId } from '../utils/id';
import { fromDbBoolean, toDbBoolean } from './helpers';

type ExpenseRow = {
  id: string;
  user_id: string;
  amount: number;
  category: string;
  date: string;
  note: string | null;
  merchant: string | null;
  source: 'manual' | 'csv' | 'ai' | 'seed';
  recurring: number;
  fingerprint: string | null;
  created_at: string;
  updated_at: string;
};

type CategorySpendRow = {
  category: string;
  amount: number;
};

type MonthSpendRow = {
  month_label: string;
  total: number;
};

const mapExpense = (row: ExpenseRow): Expense => ({
  id: row.id,
  userId: row.user_id,
  amount: row.amount,
  category: row.category,
  date: row.date,
  note: row.note,
  merchant: row.merchant,
  source: row.source,
  recurring: fromDbBoolean(row.recurring),
  fingerprint: row.fingerprint,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export interface ExpenseFilters {
  category?: string;
  month?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}

export interface ExpenseInput {
  amount: number;
  category: string;
  date: string;
  note?: string | null;
  merchant?: string | null;
  source?: 'manual' | 'csv' | 'ai' | 'seed';
  recurring?: boolean;
  fingerprint?: string | null;
}

const buildWhere = (userId: string, filters?: ExpenseFilters) => {
  const clauses = ['user_id = ?'];
  const params: Array<string | number | null> = [userId];

  if (filters?.category && filters.category !== 'All') {
    clauses.push('category = ?');
    params.push(filters.category);
  }

  if (filters?.month) {
    clauses.push("strftime('%Y-%m', date) = ?");
    params.push(filters.month);
  } else if (filters?.startDate && filters?.endDate) {
    clauses.push('date BETWEEN ? AND ?');
    params.push(filters.startDate, filters.endDate);
  }

  if (filters?.search) {
    clauses.push('(LOWER(note) LIKE ? OR LOWER(merchant) LIKE ?)');
    const token = `%${filters.search.trim().toLowerCase()}%`;
    params.push(token, token);
  }

  return {
    whereSql: clauses.join(' AND '),
    params,
  };
};

export const expenseRepository = {
  async listByUserId(userId: string, filters?: ExpenseFilters) {
    const where = buildWhere(userId, filters);
    const rows = await dbGetAll<ExpenseRow>(
      `SELECT * FROM expenses WHERE ${where.whereSql} ORDER BY date DESC, created_at DESC`,
      where.params
    );
    return rows.map(mapExpense);
  },

  async getById(id: string) {
    const row = await dbGetFirst<ExpenseRow>(
      'SELECT * FROM expenses WHERE id = ? LIMIT 1',
      [id]
    );
    return row ? mapExpense(row) : null;
  },

  async create(userId: string, input: ExpenseInput) {
    const id = createId();
    const now = new Date().toISOString();
    await dbRun(
      `INSERT INTO expenses (
        id, user_id, amount, category, date, note, merchant, source, recurring, fingerprint, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        userId,
        input.amount,
        input.category,
        input.date,
        input.note ?? null,
        input.merchant ?? null,
        input.source ?? 'manual',
        toDbBoolean(input.recurring ?? false),
        input.fingerprint ?? null,
        now,
        now,
      ]
    );
    return this.getById(id);
  },

  async update(id: string, input: Partial<ExpenseInput>) {
    const current = await this.getById(id);
    if (!current) {
      throw new Error('Expense not found.');
    }

    await dbRun(
      `UPDATE expenses
       SET amount = ?, category = ?, date = ?, note = ?, merchant = ?, source = ?, recurring = ?, fingerprint = ?, updated_at = ?
       WHERE id = ?`,
      [
        input.amount ?? current.amount,
        input.category ?? current.category,
        input.date ?? current.date,
        input.note ?? current.note ?? null,
        input.merchant ?? current.merchant ?? null,
        input.source ?? current.source,
        toDbBoolean(input.recurring ?? current.recurring),
        input.fingerprint ?? current.fingerprint ?? null,
        new Date().toISOString(),
        id,
      ]
    );

    return this.getById(id);
  },

  async remove(id: string) {
    await dbRun('DELETE FROM expenses WHERE id = ?', [id]);
  },

  async totalSpentForMonth(userId: string, month = monthKey(new Date())) {
    const row = await dbGetFirst<{ total: number }>(
      `SELECT COALESCE(SUM(amount), 0) as total
       FROM expenses
       WHERE user_id = ? AND strftime('%Y-%m', date) = ?`,
      [userId, month]
    );
    return row?.total ?? 0;
  },

  async categoryBreakdown(userId: string, month = monthKey(new Date())) {
    const rows = await dbGetAll<CategorySpendRow>(
      `SELECT category, COALESCE(SUM(amount), 0) as amount
       FROM expenses
       WHERE user_id = ? AND strftime('%Y-%m', date) = ?
       GROUP BY category
       ORDER BY amount DESC`,
      [userId, month]
    );
    return rows.map(
      (row): CategorySpend => ({ category: row.category, amount: row.amount })
    );
  },

  async monthlyTrend(userId: string, monthsBack = 6) {
    const rows = await dbGetAll<MonthSpendRow>(
      `SELECT strftime('%Y-%m', date) as month_label, COALESCE(SUM(amount), 0) as total
       FROM expenses
       WHERE user_id = ?
       GROUP BY month_label
       ORDER BY month_label DESC
       LIMIT ?`,
      [userId, monthsBack]
    );

    return rows
      .reverse()
      .map(
        (row): MonthlySpendPoint => ({
          monthLabel: row.month_label,
          total: row.total,
        })
      );
  },

  async findDuplicate(userId: string, fingerprint: string) {
    const row = await dbGetFirst<{ id: string }>(
      'SELECT id FROM expenses WHERE user_id = ? AND fingerprint = ? LIMIT 1',
      [userId, fingerprint]
    );
    return row?.id ?? null;
  },

  async clearUserData(userId: string) {
    await dbRun('DELETE FROM expenses WHERE user_id = ?', [userId]);
  },

  async totalSpentInRange(userId: string, start: string, end: string) {
    const row = await dbGetFirst<{ total: number }>(
      `SELECT COALESCE(SUM(amount), 0) as total
       FROM expenses
       WHERE user_id = ? AND date BETWEEN ? AND ?`,
      [userId, start, end]
    );
    return row?.total ?? 0;
  },

  async totalSpentCurrentMonth(userId: string) {
    const range = toMonthRange(new Date());
    return this.totalSpentInRange(userId, range.start, range.end);
  },
};

