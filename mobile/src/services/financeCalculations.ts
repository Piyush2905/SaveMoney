import { differenceInDays } from 'date-fns';
import { Goal, BudgetSummary } from '../types/models';

const roundMoney = (value: number) => Number(value.toFixed(2));

export const calculateBudgetSummary = ({
  monthlyIncome,
  totalSpent,
  planBudgetLimit,
}: {
  monthlyIncome: number;
  totalSpent: number;
  planBudgetLimit?: number | null;
}): BudgetSummary => {
  const activeBudgetLimit =
    planBudgetLimit && planBudgetLimit > 0
      ? Math.min(planBudgetLimit, monthlyIncome || planBudgetLimit)
      : monthlyIncome;
  const remainingBudget = activeBudgetLimit - totalSpent;
  const estimatedSavingsFromIncome = monthlyIncome - totalSpent;

  return {
    monthlyIncome,
    totalSpent,
    estimatedSavingsFromIncome: roundMoney(estimatedSavingsFromIncome),
    remainingBudget: roundMoney(remainingBudget),
    planBudgetLimit: planBudgetLimit ?? 0,
    activeBudgetLimit,
    spentPercentage: activeBudgetLimit > 0 ? (totalSpent / activeBudgetLimit) * 100 : 0,
  };
};

export const calculateRequiredSavingsPerPeriod = (
  goal: Pick<Goal, 'targetAmount' | 'savedAmount' | 'timeframeType' | 'targetDate'>,
  asOf = new Date()
) => {
  const remaining = Math.max(0, goal.targetAmount - goal.savedAmount);
  if (remaining === 0) {
    return 0;
  }

  if (goal.targetDate) {
    const daysLeft = Math.max(1, differenceInDays(new Date(goal.targetDate), asOf));
    const periods =
      goal.timeframeType === 'weekly'
        ? Math.max(1, Math.ceil(daysLeft / 7))
        : goal.timeframeType === 'yearly'
          ? Math.max(1, Math.ceil(daysLeft / 365))
          : Math.max(1, Math.ceil(daysLeft / 30));
    return roundMoney(remaining / periods);
  }

  if (goal.timeframeType === 'weekly') {
    return roundMoney(remaining / 4);
  }

  if (goal.timeframeType === 'monthly') {
    return roundMoney(remaining / 12);
  }

  if (goal.timeframeType === 'yearly') {
    return roundMoney(remaining);
  }

  return roundMoney(remaining / 12);
};
