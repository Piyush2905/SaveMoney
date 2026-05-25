import { zodResolver } from '@hookform/resolvers/zod';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { AppPicker } from '../../components/common/AppPicker';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { OnboardingScaffold } from '../../components/forms/OnboardingScaffold';
import { CURRENCIES } from '../../constants/currencies';
import { useOnboarding } from '../../hooks/useOnboarding';
import { useAuthStore } from '../../store/authStore';
import { OnboardingStackParamList } from '../../types/navigation';
import { onboardingCurrencySchema } from '../../utils/schemas';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'OnboardingCurrency'>;

export const OnboardingCurrencyScreen = ({ navigation }: Props) => {
  const user = useAuthStore((state) => state.user);
  const { onboardingState, save } = useOnboarding(user?.id);
  const { setValue, watch, handleSubmit, formState } = useForm<{
    preferredCurrency: string;
  }>({
    resolver: zodResolver(onboardingCurrencySchema),
    defaultValues: {
      preferredCurrency: user?.preferredCurrency ?? 'USD',
    },
  });

  useEffect(() => {
    if (onboardingState?.preferredCurrency) {
      setValue('preferredCurrency', onboardingState.preferredCurrency);
    }
  }, [onboardingState?.preferredCurrency, setValue]);

  const onNext = handleSubmit(async (values) => {
    if (!user) {
      return;
    }
    await save({
      currentStep: 3,
      preferredCurrency: values.preferredCurrency,
    });
    navigation.navigate('OnboardingGoal');
  });

  return (
    <OnboardingScaffold
      step={2}
      title="Choose your currency"
      subtitle="We will format all expenses, goals, and plans in this currency."
    >
      <View style={styles.form}>
        <AppPicker
          label="Preferred Currency"
          selectedValue={watch('preferredCurrency')}
          onValueChange={(value) => setValue('preferredCurrency', value)}
          options={CURRENCIES.map((currency) => ({
            label: `${currency.code} (${currency.symbol})`,
            value: currency.code,
          }))}
          error={formState.errors.preferredCurrency?.message}
        />
        <View style={styles.actions}>
          <PrimaryButton label="Back" variant="ghost" onPress={() => navigation.goBack()} />
          <PrimaryButton label="Next" onPress={() => void onNext()} />
        </View>
      </View>
    </OnboardingScaffold>
  );
};

const styles = StyleSheet.create({
  form: {
    gap: 14,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
});

