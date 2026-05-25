import { dbGetAll, dbGetFirst, dbRun } from '../db/client';
import { AIPlan } from '../types/models';
import { nowIso } from '../utils/date';
import { createId } from '../utils/id';

type AIPlanRow = {
  id: string;
  user_id: string;
  title: string;
  monthly_income: number;
  total_budget: number;
  summary: string;
  saving_recommendation: string;
  raw_json: string;
  created_at: string;
  updated_at: string;
};

const mapAIPlan = (row: AIPlanRow): AIPlan => ({
  id: row.id,
  userId: row.user_id,
  title: row.title,
  monthlyIncome: row.monthly_income,
  totalBudget: row.total_budget,
  summary: row.summary,
  savingRecommendation: row.saving_recommendation,
  rawJson: row.raw_json,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export interface AIPlanInput {
  title: string;
  monthlyIncome: number;
  totalBudget: number;
  summary: string;
  savingRecommendation: string;
  rawJson: string;
}

export const aiPlanRepository = {
  async listByUserId(userId: string) {
    const rows = await dbGetAll<AIPlanRow>(
      'SELECT * FROM ai_plans WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );
    return rows.map(mapAIPlan);
  },

  async getLatestByUserId(userId: string) {
    const row = await dbGetFirst<AIPlanRow>(
      'SELECT * FROM ai_plans WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
      [userId]
    );
    return row ? mapAIPlan(row) : null;
  },

  async create(userId: string, input: AIPlanInput) {
    const now = nowIso();
    const id = createId();
    await dbRun(
      `INSERT INTO ai_plans (
        id, user_id, title, monthly_income, total_budget, summary, saving_recommendation, raw_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        userId,
        input.title,
        input.monthlyIncome,
        input.totalBudget,
        input.summary,
        input.savingRecommendation,
        input.rawJson,
        now,
        now,
      ]
    );

    return this.getLatestByUserId(userId);
  },

  async remove(id: string) {
    await dbRun('DELETE FROM ai_plans WHERE id = ?', [id]);
  },

  async clearByUserId(userId: string) {
    await dbRun('DELETE FROM ai_plans WHERE user_id = ?', [userId]);
  },
};
