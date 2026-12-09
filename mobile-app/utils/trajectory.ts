export interface Answer {
  /** Epoch milliseconds */
  time: number;
  /** Already normalised to 0–100 */
  value: number;
}

export interface DayPoint {
  /** Local midnight of the day */
  time: number;
  /** Mean of the day's answers, or null when there are none */
  value: number | null;
}

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/**
 * Daily means for the local Monday–Sunday week that contains `end` (by default
 * the latest answer, so the chart is never empty just because a study has ended).
 */
export function buildWeek(answers: Answer[], end?: number): DayPoint[] {
  if (answers.length === 0) return [];
  const last = new Date(end ?? Math.max(...answers.map((a) => a.time)));

  const byDay = new Map<string, number[]>();
  for (const a of answers) {
    const key = dayKey(new Date(a.time));
    const values = byDay.get(key);
    if (values) values.push(a.value);
    else byDay.set(key, [a.value]);
  }

  // getDay() counts from Sunday; shift so that Monday is 0
  const monday = last.getDate() - ((last.getDay() + 6) % 7);

  return Array.from({ length: 7 }, (_, i) => {
    // Date arithmetic on the day-of-month stays correct across DST and month ends
    const day = new Date(last.getFullYear(), last.getMonth(), monday + i);
    const values = byDay.get(dayKey(day));
    return {
      time: day.getTime(),
      value: values ? Math.round(values.reduce((sum, v) => sum + v, 0) / values.length) : null,
    };
  });
}

export interface Scale {
  min: number;
  max: number;
  unit?: string;
  minLabel?: string;
  maxLabel?: string;
}

/** The answer range a question was asked on, read from its (localised) options. */
export function scaleOf(options: any): Scale {
  const max = Number(options?.scale || options?.max || 100);
  // Ratings and Likert items (`scale`) start at one, sliders and numbers at zero
  const min = Number(options?.min ?? (options?.scale ? 1 : 0));
  return {
    ...(max > min ? { min, max } : { min: 0, max: 100 }),
    unit: options?.unit || undefined,
    minLabel: options?.minLabel || undefined,
    maxLabel: options?.maxLabel || undefined,
  };
}

/** Places an answer on the 0–100 height that all metrics share. */
export const toPercent = (value: number, { min, max }: Scale) =>
  Math.round(((value - min) / (max - min)) * 100);

export const fromPercent = (percent: number, { min, max }: Scale) =>
  Math.round((min + (percent / 100) * (max - min)) * 10) / 10;

/** Bottom, middle and top of the question's own scale. */
export const axisTicks = (scale: Scale) =>
  [0, 50, 100].map((p) => {
    const value = String(fromPercent(p, scale));
    return scale.unit ? `${value} ${scale.unit}` : value;
  });
