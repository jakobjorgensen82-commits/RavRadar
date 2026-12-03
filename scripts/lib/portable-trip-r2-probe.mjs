import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';
import { createR2PrivateReadDenialStorage } from './r2-private-read-denial-storage.mjs';

export const PORTABLE_TRIP_R2_PROBE_BUCKET = 'ravradar-turlog-restaurering-proeve';

const maximumProbeBytes = 16_000_000;
const purpose = 'ravradar-portable-trip-r2-probe-v1';
const hashPattern = /^[0-9a-f]{64}$/;
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

const failureStages = new WeakMap();

class ProbeFailure extends Error {
  constructor(stage) {
    super('TRIP_R2_PROBE_' + stage);
    this.code = this.message;
    failureStages.set(this, stage);
  }
}

// Expose only this module's fixed stage; errors from providers may contain private details.
export function portableTripR2ProbeErrorStage(error) {
  return failureStages.get(error) ?? null;
}

function verifySnapshot(snapshot) {
  if (!snapshot || Object.keys(snapshot).sort().join(',') !== 'rows,sha256,variants'
    || typeof snapshot.sha256 !== 'string' || !hashPattern.test(snapshot.sha256)
    || !Array.isArray(snapshot.rows) || snapshot.rows.length !== 10
    || !snapshot.rows.every(tables => Array.isArray(tables) && tables.length === 3 && tables.every(Array.isArray))
    || !Array.isArray(snapshot.variants) || snapshot.variants.length !== 10
    || !snapshot.variants.every(variant => ['original', 'forecast-witness'].includes(variant))) {
    throw new ProbeFailure('SNAPSHOT_INVALID');
  }
}

function snapshotScope(context, maximumBytes) {
  const { runId, attempt, sourceSha, bucketId } = context ?? {};
  if (typeof runId !== 'string' || !/^[1-9][0-9]{0,19}$/.test(runId) || attempt !== 1
    || typeof sourceSha !== 'string' || !/^[a-f0-9]{40}$/.test(sourceSha)
    || bucketId !== PORTABLE_TRIP_R2_PROBE_BUCKET
    || !Number.isSafeInteger(maximumBytes) || maximumBytes < 1 || maximumBytes > maximumProbeBytes) {
    throw new ProbeFailure('CONFIGURATION_INVALID');
  }
  return Buffer.from(JSON.stringify([purpose, runId, attempt, sourceSha, bucketId]));
}

function requireByteBound(bytes, maximumBytes) {
  if (bytes.length > maximumBytes) throw new ProbeFailure('SIZE_LIMIT');
  return bytes;
}

function sealSnapshot(snapshot, key, scope, maximumBytes) {
  const plaintext = Buffer.from(JSON.stringify(snapshot));
  let compressed;
  try {
    requireByteBound(plaintext, maximumBytes);
    compressed = requireByteBound(gzipSync(plaintext), maximumBytes);
    const nonce = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, nonce);
    cipher.setAAD(scope);
    const ciphertext = Buffer.concat([cipher.update(compressed), cipher.final()]);
    const envelope = Buffer.from(JSON.stringify({
      version: 1,
      nonce: nonce.toString('base64'),
      tag: cipher.getAuthTag().toString('base64'),
      ciphertext: ciphertext.toString('base64'),
    }));
    requireByteBound(envelope, maximumBytes);
    return requireByteBound(gzipSync(envelope), maximumBytes);
  } finally {
    plaintext.fill(0);
    compressed?.fill(0);
  }
}

function openSnapshot(bytes, key, scope, maximumBytes) {
  const { version, nonce, tag, ciphertext } = JSON.parse(gunzipSync(bytes, { maxOutputLength: maximumBytes }));
  if (version !== 1) throw new ProbeFailure('DECRYPT_UNVERIFIED');
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(nonce, 'base64'), { authTagLength: 16 });
  decipher.setAAD(scope);
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  const compressed = Buffer.concat([decipher.update(Buffer.from(ciphertext, 'base64')), decipher.final()]);
  let plaintext;
  try {
    plaintext = gunzipSync(compressed, { maxOutputLength: maximumBytes });
    const snapshot = JSON.parse(plaintext);
    verifySnapshot(snapshot);
    return snapshot;
  } finally {
    compressed.fill(0);
    plaintext?.fill(0);
  }
}

function makeStorage({ credentials, storage, maximumBytes }) {
  if (storage && !credentials) return storage;
  const { accountId, accessKeyId, secretAccessKey } = credentials ?? {};
  if (storage || typeof accountId !== 'string' || !/^[a-f0-9]{32}$/.test(accountId)
    || typeof accessKeyId !== 'string' || !accessKeyId.trim()
    || typeof secretAccessKey !== 'string' || !secretAccessKey.trim()) {
    throw new ProbeFailure('CONFIGURATION_INVALID');
  }
  return createR2PrivateReadDenialStorage({
    accountId, accessKeyId, secretAccessKey, bucketId: PORTABLE_TRIP_R2_PROBE_BUCKET,
    maximumObjectBytes: maximumBytes, bucketCeilingBytes: maximumBytes,
    fetchImpl: (url, options) => fetch(url, { ...options, signal: AbortSignal.timeout(12_000) }),
  });
}

