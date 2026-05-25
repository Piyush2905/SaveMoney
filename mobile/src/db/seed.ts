import * as Crypto from 'expo-crypto';
import {
  aiPlanInputsRepository,
  aiPlanRepository,
  alertsRepository,
  budgetRepository,
  csvImportRepository,
  expenseRepository,
  goalRepository,
  onboardingRepository,
  settingsRepository,
  sosRepository,
  userRepository,
} from '../repositories';
import { monthKey, nowIso } from '../utils/date';

const hashPassword = (password: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, password);

const currentIsoAtDay = (day: number) => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), day, 10, 30, 0).toISOString();
};

const previousMonthKey = () => {
  const now = new Date();
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return monthKey(prev);
};

export const DEMO_ACCOUNTS = [
  {
    fullName: 'Alex Carter',
    username: 'demo.alex',
    email: 'demo.alex@savemoney.local',
    phoneNumber: '+1 202-555-0101',
    age: 29,
    password: 'Demo@123',
    monthlyIncome: 3200,
    currency: 'USD',
    softThreshold: 80,
    hardThreshold: 100,
    primaryContact: {
      name: 'Sam Carter',
      phoneNumber: '+1 202-555-0110',
      emailToSmsAddress: 'sam.alerts@example.com',
      relationship: 'Sibling',
    },
    goals: [
      { name: 'Emergency Fund', targetAmount: 6000, savedAmount: 1400, timeframeType: 'yearly' as const },
      { name: 'New Laptop', targetAmount: 1800, savedAmount: 450, timeframeType: 'monthly' as const },
    ],
    expenses: [
      { amount: 1500, category: 'Housing', merchant: 'Rent', note: 'Monthly rent', day: 1 },
      { amount: 420, category: 'Food', merchant: 'Groceries', note: 'Weekly groceries', day: 6 },
      { amount: 210, category: 'Transport', merchant: 'Fuel', note: 'Commute fuel', day: 9 },
      { amount: 145, category: 'Utilities', merchant: 'Power Co', note: 'Electricity + water', day: 12 },
      { amount: 170, category: 'Shopping', merchant: 'Online Store', note: 'Household supplies', day: 14 },
      { amount: 310, category: 'Entertainment', merchant: 'Weekend Trip', note: 'Leisure spend', day: 17 },
    ],
  },
  {
    fullName: 'Mira Patel',
    username: 'demo.mira',
    email: 'demo.mira@savemoney.local',
    phoneNumber: '+1 202-555-0102',
    age: 33,
    password: 'Demo@123',
    monthlyIncome: 5200,
    currency: 'USD',
    softThreshold: 75,
    hardThreshold: 95,
    primaryContact: {
      name: 'Isha Patel',
      phoneNumber: '+1 202-555-0111',
      emailToSmsAddress: 'isha.alerts@example.com',
      relationship: 'Partner',
    },
    goals: [
      { name: 'Europe Trip', targetAmount: 5000, savedAmount: 1200, timeframeType: 'yearly' as const },
      { name: 'Home Renovation', targetAmount: 9000, savedAmount: 2200, timeframeType: 'yearly' as const },
    ],
    expenses: [
      { amount: 2100, category: 'Housing', merchant: 'Rent', note: 'City apartment rent', day: 1 },
      { amount: 520, category: 'Food', merchant: 'Groceries', note: 'Organic groceries', day: 5 },
      { amount: 260, category: 'Transport', merchant: 'Metro + cab', note: 'Commute', day: 8 },
      { amount: 190, category: 'Utilities', merchant: 'Utilities', note: 'Bills', day: 11 },
      { amount: 460, category: 'Shopping', merchant: 'Retail', note: 'Monthly shopping', day: 15 },
      { amount: 640, category: 'Entertainment', merchant: 'Events', note: 'Shows and dining', day: 19 },
    ],
  },
  {
    fullName: 'Noah Kim',
    username: 'demo.noah',
    email: 'demo.noah@savemoney.local',
    phoneNumber: '+1 202-555-0103',
    age: 27,
    password: 'Demo@123',
    monthlyIncome: 4300,
    currency: 'USD',
    softThreshold: 80,
    hardThreshold: 100,
    primaryContact: {
      name: 'Leah Kim',
      phoneNumber: '+1 202-555-0112',
      emailToSmsAddress: null,
      relationship: 'Parent',
    },
    goals: [
      { name: 'Emergency Buffer', targetAmount: 4000, savedAmount: 2300, timeframeType: 'yearly' as const },
      { name: 'Motorbike', targetAmount: 3500, savedAmount: 1000, timeframeType: 'yearly' as const },
    ],
    expenses: [
      { amount: 1200, category: 'Housing', merchant: 'Rent', note: 'Shared apartment', day: 1 },
      { amount: 360, category: 'Food', merchant: 'Groceries', note: 'Food budget', day: 6 },
      { amount: 180, category: 'Transport', merchant: 'Transit', note: 'Train pass', day: 7 },
      { amount: 130, category: 'Utilities', merchant: 'Bills', note: 'Utilities', day: 10 },
      { amount: 140, category: 'Entertainment', merchant: 'Streaming', note: 'Subscriptions', day: 12 },
      { amount: 190, category: 'Shopping', merchant: 'Essentials', note: 'Clothing', day: 14 },
    ],
  },
] as const;

