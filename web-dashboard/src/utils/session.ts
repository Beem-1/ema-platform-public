// Signing out of the dashboard on this device, and what it leaves behind.

import { supabase } from '@/utils/supabase';

// Kept: display preferences of the device (theme, density).
// Cleared: anything that tells the next person at this computer what the
// previous researcher worked on.
const KEYS_TO_CLEAR = [
  'ema_active_study_id',
  'ema_custom_quick_actions_v1',
  'ema_last_activity',
];

export type SignOutReason = 'user' | 'idle';

export const SIGN_OUT_REASON_KEY = 'ema_sign_out_reason';

export async function signOutOnThisDevice(reason: SignOutReason = 'user'): Promise<void> {
  try {
    for (const key of KEYS_TO_CLEAR) localStorage.removeItem(key);
    sessionStorage.clear();
    if (reason !== 'user') sessionStorage.setItem(SIGN_OUT_REASON_KEY, reason);
  } catch {
    // Storage blocked: the sign-out below still ends the session.
  }
  await supabase.auth.signOut({ scope: 'local' });
}

// Inactivity limit for a signed-in researcher. Shared between tabs through
// localStorage, so activity in any tab keeps every tab signed in.
export const IDLE_LIMIT_MS = 30 * 60 * 1000;
export const LAST_ACTIVITY_KEY = 'ema_last_activity';

export function readLastActivity(): number | null {
  try {
    const value = Number(localStorage.getItem(LAST_ACTIVITY_KEY));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

export function writeLastActivity(at: number): void {
  try {
    localStorage.setItem(LAST_ACTIVITY_KEY, String(at));
  } catch {
    // Storage blocked: this tab still tracks its own activity.
  }
}
