import test from 'node:test';
import assert from 'node:assert/strict';
import { nextStep } from '../../web-dashboard/src/utils/nextStep.ts';

const state = {
  studyId: 'st',
  scheduleMode: 'enrollment' as const,
  surveyIds: ['s1', 's2'],
  scheduledSurveyIds: [] as string[],
  participantCount: 0,
};

test('without surveys the first step is to create one', () => {
  const step = nextStep({ ...state, surveyIds: [] });
  assert.equal(step.key, 'survey');
  assert.equal(step.href, '/surveys/create');
});

test('a survey without any schedule leads to its schedule tab, even with participants', () => {
  const step = nextStep({ ...state, participantCount: 3 });
  assert.equal(step.key, 'schedule');
  assert.equal(step.href, '/surveys/s1?tab=schedule');
});

test('with a schedule the next step is inviting', () => {
  const step = nextStep({ ...state, scheduledSurveyIds: ['s2'] });
  assert.equal(step.key, 'invite');
  assert.equal(step.href, '/participants');
});

test('with participants the researcher follows the scheduled survey', () => {
  const step = nextStep({ ...state, scheduledSurveyIds: ['s2'], participantCount: 1 });
  assert.equal(step.key, 'follow');
  assert.equal(step.href, '/surveys/s2?tab=responses');
});

test('a manual study has no scheduling step and promises no schedule', () => {
  const step = nextStep({ ...state, scheduleMode: 'manual' });
  assert.equal(step.key, 'invite');
  assert.doesNotMatch(step.detail, /schedule/i);
});
