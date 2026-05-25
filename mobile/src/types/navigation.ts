export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type OnboardingStackParamList = {
  OnboardingIncome: undefined;
  OnboardingCurrency: undefined;
  OnboardingGoal: undefined;
  OnboardingSos: undefined;
};

export type HomeStackParamList = {
  Home: undefined;
};

export type GoalsStackParamList = {
  GoalsList: undefined;
  GoalForm: { goalId?: string } | undefined;
};

export type ExpensesStackParamList = {
  ExpensesList: undefined;
  ExpenseForm: { expenseId?: string } | undefined;
  CsvImport: undefined;
};

export type PlanStackParamList = {
  Plan: undefined;
};

export type ProfileStackParamList = {
  Profile: undefined;
  Settings: undefined;
  Alerts: undefined;
  SosContacts: undefined;
};

export type MainTabParamList = {
  HomeTab: undefined;
  GoalsTab: undefined;
  ExpensesTab: undefined;
  PlanTab: undefined;
  ProfileTab: undefined;
};
