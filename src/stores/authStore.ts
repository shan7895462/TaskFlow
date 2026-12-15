import { create } from 'zustand';

import { isDemoMode } from '@/config/env';
import {
  Profile,
  SendOtpResult,
  SignUpWithOtpInput,
  taskflowApi,
  UserRole,
} from '@/services/api';

interface AuthState {
  user: Profile | null;
  initialized: boolean;
  loading: boolean;
  error: string | null;
  isDemo: boolean;
  bootstrap: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signInDemo: (role: UserRole) => Promise<void>;
  sendRegistrationOtp: (input: SignUpWithOtpInput) => Promise<SendOtpResult>;
  verifyRegistrationOtp: (input: SignUpWithOtpInput & { otp: string }) => Promise<Profile>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  initialized: false,
  loading: false,
  error: null,
  isDemo: isDemoMode,

  bootstrap: async () => {
    set({ loading: true, error: null });
    try {
      const profile = await taskflowApi.getSessionProfile();
      set({ user: profile, initialized: true, loading: false });
    } catch (err) {
      set({
        user: null,
        initialized: true,
        loading: false,
        error: err instanceof Error ? err.message : 'Failed to initialize session',
      });
    }
  },

  signIn: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const profile = await taskflowApi.signInWithEmail(email, password);
      set({ user: profile, loading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign in failed';
      set({ loading: false, error: message });
      throw err;
    }
  },

  signInDemo: async (role) => {
    if (!taskflowApi.signInDemoRole) {
      throw new Error('Demo login is only available in Demo Mode.');
    }
    set({ loading: true, error: null });
    try {
      const profile = await taskflowApi.signInDemoRole(role);
      set({ user: profile, loading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Demo login failed';
      set({ loading: false, error: message });
      throw err;
    }
  },

  sendRegistrationOtp: async (input) => {
    set({ loading: true, error: null });
    try {
      const res = await taskflowApi.sendRegistrationOtp(input);
      set({ loading: false });
      return res;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to send verification OTP';
      set({ loading: false, error: message });
      throw err;
    }
  },

  verifyRegistrationOtp: async (input) => {
    set({ loading: true, error: null });
    try {
      const profile = await taskflowApi.verifyRegistrationOtp(input);
      set({ user: profile, loading: false });
      return profile;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'OTP verification failed';
      set({ loading: false, error: message });
      throw err;
    }
  },

  signOut: async () => {
    set({ loading: true, error: null });
    try {
      await taskflowApi.signOut();
      set({ user: null, loading: false });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : 'Sign out failed',
      });
    }
  },

  refreshProfile: async () => {
    const profile = await taskflowApi.getSessionProfile();
    set({ user: profile });
  },

  clearError: () => set({ error: null }),
}));
