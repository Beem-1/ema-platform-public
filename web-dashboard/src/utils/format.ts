// One place for date/time display so the dashboard never mixes en-US and local formats.
// Default is fi-FI (24.11.2026, 17.02) because studies run in Europe/Helsinki. Set
// NEXT_PUBLIC_DISPLAY_LOCALE (for example en-GB) to change it for a deployment.
const LOCALE = process.env.NEXT_PUBLIC_DISPLAY_LOCALE || 'fi-FI';

function toDate(value: string | number | Date): Date {
  return value instanceof Date ? value : new Date(value);
}

export function formatDate(value: string | number | Date): string {
  const d = toDate(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'numeric', year: 'numeric' });
}

export function formatDateTime(value: string | number | Date): string {
  const d = toDate(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(LOCALE, {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Short form for recent activity: "2.12. 17.02". */
export function formatShortDateTime(value: string | number | Date): string {
  const d = toDate(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(LOCALE, {
    day: 'numeric',
    month: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatWeekday(value: string | number | Date): string {
  return toDate(value).toLocaleDateString(LOCALE, { weekday: 'short' });
}

// --- Time zone for date and time fields -------------------------------------
// The existing formatters above are unchanged. These helpers let a form turn the
// date and time a researcher typed into one exact moment, in a chosen zone.

const FALLBACK_ZONE = 'Europe/Helsinki';

export interface DisplayPreferences {
  timeZone: string;
}

let preferences: DisplayPreferences = {
  timeZone: process.env.NEXT_PUBLIC_STUDY_TIMEZONE || FALLBACK_ZONE,
};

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
  preferences = { timeZone: usableZone(next.timeZone) };
}

/** The calendar date and clock time of a moment, as date and time fields expect them. */
export function zonedParts(value: string | number | Date): { date: string; time: string } {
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
