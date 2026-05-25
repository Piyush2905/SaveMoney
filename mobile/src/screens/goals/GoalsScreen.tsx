import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Target } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { EmptyState } from '../../components/common/EmptyState';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { SectionHeader } from '../../components/common/SectionHeader';
import { GoalCard } from '../../components/goals/GoalCard';
import { useAppTheme } from '../../hooks/useAppTheme';
import { financeService } from '../../services/financeService';
import { useAuthStore } from '../../store/authStore';
import { useFinanceStore } from '../../store/financeStore';
import { BudgetSummary, GoalStatus } from '../../types/models';
import { GoalsStackParamList } from '../../types/navigation';
import { goalRepository } from '../../repositories';
import { formatCurrency } from '../../utils/format';

type GoalsNavigation = NativeStackNavigationProp<GoalsStackParamList>;

const FILTERS: Array<'all' | GoalStatus> = ['all', 'active', 'completed'];

export const GoalsScreen = () => {
  const { appTheme } = useAppTheme();
  const navigation = useNavigation<GoalsNavigation>();
  const user = useAuthStore((state) => state.user);
  const goals = useFinanceStore((state) => state.goals);
  const refreshGoals = useFinanceStore((state) => state.refreshGoals);
  const [filter, setFilter] = useState<'all' | GoalStatus>('all');
  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);
  const [budgetSummary, setBudgetSummary] = useState<BudgetSummary | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (user?.id) {
        void Promise.all([
          refreshGoals(user.id),
          financeService.getBudgetSummary(user.id).then(setBudgetSummary),
        ]);
      }
    }, [refreshGoals, user?.id])
  );

  const filteredGoals = useMemo(
    () => goals.filter((goal) => (filter === 'all' ? true : goal.status === filter)),
    [goals, filter]
  );

  const progressByGoalId = useMemo(() => {
    if (!budgetSummary || goals.length === 0) {
      return new Map<string, { percent: number; hint: string }>();
    }

    const activeGoals = goals.filter((goal) => goal.status === 'active');
    const totalRemaining = activeGoals.reduce(
      (sum, goal) => sum + Math.max(0, goal.targetAmount - goal.savedAmount),
      0
    );
    const availableSavingsThisMonth = Math.max(
      0,
      budgetSummary.monthlyIncome - budgetSummary.totalSpent
    );

    return new Map(
      goals.map((goal) => {
        const baseProgress =
          goal.targetAmount > 0 ? (goal.savedAmount / goal.targetAmount) * 100 : 0;

        if (goal.status !== 'active' || totalRemaining <= 0) {
          return [
            goal.id,
            {
              percent: Math.min(100, Math.max(0, baseProgress)),
              hint: 'Daily progress tracks your current saved amount.',
            },
          ];
        }

        const goalRemaining = Math.max(0, goal.targetAmount - goal.savedAmount);
        const share = (goalRemaining / totalRemaining) * availableSavingsThisMonth;
        const projectedSaved = Math.min(goal.targetAmount, goal.savedAmount + share);
        const dailyProgress =
          goal.targetAmount > 0 ? (projectedSaved / goal.targetAmount) * 100 : baseProgress;

        return [
          goal.id,
          {
            percent: Math.min(100, Math.max(0, dailyProgress)),
            hint:
              'Daily progress adapts to this month spending: lower spending raises this bar, higher spending lowers it.',
          },
        ];
      })
    );
  }, [budgetSummary, goals]);

  const onDelete = (goalId: string) => {
    Alert.alert('Delete goal?', 'This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await goalRepository.remove(goalId);
          if (user?.id) {
            await refreshGoals(user.id);
          }
        },
      },
    ]);
  };

  const onUpdateStatus = async (goalId: string, status: GoalStatus) => {
    await goalRepository.update(goalId, { status });
    if (user?.id) {
      await refreshGoals(user.id);
    }
  };

  return (
    <ScreenContainer scroll>
      <SectionHeader
        title="Goals"
        subtitle="Track dream purchases and long-term savings milestones."
      />
      <PrimaryButton
        label="Add Goal"
        onPress={() => navigation.navigate('GoalForm')}
        variant="secondary"
      />

      <View style={styles.filters}>
        {FILTERS.map((item) => {
          const selected = filter === item;
          return (
            <Pressable
              key={item}
              onPress={() => setFilter(item)}
              style={[
                styles.filterChip,
                {
                  borderColor: selected ? appTheme.colors.primary : appTheme.colors.border,
                  backgroundColor: selected ? appTheme.colors.surface : appTheme.colors.surfaceAlt,
                },
              ]}
            >
              <Text
                style={{
                  color: selected ? appTheme.colors.primary : appTheme.colors.textMuted,
                  fontFamily: appTheme.typography.body,
                }}
              >
                {item.toUpperCase()}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {filteredGoals.length === 0 ? (
        <EmptyState
          title="No goals in this view"
          description="Create a goal to keep savings intentional and measurable."
          icon={Target}
        />
      ) : (
        filteredGoals.map((goal) => (
          <View key={goal.id} style={styles.goalWrap}>
            <GoalCard
              goal={goal}
              currency={user?.preferredCurrency ?? 'USD'}
              onPress={() =>
                setExpandedGoalId((current) => (current === goal.id ? null : goal.id))
              }
              onEdit={() => navigation.navigate('GoalForm', { goalId: goal.id })}
              onDelete={() => onDelete(goal.id)}
              progressPercentOverride={progressByGoalId.get(goal.id)?.percent}
              progressHint={progressByGoalId.get(goal.id)?.hint}
            />
            {expandedGoalId === goal.id ? (
              <View
                style={[
                  styles.expandedPanel,
                  {
                    borderColor: appTheme.colors.border,
                    backgroundColor: appTheme.colors.surface,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.required,
                    { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
                  ]}
                >
                  Required per period: {formatCurrency(
                    financeService.requiredSavingsPerPeriod(goal),
                    user?.preferredCurrency ?? 'USD'
                  )}
                </Text>
                {goal.status === 'active' ? (
                  <PrimaryButton
                    label="Mark as Completed"
                    onPress={() => void onUpdateStatus(goal.id, 'completed')}
                    variant="secondary"
                  />
                ) : null}
                {goal.status === 'completed' ? (
                  <PrimaryButton
                    label="Archive Goal"
                    onPress={() => void onUpdateStatus(goal.id, 'archived')}
                    variant="ghost"
                  />
                ) : null}
                {goal.status === 'archived' ? (
                  <Text
                    style={[
                      styles.archivedHint,
                      { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
                    ]}
                  >
                    This goal is archived.
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>
        ))
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  goalWrap: {
    gap: 10,
  },
  expandedPanel: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 10,
  },
  required: {
    fontSize: 13,
    marginLeft: 4,
  },
  archivedHint: {
    fontSize: 12,
  },
});
