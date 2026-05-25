import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AlertBanner } from '../../components/alerts/AlertBanner';
import { EmptyState } from '../../components/common/EmptyState';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { SectionHeader } from '../../components/common/SectionHeader';
import { AlertTriangle, ChevronLeft } from 'lucide-react-native';
import { alertsService } from '../../services/alertsService';
import { notificationService } from '../../services/notificationService';
import { useAuthStore } from '../../store/authStore';
import { useFinanceStore } from '../../store/financeStore';
import { useSettingsStore } from '../../store/settingsStore';
import { readableDate } from '../../utils/date';
import { useAppTheme } from '../../hooks/useAppTheme';
import { ProfileStackParamList } from '../../types/navigation';

type ProfileNavigation = NativeStackNavigationProp<ProfileStackParamList>;

export const AlertsScreen = () => {
  const { appTheme } = useAppTheme();
  const navigation = useNavigation<ProfileNavigation>();
  const user = useAuthStore((state) => state.user);
  const alerts = useFinanceStore((state) => state.alerts);
  const refreshAlerts = useFinanceStore((state) => state.refreshAlerts);
  const settings = useSettingsStore((state) => state.settings);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!user?.id) {
      return;
    }
    await refreshAlerts(user.id);
  }, [refreshAlerts, user?.id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const evaluateNow = async () => {
    if (!user?.id) {
      return;
    }
    setLoading(true);
    try {
      await alertsService.evaluate(user.id);
      await refreshAlerts(user.id);
    } finally {
      setLoading(false);
    }
  };

  const sendTestAlert = async () => {
    await notificationService.sendLocalNotification(
      'SaveMoney Test Alert',
      'This is a development test notification.'
    );
  };

  return (
    <ScreenContainer scroll>
      <Pressable onPress={() => navigation.goBack()} style={styles.backRow}>
        <ChevronLeft size={18} color={appTheme.colors.textMuted} />
        <Text style={{ color: appTheme.colors.textMuted }}>Back to Profile</Text>
      </Pressable>
      <SectionHeader
        title="Alerts"
        subtitle="Track budget triggers and notification history."
      />
      <View style={styles.config}>
        <Text style={{ color: appTheme.colors.textMuted }}>
          Soft threshold: {settings?.softAlertThreshold ?? 80}%
        </Text>
        <Text style={{ color: appTheme.colors.textMuted }}>
          Hard threshold: {settings?.hardAlertThreshold ?? 100}%
        </Text>
        <View style={styles.actions}>
          <PrimaryButton
            label="Run Alert Check"
            onPress={() => void evaluateNow()}
            loading={loading}
          />
          {__DEV__ ? (
            <PrimaryButton
              label="Send Test Alert"
              variant="ghost"
              onPress={() => void sendTestAlert()}
            />
          ) : null}
        </View>
      </View>

      {alerts.length === 0 ? (
        <EmptyState
          title="No alerts yet"
          description="Budget notifications will appear here when thresholds are reached."
          icon={AlertTriangle}
        />
      ) : (
        alerts.map((alert) => (
          <View key={alert.id} style={styles.alertWrap}>
            <AlertBanner alertType={alert.alertType} message={alert.message} />
            <Text style={{ color: appTheme.colors.textMuted, fontSize: 12 }}>
              {readableDate(alert.createdAt)} • Month {alert.relatedMonth} • Notification{' '}
              {alert.sentNotification ? 'sent' : 'not sent'} • SOS{' '}
              {alert.sentSos ? 'sent' : 'not sent'}
            </Text>
          </View>
        ))
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  config: {
    gap: 10,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  alertWrap: {
    gap: 8,
  },
});
