import test from 'node:test';
import assert from 'node:assert/strict';
import { setDisplayPreferences, zonedParts, zonedToDate } from '../../web-dashboard/src/utils/format.ts';

test('date and time fields are read in the chosen zone', () => {
  setDisplayPreferences({ timeZone: 'Europe/Helsinki' });
  assert.deepEqual(zonedParts('2026-12-05T22:30:00Z'), { date: '2026-12-06', time: '00:30' });
  assert.equal(zonedToDate('2026-12-06', '00:30').toISOString(), '2026-12-05T22:30:00.000Z');
  setDisplayPreferences({ timeZone: 'America/New_York' });
  assert.equal(zonedToDate('2026-12-05', '17:30').toISOString(), '2026-12-05T22:30:00.000Z');
});

test('a time skipped by daylight saving moves forward', () => {
  setDisplayPreferences({ timeZone: 'Europe/Helsinki' });
  // 29 Mar 2026: 03:00 to 04:00 does not exist in Helsinki.
  assert.equal(zonedParts(zonedToDate('2026-03-29', '03:30')).time, '04:30');
});

test('a repeated time means the first of the two', () => {
  setDisplayPreferences({ timeZone: 'Europe/Helsinki' });
  // 25 Oct 2026: 03:00 to 04:00 happens twice.
  assert.equal(zonedToDate('2026-10-25', '03:30').toISOString(), '2026-10-25T00:30:00.000Z');
});

test('an unknown zone falls back to Helsinki and bad input gives an invalid date', () => {
  setDisplayPreferences({ timeZone: 'Not/AZone' });
  assert.equal(zonedParts('2026-12-05T22:30:00Z').time, '00:30');
  assert.ok(Number.isNaN(zonedToDate('nope', '00:00').getTime()));
});
