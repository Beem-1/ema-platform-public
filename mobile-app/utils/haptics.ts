import { Platform } from 'react-native';
import * as ExpoHaptics from 'expo-haptics';

/**
 * Drop-in replacement for `expo-haptics`. Native delegates to expo-haptics;
 * the PWA uses `navigator.vibrate` (Android Chrome — iOS Safari has no API, so it no-ops).
 * Keep call sites to meaningful moments only (commit, error, slider steps).
 */
export const ImpactFeedbackStyle = ExpoHaptics.ImpactFeedbackStyle;
export const NotificationFeedbackType = ExpoHaptics.NotificationFeedbackType;

function vibrate(pattern: number | number[]) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    /* vibration is best-effort */
  }
}

export async function selectionAsync() {
  if (Platform.OS === 'web') return vibrate(8);
  return ExpoHaptics.selectionAsync();
}

export async function impactAsync(style: ExpoHaptics.ImpactFeedbackStyle = ImpactFeedbackStyle.Medium) {
  if (Platform.OS === 'web') {
    return vibrate(style === ImpactFeedbackStyle.Light ? 10 : style === ImpactFeedbackStyle.Heavy ? 30 : 18);
  }
  return ExpoHaptics.impactAsync(style);
}

export async function notificationAsync(
  type: ExpoHaptics.NotificationFeedbackType = NotificationFeedbackType.Success
) {
  if (Platform.OS === 'web') {
    return vibrate(type === NotificationFeedbackType.Error ? [30, 40, 30] : type === NotificationFeedbackType.Warning ? [20, 30] : 20);
  }
  return ExpoHaptics.notificationAsync(type);
}
