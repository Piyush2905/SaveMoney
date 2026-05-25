import { Theme } from '@react-navigation/native';
import { useColorScheme } from 'react-native';
import { useSettingsStore } from '../store/settingsStore';
import { darkTheme, lightTheme } from '../theme/tokens';

export const useAppTheme = () => {
  const colorScheme = useColorScheme();
  const settings = useSettingsStore((state) => state.settings);

  const modePreference = settings?.themeMode ?? 'system';
  const resolvedMode =
    modePreference === 'system'
      ? colorScheme === 'dark'
        ? 'dark'
        : 'light'
      : modePreference;
  const appTheme = resolvedMode === 'dark' ? darkTheme : lightTheme;

  const navigationTheme: Theme = {
    dark: resolvedMode === 'dark',
    colors: {
      primary: appTheme.colors.primary,
      background: appTheme.colors.background,
      card: appTheme.colors.surface,
      text: appTheme.colors.text,
      border: appTheme.colors.border,
      notification: appTheme.colors.secondary,
    },
    fonts: {
      regular: { fontFamily: appTheme.typography.body, fontWeight: '400' },
      medium: { fontFamily: appTheme.typography.body, fontWeight: '500' },
      bold: { fontFamily: appTheme.typography.body, fontWeight: '700' },
      heavy: { fontFamily: appTheme.typography.heading, fontWeight: '700' },
    },
  };

  return {
    appTheme,
    navigationTheme,
    resolvedMode,
  };
};

