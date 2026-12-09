import test from 'node:test';
import assert from 'node:assert/strict';
import { studyPath } from '../../web-dashboard/src/utils/nextStep.ts';

const state = {
  studyId: 'st',
  scheduleMode: 'enrollment' as const,
  surveyIds: ['s1'],
  scheduledSurveyIds: [] as string[],
  participantCount: 0,
  sendCount: 0,
  answerCount: 0,
};
const labels = (p: ReturnType<typeof studyPath>) => p.steps.map((s) => s.label);
const done = (p: ReturnType<typeof studyPath>) => p.steps.map((s) => s.done);

test('a new study has four open steps and starts with the survey', () => {
  const path = studyPath({ ...state, surveyIds: [] });
  assert.deepEqual(labels(path), ['Survey', 'Schedule', 'Participants', 'Answers']);
  assert.deepEqual(done(path), [false, false, false, false]);
  assert.equal(path.next.key, 'survey');
  assert.equal(path.steps[1].href, '/surveys');
});

test('finished steps are ticked and every step links to its page', () => {
  const path = studyPath({ ...state, scheduledSurveyIds: ['s1'], participantCount: 2, answerCount: 5 });
  assert.deepEqual(done(path), [true, true, true, true]);
  assert.deepEqual(
    path.steps.map((s) => s.href),
    ['/surveys/s1', '/surveys/s1?tab=schedule', '/participants', '/surveys/s1?tab=responses']
  );
});

test('a manual study invites before it sends', () => {
  const path = studyPath({ ...state, scheduleMode: 'manual' });
  assert.deepEqual(labels(path), ['Survey', 'Participants', 'Send', 'Answers']);
  assert.equal(path.next.key, 'invite');
});

test('a manual study with people but nothing sent asks to send', () => {
  const path = studyPath({ ...state, scheduleMode: 'manual', participantCount: 1 });
  assert.equal(path.next.key, 'send');
  assert.equal(path.next.href, '/participants');
  assert.equal(path.steps[2].done, false);
});

test('after a manual send the researcher follows the answers', () => {
  const path = studyPath({ ...state, scheduleMode: 'manual', participantCount: 1, sendCount: 1 });
  assert.equal(path.next.key, 'follow');
  assert.equal(path.steps[2].done, true);
});
