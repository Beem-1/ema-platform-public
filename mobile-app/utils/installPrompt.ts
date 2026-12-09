import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/**
 * One-tap PWA install. Chromium browsers hand the page an install prompt that a
 * link can open; Safari (iOS) and Firefox offer no such event, so callers fall
 * back to written instructions there.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function setDeferred(next: BeforeInstallPromptEvent | null) {
  deferred = next;
  listeners.forEach((notify) => notify());
}

// Registered at import time: the browser may fire the event before any screen mounts.
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    setDeferred(event as BeforeInstallPromptEvent);
  });
  window.addEventListener('appinstalled', () => setDeferred(null));
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

/**
 * Opens the browser's own install dialog. Resolves true if the user accepted.
 * Kept outside the hook on purpose: React Compiler re-reads module variables
 * inside hooks, which would turn the captured event into null once cleared.
 */
async function install() {
  const event = deferred;
  if (!event) return false;
  // A prompt event can only be used once
  setDeferred(null);
  try {
    await event.prompt();
    return (await event.userChoice).outcome === 'accepted';
  } catch {
    return false;
  }
}

export function useInstallPrompt() {
  const canInstall = useSyncExternalStore(
    subscribe,
    () => deferred !== null,
    () => false
  );

  return { canInstall, install };
}
