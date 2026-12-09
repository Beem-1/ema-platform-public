import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeConversations } from '../../web-dashboard/src/utils/conversations.ts';

const people = [{ id: 'quiet' }, { id: 'old' }, { id: 'new' }, { id: 'waiting' }];
const msg = (participant_id: string, minute: number, extra: object = {}) => ({
  participant_id,
  sender_type: 'participant',
  text: `m${minute}`,
  is_read: true,
  created_at: new Date(Date.UTC(2026, 11, 5, 9, minute)).toISOString(),
  ...extra,
});

const messages = [msg('old', 1), msg('new', 30), msg('waiting', 5, { is_read: false }), msg('waiting', 10, { is_read: false })];

test('waiting participants come first, then the most recent conversations, then silent ones', () => {
  assert.deepEqual(summarizeConversations(people, messages).map((c) => c.participant.id), ['waiting', 'new', 'old', 'quiet']);
});

test('each conversation shows its latest message and unread count', () => {
  const [first] = summarizeConversations(people, messages);
  assert.equal(first.preview, 'm10');
  assert.equal(first.unread, 2);
});

test('unread researcher messages do not count as waiting, and own replies are marked', () => {
  const [only] = summarizeConversations([{ id: 'a' }], [msg('a', 2, { sender_type: 'researcher', is_read: false })]);
  assert.equal(only.unread, 0);
  assert.equal(only.preview, 'You: m2');
});
