import { zodResolver } from '@hookform/resolvers/zod';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useCallback, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { AppInput } from '../../components/common/AppInput';
import { AppPicker } from '../../components/common/AppPicker';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { SectionHeader } from '../../components/common/SectionHeader';
import { CURRENCIES } from '../../constants/currencies';
import { seedDemoUsersAndData, seedSampleFinanceData } from '../../db/seed';
import {
  aiPlanInputsRepository,
  aiPlanRepository,
  alertsRepository,
  budgetRepository,
  csvImportRepository,
  expenseRepository,
  goalRepository,
  onboardingRepository,
  settingsRepository,
  sosRepository,
  userRepository,
} from '../../repositories';
import { useAppTheme } from '../../hooks/useAppTheme';
import { getProxyBaseUrl, setProxyBaseUrl } from '../../services/integrationConfig';
import { useAuthStore } from '../../store/authStore';
import { useFinanceStore } from '../../store/financeStore';
import { useSettingsStore } from '../../store/settingsStore';
import { ProfileStackParamList } from '../../types/navigation';
import { SettingsFormData, settingsSchema } from '../../utils/schemas';
import { ChevronLeft } from 'lucide-react-native';

type ProfileNavigation = NativeStackNavigationProp<ProfileStackParamList>;

const themeOptions = [
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
  { label: 'System', value: 'system' },
];

