import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import {
  PORTABLE_TRIP_R2_PROBE_BUCKET, portableTripR2ProbeErrorStage, roundTripPortableTripSnapshot, verifyPortableTripR2ProbeAccess,
} from './lib/portable-trip-r2-probe.mjs';

const context = {
  runId: '14',
  attempt: 1,
  sourceSha: 'a'.repeat(40),
  bucketId: PORTABLE_TRIP_R2_PROBE_BUCKET,
};
const testRow = 'isolated-private-trip-row-fixture';
const snapshot = {
  rows: Array.from({ length: 10 }, (_, index) => [index === 1 ? [{ testRow }] : [], [], []]),
  variants: Array.from({ length: 10 }, () => 'original'),
  sha256: 'f'.repeat(64),
};
const error = suffix => ({ code: 'TRIP_R2_PROBE_' + suffix, message: 'TRIP_R2_PROBE_' + suffix });

function fakeBucket() {
  const objects = new Map();
  const history = [];
  const uploaded = [];
  const storage = {
    async ensurePrivateBucket() { history.push('head'); return true; },
    async bucketUsage() {
      history.push('list');
      return { usedBytes: [...objects.values()].reduce((bytes, value) => bytes + value.length, 0),
        objectCount: objects.size };
    },
    async uploadImmutable(path, bytes) {
      history.push('put');
      assert(!objects.has(path));
      const copy = Buffer.from(bytes);
      objects.set(path, copy);
      uploaded.push({ path, copy });
      return { created: true };
    },
    async download(path) {
      history.push('get');
      return Buffer.from(objects.get(path));
    },
    async anonymousStatus(path) {
      history.push('anonymous');
      assert(objects.has(path));
      return 403;
    },
    async removeExact(path) {
      history.push('delete');
      assert(objects.delete(path));
      return true;
    },
  };
  return { objects, history, uploaded, storage };
}

const run = (storage, overrides = {}) => roundTripPortableTripSnapshot({ snapshot, context, storage, ...overrides });

test('decrypts only the fetched immutable bytes and confirms the bucket is empty', async () => {
  const { objects, history, uploaded, storage } = fakeBucket();
  const result = await run(storage);
  assert.deepEqual(result.snapshot, snapshot);
  assert.notEqual(result.snapshot, snapshot);
  assert.notEqual(result.snapshot.rows[1][0][0], snapshot.rows[1][0][0]);
  assert.deepEqual(history, ['head', 'list', 'put', 'get', 'anonymous', 'delete', 'list']);
  assert.equal(objects.size, 0);
  const [{ path, copy }] = uploaded;
  const expectedHash = createHash('sha256').update(copy).digest('hex');
  assert.equal(path, 'bundles/sha256/' + expectedHash + '.json.gz');
  const envelope = gunzipSync(copy).toString('utf8');
  assert.equal(envelope.includes(testRow), false);
  assert.equal(envelope.includes(snapshot.sha256), false);
  assert.deepEqual(result.receipt, { ciphertextBytes: copy.length, byteExactReadback: true,
    anonymousDenied: true, cleanupVerified: true });
});

test('rejects wrong bucket, runner scope and attempts before touching storage', async () => {
  const { history, storage } = fakeBucket();
  for (const scope of [{ bucketId: 'production-data' }, { runId: '0' },
    { sourceSha: 'incorrect' }, { attempt: 2 }]) {
    await assert.rejects(run(storage, { context: { ...context, ...scope } }), error('CONFIGURATION_INVALID'));
  }
  assert.deepEqual(history, []);
});

test('a stale or tampered ciphertext cannot supply restore input or authorize a delete', async () => {
  const old = fakeBucket();
  await run(old.storage);
  for (const substitute of [
    () => Buffer.from(old.uploaded[0].copy),
    bytes => { bytes[bytes.length - 1] ^= 1; return bytes; },
  ]) {
    const { history, storage } = fakeBucket();
    const download = storage.download.bind(storage);
    storage.download = async path => substitute(await download(path));
    await assert.rejects(run(storage, { context: { ...context, runId: '15' } }), error('READBACK_UNVERIFIED'));
    assert(history.includes('get'));
    assert(!history.includes('delete'));
  }
});

test('refuses oversized inputs and caps without creating a storage object', async () => {
  const { history, storage } = fakeBucket();
  await assert.rejects(run(storage, { maximumBytes: 16_000_001 }), error('CONFIGURATION_INVALID'));
  await assert.rejects(run(storage, { maximumBytes: 100 }), error('SIZE_LIMIT'));
  assert(!history.includes('put'));
});

