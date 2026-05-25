import { dbGetAll, dbRun } from '../db/client';
import { BudgetCategory } from '../types/models';
import { nowIso } from '../utils/date';
import { createId } from '../utils/id';
import { fromDbBoolean, toDbBoolean } from './helpers';

type BudgetCategoryRow = {
  id: string;
  user_id: string;
  plan_id: string | null;
  category_name: string;
  allocated_amount: number;
  spent_amount: number;
  percentage: number;
  rationale: string | null;
  editable: number;
  created_at: string;
  updated_at: string;
};

const mapBudgetCategory = (row: BudgetCategoryRow): BudgetCategory => ({
  id: row.id,
  userId: row.user_id,
  planId: row.plan_id,
  categoryName: row.category_name,
  allocatedAmount: row.allocated_amount,
  spentAmount: row.spent_amount,
  percentage: row.percentage,
  rationale: row.rationale,
  editable: fromDbBoolean(row.editable),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export interface BudgetCategoryInput {
  categoryName: string;
  allocatedAmount: number;
  spentAmount?: number;
  percentage: number;
  rationale?: string;
  editable?: boolean;
}

export const budgetRepository = {
  async listByUserId(userId: string, planId?: string) {
    const rows = planId
      ? await dbGetAll<BudgetCategoryRow>(
          'SELECT * FROM budget_categories WHERE user_id = ? AND plan_id = ? ORDER BY category_name ASC',
          [userId, planId]
        )
      : await dbGetAll<BudgetCategoryRow>(
          `SELECT * FROM budget_categories
           WHERE user_id = ?
           ORDER BY datetime(created_at) DESC`,
          [userId]
        );
    return rows.map(mapBudgetCategory);
  },

  async replaceForPlan(userId: string, planId: string, categories: BudgetCategoryInput[]) {
    await dbRun(
      'DELETE FROM budget_categories WHERE user_id = ? AND plan_id = ?',
      [userId, planId]
    );

    for (const category of categories) {
      const now = nowIso();
      await dbRun(
        `INSERT INTO budget_categories (
          id, user_id, plan_id, category_name, allocated_amount, spent_amount, percentage, rationale, editable, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          createId(),
          userId,
          planId,
          category.categoryName,
          category.allocatedAmount,
          category.spentAmount ?? 0,
          category.percentage,
          category.rationale ?? null,
          toDbBoolean(category.editable ?? true),
          now,
          now,
        ]
      );
    }
  },

  async clearByUserId(userId: string) {
    await dbRun('DELETE FROM budget_categories WHERE user_id = ?', [userId]);
  },
};

