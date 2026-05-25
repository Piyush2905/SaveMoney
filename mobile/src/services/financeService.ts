import { aiPlanRepository, expenseRepository, userRepository } from '../repositories';
import { BudgetSummary, Goal } from '../types/models';
import { monthKey } from '../utils/date';
import {
  calculateBudgetSummary,
  calculateRequiredSavingsPerPeriod,
} from './financeCalculations';

export const financeService = {
  async getBudgetSummary(userId: string): Promise<BudgetSummary> {
    const user = await userRepository.getById(userId);
    if (!user) {
      throw new Error('User not found for budget summary.');
    }

    const latestPlan = await aiPlanRepository.getLatestByUserId(userId);
    const totalSpent = await expenseRepository.totalSpentForMonth(
      userId,
      monthKey(new Date())
    );
    return calculateBudgetSummary({
      monthlyIncome: user.monthlyIncome,
      totalSpent,
      planBudgetLimit: latestPlan?.totalBudget ?? null,
    });
  },

  requiredSavingsPerPeriod(goal: Goal) {
    return calculateRequiredSavingsPerPeriod(goal);
  },
};