test('refuses any anonymous response other than a definitive denial and cleans its verified object', async () => {
  for (const status of [200, 206, 503]) {
    const { objects, storage } = fakeBucket();
    storage.anonymousStatus = async () => status;
    await assert.rejects(run(storage), error('ANONYMOUS_READ_NOT_DENIED'));
    assert.equal(objects.size, 0);
  }
});

test('no success receipt when deletion is ambiguous and authenticated readback still sees the object', async () => {
  const { objects, storage } = fakeBucket();
  storage.removeExact = async () => { throw new Error('untrusted response with confidential payload'); };
  await assert.rejects(run(storage), error('CLEANUP_UNVERIFIED'));
  assert.equal(objects.size, 1);
});

test('authenticates exact readback after a lost PUT reply and rechecks an uncertain DELETE', async () => {
  const { objects, history, storage } = fakeBucket();
  const upload = storage.uploadImmutable.bind(storage);
  const remove = storage.removeExact.bind(storage);
  storage.uploadImmutable = async (...args) => { await upload(...args); throw new Error('private PUT response'); };
  storage.removeExact = async (...args) => { await remove(...args); throw new Error('private DELETE response'); };
  assert.equal((await run(storage)).receipt.cleanupVerified, true);
  assert.deepEqual(history, ['head', 'list', 'put', 'get', 'anonymous', 'delete', 'list']);
  assert.equal(objects.size, 0);
});

test('an already populated dedicated bucket receives neither an upload nor a delete', async () => {
  const { objects, history, storage } = fakeBucket();
  objects.set('unexpected-prior-object', Buffer.from('test'));
  await assert.rejects(run(storage), error('BUCKET_NOT_EMPTY'));
  assert.deepEqual(history, ['head', 'list']);
});

test('authenticated access check only performs HEAD and listing in the exact bucket scope', async () => {
  const { history, storage } = fakeBucket();
  assert.deepEqual(await verifyPortableTripR2ProbeAccess({ context, storage }),
    { privateBucketReachable: true, emptyBucketVerified: true });
  assert.deepEqual(history, ['head', 'list']);

  await assert.rejects(verifyPortableTripR2ProbeAccess({ context: { ...context, attempt: 2 }, storage }),
    error('CONFIGURATION_INVALID'));
  assert.deepEqual(history, ['head', 'list']);
});

test('authentication and list failures have the same distinct sanitized stages for both operations', async () => {
  for (const operation of [verifyPortableTripR2ProbeAccess, roundTripPortableTripSnapshot]) {
    const failures = [
      ['ensurePrivateBucket', () => { throw new Error('private HEAD response'); }, 'BUCKET_HEAD_UNVERIFIED'],
      ['ensurePrivateBucket', () => false, 'BUCKET_HEAD_UNVERIFIED'],
      ['bucketUsage', () => { throw new Error('private LIST response'); }, 'BUCKET_LIST_UNVERIFIED'],
      ['bucketUsage', () => ({ usedBytes: 0 }), 'BUCKET_LIST_UNVERIFIED'],
      ['bucketUsage', () => ({ usedBytes: 0, objectCount: 1 }), 'BUCKET_NOT_EMPTY'],
    ];
    for (const [method, rejected, stage] of failures) {
      const { history, storage } = fakeBucket();
      storage[method] = async () => rejected();
      await assert.rejects(operation({ context, snapshot, storage }), failure => {
        assert.deepEqual({ code: failure.code, message: failure.message }, error(stage));
        assert.equal(portableTripR2ProbeErrorStage(failure), stage);
        return true;
      });
      assert(!history.includes('put'));
      assert(!history.includes('delete'));
    }
  }
  assert.equal(portableTripR2ProbeErrorStage(new Error('TRIP_R2_PROBE_BUCKET_HEAD_UNVERIFIED')), null);
  assert.equal(portableTripR2ProbeErrorStage(error('BUCKET_HEAD_UNVERIFIED')), null);
  assert.equal(portableTripR2ProbeErrorStage('private response'), null);
});

test('distinguishes missing evidence of an upload from failure after an acknowledged upload', async () => {
  for (const failUpload of [true, false]) {
    const { history, storage } = fakeBucket();
    if (failUpload) storage.uploadImmutable = async () => { throw new Error('private PUT response'); };
    storage.download = async () => { throw new Error('private GET response'); };
    await assert.rejects(run(storage), error(failUpload ? 'UPLOAD_OR_READBACK_UNVERIFIED' : 'READBACK_UNVERIFIED'));
    assert(!history.includes('delete'));
  }
});
