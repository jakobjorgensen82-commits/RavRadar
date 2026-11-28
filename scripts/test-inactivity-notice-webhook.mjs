import assert from 'node:assert/strict';
import { createHash, createHmac } from 'node:crypto';
import test from 'node:test';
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
