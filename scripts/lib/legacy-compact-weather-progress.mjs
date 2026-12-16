import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { PROTECTED_PRIVATE_RUNTIME_POLICY } from '../protected-private-production-runtime.mjs';

export const LEGACY_COMPACT_PROGRESS_CACHE_ID = 11308938094;
export const LEGACY_COMPACT_PROGRESS_KEY = 'weather-private-progress-encrypted-v3-Linux-main-46380930160-1';
const KIND = 'RAVRADAR_LEGACY_COMPACT_WEATHER_PROGRESS';
const PART_BYTES = PROTECTED_PRIVATE_RUNTIME_POLICY.maximumArchivePartBytes;
// The original #428 encrypt step recorded this exact ciphertext length.
export const LEGACY_COMPACT_PROGRESS_CIPHER_BYTES = 196_327_382;
export const COMPACT_429_SOURCE = Object.freeze({
  repository: 'jakobjorgensen82-commits/RavRadar',
  runId: '46417758591', attempt: '1', producerHead: 'eba614135e694fdb741d3a12160247fafa9752d2',
  producerJobId: 141845408110, cacheId: 11322561441, archiveBytes: 195_953_147,
  createdAt: '2026-11-30T15:13:14.163376Z',
  key: 'weather-private-progress-encrypted-v3-Linux-main-46417758591-1',
});
const prefix = 'operational-evidence/compact-progress-preservation/v1';
export const LEGACY_COMPACT_PROGRESS_ARCHIVE = Object.freeze({
  snapshotKey: LEGACY_COMPACT_PROGRESS_KEY, prefix, diagnosticPrefix: 'LEGACY_COMPACT_PROGRESS',
  maxCipherBytes: LEGACY_COMPACT_PROGRESS_CIPHER_BYTES, members: 7_111,
});
export const COMPACT_429_ARCHIVE = Object.freeze({
  snapshotKey: COMPACT_429_SOURCE.key, prefix: prefix + '/checkpoint-429', diagnosticPrefix: 'COMPACT_429',
  // This is an admission bound. The authenticated file supplies its actual length.
  maxCipherBytes: 200_000_000, members: 7_125,
});
const COMPACT_462_SOURCE = Object.freeze({
  cacheId: 11627782199, archiveBytes: 193_482_305, createdAt: '2026-12-05T14:54:46.385722Z',
  key: 'weather-private-progress-encrypted-v3-Linux-main-47519124918-1',
});
export const COMPACT_462_ARCHIVE = Object.freeze({
  snapshotKey: COMPACT_462_SOURCE.key, prefix: prefix + '/checkpoint-462', diagnosticPrefix: 'COMPACT_462',
  maxCipherBytes: 195_000_000, members: 7_132,
});
const STANDARD_PROGRESS_ARCHIVES = [
  { source: COMPACT_429_SOURCE, profile: COMPACT_429_ARCHIVE },
  { source: COMPACT_462_SOURCE, profile: COMPACT_462_ARCHIVE },
];
export const COMPACT_PROGRESS_ARCHIVES = Object.freeze([
  LEGACY_COMPACT_PROGRESS_ARCHIVE, ...STANDARD_PROGRESS_ARCHIVES.map(({ profile }) => profile),
]);

export function compactProgressArchiveForCopy(copy) {
  if (copy?.ref !== 'refs/heads/main') return null;
  if (copy.id === LEGACY_COMPACT_PROGRESS_CACHE_ID && copy.key === LEGACY_COMPACT_PROGRESS_KEY) {
    return LEGACY_COMPACT_PROGRESS_ARCHIVE;
  }
  return STANDARD_PROGRESS_ARCHIVES.find(({ source }) => copy.id === source.cacheId && copy.key === source.key
    && copy.archiveBytes === source.archiveBytes && copy.createdAt === source.createdAt)?.profile ?? null;
}
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const sha = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const positive = (value, limit) => Number.isSafeInteger(value) && value > 0 && value <= limit;
const refuse = () => { throw new Error('LEGACY_COMPACT_PROGRESS_PRESERVATION_REFUSED'); };

