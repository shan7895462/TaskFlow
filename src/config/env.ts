import { Platform } from 'react-native';

export const env = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  demoModeFlag: process.env.EXPO_PUBLIC_DEMO_MODE ?? 'true',
  localDbUrl:
    process.env.EXPO_PUBLIC_LOCAL_DB_URL ??
    (Platform.OS === 'web' ? 'http://localhost:8083' : ''),
};

export const hasSupabaseConfig =
  Boolean(env.supabaseUrl) &&
  Boolean(env.supabaseAnonKey) &&
  !env.supabaseUrl.includes('your-project-ref') &&
  !env.supabaseAnonKey.includes('your-supabase-anon-key');

/**
 * Runs in Demo / Local SQLite DB Mode when EXPO_PUBLIC_DEMO_MODE is not explicitly "false"
 * OR when valid Supabase credentials are not configured yet.
 */
export const isDemoMode = env.demoModeFlag.toLowerCase() !== 'false' || !hasSupabaseConfig;