async function observeBucketUsage(storage) {
  const usage = await storage.bucketUsage();
  if (!Number.isSafeInteger(usage?.usedBytes) || usage.usedBytes < 0
    || !Number.isSafeInteger(usage?.objectCount) || usage.objectCount < 0
    || (usage.objectCount === 0 && usage.usedBytes !== 0)) {
    throw new ProbeFailure('BUCKET_LIST_UNVERIFIED');
  }
  return usage;
}

async function observeEmptyBucket(storage) {
  const { usedBytes, objectCount } = await observeBucketUsage(storage);
  return usedBytes === 0 && objectCount === 0;
}

async function admitProbeBucket({ context, credentials, storage, maximumBytes }) {
  let stage = 'CONFIGURATION_INVALID';
  try {
    const scope = snapshotScope(context, maximumBytes);
    const admittedStorage = makeStorage({ credentials, storage, maximumBytes });
    stage = 'BUCKET_HEAD_UNVERIFIED';
    if (await admittedStorage.ensurePrivateBucket() !== true) throw new ProbeFailure(stage);
    stage = 'BUCKET_LIST_UNVERIFIED';
    if (!(await observeEmptyBucket(admittedStorage))) throw new ProbeFailure('BUCKET_NOT_EMPTY');
    return { scope, admittedStorage };
  } catch (error) {
    throw portableTripR2ProbeErrorStage(error) ? error : new ProbeFailure(stage);
  }
}

/**
 * Makes only authenticated HEAD and LIST requests to the dedicated EU test bucket.
 * This establishes access and empty state. The caller separately checks public
 * bucket settings, the lifecycle rule and authorization to write any object.
 */
export async function verifyPortableTripR2ProbeAccess({
  context, credentials, storage, maximumBytes = maximumProbeBytes,
} = {}) {
  await admitProbeBucket({ context, credentials, storage, maximumBytes });
  return { privateBucketReachable: true, emptyBucketVerified: true };
}

async function removeAndVerify(storage, path) {
  try {
    await storage.removeExact(path);
  } catch {
    // Readback can prove an acknowledged-or-lost delete reached empty state.
  }
  try {
    if (!(await observeEmptyBucket(storage))) throw new ProbeFailure('CLEANUP_UNVERIFIED');
  } catch {
    throw new ProbeFailure('CLEANUP_UNVERIFIED');
  }
}

function archivePath(ciphertextSha256) {
  return 'bundles/sha256/' + ciphertextSha256 + '.json.gz';
}

async function uploadAndReadBack(storage, path, expected) {
  let stage = 'UPLOAD_OR_READBACK_UNVERIFIED';
  try {
    await storage.uploadImmutable(path, expected);
    stage = 'READBACK_UNVERIFIED';
  } catch {
    // Conditional creation may have committed before the response was lost.
  }
  let fetched;
  try {
    fetched = await storage.download(path);
  } catch {
    throw new ProbeFailure(stage);
  }
  if (!Buffer.isBuffer(fetched) || !expected.equals(fetched)) throw new ProbeFailure('READBACK_UNVERIFIED');
  return fetched;
}

async function verifyAnonymousDenial(storage, path) {
  const denial = await storage.anonymousReadDenial(path);
  if (denial?.denied !== true) throw new ProbeFailure('ANONYMOUS_READ_NOT_DENIED');
}

function copyArchiveKey(archiveKey) {
  if (!Buffer.isBuffer(archiveKey) || archiveKey.length !== 32) throw new ProbeFailure('CONFIGURATION_INVALID');
  return Buffer.from(archiveKey);
}

/**
 * Capture one encrypted snapshot for a distinct, trusted recovery run.
 * The caller must enforce the approved privacy, retention and writer-lock conditions.
 * Only the ciphertext selector and receipt may leave this run.
 */
export async function capturePortableTripR2Snapshot({
  snapshot, context, credentials, archiveKey, storage, maximumBytes = maximumProbeBytes,
} = {}) {
  let stage = 'SNAPSHOT_INVALID';
  let key;
  try {
    verifySnapshot(snapshot);
    key = copyArchiveKey(archiveKey);
    const { scope, admittedStorage } = await admitProbeBucket({ context, credentials, storage, maximumBytes });
    stage = 'SEAL_UNVERIFIED';
    const expected = sealSnapshot(snapshot, key, scope, maximumBytes);
    const ciphertextSha256 = digest(expected);
    const path = archivePath(ciphertextSha256);

    await uploadAndReadBack(admittedStorage, path, expected);
    stage = 'ANONYMOUS_READ_NOT_DENIED';
    try {
      await verifyAnonymousDenial(admittedStorage, path);
    } catch (error) {
      await removeAndVerify(admittedStorage, path);
      throw error;
    }

    return {
      selector: {
        captureRunId: context.runId,
        sourceSha: context.sourceSha,
        ciphertextSha256,
        ciphertextBytes: expected.length,
      },
      receipt: { byteExactReadback: true, anonymousDenied: true },
    };
  } catch (error) {
    throw portableTripR2ProbeErrorStage(error) ? error : new ProbeFailure(stage);
  } finally {
    key?.fill(0);
  }
}

