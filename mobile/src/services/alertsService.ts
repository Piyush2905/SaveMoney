import {
  aiPlanRepository,
  alertsRepository,
  expenseRepository,
  settingsRepository,
  sosRepository,
  userRepository,
} from '../repositories';
import { AlertLog } from '../types/models';
import { monthKey } from '../utils/date';
import { clamp } from '../utils/format';
import { getTriggeredAlertTypes } from './alertsCalculations';
import { notificationService } from './notificationService';
import { sosService } from './sosService';

export interface AlertEvaluationResult {
  spent: number;
  budgetLimit: number;
  spentPercentage: number;
  triggered: AlertLog[];
}

export const alertsService = {
  async evaluate(userId: string): Promise<AlertEvaluationResult> {
    const user = await userRepository.getById(userId);
    if (!user) {
      throw new Error('User not found while evaluating alerts.');
    }

    const settings =
      (await settingsRepository.ensureForUser(userId, user.preferredCurrency)) ?? {
        id: 'default',
        userId,
        softAlertThreshold: 80,
        hardAlertThreshold: 100,
        themeMode: 'system' as const,
        currency: user.preferredCurrency,
        notificationsEnabled: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    const latestPlan = await aiPlanRepository.getLatestByUserId(userId);
    const budgetLimit = latestPlan?.totalBudget ?? user.monthlyIncome;
    const spent = await expenseRepository.totalSpentForMonth(userId, monthKey(new Date()));
    const spentPercentage = budgetLimit > 0 ? (spent / budgetLimit) * 100 : 0;
    const roundedSpentPercentage = clamp(spentPercentage, 0, 999);
    const currentMonth = monthKey(new Date());

    const alertTypes = getTriggeredAlertTypes({
      spentPercentage: roundedSpentPercentage,
      softAlertThreshold: settings.softAlertThreshold,
      hardAlertThreshold: settings.hardAlertThreshold,
    });

    const softShouldTrigger = alertTypes.soft;
    if (softShouldTrigger) {
      const alreadyTriggered = await alertsRepository.hasTriggered(
        userId,
        'soft',
        currentMonth
      );
      if (!alreadyTriggered) {
        const message = `You reached ${Math.round(
          roundedSpentPercentage
        )}% of this month's budget.`;

        const sentNotification = settings.notificationsEnabled;
        if (sentNotification) {
          await notificationService.sendLocalNotification('Budget Alert (Soft)', message);
        }

        await alertsRepository.log(userId, {
          alertType: 'soft',
          thresholdPercent: settings.softAlertThreshold,
          message,
          relatedMonth: currentMonth,
          sentNotification,
          sentSos: false,
        });
      }
    }

    const hardShouldTrigger = alertTypes.hard;
    if (hardShouldTrigger) {
      const alreadyTriggered = await alertsRepository.hasTriggered(
        userId,
        'hard',
        currentMonth
      );

      if (!alreadyTriggered) {
        const message = `Budget exceeded. You are at ${Math.round(
          roundedSpentPercentage
        )}% of this month's limit.`;

        const sentNotification = settings.notificationsEnabled;
        if (sentNotification) {
          await notificationService.sendLocalNotification('Budget Alert (Hard)', message);
        }

        let sentSos = false;
        const contacts = await sosRepository.listByUserId(userId);
        const gatewayContacts = contacts.filter((contact) => contact.emailToSmsAddress);
        if (gatewayContacts.length > 0) {
          const sosResult = await sosService.sendAlert({
            contacts: gatewayContacts,
            message: `SaveMoney warning for ${user.fullName}: hard budget threshold reached this month.`,
          });
          sentSos = sosResult.sent;
        }

        await alertsRepository.log(userId, {
          alertType: 'hard',
          thresholdPercent: settings.hardAlertThreshold,
          message,
          relatedMonth: currentMonth,
          sentNotification,
          sentSos,
        });
      }
    }

    const refreshed = await alertsRepository.listByUserId(userId);
    return {
      spent,
      budgetLimit,
      spentPercentage: roundedSpentPercentage,
      triggered: refreshed.slice(0, 5),
    };
  },
};
