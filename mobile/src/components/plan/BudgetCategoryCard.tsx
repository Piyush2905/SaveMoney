import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useAppTheme } from '../../hooks/useAppTheme';
import { AISpendingCategory } from '../../types/models';
import { formatCurrency } from '../../utils/format';
import { ProgressBar } from '../common/ProgressBar';
import { SurfaceCard } from '../common/SurfaceCard';

interface BudgetCategoryCardProps {
  item: AISpendingCategory;
  currency: string;
  editable?: boolean;
  onAmountChange?: (value: number) => void;
}

export const BudgetCategoryCard = ({
  item,
  currency,
  editable = true,
  onAmountChange,
}: BudgetCategoryCardProps) => {
  const { appTheme } = useAppTheme();
  return (
    <SurfaceCard style={styles.card}>
      <View style={styles.header}>
        <Text
          style={[
            styles.title,
            { color: appTheme.colors.text, fontFamily: appTheme.typography.body },
          ]}
        >
          {item.categoryName}
        </Text>
        <Text
          style={[
            styles.percent,
            { color: appTheme.colors.secondary, fontFamily: appTheme.typography.body },
          ]}
        >
          {Math.round(item.suggestedPercentage)}%
        </Text>
      </View>

      {editable ? (
        <TextInput
          keyboardType="decimal-pad"
          value={String(item.allocatedAmount)}
          onChangeText={(value) => {
            const parsed = Number(value);
            onAmountChange?.(Number.isFinite(parsed) ? parsed : 0);
          }}
          style={[
            styles.input,
            {
              borderColor: appTheme.colors.border,
              color: appTheme.colors.text,
              fontFamily: appTheme.typography.body,
            },
          ]}
        />
      ) : (
        <Text
          style={[
            styles.amount,
            { color: appTheme.colors.text, fontFamily: appTheme.typography.body },
          ]}
        >
          {formatCurrency(item.allocatedAmount, currency)}
        </Text>
      )}

      <ProgressBar progressPercent={item.suggestedPercentage} color={appTheme.colors.primary} />

      <Text
        style={[
          styles.rationale,
          { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
        ]}
      >
        {item.rationale}
      </Text>
    </SurfaceCard>
  );
};

const styles = StyleSheet.create({
  card: {
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
  },
  percent: {
    fontSize: 13,
    fontWeight: '600',
  },
  amount: {
    fontSize: 17,
    fontWeight: '600',
  },
  input: {
    height: 42,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 15,
  },
  rationale: {
    fontSize: 13,
    lineHeight: 18,
  },
});