/**
 * Authenticate the exact captured object and pass its contents to isolated SQLite.
 * The caller must obtain the selector from a verified capture receipt within its
 * retention window and return true from restore only when the isolated trial passes.
 */
export async function restorePortableTripR2Snapshot({
  selector, context, credentials, archiveKey, restore, storage, maximumBytes = maximumProbeBytes,
} = {}) {
  let stage = 'CONFIGURATION_INVALID';
  let key;
  try {
    snapshotScope(context, maximumBytes);
    if (!selector
      || Object.keys(selector).sort().join(',') !== 'captureRunId,ciphertextBytes,ciphertextSha256,sourceSha'
      || selector.captureRunId === context.runId
      || typeof selector.ciphertextSha256 !== 'string' || !hashPattern.test(selector.ciphertextSha256)
      || !Number.isSafeInteger(selector.ciphertextBytes)
      || selector.ciphertextBytes < 1 || selector.ciphertextBytes > maximumBytes
      || typeof restore !== 'function') {
      throw new ProbeFailure(stage);
    }
    const scope = snapshotScope({ ...context, runId: selector.captureRunId, sourceSha: selector.sourceSha }, maximumBytes);
    const admittedStorage = makeStorage({ credentials, storage, maximumBytes });
    key = copyArchiveKey(archiveKey);
    const path = archivePath(selector.ciphertextSha256);

    stage = 'BUCKET_HEAD_UNVERIFIED';
    if (await admittedStorage.ensurePrivateBucket() !== true) throw new ProbeFailure(stage);
    stage = 'BUCKET_LIST_UNVERIFIED';
    const { usedBytes, objectCount } = await observeBucketUsage(admittedStorage);
    if (objectCount !== 1 || usedBytes !== selector.ciphertextBytes) throw new ProbeFailure(stage);
    stage = 'READBACK_UNVERIFIED';
    const fetched = await admittedStorage.download(path);
    if (!Buffer.isBuffer(fetched) || fetched.length !== selector.ciphertextBytes
      || digest(fetched) !== selector.ciphertextSha256) throw new ProbeFailure(stage);
    stage = 'ANONYMOUS_READ_NOT_DENIED';
    await verifyAnonymousDenial(admittedStorage, path);

    stage = 'DECRYPT_UNVERIFIED';
    const restored = openSnapshot(fetched, key, scope, maximumBytes);
    stage = 'ISOLATED_RESTORE_UNVERIFIED';
    if (await restore(restored) !== true) throw new ProbeFailure(stage);
    await removeAndVerify(admittedStorage, path);

    return { ciphertextBytes: fetched.length, byteExactReadback: true, anonymousDenied: true,
      isolatedRestoreVerified: true, cleanupVerified: true };
  } catch (error) {
    throw portableTripR2ProbeErrorStage(error) ? error : new ProbeFailure(stage);
  } finally {
    key?.fill(0);
  }
}

/**
 * Round-trip one already verified snapshot through the dedicated private EU test bucket.
 * The caller must confirm the bucket privacy and expiration policy before invoking this.
 * The original snapshot will never be used as a restore input. Only the decrypted R2
 * download is returned to the in-process SQLite caller. Pass credentials in production.
 * The storage adapter and smaller cap can be injected for isolated tests.
 * The key exists only in this process, so the archive cannot be recovered after process loss.
 * The receipt is safe to log; the snapshot must never be logged or persisted.
 */
export async function roundTripPortableTripSnapshot({
  snapshot, context, credentials, storage, maximumBytes = maximumProbeBytes,
} = {}) {
  let stage = 'SNAPSHOT_INVALID';
  let key;
  try {
    verifySnapshot(snapshot);
    const sourceDigest = snapshot.sha256;
    const { scope, admittedStorage } = await admitProbeBucket({ context, credentials, storage, maximumBytes });

    stage = 'SEAL_UNVERIFIED';
    key = randomBytes(32);
    const expected = sealSnapshot(snapshot, key, scope, maximumBytes);
    snapshot = null;
    const path = archivePath(digest(expected));
    let ownershipVerified = false;
    try {
      const fetched = await uploadAndReadBack(admittedStorage, path, expected);
      ownershipVerified = true;

      stage = 'ANONYMOUS_READ_NOT_DENIED';
      await verifyAnonymousDenial(admittedStorage, path);

      stage = 'DECRYPT_UNVERIFIED';
      const restored = openSnapshot(fetched, key, scope, maximumBytes);
      if (restored.sha256 !== sourceDigest) throw new ProbeFailure(stage);
      return {
        snapshot: restored,
        receipt: { ciphertextBytes: fetched.length, byteExactReadback: true, anonymousDenied: true, cleanupVerified: true },
      };
    } finally {
      if (ownershipVerified) await removeAndVerify(admittedStorage, path);
    }
  } catch (error) {
    throw portableTripR2ProbeErrorStage(error) ? error : new ProbeFailure(stage);
  } finally {
    key?.fill(0);
  }
}
