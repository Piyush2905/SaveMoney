import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Download, Search, Wallet } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { AppDatePicker } from '../../components/common/AppDatePicker';
import { AppPicker } from '../../components/common/AppPicker';
import { EmptyState } from '../../components/common/EmptyState';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { SectionHeader } from '../../components/common/SectionHeader';
import { SurfaceCard } from '../../components/common/SurfaceCard';
import { ExpenseRow } from '../../components/expenses/ExpenseRow';
import { useAppTheme } from '../../hooks/useAppTheme';
import { expenseRepository, ExpenseFilters } from '../../repositories/expenseRepository';
import { useAuthStore } from '../../store/authStore';
import { useFinanceStore } from '../../store/financeStore';
import { Expense } from '../../types/models';
import { ExpensesStackParamList } from '../../types/navigation';
import { formatCurrency } from '../../utils/format';
import { monthKey } from '../../utils/date';
import { EXPENSE_CATEGORIES } from '../../constants/categories';

type ExpensesNavigation = NativeStackNavigationProp<ExpensesStackParamList>;

export const ExpensesScreen = () => {
  const { appTheme } = useAppTheme();
  const navigation = useNavigation<ExpensesNavigation>();
  const user = useAuthStore((state) => state.user);
  const refreshExpenses = useFinanceStore((state) => state.refreshExpenses);
  const pieColors = useMemo(
    () => [
      appTheme.colors.primary,
      appTheme.colors.secondary,
      appTheme.colors.positive,
      '#8FA6A0',
      '#C4A77A',
      '#A3B7B2',
    ],
    [appTheme.colors.positive, appTheme.colors.primary, appTheme.colors.secondary]
  );
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [monthFilter, setMonthFilter] = useState(monthKey(new Date()));
  const [startDate, setStartDate] = useState(new Date().toISOString());
  const [endDate, setEndDate] = useState(new Date().toISOString());
  const [dateMode, setDateMode] = useState<'month' | 'range'>('month');

  const load = useCallback(async (searchToken?: string) => {
    if (!user?.id) {
      return;
    }
    const activeFilters: ExpenseFilters = {
      category,
      month: dateMode === 'month' ? monthFilter : undefined,
      startDate: dateMode === 'range' ? startDate : undefined,
      endDate: dateMode === 'range' ? endDate : undefined,
      search: searchToken ?? search,
    };
    const rows = await expenseRepository.listByUserId(user.id, activeFilters);
    setExpenses(rows);
    await refreshExpenses(user.id);
  }, [category, dateMode, endDate, monthFilter, refreshExpenses, search, startDate, user?.id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const totalSpent = useMemo(
    () => expenses.reduce((sum, expense) => sum + expense.amount, 0),
    [expenses]
  );

  const chartData = useMemo(() => {
    const map = new Map<string, number>();
    expenses.forEach((expense) => {
      map.set(expense.category, (map.get(expense.category) ?? 0) + expense.amount);
    });
    return Array.from(map.entries())
      .map(([x, y], index) => ({
        x,
        y,
        color: pieColors[index % pieColors.length],
      }))
      .sort((a, b) => b.y - a.y);
  }, [expenses, pieColors]);

  const maxCategorySpend = useMemo(
    () => Math.max(0, ...chartData.map((item) => item.y)),
    [chartData]
  );

  return (
    <ScreenContainer scroll>
      <SectionHeader
        title="Expenses"
        subtitle="Track, search, and import your spending."
      />

      <View style={styles.row}>
        <PrimaryButton label="Add Expense" onPress={() => navigation.navigate('ExpenseForm')} />
        <PrimaryButton
          label="Import CSV"
          variant="ghost"
          onPress={() => navigation.navigate('CsvImport')}
        />
      </View>

      <SurfaceCard>
        <Text
          style={[
            styles.summaryLabel,
            { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
          ]}
        >
          Monthly Spend
        </Text>
        <Text
          style={[
            styles.summaryAmount,
            { color: appTheme.colors.text, fontFamily: appTheme.typography.heading },
          ]}
        >
          {formatCurrency(totalSpent, user?.preferredCurrency ?? 'USD')}
        </Text>
      </SurfaceCard>

      <View style={styles.filters}>
        <View
          style={[
            styles.searchWrap,
            { borderColor: appTheme.colors.border, backgroundColor: appTheme.colors.surface },
          ]}
        >
          <Search size={16} color={appTheme.colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            onEndEditing={() => void load(search)}
            placeholder="Search note or merchant"
            placeholderTextColor={appTheme.colors.textMuted}
            style={[
              styles.searchInput,
              { color: appTheme.colors.text, fontFamily: appTheme.typography.body },
            ]}
          />
        </View>
        <View style={styles.filterGrid}>
          <AppPicker
            label="Category"
            selectedValue={category}
            onValueChange={setCategory}
            options={[
              { label: 'All Categories', value: 'All' },
              ...EXPENSE_CATEGORIES.map((item) => ({ label: item, value: item })),
            ]}
          />
          <AppPicker
            label="Date Filter"
            selectedValue={dateMode}
            onValueChange={(value) => setDateMode(value as 'month' | 'range')}
            options={[
              { label: 'By Month', value: 'month' },
              { label: 'Date Range', value: 'range' },
            ]}
          />
        </View>
        {dateMode === 'month' ? (
          <AppPicker
            label="Month"
            selectedValue={monthFilter}
            onValueChange={setMonthFilter}
            options={Array.from({ length: 12 }).map((_, index) => {
              const date = new Date();
              date.setMonth(date.getMonth() - index);
              const value = monthKey(date);
              return { label: value, value };
            })}
          />
        ) : (
          <View style={styles.filterGrid}>
            <AppDatePicker label="Start Date" value={startDate} onChange={setStartDate} />
            <AppDatePicker label="End Date" value={endDate} onChange={setEndDate} />
          </View>
        )}
        <PrimaryButton label="Apply Filters" variant="ghost" onPress={() => void load(search)} />
      </View>

      <SurfaceCard>
        <SectionHeader title="Category Breakdown" />
        {chartData.length > 0 ? (
          <View style={styles.chartWrap}>
            {chartData.map((item) => {
              const percentage = totalSpent > 0 ? (item.y / totalSpent) * 100 : 0;
              const fillPercent =
                maxCategorySpend > 0 ? (item.y / maxCategorySpend) * 100 : 0;
              const fillWidth = `${Math.min(
                100,
                Math.max(fillPercent, item.y > 0 ? 2 : 0)
              ).toFixed(2)}%` as `${number}%`;
              return (
                <View key={item.x} style={styles.barRow}>
                  <View style={styles.barHeader}>
                    <View style={styles.legendLeft}>
                      <View style={[styles.dot, { backgroundColor: item.color }]} />
                      <Text
                        style={[
                          styles.legendLabel,
                          { color: appTheme.colors.text, fontFamily: appTheme.typography.body },
                        ]}
                      >
                        {item.x}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.legendValue,
                        { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
                      ]}
                    >
                      {formatCurrency(item.y, user?.preferredCurrency ?? 'USD')} (
                      {percentage.toFixed(0)}%)
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.track,
                      {
                        borderColor: appTheme.colors.border,
                        backgroundColor: appTheme.colors.surfaceAlt,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.fill,
                        {
                          width: fillWidth,
                          backgroundColor: item.color,
                        },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <EmptyState
            title="No chart data"
            description="Add expenses for this month to see category analysis."
            icon={Wallet}
          />
        )}
      </SurfaceCard>

      <SurfaceCard>
        <SectionHeader title="Transactions" subtitle={`${expenses.length} records`} />
        {expenses.length === 0 ? (
          <EmptyState
            title="Nothing here yet"
            description="Try a different filter or add your first expense."
            icon={Download}
          />
        ) : (
          expenses.map((expense) => (
            <ExpenseRow
              key={expense.id}
              expense={expense}
              currency={user?.preferredCurrency ?? 'USD'}
              onPress={() => navigation.navigate('ExpenseForm', { expenseId: expense.id })}
            />
          ))
        )}
      </SurfaceCard>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  summaryLabel: {
    fontSize: 13,
  },
  summaryAmount: {
    marginTop: 6,
    fontSize: 30,
  },
  filters: {
    gap: 10,
  },
  filterGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  searchWrap: {
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  chartWrap: {
    gap: 12,
  },
  barRow: {
    gap: 6,
  },
  barHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  track: {
    height: 12,
    borderWidth: 1,
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 999,
  },
  legendLabel: {
    fontSize: 13,
  },
  legendValue: {
    fontSize: 12,
  },
});
