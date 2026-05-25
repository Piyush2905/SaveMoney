import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { OnboardingCurrencyScreen } from '../screens/onboarding/OnboardingCurrencyScreen';
import { OnboardingGoalScreen } from '../screens/onboarding/OnboardingGoalScreen';
import { OnboardingIncomeScreen } from '../screens/onboarding/OnboardingIncomeScreen';
import { OnboardingSosScreen } from '../screens/onboarding/OnboardingSosScreen';
import { OnboardingStackParamList } from '../types/navigation';

const Stack = createNativeStackNavigator<OnboardingStackParamList>();

export const OnboardingNavigator = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="OnboardingIncome" component={OnboardingIncomeScreen} />
    <Stack.Screen name="OnboardingCurrency" component={OnboardingCurrencyScreen} />
    <Stack.Screen name="OnboardingGoal" component={OnboardingGoalScreen} />
    <Stack.Screen name="OnboardingSos" component={OnboardingSosScreen} />
  </Stack.Navigator>
);

