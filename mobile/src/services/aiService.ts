import { z } from 'zod';
import { DEFAULT_BUDGET_CATEGORIES } from '../constants/categories';
import { AISpendingPlanResponse } from '../types/models';
import { getProxyBaseUrl } from './integrationConfig';

const rawCategorySchema = z.object({
  category_name: z.string().min(1),
  allocated_amount: z.number().nonnegative(),
  suggested_percentage: z.number().nonnegative(),
  rationale: z.string().min(1),
});

const rawPlanSchema = z.object({
  total_budget: z.number().positive(),
  categories: z.array(rawCategorySchema).min(1),
  summary: z.string().min(1),
  saving_recommendation: z.string().min(1),
});

export interface AIPlanRequestPayload {
  monthlyIncome: number;
  currency: string;
  fixedMonthlyPayments?: {
    rent: number;
    subscriptions: number;
    debtPayments: number;
    other: number;
    total: number;
  };
  goals: Array<{
    name: string;
    targetAmount: number;
    timeframeType: string;
  }>;
  recentSpendingByCategory: Array<{
    category: string;
    amount: number;
  }>;
  budgetPreferences?: string;
}

export interface AIPlanGenerateResult {
  plan: AISpendingPlanResponse;
  source: 'ai';
}

export const parseAIPlan = (input: unknown): AISpendingPlanResponse => {
  const normalized = rawPlanSchema.parse(input);
  return {
    totalBudget: normalized.total_budget,
    categories: normalized.categories.map((category) => ({
      categoryName: category.category_name,
      allocatedAmount: category.allocated_amount,
      suggestedPercentage: category.suggested_percentage,
      rationale: category.rationale,
    })),
    summary: normalized.summary,
    savingRecommendation: normalized.saving_recommendation,
  };
};

export const aiService = {
  async generateSpendingPlan(
    payload: AIPlanRequestPayload
  ): Promise<AIPlanGenerateResult> {
    const baseUrl = await getProxyBaseUrl();
    if (!baseUrl) {
      throw new Error(
        'AI server is not configured. Set EXPO_PUBLIC_PROXY_BASE_URL or configure Proxy Base URL in Settings.'
      );
    }

    try {
      const response = await fetch(`${baseUrl}/api/ai/plan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        let serverMessage = 'AI endpoint error.';
        try {
          const errorBody = (await response.json()) as { error?: string };
          if (errorBody?.error) {
            serverMessage = errorBody.error;
          }
        } catch {
          // keep generic message
        }
        throw new Error(serverMessage);
      }

      const body = (await response.json()) as { plan?: unknown; raw?: unknown };
      const candidate = body.plan ?? body.raw;
      const parsed = parseAIPlan(candidate);

      return {
        plan: parsed,
        source: 'ai',
      };
    } catch (error) {
      const rawMessage = error instanceof Error ? error.message : '';
      if (rawMessage.toLowerCase().includes('network request failed')) {
        throw new Error(
          baseUrl.includes('localhost') || baseUrl.includes('127.0.0.1')
            ? 'AI server is not reachable from this device. For Expo Go on iPhone, set Proxy Base URL in Settings to your computer LAN IP, for example http://192.168.1.20:8787.'
            : 'AI server is not reachable. Confirm the server is running and the Proxy Base URL is correct.'
        );
      }
      throw new Error(
        error instanceof Error
          ? error.message
          : 'AI server request failed. Please check server connection and try again.'
      );
    }
  },

  ensureEssentialCategories(plan: AISpendingPlanResponse): AISpendingPlanResponse {
    const existing = new Set(
      plan.categories.map((item) => item.categoryName.toLowerCase())
    );

    const missing = DEFAULT_BUDGET_CATEGORIES.filter(
      (item) => !existing.has(item.toLowerCase())
    );

    if (missing.length === 0) {
      return plan;
    }

    const zeroCategories = missing.map((name) => ({
      categoryName: name,
      allocatedAmount: 0,
      suggestedPercentage: 0,
      rationale: 'Added to keep a complete editable budget template.',
    }));

    return {
      ...plan,
      categories: [...plan.categories, ...zeroCategories],
    };
  },
};
