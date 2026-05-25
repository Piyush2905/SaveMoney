import { zodResolver } from '@hookform/resolvers/zod';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { AppDatePicker } from '../../components/common/AppDatePicker';
import { AppInput } from '../../components/common/AppInput';
import { AppPicker } from '../../components/common/AppPicker';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { SectionHeader } from '../../components/common/SectionHeader';
import { goalRepository } from '../../repositories';
import { scraperService } from '../../services/scraperService';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useAuthStore } from '../../store/authStore';
import { useFinanceStore } from '../../store/financeStore';
import { GoalsStackParamList } from '../../types/navigation';
import { GoalFormData, goalSchema } from '../../utils/schemas';

type Props = NativeStackScreenProps<GoalsStackParamList, 'GoalForm'>;

const timeframeOptions = [
  { label: 'Weekly', value: 'weekly' },
  { label: 'Monthly', value: 'monthly' },
  { label: 'Yearly', value: 'yearly' },
  { label: 'Custom Date', value: 'custom' },
];

export const GoalFormScreen = ({ navigation, route }: Props) => {
  const { appTheme } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const refreshGoals = useFinanceStore((state) => state.refreshGoals);
  const goalId = route.params?.goalId;
  const [loading, setLoading] = useState(false);
  const [scraperError, setScraperError] = useState<string | null>(null);
  const [scraperSource, setScraperSource] = useState<string | null>(null);
  const [fetchedPrice, setFetchedPrice] = useState<number | null>(null);

  const {
    setValue,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<GoalFormData>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      name: '',
      productName: '',
      targetAmount: 0,
      savedAmount: 0,
      timeframeType: 'monthly',
      targetDate: '',
      productUrl: '',
      notes: '',
    },
  });

  useEffect(() => {
    if (!goalId) {
      return;
    }

    const load = async () => {
      const goal = await goalRepository.getById(goalId);
      if (!goal) {
        return;
      }
      setValue('name', goal.name);
      setValue('productName', goal.productName ?? '');
      setValue('targetAmount', goal.targetAmount);
      setValue('savedAmount', goal.savedAmount);
      setValue('timeframeType', goal.timeframeType);
      setValue('targetDate', goal.targetDate ? goal.targetDate.slice(0, 10) : '');
      setValue('productUrl', goal.productUrl ?? '');
      setValue('notes', goal.notes ?? '');
      setFetchedPrice(goal.fetchedPrice ?? null);
    };

    void load();
  }, [goalId, setValue]);

  const onAutofill = async () => {
    const url = watch('productUrl');
    if (!url) {
      setScraperError('Paste a product URL first.');
      return;
    }

    setScraperError(null);
    try {
      const result = await scraperService.fetchProductFromUrl(url);
      setValue('productName', result.productName);
      if (result.detectedPrice && result.detectedPrice > 0) {
        setValue('targetAmount', result.detectedPrice);
        setFetchedPrice(result.detectedPrice);
      }
      setScraperSource(result.sourceDomain ?? null);
    } catch (error) {
      setScraperError(
        error instanceof Error
          ? `${error.message} Please enter details manually.`
          : 'Could not fetch product details. Please enter manually.'
      );
    }
  };

  const onSave = handleSubmit(async (values) => {
    if (!user) {
      return;
    }

    if (values.timeframeType === 'custom' && !values.targetDate) {
      Alert.alert('Target date required', 'Please provide a target date for custom timeframe.');
      return;
    }

    setLoading(true);
    try {
      if (goalId) {
        await goalRepository.update(goalId, {
          name: values.name,
          productName: values.productName || null,
          targetAmount: values.targetAmount,
          savedAmount: values.savedAmount,
          timeframeType: values.timeframeType,
          targetDate: values.targetDate ? new Date(values.targetDate).toISOString() : null,
          productUrl: values.productUrl || null,
          fetchedPrice,
          notes: values.notes || null,
        });
      } else {
        await goalRepository.create(user.id, {
          name: values.name,
          productName: values.productName || null,
          targetAmount: values.targetAmount,
          savedAmount: values.savedAmount,
          timeframeType: values.timeframeType,
          targetDate: values.targetDate ? new Date(values.targetDate).toISOString() : null,
          productUrl: values.productUrl || null,
          fetchedPrice,
          notes: values.notes || null,
        });
      }

      await refreshGoals(user.id);
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  });

  return (
    <ScreenContainer scroll>
      <SectionHeader
        title={goalId ? 'Edit Goal' : 'Add Goal'}
        subtitle="Set clear targets and keep your savings visually on track."
      />
      <View style={styles.form}>
        <AppInput
          label="Goal Name"
          value={watch('name')}
          onChangeText={(value) => setValue('name', value)}
          error={errors.name?.message}
        />
        <AppInput
          label="Product Name (optional)"
          value={watch('productName') || ''}
          onChangeText={(value) => setValue('productName', value)}
          error={errors.productName?.message}
        />
        <AppInput
          label="Target Amount"
          value={String(watch('targetAmount') || '')}
          onChangeText={(value) => setValue('targetAmount', Number(value))}
          keyboardType="decimal-pad"
          error={errors.targetAmount?.message}
        />
        <AppInput
          label="Saved Amount So Far"
          value={String(watch('savedAmount') || '')}
          onChangeText={(value) => setValue('savedAmount', Number(value))}
          keyboardType="decimal-pad"
          error={errors.savedAmount?.message}
        />
        <Text
          style={[
            styles.hint,
            { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
          ]}
        >
          Enter how much you have already set aside for this goal.
        </Text>
        <AppPicker
          label="Timeframe"
          selectedValue={watch('timeframeType')}
          onValueChange={(value) =>
            setValue('timeframeType', value as GoalFormData['timeframeType'])
          }
          options={timeframeOptions}
          error={errors.timeframeType?.message}
        />
        {watch('timeframeType') === 'custom' ? (
          <AppDatePicker
            label="Target Date"
            value={watch('targetDate') || new Date().toISOString()}
            onChange={(value) => setValue('targetDate', value)}
            error={errors.targetDate?.message}
          />
        ) : null}
        <AppInput
          label="Product URL (optional)"
          value={watch('productUrl') || ''}
          onChangeText={(value) => setValue('productUrl', value)}
          autoCapitalize="none"
          error={errors.productUrl?.message}
        />
        <PrimaryButton label="Auto Fill from URL" variant="ghost" onPress={() => void onAutofill()} />
        {scraperSource ? (
          <Text
            style={[
              styles.hint,
              { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
            ]}
          >
            Auto-filled using source: {scraperSource}
          </Text>
        ) : null}
        {scraperError ? (
          <Text style={[styles.hint, { color: appTheme.colors.danger }]}>{scraperError}</Text>
        ) : null}
        <AppInput
          label="Notes (optional)"
          value={watch('notes') || ''}
          onChangeText={(value) => setValue('notes', value)}
          multiline
          style={styles.notesInput}
          error={errors.notes?.message}
        />
        <View style={styles.actions}>
          <PrimaryButton label="Cancel" variant="ghost" onPress={() => navigation.goBack()} />
          <PrimaryButton
            label={goalId ? 'Save Changes' : 'Create Goal'}
            onPress={() => void onSave()}
            loading={loading}
          />
        </View>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  form: {
    gap: 12,
  },
  notesInput: {
    minHeight: 84,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
    marginBottom: 12,
  },
  hint: {
    fontSize: 12,
  },
});