const baselinePlanCategories = (monthlyIncome: number) => {
  const spec = [
    { categoryName: 'Housing', percentage: 35 },
    { categoryName: 'Food', percentage: 15 },
    { categoryName: 'Transport', percentage: 10 },
    { categoryName: 'Utilities', percentage: 8 },
    { categoryName: 'Savings', percentage: 18 },
    { categoryName: 'Entertainment', percentage: 7 },
    { categoryName: 'Shopping', percentage: 5 },
    { categoryName: 'Other', percentage: 2 },
  ];

  return spec.map((entry) => ({
    categoryName: entry.categoryName,
    allocatedAmount: Number(((monthlyIncome * entry.percentage) / 100).toFixed(2)),
    percentage: entry.percentage,
    rationale: `Baseline ${entry.categoryName.toLowerCase()} allocation for demo profile.`,
  }));
};

export const seedSampleFinanceData = async (userId: string) => {
  const existingExpenses = await expenseRepository.listByUserId(userId);
  if (existingExpenses.length > 0) {
    return;
  }

  const sampleExpenses = [
    { amount: 820, category: 'Housing', merchant: 'Rent', note: 'Monthly rent' },
    { amount: 210, category: 'Food', merchant: 'Groceries', note: 'Weekly grocery batch' },
    { amount: 62, category: 'Transport', merchant: 'Metro Pass', note: 'City commute' },
    { amount: 55, category: 'Utilities', merchant: 'Power', note: 'Electricity bill' },
    { amount: 75, category: 'Entertainment', merchant: 'Streaming + cinema', note: 'Leisure' },
  ];

  for (const item of sampleExpenses) {
    await expenseRepository.create(userId, {
      amount: item.amount,
      category: item.category,
      date: currentIsoAtDay(Math.floor(Math.random() * 25) + 1),
      merchant: item.merchant,
      note: item.note,
      source: 'seed',
      recurring: false,
    });
  }

  const existingGoals = await goalRepository.listByUserId(userId);
  if (existingGoals.length === 0) {
    await goalRepository.create(userId, {
      name: 'Emergency Cushion',
      targetAmount: 3000,
      savedAmount: 900,
      timeframeType: 'yearly',
      notes: 'Sample goal generated for local development.',
    });
  }
};

