import { parseAIPlan } from '../services/aiService';

describe('parseAIPlan', () => {
  it('normalizes the server AI response shape', () => {
    expect(
      parseAIPlan({
        total_budget: 1200,
        categories: [
          {
            category_name: 'Food',
            allocated_amount: 300,
            suggested_percentage: 25,
            rationale: 'Keep grocery spend predictable.',
          },
        ],
        summary: 'A balanced plan.',
        saving_recommendation: 'Automate savings.',
      })
    ).toMatchObject({
      totalBudget: 1200,
      categories: [{ categoryName: 'Food', allocatedAmount: 300 }],
    });
  });
});
