import test from 'node:test';
import assert from 'node:assert/strict';
import { presetOf, applyPreset } from '../../web-dashboard/src/utils/scheduling.ts';
import { groupSubmissions } from '../../web-dashboard/src/utils/participation.ts';

test('the three common schedules are recognised, others are custom', () => {
  assert.equal(presetOf('none', 1), 'once');
  assert.equal(presetOf('daily', 1), 'daily');
  assert.equal(presetOf('daily', 4), 'several');
  assert.equal(presetOf('weekly', 1), 'custom');
});

test('choosing a preset sets repeat and count, keeping a chosen count', () => {
  assert.deepEqual(applyPreset('once', 4), { recurrence: 'none', promptsPerDay: 1 });
  assert.deepEqual(applyPreset('daily', 4), { recurrence: 'daily', promptsPerDay: 1 });
  assert.deepEqual(applyPreset('several', 1), { recurrence: 'daily', promptsPerDay: 3 });
  assert.deepEqual(applyPreset('several', 5), { recurrence: 'daily', promptsPerDay: 5 });
});

test('answers sent together become one submission, newest order kept', () => {
  const rows = [
    { id: 'a', participant_id: 'p1', schedule_id: 's2', created_at: '2026-01-02T10:00:00Z' },
    { id: 'b', participant_id: 'p1', schedule_id: 's2', created_at: '2026-01-02T10:00:01Z' },
    { id: 'c', participant_id: 'p2', schedule_id: null, created_at: '2026-01-01T10:00:00Z' },
    { id: 'd', participant_id: 'p1', schedule_id: null, created_at: '2026-01-01T10:00:00Z' },
  ];
  const groups = groupSubmissions(rows);
  assert.deepEqual(groups.map((g) => g.items.map((i) => i.id)), [['a', 'b'], ['c'], ['d']]);
  assert.equal(groups[0].createdAt, '2026-01-02T10:00:00Z');
  assert.equal(groups[1].participantId, 'p2');
});
