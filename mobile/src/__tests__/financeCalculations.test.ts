import {
  calculateBudgetSummary,
  calculateRequiredSavingsPerPeriod,
} from '../services/financeCalculations';

describe('finance calculations', () => {
  it('separates budget remaining from estimated income savings', () => {
    const summary = calculateBudgetSummary({
      monthlyIncome: 5000,
      totalSpent: 1800,
      planBudgetLimit: 3000,
    });

    expect(summary.activeBudgetLimit).toBe(3000);
    expect(summary.remainingBudget).toBe(1200);
    expect(summary.estimatedSavingsFromIncome).toBe(3200);
  });

  it('calculates required weekly savings from target date', () => {
    const required = calculateRequiredSavingsPerPeriod(
      {
        targetAmount: 1000,
        savedAmount: 100,
        timeframeType: 'weekly',
        targetDate: '2026-02-26T00:00:00.000Z',
      },
      new Date('2026-01-01T00:00:00.000Z')
    );

    expect(required).toBe(112.5);
  });
});
