import { create } from 'zustand';
import { authService, RegisterInput } from '../services/authService';
import { User } from '../types/models';

interface AuthState {
  user: User | null;
  isBootstrapping: boolean;
  isAuthenticating: boolean;
  error: string | null;
  bootstrap: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<void>;
  register: (payload: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isBootstrapping: true,
  isAuthenticating: false,
  error: null,

  bootstrap: async () => {
    set({ isBootstrapping: true, error: null });
    try {
      const user = await authService.getSessionUser();
      set({ user, isBootstrapping: false });
    } catch (error) {
      set({
        user: null,
        isBootstrapping: false,
        error: error instanceof Error ? error.message : 'Failed to restore session.',
      });
    }
  },

  login: async (identifier, password) => {
    set({ isAuthenticating: true, error: null });
    try {
      const user = await authService.login(identifier, password);
      set({ user, isAuthenticating: false });
    } catch (error) {
      set({
        isAuthenticating: false,
        error: error instanceof Error ? error.message : 'Login failed.',
      });
      throw error;
    }
  },

  register: async (payload) => {
    set({ isAuthenticating: true, error: null });
    try {
      const user = await authService.register(payload);
      set({ user, isAuthenticating: false });
    } catch (error) {
      set({
        isAuthenticating: false,
        error: error instanceof Error ? error.message : 'Registration failed.',
      });
      throw error;
    }
  },

  logout: async () => {
    const userId = get().user?.id;
    await authService.logout(userId);
    set({ user: null, error: null });
  },

  refreshUser: async () => {
    const currentUserId = get().user?.id;
    if (!currentUserId) {
      return;
    }

    const user = await authService.getSessionUser();
    set({ user });
  },
}));
