import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

let permissionRequested = false;

export const notificationService = {
  async ensurePermissions() {
    if (Platform.OS === 'web') {
      return;
    }

    if (permissionRequested) {
      return;
    }

    try {
      const existing = await Notifications.getPermissionsAsync();
      if (!existing.granted) {
        await Notifications.requestPermissionsAsync();
      }
      permissionRequested = true;
    } catch {
      // Notifications should never block app bootstrap.
    }
  },

  async sendLocalNotification(title: string, body: string) {
    if (Platform.OS === 'web') {
      return;
    }

    await this.ensurePermissions();
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
      },
      trigger: null,
    });
  },
};
