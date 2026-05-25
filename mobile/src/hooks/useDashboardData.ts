import { useCallback, useEffect, useState } from 'react';
import { financeService } from '../services/financeService';
import { aiPlanRepository, alertsRepository, expenseRepository } from '../repositories';
import { AlertLog, BudgetSummary, Expense } from '../types/models';
import { monthKey } from '../utils/date';

interface DashboardData {
  summary: BudgetSummary | null;
  recentExpenses: Expense[];
  categoryBars: Array<{
    category: string;
    allocatedAmount: number;
    spentAmount: number;
    remainingAmount: number;
    fillPercent: number;
    hasPlanAllocation: boolean;
  }>;
  chartTitle: string;
  chartHint: string;
  latestAlerts: AlertLog[];
}

export const useDashboardData = (userId?: string) => {
  const [data, setData] = useState<DashboardData>({
    summary: null,
    recentExpenses: [],
    categoryBars: [],
    chartTitle: '',
    chartHint: '',
    latestAlerts: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) {
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [summary, recentExpenses, spendingByCategory, latestPlan, latestAlerts] =
        await Promise.all([
        financeService.getBudgetSummary(userId),
        expenseRepository.listByUserId(userId),
        expenseRepository.categoryBreakdown(userId, monthKey(new Date())),
        aiPlanRepository.getLatestByUserId(userId),
        alertsRepository.listByUserId(userId),
      ]);

      let categoryBars: DashboardData['categoryBars'] = [];
      let chartTitle = 'Category-wise Spending';
      let chartHint = 'Relative monthly spend by category.';

      if (latestPlan) {
        try {
          const raw = JSON.parse(latestPlan.rawJson) as {
            categories?: Array<{ categoryName: string; allocatedAmount: number }>;
          };
          const planCategories = raw.categories ?? [];
          if (planCategories.length > 0) {
            const spentMap = new Map(
              spendingByCategory.map((item) => [item.category.toLowerCase(), item.amount])
            );
            categoryBars = planCategories.map((category) => {
              const spent = spentMap.get(category.categoryName.toLowerCase()) ?? 0;
              const allocated = Math.max(0, category.allocatedAmount);
              const remaining = Math.max(0, allocated - spent);
              const fillPercent = allocated > 0 ? Math.min((spent / allocated) * 100, 100) : 0;
              return {
                category: category.categoryName,
                allocatedAmount: allocated,
                spentAmount: spent,
                remainingAmount: remaining,
                fillPercent,
                hasPlanAllocation: true,
              };
            }).filter((item) => item.allocatedAmount > 0 || item.spentAmount > 0);
            chartTitle = 'Category Budget Usage';
            chartHint = 'Teal fill shows spent amount. White track shows what is left to spend.';
          }
        } catch {
          // keep spending chart fallback
        }
      }

      if (categoryBars.length === 0) {
        const maxSpent = Math.max(0, ...spendingByCategory.map((item) => item.amount));
        categoryBars = spendingByCategory.map((item) => ({
          category: item.category,
          allocatedAmount: item.amount,
          spentAmount: item.amount,
          remainingAmount: 0,
          fillPercent: maxSpent > 0 ? (item.amount / maxSpent) * 100 : 0,
          hasPlanAllocation: false,
        }));
      }

      categoryBars.sort((a, b) => b.spentAmount - a.spentAmount);

      setData({
        summary,
        recentExpenses: recentExpenses.slice(0, 5),
        categoryBars,
        chartTitle,
        chartHint,
        latestAlerts: latestAlerts.slice(0, 5),
      });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { ...data, loading, error, refresh };
};
