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
import { onboardingGoalSchema } from '../../utils/schemas';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'OnboardingGoal'>;

export const OnboardingGoalScreen = ({ navigation }: Props) => {
  const user = useAuthStore((state) => state.user);
  const { onboardingState, save } = useOnboarding(user?.id);
  const { setValue, watch, handleSubmit, formState } = useForm<{
    firstGoalName: string;
    firstGoalTarget: number;
  }>({
    resolver: zodResolver(onboardingGoalSchema),
    defaultValues: {
      firstGoalName: '',
      firstGoalTarget: 0,
    },
  });

  useEffect(() => {
    if (onboardingState?.firstGoalName) {
      setValue('firstGoalName', onboardingState.firstGoalName);
    }
    if (onboardingState?.firstGoalTarget) {
      setValue('firstGoalTarget', onboardingState.firstGoalTarget);
    }
  }, [
    onboardingState?.firstGoalName,
    onboardingState?.firstGoalTarget,
    setValue,
  ]);

  const onNext = handleSubmit(async (values) => {
    if (!user) {
      return;
    }
    await save({
      currentStep: 4,
      firstGoalName: values.firstGoalName,
      firstGoalTarget: values.firstGoalTarget,
    });
    navigation.navigate('OnboardingSos');
  });

  return (
    <OnboardingScaffold
      step={3}
      title="Set your first savings goal"
      subtitle="Start with one meaningful target to build momentum."
    >
      <View style={styles.form}>
        <AppInput
          label="Goal Name"
          value={watch('firstGoalName')}
          onChangeText={(value) => setValue('firstGoalName', value)}
          error={formState.errors.firstGoalName?.message}
        />
        <AppInput
          label="Target Amount"
          value={String(watch('firstGoalTarget') || '')}
          onChangeText={(value) => setValue('firstGoalTarget', Number(value))}
          keyboardType="decimal-pad"
          error={formState.errors.firstGoalTarget?.message}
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

