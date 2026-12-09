// Where a tapped notification wants to go. public/sw.js stores it in Cache
// Storage because a phone can open or resume the installed app without
// delivering the target URL or the postMessage. Keep both names in sync there.
export const PENDING_CACHE = 'ema-nav';
export const PENDING_KEY = '/__pending-nav';
const MAX_AGE_MS = 10 * 60_000;

export function isSurveyPath(url: unknown): url is string {
  return typeof url === 'string' && url.startsWith('/survey/');
}

export function parsePendingTarget(raw: string, now: number): string | null {
  try {
    const value = JSON.parse(raw);
    if (!isSurveyPath(value?.url) || !(now - value.at <= MAX_AGE_MS)) return null;
    return value.url;
  } catch {
    return null;
  }
}

/** Reads the stored target once and removes it. Web only. */
export async function takePendingTarget(): Promise<string | null> {
  if (typeof caches === 'undefined') return null;
  try {
    const cache = await caches.open(PENDING_CACHE);
    const hit = await cache.match(PENDING_KEY);
    if (!hit) return null;
    await cache.delete(PENDING_KEY);
    return parsePendingTarget(await hit.text(), Date.now());
  } catch {
    return null;
  }
}
