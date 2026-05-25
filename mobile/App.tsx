import { useFonts as useInterFonts, Inter_400Regular } from '@expo-google-fonts/inter';
import {
  useFonts as usePlayfairFonts,
  PlayfairDisplay_600SemiBold,
} from '@expo-google-fonts/playfair-display';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { initializeDatabase } from './src/db';
import { useAppTheme } from './src/hooks/useAppTheme';
import { RootNavigator } from './src/navigation/RootNavigator';
import { notificationService } from './src/services/notificationService';
import { useAuthStore } from './src/store/authStore';

export default function App() {
  const { appTheme, navigationTheme, resolvedMode } = useAppTheme();
  const bootstrap = useAuthStore((state) => state.bootstrap);
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [interFontsLoaded] = useInterFonts({ Inter_400Regular });
  const [playfairFontsLoaded] = usePlayfairFonts({ PlayfairDisplay_600SemiBold });

  useEffect(() => {
    const setup = async () => {
      try {
        await initializeDatabase();
        await notificationService.ensurePermissions();
        await bootstrap();
      } catch (error) {
        setInitError(
          error instanceof Error
            ? error.message
            : 'Failed to initialize SaveMoney.'
        );
      } finally {
        setReady(true);
      }
    };

    void setup();
  }, [bootstrap]);

  if (!ready || !interFontsLoaded || !playfairFontsLoaded) {
    return (
      <View style={[styles.loader, { backgroundColor: appTheme.colors.background }]}>
        <ActivityIndicator size="large" color={appTheme.colors.primary} />
      </View>
    );
  }

  if (initError) {
    return (
      <View style={[styles.loader, { backgroundColor: appTheme.colors.background }]}>
        <Text style={[styles.errorTitle, { color: appTheme.colors.text, fontFamily: appTheme.typography.heading }]}>
          App Init Error
        </Text>
        <Text style={[styles.errorBody, { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body }]}>
          {initError}
        </Text>
        <Pressable
          onPress={() => {
            setReady(false);
            setInitError(null);
            void bootstrap().finally(() => setReady(true));
          }}
          style={[styles.retry, { borderColor: appTheme.colors.border, backgroundColor: appTheme.colors.surface }]}
        >
          <Text style={{ color: appTheme.colors.text, fontFamily: appTheme.typography.body }}>
            Retry
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <StatusBar style={resolvedMode === 'dark' ? 'light' : 'dark'} />
      <RootNavigator />
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 12,
  },
  errorTitle: {
    fontSize: 24,
    textAlign: 'center',
  },
  errorBody: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  retry: {
    marginTop: 6,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
});
