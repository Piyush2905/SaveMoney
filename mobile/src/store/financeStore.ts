import { create } from 'zustand';
import {
  aiPlanRepository,
  alertsRepository,
  budgetRepository,
  expenseRepository,
  goalRepository,
  sosRepository,
} from '../repositories';
import {
  AIPlan,
  AlertLog,
  BudgetCategory,
  Expense,
  Goal,
  SosContact,
} from '../types/models';

interface FinanceState {
  goals: Goal[];
  expenses: Expense[];
  budgetCategories: BudgetCategory[];
  latestPlan: AIPlan | null;
  alerts: AlertLog[];
  contacts: SosContact[];
  isLoading: boolean;
  loadInitial: (userId: string) => Promise<void>;
  refreshGoals: (userId: string) => Promise<void>;
  refreshExpenses: (userId: string) => Promise<void>;
  refreshAlerts: (userId: string) => Promise<void>;
  refreshContacts: (userId: string) => Promise<void>;
  refreshPlan: (userId: string) => Promise<void>;
  clearLocal: () => void;
}

export const useFinanceStore = create<FinanceState>((set) => ({
  goals: [],
  expenses: [],
  budgetCategories: [],
  latestPlan: null,
  alerts: [],
  contacts: [],
  isLoading: false,

  loadInitial: async (userId) => {
    set({ isLoading: true });
    const [goals, expenses, alerts, contacts, latestPlan] = await Promise.all([
      goalRepository.listByUserId(userId),
      expenseRepository.listByUserId(userId),
      alertsRepository.listByUserId(userId),
      sosRepository.listByUserId(userId),
      aiPlanRepository.getLatestByUserId(userId),
    ]);

    const budgetCategories = latestPlan
      ? await budgetRepository.listByUserId(userId, latestPlan.id)
      : [];

    set({
      goals,
      expenses,
      alerts,
      contacts,
      latestPlan,
      budgetCategories,
      isLoading: false,
    });
  },

  refreshGoals: async (userId) => {
    const goals = await goalRepository.listByUserId(userId);
    set({ goals });
  },

  refreshExpenses: async (userId) => {
    const expenses = await expenseRepository.listByUserId(userId);
    set({ expenses });
  },

  refreshAlerts: async (userId) => {
    const alerts = await alertsRepository.listByUserId(userId);
    set({ alerts });
  },

  refreshContacts: async (userId) => {
    const contacts = await sosRepository.listByUserId(userId);
    set({ contacts });
  },

  refreshPlan: async (userId) => {
    const latestPlan = await aiPlanRepository.getLatestByUserId(userId);
    const budgetCategories = latestPlan
      ? await budgetRepository.listByUserId(userId, latestPlan.id)
      : [];
    set({ latestPlan, budgetCategories });
  },

  clearLocal: () => {
    set({
      goals: [],
      expenses: [],
      budgetCategories: [],
      latestPlan: null,
      alerts: [],
      contacts: [],
      isLoading: false,
    });
  },
}));

