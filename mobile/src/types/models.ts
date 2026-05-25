export type ThemeMode = 'light' | 'dark' | 'system';

export type GoalTimeframeType = 'weekly' | 'monthly' | 'yearly' | 'custom';
export type GoalStatus = 'active' | 'completed' | 'archived';
export type AlertType = 'soft' | 'hard';

export interface User {
  id: string;
  fullName: string;
  username: string;
  age: number;
  email: string;
  phoneNumber: string;
  monthlyIncome: number;
  preferredCurrency: string;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InternalUserRecord extends User {
  passwordHash: string;
}

export interface Goal {
  id: string;
  userId: string;
  name: string;
  productName?: string | null;
  targetAmount: number;
  savedAmount: number;
  timeframeType: GoalTimeframeType;
  targetDate?: string | null;
  productUrl?: string | null;
  fetchedPrice?: number | null;
  notes?: string | null;
  status: GoalStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Expense {
  id: string;
  userId: string;
  amount: number;
  category: string;
  date: string;
  note?: string | null;
  merchant?: string | null;
  source: 'manual' | 'csv' | 'ai' | 'seed';
  recurring: boolean;
  fingerprint?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetCategory {
  id: string;
  userId: string;
  planId?: string | null;
  categoryName: string;
  allocatedAmount: number;
  spentAmount: number;
  percentage: number;
  rationale?: string | null;
  editable: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SosContact {
  id: string;
  userId: string;
  name: string;
  phoneNumber?: string | null;
  emailToSmsAddress?: string | null;
  relationship?: string | null;
  isPrimary: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AlertLog {
  id: string;
  userId: string;
  alertType: AlertType;
  thresholdPercent: number;
  message: string;
  relatedMonth: string;
  sentNotification: boolean;
  sentSos: boolean;
  createdAt: string;
}

export interface Settings {
  id: string;
  userId: string;
  softAlertThreshold: number;
  hardAlertThreshold: number;
  themeMode: ThemeMode;
  currency: string;
  notificationsEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AIPlan {
  id: string;
  userId: string;
  title: string;
  monthlyIncome: number;
  totalBudget: number;
  summary: string;
  savingRecommendation: string;
  rawJson: string;
  createdAt: string;
  updatedAt: string;
}

export type AIPlanInputTriggerType = 'generate' | 'regenerate' | 'regenerate_tuned';

export interface AIPlanInputLog {
  id: string;
  userId: string;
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
  createdAt: string;
}

export interface OnboardingState {
  id: string;
  userId: string;
  currentStep: number;
  monthlyIncome?: number | null;
  preferredCurrency?: string | null;
  firstGoalName?: string | null;
  firstGoalTarget?: number | null;
  completed: boolean;
  updatedAt: string;
}

export interface BudgetSummary {
  monthlyIncome: number;
  totalSpent: number;
  estimatedSavingsFromIncome: number;
  remainingBudget: number;
  planBudgetLimit: number;
  activeBudgetLimit: number;
  spentPercentage: number;
}

export interface CategorySpend {
  category: string;
  amount: number;
}

export interface MonthlySpendPoint {
  monthLabel: string;
  total: number;
}

export interface AISpendingCategory {
  categoryName: string;
  allocatedAmount: number;
  suggestedPercentage: number;
  rationale: string;
}

export interface AISpendingPlanResponse {
  totalBudget: number;
  categories: AISpendingCategory[];
  summary: string;
  savingRecommendation: string;
}
