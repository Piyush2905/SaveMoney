import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppInput } from '../../components/common/AppInput';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { OnboardingScaffold } from '../../components/forms/OnboardingScaffold';
import {
  goalRepository,
  settingsRepository,
  sosRepository,
  userRepository,
} from '../../repositories';
import { useOnboarding } from '../../hooks/useOnboarding';
import { useAuthStore } from '../../store/authStore';
import { useSettingsStore } from '../../store/settingsStore';
import { OnboardingStackParamList } from '../../types/navigation';
import { sosContactSchema } from '../../utils/schemas';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'OnboardingSos'>;

export const OnboardingSosScreen = ({ navigation }: Props) => {
  const user = useAuthStore((state) => state.user);
  const refreshUser = useAuthStore((state) => state.refreshUser);
  const loadSettings = useSettingsStore((state) => state.load);
  const { onboardingState, save } = useOnboarding(user?.id);

  const [name, setName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [emailToSmsAddress, setEmailToSmsAddress] = useState('');
  const [relationship, setRelationship] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const finalize = async (withContact: boolean) => {
    if (!user) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const income = onboardingState?.monthlyIncome ?? user.monthlyIncome ?? 0;
      const currency = onboardingState?.preferredCurrency ?? user.preferredCurrency ?? 'USD';
      const firstGoalName = onboardingState?.firstGoalName;
      const firstGoalTarget = onboardingState?.firstGoalTarget;

      await userRepository.updateMonthlyIncomeAndCurrency(user.id, income, currency);
      await settingsRepository.update(user.id, { currency });

      if (firstGoalName && firstGoalTarget && firstGoalTarget > 0) {
        const goals = await goalRepository.listByUserId(user.id);
        const hasSameGoal = goals.some(
          (goal) => goal.name.toLowerCase() === firstGoalName.toLowerCase()
        );
        if (!hasSameGoal) {
          await goalRepository.create(user.id, {
            name: firstGoalName,
            targetAmount: firstGoalTarget,
            savedAmount: 0,
            timeframeType: 'monthly',
            notes: 'Created from onboarding',
          });
        }
      }

      if (withContact) {
        await sosRepository.create(user.id, {
          name,
          phoneNumber: phoneNumber || null,
          emailToSmsAddress: emailToSmsAddress || null,
          relationship: relationship || null,
          isPrimary: true,
        });
      }

      await save({ completed: true, currentStep: 4 });
      await userRepository.setOnboardingCompleted(user.id, true);
      await refreshUser();
      await loadSettings(user.id);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not finish onboarding.');
    } finally {
      setLoading(false);
    }
  };

  const onFinish = async () => {
    const hasAnyContactValue = [name, phoneNumber, emailToSmsAddress, relationship].some(
      (value) => value.trim().length > 0
    );

    if (!hasAnyContactValue) {
      await finalize(false);
      return;
    }

    const validation = sosContactSchema.safeParse({
      name,
      phoneNumber,
      emailToSmsAddress,
      relationship,
      isPrimary: true,
    });

    if (!validation.success) {
      setError(validation.error.issues[0]?.message ?? 'Invalid contact details.');
      return;
    }

    await finalize(true);
  };

  return (
    <OnboardingScaffold
      step={4}
      title="Set an SOS contact"
      subtitle="Optional now, but useful when budget stress crosses hard limits."
    >
      <View style={styles.form}>
        <AppInput label="Contact Name (optional)" value={name} onChangeText={setName} />
        <AppInput
          label="Phone Number (optional)"
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          keyboardType="phone-pad"
        />
        <AppInput
          label="Email-to-SMS Address (optional)"
          value={emailToSmsAddress}
          onChangeText={setEmailToSmsAddress}
          autoCapitalize="none"
        />
        <AppInput
          label="Relationship (optional)"
          value={relationship}
          onChangeText={setRelationship}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <View style={styles.actions}>
          <PrimaryButton label="Back" variant="ghost" onPress={() => navigation.goBack()} />
          <PrimaryButton label="Finish" onPress={() => void onFinish()} loading={loading} />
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
  error: {
    color: '#B24F4F',
    fontSize: 13,
  },
});