export const seedDemoUsersAndData = async () => {
  const createdUsers: Array<{ username: string; password: string }> = [];

  for (const account of DEMO_ACCOUNTS) {
    const passwordHash = await hashPassword(account.password);
    const existing = await userRepository.getByUsername(account.username);

    const user =
      existing ??
      (await userRepository.create({
        fullName: account.fullName,
        username: account.username,
        age: account.age,
        email: account.email,
        phoneNumber: account.phoneNumber,
        passwordHash,
      }));

    if (existing) {
      await userRepository.updateProfile(user.id, {
        fullName: account.fullName,
        age: account.age,
        phoneNumber: account.phoneNumber,
        monthlyIncome: account.monthlyIncome,
        preferredCurrency: account.currency,
      });
      await userRepository.setPasswordHash(user.id, passwordHash);
    } else {
      await userRepository.updateMonthlyIncomeAndCurrency(
        user.id,
        account.monthlyIncome,
        account.currency
      );
    }

    await userRepository.setOnboardingCompleted(user.id, true);
    await onboardingRepository.upsert(user.id, {
      currentStep: 4,
      monthlyIncome: account.monthlyIncome,
      preferredCurrency: account.currency,
      firstGoalName: account.goals[0]?.name ?? null,
      firstGoalTarget: account.goals[0]?.targetAmount ?? null,
      completed: true,
    });

    await settingsRepository.ensureForUser(user.id, account.currency);
    await settingsRepository.update(user.id, {
      currency: account.currency,
      softAlertThreshold: account.softThreshold,
      hardAlertThreshold: account.hardThreshold,
      notificationsEnabled: true,
    });

    await Promise.all([
      goalRepository.clearByUserId(user.id),
      expenseRepository.clearUserData(user.id),
      budgetRepository.clearByUserId(user.id),
      aiPlanRepository.clearByUserId(user.id),
      aiPlanInputsRepository.clearByUserId(user.id),
      alertsRepository.clearByUserId(user.id),
      sosRepository.clearByUserId(user.id),
      csvImportRepository.clearByUserId(user.id),
    ]);

    for (const goal of account.goals) {
      await goalRepository.create(user.id, {
        name: goal.name,
        targetAmount: goal.targetAmount,
        savedAmount: goal.savedAmount,
        timeframeType: goal.timeframeType,
        notes: `Demo goal for ${account.username}`,
      });
    }

    for (const expense of account.expenses) {
      await expenseRepository.create(user.id, {
        amount: expense.amount,
        category: expense.category,
        date: currentIsoAtDay(expense.day),
        merchant: expense.merchant,
        note: expense.note,
        source: 'seed',
        recurring: false,
      });
    }

    await sosRepository.create(user.id, {
      name: account.primaryContact.name,
      phoneNumber: account.primaryContact.phoneNumber,
      emailToSmsAddress: account.primaryContact.emailToSmsAddress,
      relationship: account.primaryContact.relationship,
      isPrimary: true,
    });

    const planCategories = baselinePlanCategories(account.monthlyIncome);
    const plan = await aiPlanRepository.create(user.id, {
      title: `Demo Plan ${monthKey(new Date())}`,
      monthlyIncome: account.monthlyIncome,
      totalBudget: account.monthlyIncome,
      summary: `Demo plan for ${account.fullName}.`,
      savingRecommendation: 'Review spending weekly and prioritize essential categories first.',
      rawJson: JSON.stringify({
        totalBudget: account.monthlyIncome,
        categories: planCategories.map((item) => ({
          categoryName: item.categoryName,
          allocatedAmount: item.allocatedAmount,
          suggestedPercentage: item.percentage,
          rationale: item.rationale,
        })),
        summary: `Demo plan for ${account.fullName}.`,
        savingRecommendation:
          'Review spending weekly and prioritize essential categories first.',
        source: 'ai',
      }),
    });

    if (plan) {
      await budgetRepository.replaceForPlan(
        user.id,
        plan.id,
        planCategories.map((item) => ({
          categoryName: item.categoryName,
          allocatedAmount: item.allocatedAmount,
          spentAmount: 0,
          percentage: item.percentage,
          rationale: item.rationale,
          editable: true,
        }))
      );
    }

    await aiPlanInputsRepository.create(user.id, {
      triggerType: 'generate',
      monthlyIncome: account.monthlyIncome,
      currency: account.currency,
      fixedPaymentsJson: JSON.stringify({
        rent: Number((account.monthlyIncome * 0.25).toFixed(2)),
        subscriptions: 49,
        debtPayments: 0,
        other: 110,
        total: Number((account.monthlyIncome * 0.25 + 159).toFixed(2)),
      }),
      goalsJson: JSON.stringify(account.goals),
      recentSpendingJson: JSON.stringify(account.expenses),
      budgetPreferences: 'Seeded demo request',
      requestPayloadJson: JSON.stringify({
        generatedAt: nowIso(),
        username: account.username,
      }),
      responsePlanJson: plan ? plan.rawJson : null,
      success: true,
      errorMessage: null,
    });

    const prevMonth = previousMonthKey();
    await alertsRepository.log(user.id, {
      alertType: 'soft',
      thresholdPercent: account.softThreshold,
      message: `[Seed] Reached ${account.softThreshold}% budget in ${prevMonth}.`,
      relatedMonth: prevMonth,
      sentNotification: true,
      sentSos: false,
    });

    if (account.username === 'demo.alex') {
      await alertsRepository.log(user.id, {
        alertType: 'hard',
        thresholdPercent: account.hardThreshold,
        message: `[Seed] Hard threshold crossed in ${prevMonth}.`,
        relatedMonth: prevMonth,
        sentNotification: true,
        sentSos: true,
      });
    }

    createdUsers.push({ username: account.username, password: account.password });
  }

  return createdUsers;
};
