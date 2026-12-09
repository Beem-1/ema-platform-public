import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { supabase } from './supabase';

/** Set by the consent screen, read and removed by the participant code screen. */
export const PENDING_CODE_KEY = 'ema_pending_participant_code';

// Everything this app keeps on the device about the participant and their
// answers. Theme and language are device settings and reset separately.
// Older versions also stored the study's theme and a crisis message cooldown
// per study: removed here too, so updated devices keep no trace of them.
const EXACT_KEYS = ['participant_code', 'participant_id', 'ema_last_synced_tz', PENDING_CODE_KEY, 'ema_dynamic_theme'];
const KEY_PREFIXES = ['ema_offline_queue', 'ema_survey_cache_', 'ema_crisis_cooldown_'];

/**
 * Leaves no trace of the participant on this device and stops notifications
 * to it: unsubscribes web push, removes the push addresses from the server,
 * deletes stored answers, cached surveys and codes, then ends the session.
 * Every step is best effort: leaving must always work, even offline.
 */
export async function clearParticipantDevice(participantId: string | null): Promise<void> {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = await registration?.pushManager?.getSubscription();
      await subscription?.unsubscribe();
    } catch {
      // No push on this browser.
    }
  }

  if (participantId) {
    try {
      await supabase
        .from('participants')
        .update({ web_push_subscription: null, push_token: null })
        .eq('id', participantId);
    } catch {
      // Offline: the scheduler also stops once the subscription expires.
    }
  }

  try {
    const keys = await AsyncStorage.getAllKeys();
    const toRemove = keys.filter((key) => EXACT_KEYS.includes(key) || KEY_PREFIXES.some((p) => key.startsWith(p)));
    if (toRemove.length > 0) await AsyncStorage.multiRemove(toRemove);
  } catch {
    // Storage unavailable.
  }

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem('participant_id');
      if ('caches' in window) await window.caches.delete('ema-nav');
    } catch {
      // Storage blocked.
    }
  }

  await supabase.auth.signOut().catch(() => {});
}
