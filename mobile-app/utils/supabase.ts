import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'http://127.0.0.1:54321';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

// Use localStorage on web, AsyncStorage on native (avoid SSR window reference)
const storage =
  Platform.OS === 'web'
    ? typeof window !== 'undefined'
      ? window.localStorage
      : undefined
    : AsyncStorage;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage,
    autoRefreshToken: true,
    persistSession: typeof window !== 'undefined',
    detectSessionInUrl: false,
  },
});

/**
 * The anonymous sign-in for entering a participant code. Repeated tries reuse
 * the same one, so the database's limit on wrong codes per caller applies
 * (a new sign-in for every try would start the count again). A sign-in that
 * already belongs to a participant is not reused.
 */
export async function anonymousUserForCodeEntry() {
  const { data: current } = await supabase.auth.getSession();
  const user = current.session?.user;
  if (user?.is_anonymous) {
    const { data: own, error } = await supabase.from('participants').select('id').limit(1);
    if (!error && own.length === 0) return { user, error: null };
  }
  const { data, error } = await supabase.auth.signInAnonymously();
  return { user: data?.user ?? null, error };
}
