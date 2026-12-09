import test from 'node:test';
import assert from 'node:assert/strict';
import { axisTicks, buildWeek, scaleOf, toPercent } from '../../mobile-app/utils/trajectory.ts';

const at = (day: number, hour: number) => new Date(2026, 11, day, hour).getTime();

test('the week runs Monday to Sunday around the latest answer', () => {
  // 3 December 2026 is a Thursday
  const week = buildWeek([{ time: at(3, 22), value: 40 }]);
  assert.deepEqual(
    week.map((d) => new Date(d.time).getDate()),
    [30, 1, 2, 3, 4, 5, 6]
  );
  assert.equal(new Date(week[0].time).getDay(), 1);
  assert.deepEqual(
    week.map((d) => d.value),
    [null, null, null, 40, null, null, null]
  );
});

test('a Sunday answer closes its week instead of opening the next', () => {
  const week = buildWeek([{ time: at(6, 23), value: 70 }]);
  assert.equal(new Date(week[0].time).getDate(), 30);
  assert.equal(week[6].value, 70);
});

test('several answers on one day are averaged', () => {
  const week = buildWeek([
    { time: at(3, 8), value: 40 },
    { time: at(3, 20), value: 61 },
  ]);
  assert.equal(week[3].value, 51);
});

test('the window follows the given end time, and older answers drop out', () => {
  const week = buildWeek(
    [
      { time: at(1, 12), value: 10 },
      { time: at(9, 12), value: 90 },
    ],
    at(9, 12)
  );
  assert.deepEqual(
    week.map((d) => d.value),
    [null, null, 90, null, null, null, null]
  );
});

test('no answers means no week', () => {
  assert.deepEqual(buildWeek([]), []);
});

test('a rating without a stated minimum starts at one', () => {
  const scale = scaleOf({ scale: 5 });
  assert.deepEqual([scale.min, scale.max], [1, 5]);
  assert.equal(toPercent(1, scale), 0);
  assert.equal(toPercent(3, scale), 50);
});

test('a slider with a non-zero minimum is still placed by its own range', () => {
  assert.equal(toPercent(75, scaleOf({ min: 50, max: 100 })), 50);
});

test('a question without options is read as 0-100', () => {
  const scale = scaleOf(null);
  assert.deepEqual([scale.min, scale.max], [0, 100]);
});

test('the axis shows the ends and middle of the question scale, with its unit', () => {
  assert.deepEqual(axisTicks(scaleOf({ min: 0, max: 16, unit: 'h' })), ['0 h', '8 h', '16 h']);
  assert.deepEqual(axisTicks(scaleOf({ scale: 5 })), ['1', '3', '5']);
  assert.deepEqual(axisTicks(scaleOf({ scale: 4 })), ['1', '2.5', '4']);
});

test('end labels come from the question options', () => {
  const scale = scaleOf({ scale: 5, minLabel: 'Poor', maxLabel: 'Restorative' });
  assert.deepEqual([scale.minLabel, scale.maxLabel], ['Poor', 'Restorative']);
});
