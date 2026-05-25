import { zodResolver } from '@hookform/resolvers/zod';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert, StyleSheet, Switch, View } from 'react-native';
import { AppDatePicker } from '../../components/common/AppDatePicker';
import { AppInput } from '../../components/common/AppInput';
import { AppPicker } from '../../components/common/AppPicker';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { SectionHeader } from '../../components/common/SectionHeader';
import { EXPENSE_CATEGORIES } from '../../constants/categories';
import { expenseRepository } from '../../repositories';
import { alertsService } from '../../services/alertsService';
import { useAuthStore } from '../../store/authStore';
import { useFinanceStore } from '../../store/financeStore';
import { ExpensesStackParamList } from '../../types/navigation';
import { ExpenseFormData, expenseSchema } from '../../utils/schemas';
import { useAppTheme } from '../../hooks/useAppTheme';
import { Text } from 'react-native';

type Props = NativeStackScreenProps<ExpensesStackParamList, 'ExpenseForm'>;

export const ExpenseFormScreen = ({ navigation, route }: Props) => {
  const { appTheme } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const refreshExpenses = useFinanceStore((state) => state.refreshExpenses);
  const refreshAlerts = useFinanceStore((state) => state.refreshAlerts);
  const expenseId = route.params?.expenseId;
  const [loading, setLoading] = useState(false);

  const {
    setValue,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<ExpenseFormData>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      amount: 0,
      category: 'Other',
      date: new Date().toISOString(),
      note: '',
      merchant: '',
      recurring: false,
    },
  });

  useEffect(() => {
    if (!expenseId) {
      return;
    }

    const load = async () => {
      const expense = await expenseRepository.getById(expenseId);
      if (!expense) {
        return;
      }
      setValue('amount', expense.amount);
      setValue('category', expense.category);
      setValue('date', expense.date);
      setValue('note', expense.note ?? '');
      setValue('merchant', expense.merchant ?? '');
      setValue('recurring', expense.recurring);
    };

    void load();
  }, [expenseId, setValue]);

  useFocusEffect(
    useCallback(() => {
      if (user?.id) {
        void refreshExpenses(user.id);
      }
    }, [refreshExpenses, user?.id])
  );

  const onSave = handleSubmit(async (values) => {
    if (!user) {
      return;
    }

    setLoading(true);
    try {
      if (expenseId) {
        const existing = await expenseRepository.getById(expenseId);
        await expenseRepository.update(expenseId, {
          amount: values.amount,
          category: values.category,
          date: values.date || existing?.date || new Date().toISOString(),
          note: values.note || null,
          merchant: values.merchant || null,
          recurring: values.recurring ?? false,
          source: 'manual',
        });
      } else {
        await expenseRepository.create(user.id, {
          amount: values.amount,
          category: values.category,
          date: values.date,
          note: values.note || null,
          merchant: values.merchant || null,
          recurring: values.recurring ?? false,
          source: 'manual',
        });
      }

      await alertsService.evaluate(user.id);
      await refreshExpenses(user.id);
      await refreshAlerts(user.id);
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  });

  const onDelete = () => {
    if (!expenseId || !user) {
      return;
    }
    Alert.alert('Delete expense?', 'This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await expenseRepository.remove(expenseId);
          await refreshExpenses(user.id);
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <ScreenContainer scroll>
      <SectionHeader
        title={expenseId ? 'Edit Expense' : 'Add Expense'}
        subtitle="Capture every spend quickly and cleanly."
      />
      <View style={styles.form}>
        <AppInput
          label="Amount"
          value={String(watch('amount') || '')}
          onChangeText={(value) => setValue('amount', Number(value))}
          keyboardType="decimal-pad"
          error={errors.amount?.message}
        />
        <AppPicker
          label="Category"
          selectedValue={watch('category')}
          onValueChange={(value) => setValue('category', value)}
          options={EXPENSE_CATEGORIES.map((category) => ({ label: category, value: category }))}
          error={errors.category?.message}
        />
        <AppDatePicker
          label="Date"
          value={watch('date')}
          onChange={(value) => setValue('date', value)}
          error={errors.date?.message}
        />
        <AppInput
          label="Merchant (optional)"
          value={watch('merchant') || ''}
          onChangeText={(value) => setValue('merchant', value)}
          error={errors.merchant?.message}
        />
        <AppInput
          label="Note (optional)"
          value={watch('note') || ''}
          onChangeText={(value) => setValue('note', value)}
          error={errors.note?.message}
        />
        <View
          style={[
            styles.switchRow,
            { borderColor: appTheme.colors.border, backgroundColor: appTheme.colors.surface },
          ]}
        >
          <Text style={{ color: appTheme.colors.text, fontFamily: appTheme.typography.body }}>
            Recurring Expense
          </Text>
          <Switch
            value={watch('recurring') ?? false}
            onValueChange={(value) => setValue('recurring', value)}
          />
        </View>
        <View style={styles.actions}>
          <PrimaryButton label="Cancel" variant="ghost" onPress={() => navigation.goBack()} />
          <PrimaryButton
            label={expenseId ? 'Save Changes' : 'Create Expense'}
            onPress={() => void onSave()}
            loading={loading}
          />
        </View>
        {expenseId ? (
          <PrimaryButton label="Delete Expense" variant="danger" onPress={onDelete} />
        ) : null}
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  form: {
    gap: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  switchRow: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
