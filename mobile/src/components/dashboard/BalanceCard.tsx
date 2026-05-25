import { StyleSheet, Text, View } from 'react-native';
import { BudgetSummary } from '../../types/models';
import { formatCurrency } from '../../utils/format';
import { ProgressBar } from '../common/ProgressBar';
import { SurfaceCard } from '../common/SurfaceCard';
import { useAppTheme } from '../../hooks/useAppTheme';

interface BalanceCardProps {
  summary: BudgetSummary;
  currency: string;
}

export const BalanceCard = ({ summary, currency }: BalanceCardProps) => {
  const { appTheme } = useAppTheme();

  return (
    <SurfaceCard style={[styles.card, { backgroundColor: appTheme.colors.primary }]}>
      <Text style={[styles.caption, { fontFamily: appTheme.typography.body }]}>
        Monthly Snapshot
      </Text>
      <Text style={[styles.main, { fontFamily: appTheme.typography.heading }]}>
        {formatCurrency(summary.remainingBudget, currency)} budget left
      </Text>
      <View style={styles.grid}>
        <Metric
          label="Income"
          value={formatCurrency(summary.monthlyIncome, currency)}
          textColor="#ECF9F8"
          fontFamily={appTheme.typography.body}
        />
        <Metric
          label="Spent"
          value={formatCurrency(summary.totalSpent, currency)}
          textColor="#ECF9F8"
          fontFamily={appTheme.typography.body}
        />
        <Metric
          label="Est. Savings"
          value={formatCurrency(summary.estimatedSavingsFromIncome, currency)}
          textColor="#ECF9F8"
          fontFamily={appTheme.typography.body}
        />
        <Metric
          label="Budget Limit"
          value={formatCurrency(summary.activeBudgetLimit, currency)}
          textColor="#ECF9F8"
          fontFamily={appTheme.typography.body}
        />
      </View>
      <ProgressBar progressPercent={summary.spentPercentage} color={appTheme.colors.secondary} />
    </SurfaceCard>
  );
};

const Metric = ({
  label,
  value,
  textColor,
  fontFamily,
}: {
  label: string;
  value: string;
  textColor: string;
  fontFamily: string;
}) => (
  <View style={styles.metric}>
    <Text style={[styles.metricLabel, { color: textColor, fontFamily }]}>{label}</Text>
    <Text style={[styles.metricValue, { color: '#FFFFFF', fontFamily }]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    gap: 14,
    borderWidth: 0,
  },
  caption: {
    color: '#ECF9F8',
    fontSize: 13,
  },
  main: {
    color: '#FFFFFF',
    fontSize: 30,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metric: {
    width: '47%',
    gap: 4,
  },
  metricLabel: {
    fontSize: 12,
    opacity: 0.9,
  },
  metricValue: {
    fontSize: 16,
    fontWeight: '600',
  },
});
