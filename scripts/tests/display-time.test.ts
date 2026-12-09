import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDate,
  formatDateTime,
  formatWeekday,
  setDisplayPreferences,
  subscribeDisplayPreferences,
  zonedParts,
  zonedToDate,
} from '../../web-dashboard/src/utils/format.ts';
import { buildWeek } from '../../web-dashboard/src/utils/weekTrajectory.ts';

const INSTANT = '2026-12-05T22:30:00Z';
const prefs = (timeZone: string, hour12 = false) => setDisplayPreferences({ timeZone, hour12 });

test('dates follow the chosen time zone', () => {
  prefs('Europe/Helsinki');
  assert.match(formatDateTime(INSTANT), /^6 Dec 2026,? (at )?00:30$/);
  prefs('America/New_York');
  assert.match(formatDateTime(INSTANT), /^5 Dec 2026,? (at )?17:30$/);
});

test('the clock can be 12-hour', () => {
  prefs('UTC', true);
  assert.match(formatDateTime(INSTANT), /10:30\s?pm$/i);
});

test('a plain calendar date never moves with the zone', () => {
  prefs('America/Los_Angeles');
  assert.equal(formatDate('2026-12-05'), '5 Dec 2026');
  assert.equal(formatWeekday('2026-12-05'), 'Sat');
});

test('an unknown zone falls back to Helsinki', () => {
  prefs('Not/AZone');
  assert.match(formatDateTime(INSTANT), /00:30$/);
});

test('date and time fields are read in the chosen zone', () => {
  prefs('Europe/Helsinki');
  assert.equal(zonedToDate('2026-12-06', '00:30').toISOString(), INSTANT.replace('Z', '.000Z'));
  assert.deepEqual(zonedParts(INSTANT), { date: '2026-12-06', time: '00:30' });
  assert.equal(zonedToDate('2026-07-01', '12:00').toISOString(), '2026-07-01T09:00:00.000Z');
});

test('daylight saving changes: a skipped time moves forward, a repeated one takes the first', () => {
  prefs('Europe/Helsinki');
  // 29 Mar 2026: 03:00 jumps to 04:00. 25 Oct 2026: 03:00–04:00 happens twice.
  assert.equal(zonedToDate('2026-03-29', '03:30').toISOString(), '2026-03-29T01:30:00.000Z');
  assert.equal(zonedToDate('2026-10-25', '03:30').toISOString(), '2026-10-25T00:30:00.000Z');
});

test('listeners hear about changes only', () => {
  prefs('UTC');
  let calls = 0;
  const stop = subscribeDisplayPreferences(() => calls++);
  prefs('UTC');
  prefs('UTC', true);
  stop();
  prefs('Europe/London');
  assert.equal(calls, 1);
});

test('the week chart counts responses on days of the chosen zone', () => {
  prefs('Europe/Helsinki');
  const week = buildWeek([{ created_at: INSTANT }], new Date('2026-12-06T10:00:00Z'), (d) => zonedParts(d).date);
  assert.deepEqual(week.map((d) => d.count), [0, 0, 0, 0, 0, 0, 1]);
  assert.equal(week[6].day, '2026-12-06');
});
