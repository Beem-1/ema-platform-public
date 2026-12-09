// One place for date/time display so the dashboard never mixes formats.
// The dashboard is in English, so dates are too: day first (24 Nov 2026, 17:02).
// Set NEXT_PUBLIC_DISPLAY_LOCALE (for example fi-FI) to change it for a
// deployment. Time zone and clock come from the researcher's settings.
// No imports, so scripts/tests can load it.

const LOCALE = process.env.NEXT_PUBLIC_DISPLAY_LOCALE || 'en-GB';
const FALLBACK_ZONE = 'Europe/Helsinki';

export interface DisplayPreferences {
  timeZone: string;
  hour12: boolean;
}

let preferences: DisplayPreferences = {
  timeZone: process.env.NEXT_PUBLIC_STUDY_TIMEZONE || FALLBACK_ZONE,
  hour12: false,
};
const listeners = new Set<() => void>();

function usableZone(timeZone: string): string {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return timeZone;
  } catch {
    return FALLBACK_ZONE;
  }
}

export function getDisplayPreferences(): DisplayPreferences {
  return preferences;
}

export function setDisplayPreferences(next: DisplayPreferences) {
  const timeZone = usableZone(next.timeZone);
  if (timeZone === preferences.timeZone && next.hour12 === preferences.hour12) return;
  preferences = { timeZone, hour12: next.hour12 };
  listeners.forEach((listener) => listener());
}

export function subscribeDisplayPreferences(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

type Value = string | number | Date;

function format(value: Value, options: Intl.DateTimeFormatOptions): string {
  // A plain calendar date ("2026-12-05") is not a moment: no zone may move it.
  const calendarDate = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  const clock: Intl.DateTimeFormatOptions = options.hour ? { hourCycle: preferences.hour12 ? 'h12' : 'h23' } : {};
  return new Intl.DateTimeFormat(LOCALE, {
    ...options,
    ...clock,
    timeZone: calendarDate ? 'UTC' : preferences.timeZone,
  }).format(d);
}

export function formatDate(value: Value): string {
  return format(value, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(value: Value): string {
  return format(value, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** Short form for recent activity: "2 Dec, 17:02". */
export function formatShortDateTime(value: Value): string {
  return format(value, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function formatWeekday(value: Value): string {
  return format(value, { weekday: 'short' });
}

/** The calendar date and clock time of a moment, as date and time fields expect them. */
export function zonedParts(value: Value): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: preferences.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(value instanceof Date ? value : new Date(value));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${get('hour')}:${get('minute')}` };
}

/**
 * The moment a date and time field refer to in the chosen zone. A time skipped
 * by daylight saving moves forward; a repeated one means the first of the two.
 */
export function zonedToDate(date: string, time: string): Date {
  const wallAsUtc = (ms: number) => {
    const p = zonedParts(ms);
    return Date.parse(`${p.date}T${p.time}:00Z`);
  };
  const target = Date.parse(`${date}T${time.slice(0, 5)}:00Z`);
  if (Number.isNaN(target)) return new Date(NaN);
  const dayMs = 86_400_000;
  // The offsets in force a day before and a day after cover any clock change.
  const candidates = [target - dayMs, target + dayMs].map((probe) => target - (wallAsUtc(probe) - probe));
  const exact = candidates.filter((ms) => wallAsUtc(ms) === target);
  return new Date(exact.length ? Math.min(...exact) : candidates[0]);
}
