import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { Plus, Sparkles } from 'lucide-react-native';
import { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertBanner } from '../../components/alerts/AlertBanner';
import { EmptyState } from '../../components/common/EmptyState';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { SectionHeader } from '../../components/common/SectionHeader';
import { SurfaceCard } from '../../components/common/SurfaceCard';
import { BalanceCard } from '../../components/dashboard/BalanceCard';
import { ExpenseRow } from '../../components/expenses/ExpenseRow';
import { useDashboardData } from '../../hooks/useDashboardData';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useAuthStore } from '../../store/authStore';
import { MainTabParamList } from '../../types/navigation';
import { formatCurrency } from '../../utils/format';

type MainTabNavigation = BottomTabNavigationProp<MainTabParamList>;

export const HomeScreen = () => {
  const { appTheme } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const {
    summary,
    recentExpenses,
    categoryBars,
    chartTitle,
    chartHint,
    latestAlerts,
    refresh,
  } = useDashboardData(
    user?.id
  );
  const navigation = useNavigation<MainTabNavigation>();

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh])
  );

  return (
    <ScreenContainer scroll>
      <SectionHeader
        title={`Hello, ${user?.fullName?.split(' ')[0] ?? 'there'}`}
        subtitle="Welcome back to your monthly editorial brief."
      />

      {summary ? (
        <BalanceCard summary={summary} currency={user?.preferredCurrency ?? 'USD'} />
      ) : null}

      {latestAlerts.length > 0 ? (
        <AlertBanner
          alertType={latestAlerts[0].alertType}
          message={latestAlerts[0].message}
        />
      ) : null}

      <View style={styles.quickActions}>
        <PrimaryButton
          label="Add Expense"
          onPress={() => navigation.navigate('ExpensesTab')}
          variant="secondary"
        />
        <PrimaryButton
          label="Add Goal"
          onPress={() => navigation.navigate('GoalsTab')}
          variant="ghost"
        />
      </View>

      <SurfaceCard>
        <SectionHeader title="Monthly Breakdown" subtitle={chartTitle} />
        {categoryBars.length > 0 ? (
          <View style={styles.chartWrap}>
            <Text
              style={[
                styles.chartHint,
                { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
              ]}
            >
              {chartHint}
            </Text>
            {categoryBars.map((item) => {
              const spent = formatCurrency(item.spentAmount, user?.preferredCurrency ?? 'USD');
              const allocated = formatCurrency(
                item.allocatedAmount,
                user?.preferredCurrency ?? 'USD'
              );
              const remaining = formatCurrency(
                item.remainingAmount,
                user?.preferredCurrency ?? 'USD'
              );
              const fillPercent = Math.max(item.fillPercent, item.spentAmount > 0 ? 2 : 0);
              const fillWidth = `${Math.min(fillPercent, 100)}%` as `${number}%`;
              return (
                <View key={item.category} style={styles.barRow}>
                  <View style={styles.barHeader}>
                    <Text
                      style={[
                        styles.barCategory,
                        { color: appTheme.colors.text, fontFamily: appTheme.typography.body },
                      ]}
                    >
                      {item.category}
                    </Text>
                    <Text
                      style={[
                        styles.barMeta,
                        { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
                      ]}
                    >
                      {item.hasPlanAllocation ? `${spent} / ${allocated}` : spent}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.track,
                      {
                        backgroundColor: appTheme.colors.surface,
                        borderColor: appTheme.colors.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.fill,
                        {
                          backgroundColor: appTheme.colors.primary,
                          width: fillWidth,
                        },
                      ]}
                    />
                  </View>
                  <Text
                    style={[
                      styles.remaining,
                      { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
                    ]}
                  >
                    {item.hasPlanAllocation ? `Left to spend: ${remaining}` : `Spent: ${spent}`}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : (
          <EmptyState
            title="No chart data yet"
            description="Add expenses (and optionally generate a plan) to view category insights."
            icon={Sparkles}
          />
        )}
      </SurfaceCard>

      <SurfaceCard>
        <SectionHeader title="Recent Transactions" />
        {recentExpenses.length > 0 ? (
          recentExpenses.map((expense) => (
            <ExpenseRow
              key={expense.id}
              expense={expense}
              currency={user?.preferredCurrency ?? 'USD'}
              onPress={() => navigation.navigate('ExpensesTab')}
            />
          ))
        ) : (
          <EmptyState
            title="No expenses yet"
            description="Start by adding your first expense to track this month."
            icon={Plus}
          />
        )}
      </SurfaceCard>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  quickActions: {
    flexDirection: 'row',
    gap: 10,
  },
  chartWrap: {
    gap: 12,
  },
  chartHint: {
    fontSize: 12,
  },
  barRow: {
    gap: 6,
  },
  barHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  barCategory: {
    fontSize: 14,
    fontWeight: '600',
  },
  barMeta: {
    fontSize: 12,
  },
  track: {
    height: 14,
    borderWidth: 1,
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  remaining: {
    fontSize: 12,
  },
});
