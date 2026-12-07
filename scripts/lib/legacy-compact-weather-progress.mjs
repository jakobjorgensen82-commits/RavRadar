import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { PROTECTED_PRIVATE_RUNTIME_POLICY } from '../protected-private-production-runtime.mjs';

export const LEGACY_COMPACT_PROGRESS_CACHE_ID = 11308938094;
export const LEGACY_COMPACT_PROGRESS_KEY = 'weather-private-progress-encrypted-v3-Linux-main-46380930160-1';
const KIND = 'RAVRADAR_LEGACY_COMPACT_WEATHER_PROGRESS';
const PART_BYTES = PROTECTED_PRIVATE_RUNTIME_POLICY.maximumArchivePartBytes;
// The original #428 encrypt step recorded this exact ciphertext length.
export const LEGACY_COMPACT_PROGRESS_CIPHER_BYTES = 196_327_382;
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const sha = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const positive = (value, limit) => Number.isSafeInteger(value) && value > 0 && value <= limit;
const refuse = () => { throw new Error('LEGACY_COMPACT_PROGRESS_PRESERVATION_REFUSED'); };

function parseCatalog(bytes) {
  let record;
  try { record = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
  catch { refuse(); }
  if (!record || record.schemaVersion !== 1 || record.kind !== KIND
    || Object.keys(record).sort().join(',') !== 'cipherBytes,cipherSha256,confirmedParts,kind,members,originalBaselineBundle,parts,schemaVersion,sealed,snapshotKey'
    || record.snapshotKey !== LEGACY_COMPACT_PROGRESS_KEY || !sha(record.originalBaselineBundle)
    || !sha(record.cipherSha256) || !positive(record.members, 65_536)
    || !positive(record.cipherBytes, LEGACY_COMPACT_PROGRESS_CIPHER_BYTES)
    || !Array.isArray(record.parts) || record.parts.length !== Math.ceil(record.cipherBytes / PART_BYTES)
    || !Number.isSafeInteger(record.confirmedParts) || record.confirmedParts < 0
    || record.confirmedParts > record.parts.length || typeof record.sealed !== 'boolean'
    || (record.sealed && record.confirmedParts !== record.parts.length)) refuse();
  for (const [index, part] of record.parts.entries()) {
    const remaining = record.cipherBytes - index * PART_BYTES;
    if (!part || Object.keys(part).sort().join(',') !== 'bytes,sha256'
      || part.bytes !== Math.min(PART_BYTES, remaining) || !sha(part.sha256)) refuse();
  }
  return record;
}

const remainingBytes = record => record.parts.slice(record.confirmedParts).reduce((total, part) => total + part.bytes, 0);

// Completed parts have been read back and are counted in the bucket listing.
// After an interruption only the remaining parts still need a reservation.
export async function legacyCompactProgressReservedBytes(readCatalog) {
  try {
    const found = await readCatalog();
    if (!found) return 0;
    return remainingBytes(parseCatalog(found.bytes));
  } catch {
    // A partial archive can still finish writing after a runner stops. A bad
    // catalog read must reserve at most this one authorized ciphertext, not 0.
    return LEGACY_COMPACT_PROGRESS_CIPHER_BYTES;
  }
}

export async function legacyCompactProgressNeedsCompletion(readCatalog) {
  const found = await readCatalog();
  return found !== null && !parseCatalog(found.bytes).sealed;
}

// Inspect the one previously sealed object set. The consumer writes only to
// its private scratch, and must still authenticate the reconstructed snapshot.
export async function readSealedLegacyCompactProgress({ readCatalog, readPart }, consumePart) {
  const found = await readCatalog();
  if (!found) refuse();
  const record = parseCatalog(found.bytes);
  if (!record.sealed || record.cipherBytes !== LEGACY_COMPACT_PROGRESS_CIPHER_BYTES
    || record.members !== 7_111) refuse();
  const fullDigest = createHash('sha256');
  for (const [index, part] of record.parts.entries()) {
    const remote = await readPart(index);
    if (!remote || remote.bytes.length !== part.bytes || digest(remote.bytes) !== part.sha256) refuse();
    fullDigest.update(remote.bytes);
    await consumePart(remote.bytes);
  }
  const latest = await readCatalog();
  if (!latest || latest.etag !== found.etag || !latest.bytes.equals(found.bytes)
    || fullDigest.digest('hex') !== record.cipherSha256) refuse();
  return record;
}

function describe(cipher, comparison) {
  if (!Buffer.isBuffer(cipher) || !positive(cipher.length, LEGACY_COMPACT_PROGRESS_CIPHER_BYTES)
    || comparison?.snapshotKey !== LEGACY_COMPACT_PROGRESS_KEY || comparison.cipherBytes !== cipher.length
    || comparison.cipherSha256 !== digest(cipher) || !sha(comparison.originalBaselineBundle)
    || !positive(comparison.members, 65_536)) refuse();
  const parts = [];
  for (let offset = 0; offset < cipher.length; offset += PART_BYTES) {
    const bytes = cipher.subarray(offset, offset + PART_BYTES);
    parts.push({ bytes: bytes.length, sha256: digest(bytes) });
  }
  return {
    schemaVersion: 1, kind: KIND, snapshotKey: comparison.snapshotKey,
    cipherBytes: comparison.cipherBytes, cipherSha256: comparison.cipherSha256,
    originalBaselineBundle: comparison.originalBaselineBundle, members: comparison.members,
    parts, confirmedParts: 0, sealed: false,
  };
}

// The caller authenticates the original ciphertext under its existing cache
// key before calling this function. Exact readback preserves that whole file.
export async function preserveLegacyCompactProgress({ cipher, comparison, archive, reserveCapacity }) {
  const expected = describe(cipher, comparison);
  let current = await archive.readCatalog();
  let capacityChecked = false;
  async function checkCapacity(record) {
    if (capacityChecked) return;
    await reserveCapacity(remainingBytes(record));
    capacityChecked = true;
  }
  async function saveCatalog(record, etag) {
    const bytes = Buffer.from(JSON.stringify(record));
    await archive.writeCatalog(bytes, etag);
    const saved = await archive.readCatalog();
    if (!saved?.bytes.equals(bytes)) refuse();
    return saved;
  }
  if (!current) {
    await checkCapacity(expected);
    current = await saveCatalog(expected, null);
  }
  let record = parseCatalog(current.bytes);
  if (!isDeepStrictEqual({ ...record, confirmedParts: 0, sealed: false }, expected)) refuse();

  const readback = createHash('sha256');
  function verifyPart(part, remote, anonymousDenied) {
    if (!remote || remote.bytes.length !== part.bytes || digest(remote.bytes) !== part.sha256
      || anonymousDenied !== true) refuse();
    return remote.bytes;
  }
  // Confirmed parts are immutable. Recheck them in pairs, keeping the
  // whole-file hash in original order and at most one new PUT outstanding.
  for (let offset = 0; offset < record.confirmedParts; offset += 2) {
    const confirmed = record.parts.slice(offset, Math.min(offset + 2, record.confirmedParts));
    const verified = await Promise.all(confirmed.map(async (part, position) => {
      const index = offset + position;
      const [remote, anonymousDenied] = await Promise.all([
        archive.readPart(index), archive.anonymousPartDenied(index),
      ]);
      return verifyPart(part, remote, anonymousDenied);
    }));
    for (const bytes of verified) readback.update(bytes);
  }
  for (let index = record.confirmedParts; index < record.parts.length; index += 1) {
    const part = record.parts[index];
    let remote = await archive.readPart(index);
    if (!remote) {
      await checkCapacity(record);
      const offset = index * PART_BYTES;
      await archive.createPart(index, cipher.subarray(offset, offset + part.bytes));
      remote = await archive.readPart(index);
    }
    readback.update(verifyPart(part, remote, await archive.anonymousPartDenied(index)));
    record = { ...record, confirmedParts: index + 1 };
    current = await saveCatalog(record, current.etag);
  }
  if (readback.digest('hex') !== record.cipherSha256) refuse();
  if (!record.sealed) await saveCatalog({ ...record, sealed: true }, current.etag);
  return { snapshotKey: record.snapshotKey, cipherSha256: record.cipherSha256, cipherBytes: record.cipherBytes,
    originalBaselineBundle: record.originalBaselineBundle, members: record.members };
}
