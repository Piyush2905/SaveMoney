import { zodResolver } from '@hookform/resolvers/zod';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { AppInput } from '../../components/common/AppInput';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { OnboardingScaffold } from '../../components/forms/OnboardingScaffold';
import { useOnboarding } from '../../hooks/useOnboarding';
import { useAuthStore } from '../../store/authStore';
import { OnboardingStackParamList } from '../../types/navigation';
import { onboardingIncomeSchema } from '../../utils/schemas';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'OnboardingIncome'>;

export const OnboardingIncomeScreen = ({ navigation }: Props) => {
  const user = useAuthStore((state) => state.user);
  const { onboardingState, save } = useOnboarding(user?.id);
  const { setValue, watch, handleSubmit, formState } = useForm<{
    monthlyIncome: number;
  }>({
    resolver: zodResolver(onboardingIncomeSchema),
    defaultValues: { monthlyIncome: 0 },
  });

  useEffect(() => {
    if (onboardingState?.monthlyIncome) {
      setValue('monthlyIncome', onboardingState.monthlyIncome);
    } else if (user?.monthlyIncome) {
      setValue('monthlyIncome', user.monthlyIncome);
    }
  }, [onboardingState?.monthlyIncome, setValue, user?.monthlyIncome]);

  const onNext = handleSubmit(async (values) => {
    if (!user) {
      return;
    }
    await save({
      currentStep: 2,
      monthlyIncome: values.monthlyIncome,
    });
    navigation.navigate('OnboardingCurrency');
  });

  return (
    <OnboardingScaffold
      step={1}
      title="What is your monthly income?"
      subtitle="This powers your dashboard and smart budget guidance."
    >
      <View style={styles.form}>
        <AppInput
          label="Monthly Income"
          keyboardType="decimal-pad"
          value={String(watch('monthlyIncome') || '')}
          onChangeText={(value) => setValue('monthlyIncome', Number(value))}
          error={formState.errors.monthlyIncome?.message}
        />
        <PrimaryButton label="Next" onPress={() => void onNext()} />
      </View>
    </OnboardingScaffold>
  );
};

const styles = StyleSheet.create({
  form: {
    gap: 14,
  },
});