export const SettingsScreen = () => {
  const { appTheme } = useAppTheme();
  const navigation = useNavigation<ProfileNavigation>();
  const user = useAuthStore((state) => state.user);
  const refreshUser = useAuthStore((state) => state.refreshUser);
  const loadSettings = useSettingsStore((state) => state.load);
  const updateSettings = useSettingsStore((state) => state.update);
  const clearFinanceStore = useFinanceStore((state) => state.clearLocal);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('18');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [monthlyIncome, setMonthlyIncome] = useState('0');
  const [proxyBaseUrl, setProxyBaseUrlState] = useState('');

  const { setValue, watch, handleSubmit, formState } = useForm<SettingsFormData>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      softAlertThreshold: 80,
      hardAlertThreshold: 100,
      currency: 'USD',
      themeMode: 'system',
      notificationsEnabled: true,
    },
  });

  const hydrate = useCallback(async () => {
    if (!user?.id) {
      return;
    }
    await loadSettings(user.id);
    const latestSettings = await settingsRepository.ensureForUser(
      user.id,
      user.preferredCurrency
    );
    if (latestSettings) {
      setValue('softAlertThreshold', latestSettings.softAlertThreshold);
      setValue('hardAlertThreshold', latestSettings.hardAlertThreshold);
      setValue('currency', latestSettings.currency);
      setValue('themeMode', latestSettings.themeMode);
      setValue('notificationsEnabled', latestSettings.notificationsEnabled);
    }
    setFullName(user.fullName);
    setAge(String(user.age));
    setPhoneNumber(user.phoneNumber);
    setMonthlyIncome(String(user.monthlyIncome));
    const configuredProxy = await getProxyBaseUrl();
    setProxyBaseUrlState(configuredProxy ?? '');
  }, [loadSettings, setValue, user]);

  useFocusEffect(
    useCallback(() => {
      void hydrate();
    }, [hydrate])
  );

  const onSave = handleSubmit(async (values) => {
    if (!user?.id) {
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      await userRepository.updateProfile(user.id, {
        fullName: fullName.trim() || user.fullName,
        age: Number(age) || user.age,
        phoneNumber: phoneNumber.trim() || user.phoneNumber,
        monthlyIncome: Number(monthlyIncome) || user.monthlyIncome,
        preferredCurrency: values.currency,
      });

      await updateSettings(user.id, values);
      await setProxyBaseUrl(proxyBaseUrl);
      await refreshUser();
      setMessage('Settings saved.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  });

  const onResetOnboarding = () => {
    if (!user?.id) {
      return;
    }

    Alert.alert('Reset onboarding?', 'You will see onboarding flow on next launch.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: async () => {
          await onboardingRepository.reset(user.id);
          await userRepository.setOnboardingCompleted(user.id, false);
          await refreshUser();
          setMessage('Onboarding reset. Logout and login to see onboarding again.');
        },
      },
    ]);
  };

  const onClearData = () => {
    if (!user?.id) {
      return;
    }

    Alert.alert(
      'Clear local financial data?',
      'This removes goals, expenses, AI plans, and alert logs for this user.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            await goalRepository.clearByUserId(user.id);
            await expenseRepository.clearUserData(user.id);
            await budgetRepository.clearByUserId(user.id);
            await aiPlanRepository.clearByUserId(user.id);
            await aiPlanInputsRepository.clearByUserId(user.id);
            await csvImportRepository.clearByUserId(user.id);
            await alertsRepository.clearByUserId(user.id);
            clearFinanceStore();
            setMessage('Local finance data cleared.');
          },
        },
      ]
    );
  };

  const onExportData = async () => {
    if (!user?.id) {
      return;
    }

    const data = {
      user: await userRepository.getById(user.id),
      settings: await settingsRepository.getByUserId(user.id),
      onboardingState: await onboardingRepository.getByUserId(user.id),
      goals: await goalRepository.listByUserId(user.id),
      expenses: await expenseRepository.listByUserId(user.id),
      budgetCategories: await budgetRepository.listByUserId(user.id),
      aiPlans: await aiPlanRepository.listByUserId(user.id),
      aiPlanInputs: await aiPlanInputsRepository.listByUserId(user.id),
      alerts: await alertsRepository.listByUserId(user.id),
      contacts: await sosRepository.listByUserId(user.id),
      csvImports: await csvImportRepository.listByUserId(user.id),
      exportedAt: new Date().toISOString(),
    };

    const targetPath = `${FileSystem.documentDirectory}savemoney-export-${Date.now()}.json`;
    await FileSystem.writeAsStringAsync(targetPath, JSON.stringify(data, null, 2));
    setMessage(`Data exported to ${targetPath}`);
  };

  const onExportSqliteDatabase = async () => {
    const sqliteDirectory = `${FileSystem.documentDirectory}SQLite`;
    const sourcePath = `${sqliteDirectory}/savemoney.db`;
    const sourceInfo = await FileSystem.getInfoAsync(sourcePath);

    if (!sourceInfo.exists) {
      setMessage(`SQLite database not found at ${sourcePath}`);
      return;
    }

    const targetPath = `${FileSystem.documentDirectory}savemoney-${Date.now()}.db`;
    await FileSystem.copyAsync({ from: sourcePath, to: targetPath });

    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(targetPath, {
        mimeType: 'application/x-sqlite3',
        dialogTitle: 'Export SaveMoney SQLite Database',
        UTI: 'public.database',
      });
      setMessage('SQLite database ready to share.');
      return;
    }

    setMessage(`SQLite database copied to ${targetPath}`);
  };

  const onSeedData = async () => {
    if (!user?.id) {
      return;
    }
    await seedSampleFinanceData(user.id);
    setMessage('Sample finance data seeded.');
  };

  const onSeedDemoUsers = async () => {
    const seeded = await seedDemoUsersAndData();
    const creds = seeded.map((item) => `${item.username} / ${item.password}`).join('\n');
    setMessage(`Demo users seeded.\n${creds}`);
  };

  return (
    <ScreenContainer scroll>
      <Pressable onPress={() => navigation.goBack()} style={styles.backRow}>
        <ChevronLeft size={18} color={appTheme.colors.textMuted} />
        <Text style={{ color: appTheme.colors.textMuted }}>Back to Profile</Text>
      </Pressable>
      <SectionHeader
        title="Settings"
        subtitle="Profile, budgets, thresholds, theme, and local data controls."
      />

      <View style={styles.group}>
        <Text style={[styles.groupTitle, { color: appTheme.colors.text }]}>Profile</Text>
        <AppInput label="Full Name" value={fullName} onChangeText={setFullName} />
        <AppInput
          label="Age"
          keyboardType="number-pad"
          value={age}
          onChangeText={setAge}
        />
        <AppInput
          label="Phone Number"
          keyboardType="phone-pad"
          value={phoneNumber}
          onChangeText={setPhoneNumber}
        />
        <AppInput
          label="Monthly Income"
          keyboardType="decimal-pad"
          value={monthlyIncome}
          onChangeText={setMonthlyIncome}
        />
      </View>

      <View style={styles.group}>
        <Text style={[styles.groupTitle, { color: appTheme.colors.text }]}>Budget & Theme</Text>
        <AppInput
          label="Soft Alert Threshold (%)"
          keyboardType="number-pad"
          value={String(watch('softAlertThreshold'))}
          onChangeText={(value) => setValue('softAlertThreshold', Number(value))}
          error={formState.errors.softAlertThreshold?.message}
        />
        <AppInput
          label="Hard Alert Threshold (%)"
          keyboardType="number-pad"
          value={String(watch('hardAlertThreshold'))}
          onChangeText={(value) => setValue('hardAlertThreshold', Number(value))}
          error={formState.errors.hardAlertThreshold?.message}
        />
        <AppPicker
          label="Currency"
          selectedValue={watch('currency')}
          onValueChange={(value) => setValue('currency', value)}
          options={CURRENCIES.map((currency) => ({
            label: `${currency.code} (${currency.symbol})`,
            value: currency.code,
          }))}
          error={formState.errors.currency?.message}
        />
        <AppPicker
          label="Theme Mode"
          selectedValue={watch('themeMode')}
          onValueChange={(value) =>
            setValue('themeMode', value as SettingsFormData['themeMode'])
          }
          options={themeOptions}
          error={formState.errors.themeMode?.message}
        />
        <View
          style={[
            styles.toggle,
            { borderColor: appTheme.colors.border, backgroundColor: appTheme.colors.surface },
          ]}
        >
          <Text style={{ color: appTheme.colors.text }}>Notifications Enabled</Text>
          <Switch
            value={watch('notificationsEnabled')}
            onValueChange={(value) => setValue('notificationsEnabled', value)}
          />
        </View>
        <PrimaryButton label="Save Settings" onPress={() => void onSave()} loading={saving} />
      </View>

      <View style={styles.group}>
        <Text style={[styles.groupTitle, { color: appTheme.colors.text }]}>Data & Integrations</Text>
        <AppInput
          label="Proxy Base URL (optional)"
          value={proxyBaseUrl}
          onChangeText={setProxyBaseUrlState}
          autoCapitalize="none"
        />
        <Text style={{ color: appTheme.colors.textMuted, fontSize: 12 }}>
          If empty, app uses EXPO_PUBLIC_PROXY_BASE_URL from environment.
        </Text>
        <PrimaryButton
          label="Export SQLite Database (.db)"
          variant="secondary"
          onPress={() => void onExportSqliteDatabase()}
        />
        <PrimaryButton label="Export Local Data (JSON)" variant="ghost" onPress={() => void onExportData()} />
        {__DEV__ ? (
          <>
            <PrimaryButton label="Seed Sample Data (Dev)" variant="ghost" onPress={() => void onSeedData()} />
            <PrimaryButton
              label="Seed Demo Users + Alerts (Dev)"
              variant="ghost"
              onPress={() => void onSeedDemoUsers()}
            />
          </>
        ) : null}
        <PrimaryButton label="Reset Onboarding" variant="ghost" onPress={onResetOnboarding} />
        <PrimaryButton label="Clear Local Finance Data" variant="danger" onPress={onClearData} />
      </View>

      {message ? (
        <Text style={{ color: appTheme.colors.textMuted, fontSize: 13 }}>{message}</Text>
      ) : null}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  group: {
    gap: 10,
  },
  groupTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  toggle: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
