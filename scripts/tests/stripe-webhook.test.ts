import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import {
  accountIdFromCheckout,
  subscriptionFields,
  verifyStripeSignature,
} from '../../supabase/functions/stripe-webhook/stripe.ts';

const secret = 'whsec_test_secret';
const payload = '{"id":"evt_1","type":"customer.subscription.updated"}';
const now = 1_800_000_000;
const sign = (t: number, body: string, key = secret) =>
  createHmac('sha256', key).update(`${t}.${body}`).digest('hex');

test('a correctly signed event is accepted', async () => {
  assert.equal(await verifyStripeSignature(payload, `t=${now},v1=${sign(now, payload)}`, secret, now), true);
});

test('any of several signatures may match (secret being rolled)', async () => {
  const header = `t=${now},v1=${sign(now, payload, 'whsec_old')},v1=${sign(now, payload)}`;
  assert.equal(await verifyStripeSignature(payload, header, secret, now), true);
});

test('a wrong secret, a changed body or a missing header is refused', async () => {
  assert.equal(await verifyStripeSignature(payload, `t=${now},v1=${sign(now, payload, 'whsec_other')}`, secret, now), false);
  assert.equal(await verifyStripeSignature(payload + ' ', `t=${now},v1=${sign(now, payload)}`, secret, now), false);
  assert.equal(await verifyStripeSignature(payload, null, secret, now), false);
  assert.equal(await verifyStripeSignature(payload, `t=${now}`, secret, now), false);
});

test('an old event cannot be replayed', async () => {
  const old = now - 301;
  assert.equal(await verifyStripeSignature(payload, `t=${old},v1=${sign(old, payload)}`, secret, now), false);
});

test('subscription fields are read from either API version', () => {
  const newer = subscriptionFields({
    status: 'active',
    customer: 'cus_1',
    items: { data: [{ price: { id: 'price_1' }, current_period_end: 1_800_000_000 }] },
  });
  assert.deepEqual(newer, {
    status: 'active',
    priceId: 'price_1',
    customerId: 'cus_1',
    currentPeriodEnd: new Date(1_800_000_000 * 1000).toISOString(),
  });
  const older = subscriptionFields({
    status: 'canceled',
    customer: { id: 'cus_2' },
    current_period_end: 1_700_000_000,
    items: { data: [{ price: { id: 'price_2' } }] },
  });
  assert.equal(older.customerId, 'cus_2');
  assert.equal(older.currentPeriodEnd, new Date(1_700_000_000 * 1000).toISOString());
});

test('the account id must be a uuid', () => {
  assert.equal(accountIdFromCheckout({ client_reference_id: '99000000-0000-0000-0000-000000000001' }), '99000000-0000-0000-0000-000000000001');
  assert.equal(accountIdFromCheckout({ client_reference_id: 'someone-else' }), null);
  assert.equal(accountIdFromCheckout({}), null);
});
