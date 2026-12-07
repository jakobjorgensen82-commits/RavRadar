import assert from 'node:assert/strict';
import { createHash, createHmac } from 'node:crypto';
import test from 'node:test';
import { receiveInactivityNoticeDelivery } from '../supabase/functions/_shared/account-inactivity-notice.js';
import { inactivityNoticeBody, verifyResendInactivityDelivery } from '../supabase/functions/_shared/inactivity-notice-mail.mjs';

const now = Date.parse('2026-11-28T14:00:00Z');
const signingKey = Buffer.alloc(32, 7);
const signingSecret = 'whsec_' + signingKey.toString('base64');
const recipient = 'test@example.invalid';
const expectedBody = inactivityNoticeBody(recipient);
const providerId = '56761188-7520-42d8-8898-ff6fc54ce618';
const received = {
  type: 'email.delivered',
  data: { email_id: providerId, from: expectedBody.from, to: [recipient], subject: expectedBody.subject },
};

function signedRequest(body, { timestamp = String(now / 1_000), sentBody = body } = {}) {
  const id = 'msg_inactivity_fixture';
  const signature = createHmac('sha256', signingKey)
    .update(id + '.' + timestamp + '.').update(body).digest('base64');
  return new Request('https://ravradar.example.invalid/resend', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'svix-id': id,
      'svix-timestamp': timestamp, 'svix-signature': 'v1,' + signature },
    body: sentBody,
  });
}

test('signed delivered notice projects only the provider identity and existing complete notice digest', async () => {
  assert.deepEqual(await verifyResendInactivityDelivery(signedRequest(JSON.stringify(received)), signingSecret, now), {
    providerId,
    recipientDigest: createHash('sha256').update(JSON.stringify(expectedBody)).digest('hex'),
    recipientAddressSha256: createHash('sha256').update(recipient).digest('hex'),
  });
});

test('accepted but bounced, mismatched notice, tampered, stale and oversized payloads never issue a receipt', async () => {
  const body = JSON.stringify(received);
  const variants = [
    signedRequest(JSON.stringify({ ...received, type: 'email.bounced' })),
    signedRequest(JSON.stringify({ ...received, data: { ...received.data, to: [recipient, 'other@example.invalid'] } })),
    signedRequest(JSON.stringify({ ...received, data: { ...received.data, subject: 'Prøvemail fra RavRadar' } })),
    signedRequest(body, { sentBody: body + ' ' }),
    signedRequest(body, { timestamp: String(now / 1_000 - 301) }),
    signedRequest(body + ' '.repeat(9_000)),
  ];
  for (const request of variants) assert.equal((await verifyResendInactivityDelivery(request, signingSecret, now))?.providerId, undefined);
});

test('the callback logs a diagnostic only for the signed, fixed test notice and preserves its RPC outcome', async t => {
  const testMailbox = 'ravradar@outlook.dk';
  const testBody = inactivityNoticeBody(testMailbox);
  const signedNotice = JSON.stringify({ ...received, data: { ...received.data, to: [testMailbox], subject: testBody.subject } });
  const liveTimestamp = String(Math.floor(Date.now() / 1_000));
  const request = (body, options) => signedRequest(body, { timestamp: liveTimestamp, ...options });
  const sha256 = value => createHash('sha256').update(value).digest('hex');
  const env = {
    RAVRADAR_RESEND_NOTICE_WEBHOOK_SECRET: signingSecret,
    SUPABASE_URL: 'https://notice-fixture.supabase.co',
    SUPABASE_ANON_KEY: 'test-publishable',
    SUPABASE_SERVICE_ROLE_KEY: 'test-service-role',
  };
  const originalDeno = globalThis.Deno;
  globalThis.Deno = { env: { get: key => env[key] } };
  t.after(() => {
    if (originalDeno === undefined) delete globalThis.Deno;
    else globalThis.Deno = originalDeno;
  });

  const calls = [], messages = [];
  let outcome = 'RETRY';
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url, method: init.method, parameters: JSON.parse(init.body) });
    if (outcome === null) throw new Error('test transport unavailable');
    return Response.json(outcome);
  });
  t.mock.method(console, 'info', (...args) => messages.push(args));

  const retry = await receiveInactivityNoticeDelivery(request(signedNotice));
  assert.equal(retry.status, 503);
  assert.equal(retry.headers.get('Cache-Control'), 'private, no-store');
  assert.equal(await retry.text(), '');
  assert.deepEqual(calls, [{
    url: 'https://notice-fixture.supabase.co/rest/v1/rpc/confirm_account_notice_webhook_delivery',
    method: 'POST',
    parameters: {
      p_provider: providerId,
      p_recipient_digest: sha256(JSON.stringify(testBody)),
      p_recipient_address_sha256: sha256(testMailbox),
    },
  }]);
  const marker = `ACCOUNT_INACTIVITY_TEST_DELIVERY_SIGNATURE_VERIFIED ${sha256(providerId)}`;
  assert.deepEqual(messages, [[marker + ' RETRY']]);

  messages.length = 0;
  outcome = 'COMPLETE';
  assert.equal((await receiveInactivityNoticeDelivery(request(JSON.stringify(received)))).status, 200);
  assert.equal((await receiveInactivityNoticeDelivery(request(signedNotice.replace(testBody.subject, 'Prøvemail fra RavRadar')))).status, 200);
  assert.equal((await receiveInactivityNoticeDelivery(request(signedNotice, { sentBody: signedNotice + ' ' }))).status, 401);
  assert.equal(calls.length, 2);
  assert.deepEqual(messages, []);

  outcome = null;
  assert.equal((await receiveInactivityNoticeDelivery(request(signedNotice))).status, 503);
  assert.deepEqual(messages, [[marker + ' UNRESOLVED']]);
});
