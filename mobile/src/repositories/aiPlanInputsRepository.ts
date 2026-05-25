import { dbGetAll, dbRun } from '../db/client';
import { AIPlanInputLog, AIPlanInputTriggerType } from '../types/models';
import { nowIso } from '../utils/date';
import { createId } from '../utils/id';
import { fromDbBoolean, toDbBoolean } from './helpers';

type AIPlanInputLogRow = {
  id: string;
  user_id: string;
  trigger_type: AIPlanInputTriggerType;
  monthly_income: number;
  currency: string;
  fixed_payments_json: string;
  goals_json: string;
  recent_spending_json: string;
  budget_preferences: string | null;
  request_payload_json: string;
  response_plan_json: string | null;
  success: number;
  error_message: string | null;
  created_at: string;
};

const mapAIPlanInputLog = (row: AIPlanInputLogRow): AIPlanInputLog => ({
  id: row.id,
  userId: row.user_id,
  triggerType: row.trigger_type,
  monthlyIncome: row.monthly_income,
  currency: row.currency,
  fixedPaymentsJson: row.fixed_payments_json,
  goalsJson: row.goals_json,
  recentSpendingJson: row.recent_spending_json,
  budgetPreferences: row.budget_preferences,
  requestPayloadJson: row.request_payload_json,
  responsePlanJson: row.response_plan_json,
  success: fromDbBoolean(row.success),
  errorMessage: row.error_message,
  createdAt: row.created_at,
});

export interface AIPlanInputLogInput {
  triggerType: AIPlanInputTriggerType;
  monthlyIncome: number;
  currency: string;
  fixedPaymentsJson: string;
  goalsJson: string;
  recentSpendingJson: string;
  budgetPreferences?: string | null;
  requestPayloadJson: string;
  responsePlanJson?: string | null;
  success: boolean;
  errorMessage?: string | null;
}

export const aiPlanInputsRepository = {
  async create(userId: string, input: AIPlanInputLogInput) {
    await dbRun(
      `INSERT INTO ai_plan_inputs (
        id, user_id, trigger_type, monthly_income, currency, fixed_payments_json,
        goals_json, recent_spending_json, budget_preferences, request_payload_json,
        response_plan_json, success, error_message, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        createId(),
        userId,
        input.triggerType,
        input.monthlyIncome,
        input.currency,
        input.fixedPaymentsJson,
        input.goalsJson,
        input.recentSpendingJson,
        input.budgetPreferences ?? null,
        input.requestPayloadJson,
        input.responsePlanJson ?? null,
        toDbBoolean(input.success),
        input.errorMessage ?? null,
        nowIso(),
      ]
    );
  },

  async listByUserId(userId: string) {
    const rows = await dbGetAll<AIPlanInputLogRow>(
      `SELECT * FROM ai_plan_inputs
       WHERE user_id = ?
       ORDER BY datetime(created_at) DESC`,
      [userId]
    );
    return rows.map(mapAIPlanInputLog);
  },

  async clearByUserId(userId: string) {
    await dbRun('DELETE FROM ai_plan_inputs WHERE user_id = ?', [userId]);
  },
};
