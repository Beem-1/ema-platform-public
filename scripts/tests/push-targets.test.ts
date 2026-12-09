import test from 'node:test';
import assert from 'node:assert/strict';
import { isAllowedPushSubscription, isAllowedPushToken } from '../../supabase/functions/push-scheduler/pushTargets.ts';

test('web push goes to the browsers push services', () => {
  for (const endpoint of [
    'https://fcm.googleapis.com/fcm/send/abc:123',
    'https://updates.push.services.mozilla.com/wpush/v2/gAAAA',
    'https://web.push.apple.com/QGuQyavXutnMCh',
    'https://wns2-par02p.notify.windows.com/w/?token=BQYAAA',
  ]) {
    assert.equal(isAllowedPushSubscription({ endpoint }), true, endpoint);
  }
});

test('anything else is refused', () => {
  for (const endpoint of [
    'http://fcm.googleapis.com/fcm/send/abc',
    'https://fcm.googleapis.com.attacker.example/x',
    'https://fcm.googleapis.com@attacker.example/x',
    'https://user:pw@fcm.googleapis.com/x',
    'https://fcm.googleapis.com:8443/x',
    'https://169.254.169.254/latest/meta-data',
    'https://localhost/x',
    'not a url',
  ]) {
    assert.equal(isAllowedPushSubscription({ endpoint }), false, endpoint);
  }
  assert.equal(isAllowedPushSubscription(null), false);
  assert.equal(isAllowedPushSubscription('https://fcm.googleapis.com/x'), false);
  assert.equal(isAllowedPushSubscription({ endpoint: 42 }), false);
});

test('only Expo push tokens', () => {
  assert.equal(isAllowedPushToken('ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]'), true);
  assert.equal(isAllowedPushToken('ExpoPushToken[abcdefghij_-12]'), true);
  assert.equal(isAllowedPushToken('https://example.com/hook'), false);
  assert.equal(isAllowedPushToken('ExponentPushToken[]'), false);
  assert.equal(isAllowedPushToken(null), false);
});
