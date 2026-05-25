import { dbGetAll, dbGetFirst, dbRun } from '../db/client';
import { Goal, GoalStatus, GoalTimeframeType } from '../types/models';
import { nowIso } from '../utils/date';
import { createId } from '../utils/id';

type GoalRow = {
  id: string;
  user_id: string;
  name: string;
  product_name: string | null;
  target_amount: number;
  saved_amount: number;
  timeframe_type: GoalTimeframeType;
  target_date: string | null;
  product_url: string | null;
  fetched_price: number | null;
  notes: string | null;
  status: GoalStatus;
  created_at: string;
  updated_at: string;
};

const mapGoal = (row: GoalRow): Goal => ({
  id: row.id,
  userId: row.user_id,
  name: row.name,
  productName: row.product_name,
  targetAmount: row.target_amount,
  savedAmount: row.saved_amount,
  timeframeType: row.timeframe_type,
  targetDate: row.target_date,
  productUrl: row.product_url,
  fetchedPrice: row.fetched_price,
  notes: row.notes,
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export interface GoalInput {
  name: string;
  productName?: string | null;
  targetAmount: number;
  savedAmount: number;
  timeframeType: GoalTimeframeType;
  targetDate?: string | null;
  productUrl?: string | null;
  fetchedPrice?: number | null;
  notes?: string | null;
  status?: GoalStatus;
}

export const goalRepository = {
  async listByUserId(userId: string, status?: GoalStatus) {
    const rows = status
      ? await dbGetAll<GoalRow>(
          'SELECT * FROM goals WHERE user_id = ? AND status = ? ORDER BY created_at DESC',
          [userId, status]
        )
      : await dbGetAll<GoalRow>(
          'SELECT * FROM goals WHERE user_id = ? ORDER BY created_at DESC',
          [userId]
        );
    return rows.map(mapGoal);
  },

  async getById(id: string) {
    const row = await dbGetFirst<GoalRow>(
      'SELECT * FROM goals WHERE id = ? LIMIT 1',
      [id]
    );
    return row ? mapGoal(row) : null;
  },

  async create(userId: string, input: GoalInput) {
    const id = createId();
    const now = nowIso();
    await dbRun(
      `INSERT INTO goals (
        id, user_id, name, product_name, target_amount, saved_amount, timeframe_type, target_date,
        product_url, fetched_price, notes, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        userId,
        input.name,
        input.productName ?? null,
        input.targetAmount,
        input.savedAmount,
        input.timeframeType,
        input.targetDate ?? null,
        input.productUrl ?? null,
        input.fetchedPrice ?? null,
        input.notes ?? null,
        input.status ?? 'active',
        now,
        now,
      ]
    );
    return this.getById(id);
  },

  async update(id: string, input: Partial<GoalInput>) {
    const current = await this.getById(id);
    if (!current) {
      throw new Error('Goal not found.');
    }

    await dbRun(
      `UPDATE goals
       SET name = ?, product_name = ?, target_amount = ?, saved_amount = ?, timeframe_type = ?,
           target_date = ?, product_url = ?, fetched_price = ?, notes = ?, status = ?, updated_at = ?
       WHERE id = ?`,
      [
        input.name ?? current.name,
        input.productName ?? current.productName ?? null,
        input.targetAmount ?? current.targetAmount,
        input.savedAmount ?? current.savedAmount,
        input.timeframeType ?? current.timeframeType,
        input.targetDate ?? current.targetDate ?? null,
        input.productUrl ?? current.productUrl ?? null,
        input.fetchedPrice ?? current.fetchedPrice ?? null,
        input.notes ?? current.notes ?? null,
        input.status ?? current.status,
        nowIso(),
        id,
      ]
    );

    return this.getById(id);
  },

  async remove(id: string) {
    await dbRun('DELETE FROM goals WHERE id = ?', [id]);
  },

  async clearByUserId(userId: string) {
    await dbRun('DELETE FROM goals WHERE user_id = ?', [userId]);
  },
};
