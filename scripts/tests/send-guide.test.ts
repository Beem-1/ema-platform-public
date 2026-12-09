import test from 'node:test';
import assert from 'node:assert/strict';
import { sendGuide } from '../../web-dashboard/src/utils/nextStep.ts';

test('a manual study with nothing sent asks to pick people first', () => {
  const g = sendGuide('send', 0);
  assert.equal(g.title, 'Next: Select participants');
  assert.equal(g.primary, 'select');
});

test('with an automatic schedule the list does not push a manual send', () => {
  const g = sendGuide('auto', 0);
  assert.equal(g.title, 'Next: Follow the answers');
  assert.match(g.detail, /schedule sends by itself/);
  assert.equal(g.primary, 'responses');
});

test('a manual study that has sent follows the answers and can send again', () => {
  const g = sendGuide('manual', 0);
  assert.equal(g.primary, 'responses');
  assert.match(g.detail, /send another/i);
});

test('a selection always leads to sending, and says when it is extra', () => {
  assert.equal(sendGuide('manual', 2).title, 'Next: Send a survey to 2 selected');
  assert.equal(sendGuide('manual', 2).primary, 'send');
  assert.match(sendGuide('auto', 1).detail, /on top of the schedule/);
  assert.doesNotMatch(sendGuide('send', 1).detail, /schedule/);
});
