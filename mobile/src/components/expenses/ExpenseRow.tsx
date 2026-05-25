import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../hooks/useAppTheme';
import { Expense } from '../../types/models';
import { readableDate } from '../../utils/date';
import { formatCurrency } from '../../utils/format';

interface ExpenseRowProps {
  expense: Expense;
  currency: string;
  onPress: () => void;
}

export const ExpenseRow = ({ expense, currency, onPress }: ExpenseRowProps) => {
  const { appTheme } = useAppTheme();

  return (
    <Pressable
      onPress={onPress}
      style={[styles.row, { borderBottomColor: appTheme.colors.border }]}
    >
      <View style={styles.left}>
        <Text
          style={[
            styles.merchant,
            { color: appTheme.colors.text, fontFamily: appTheme.typography.body },
          ]}
        >
          {expense.merchant || expense.note || expense.category}
        </Text>
        <Text
          style={[
            styles.meta,
            { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
          ]}
        >
          {expense.category} • {readableDate(expense.date)}
        </Text>
      </View>
      <Text
        style={[
          styles.amount,
          { color: appTheme.colors.text, fontFamily: appTheme.typography.body },
        ]}
      >
        - {formatCurrency(expense.amount, currency)}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    gap: 12,
  },
  left: {
    flex: 1,
    gap: 4,
  },
  merchant: {
    fontSize: 16,
  },
  meta: {
    fontSize: 12,
  },
  amount: {
    fontSize: 15,
    fontWeight: '600',
  },
});

