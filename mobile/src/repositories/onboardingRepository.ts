import { dbGetFirst, dbRun } from '../db/client';
import { OnboardingState } from '../types/models';
import { nowIso } from '../utils/date';
import { createId } from '../utils/id';
import { fromDbBoolean, toDbBoolean } from './helpers';

type OnboardingStateRow = {
  id: string;
  user_id: string;
  current_step: number;
  monthly_income: number | null;
  preferred_currency: string | null;
  first_goal_name: string | null;
  first_goal_target: number | null;
  completed: number;
  updated_at: string;
};

const mapOnboardingState = (row: OnboardingStateRow): OnboardingState => ({
  id: row.id,
  userId: row.user_id,
  currentStep: row.current_step,
  monthlyIncome: row.monthly_income,
  preferredCurrency: row.preferred_currency,
  firstGoalName: row.first_goal_name,
  firstGoalTarget: row.first_goal_target,
  completed: fromDbBoolean(row.completed),
  updatedAt: row.updated_at,
});

export interface UpsertOnboardingInput {
  currentStep?: number;
  monthlyIncome?: number | null;
  preferredCurrency?: string | null;
  firstGoalName?: string | null;
  firstGoalTarget?: number | null;
  completed?: boolean;
}

export const onboardingRepository = {
  async getByUserId(userId: string): Promise<OnboardingState | null> {
    const row = await dbGetFirst<OnboardingStateRow>(
      'SELECT * FROM onboarding_state WHERE user_id = ? LIMIT 1',
      [userId]
    );

    return row ? mapOnboardingState(row) : null;
  },

  async upsert(userId: string, payload: UpsertOnboardingInput) {
    const current = await this.getByUserId(userId);
    const now = nowIso();

    if (!current) {
      const id = createId();
      await dbRun(
        `INSERT INTO onboarding_state (
          id, user_id, current_step, monthly_income, preferred_currency,
          first_goal_name, first_goal_target, completed, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          userId,
          payload.currentStep ?? 1,
          payload.monthlyIncome ?? null,
          payload.preferredCurrency ?? null,
          payload.firstGoalName ?? null,
          payload.firstGoalTarget ?? null,
          toDbBoolean(payload.completed ?? false),
          now,
        ]
      );
      return this.getByUserId(userId);
    }

    await dbRun(
      `UPDATE onboarding_state
       SET current_step = ?,
           monthly_income = ?,
           preferred_currency = ?,
           first_goal_name = ?,
           first_goal_target = ?,
           completed = ?,
           updated_at = ?
       WHERE user_id = ?`,
      [
        payload.currentStep ?? current.currentStep,
        payload.monthlyIncome ?? current.monthlyIncome ?? null,
        payload.preferredCurrency ?? current.preferredCurrency ?? null,
        payload.firstGoalName ?? current.firstGoalName ?? null,
        payload.firstGoalTarget ?? current.firstGoalTarget ?? null,
        toDbBoolean(payload.completed ?? current.completed),
        now,
        userId,
      ]
    );

    return this.getByUserId(userId);
  },

  async reset(userId: string) {
    await dbRun('DELETE FROM onboarding_state WHERE user_id = ?', [userId]);
  },
};

