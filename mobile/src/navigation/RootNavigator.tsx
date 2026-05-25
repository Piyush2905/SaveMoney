import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { AuthNavigator } from './AuthNavigator';
import { MainTabs } from './MainTabs';
import { OnboardingNavigator } from './OnboardingNavigator';
import { useAuthStore } from '../store/authStore';
import { useEffect } from 'react';
import { useSettingsStore } from '../store/settingsStore';
import { useFinanceStore } from '../store/financeStore';
import { useAppTheme } from '../hooks/useAppTheme';

export const RootNavigator = () => {
  const { appTheme } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const isBootstrapping = useAuthStore((state) => state.isBootstrapping);
  const loadSettings = useSettingsStore((state) => state.load);
  const loadFinance = useFinanceStore((state) => state.loadInitial);
  const clearFinance = useFinanceStore((state) => state.clearLocal);

  useEffect(() => {
    if (!user?.id) {
      clearFinance();
      return;
    }

    void Promise.all([loadSettings(user.id), loadFinance(user.id)]);
  }, [clearFinance, loadFinance, loadSettings, user?.id]);

  if (isBootstrapping) {
    return (
      <View style={[styles.loader, { backgroundColor: appTheme.colors.background }]}>
        <ActivityIndicator size="large" color={appTheme.colors.primary} />
      </View>
    );
  }

  if (!user) {
    return <AuthNavigator />;
  }

  if (!user.onboardingCompleted) {
    return <OnboardingNavigator />;
  }

  return <MainTabs />;
};

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