function parseCatalog(bytes, profile) {
  let record;
  try { record = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
  catch { refuse(); }
  if (!record || record.schemaVersion !== 1 || record.kind !== KIND
    || Object.keys(record).sort().join(',') !== 'cipherBytes,cipherSha256,confirmedParts,kind,members,originalBaselineBundle,parts,schemaVersion,sealed,snapshotKey'
    || record.snapshotKey !== profile.snapshotKey || !sha(record.originalBaselineBundle)
    || !sha(record.cipherSha256) || !positive(record.members, 65_536)
    || (profile !== LEGACY_COMPACT_PROGRESS_ARCHIVE && record.members !== profile.members)
    || !positive(record.cipherBytes, profile.maxCipherBytes)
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
export async function legacyCompactProgressReservedBytes(readCatalog, profile = LEGACY_COMPACT_PROGRESS_ARCHIVE) {
  try {
    const found = await readCatalog();
    if (!found) return 0;
    return remainingBytes(parseCatalog(found.bytes, profile));
  } catch {
    // A partial archive can still finish writing after a runner stops. A bad
    // catalog read must reserve at most this one authorized ciphertext, not 0.
    return profile.maxCipherBytes;
  }
}

export async function legacyCompactProgressNeedsCompletion(readCatalog, profile = LEGACY_COMPACT_PROGRESS_ARCHIVE) {
  const found = await readCatalog();
  return found !== null && !parseCatalog(found.bytes, profile).sealed;
}

// Inspect the one previously sealed object set. The consumer writes only to
// its private scratch, and must still authenticate the reconstructed snapshot.
export async function readSealedLegacyCompactProgress({ readCatalog, readPart }, consumePart, profile = LEGACY_COMPACT_PROGRESS_ARCHIVE) {
  const found = await readCatalog();
  if (!found) refuse();
  const record = parseCatalog(found.bytes, profile);
  if (!record.sealed || record.members !== profile.members
    || (profile === LEGACY_COMPACT_PROGRESS_ARCHIVE && record.cipherBytes !== profile.maxCipherBytes)) refuse();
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

export async function planRetiredCompactProgressParts({ readCatalog, readPart }, profile) {
  const found = await readCatalog();
  const record = found && parseCatalog(found.bytes, profile);
  if (record && (!record.sealed || record.members !== profile.members
    || (profile === LEGACY_COMPACT_PROGRESS_ARCHIVE && record.cipherBytes !== profile.maxCipherBytes))) refuse();
  const parts = [];
  const maximumParts = Math.ceil(profile.maxCipherBytes / PART_BYTES);
  for (let index = 0; index < maximumParts; index += 1) {
    const remote = await readPart(index);
    if (!remote) continue;
    const expected = record?.parts[index];
    if (!expected || remote.bytes.length !== expected.bytes || digest(remote.bytes) !== expected.sha256) refuse();
    parts.push({ index, bytes: expected.bytes });
  }
  const latest = await readCatalog();
  if (latest?.etag !== found?.etag || (latest && !latest.bytes.equals(found.bytes))) refuse();
  return { parts, catalogBytes: found?.bytes.length ?? 0 };
}

function describe(cipher, comparison, profile) {
  if (!Buffer.isBuffer(cipher) || !positive(cipher.length, profile.maxCipherBytes)
    || comparison?.snapshotKey !== profile.snapshotKey || comparison.cipherBytes !== cipher.length
    || comparison.cipherSha256 !== digest(cipher) || !sha(comparison.originalBaselineBundle)
    || !positive(comparison.members, 65_536)
    || (profile !== LEGACY_COMPACT_PROGRESS_ARCHIVE && comparison.members !== profile.members)) refuse();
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
export async function preserveLegacyCompactProgress({ cipher, comparison, archive, reserveCapacity,
  profile = LEGACY_COMPACT_PROGRESS_ARCHIVE }) {
  const expected = describe(cipher, comparison, profile);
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
  let record = parseCatalog(current.bytes, profile);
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
