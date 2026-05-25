import { create } from 'zustand';
import { settingsRepository, userRepository } from '../repositories';
import { Settings, ThemeMode } from '../types/models';

interface SettingsState {
  settings: Settings | null;
  loading: boolean;
  load: (userId: string) => Promise<void>;
  update: (
    userId: string,
    payload: Partial<
      Pick<
        Settings,
        | 'softAlertThreshold'
        | 'hardAlertThreshold'
        | 'themeMode'
        | 'currency'
        | 'notificationsEnabled'
      >
    >
  ) => Promise<void>;
  setThemeMode: (mode: ThemeMode) => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: null,
  loading: false,

  load: async (userId: string) => {
    set({ loading: true });
    const settings = await settingsRepository.ensureForUser(userId);
    set({ settings: settings ?? null, loading: false });
  },

  update: async (userId, payload) => {
    set({ loading: true });
    const updated = await settingsRepository.update(userId, payload);
    if (updated) {
      if (payload.currency) {
        await userRepository.updateProfile(userId, {
          preferredCurrency: payload.currency,
        });
      }
      set({ settings: updated, loading: false });
      return;
    }
    set({ loading: false });
  },

  setThemeMode: (mode) => {
    const current = get().settings;
    if (!current) {
      return;
    }
    set({ settings: { ...current, themeMode: mode } });
  },
}));

