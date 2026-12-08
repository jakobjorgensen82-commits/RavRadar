import { createHash } from 'node:crypto';
import { PROTECTED_PRIVATE_RUNTIME_POLICY } from '../protected-private-production-runtime.mjs';
import { sharedWeatherEpochPartPath } from '../weather-state-epoch.mjs';
import { createOperationalEvidenceR2Slots, hasR2MissingObjectCode,
  PRIVATE_WEATHER_PUBLICATION_POLICY, PRIVATE_WEATHER_UPLOAD_RESERVATION_BYTES } from './operational-evidence-r2-slots.mjs';
import { COMPACT_PROGRESS_ARCHIVES } from './legacy-compact-weather-progress.mjs';
import { createR2PrivateReadDenialStorage } from './r2-private-read-denial-storage.mjs';
import { createR2PrivateRuntimeStorage } from './r2-private-runtime-storage.mjs';

const policy = PROTECTED_PRIVATE_RUNTIME_POLICY;
const root = '/' + policy.bucketId;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const refuse = code => { throw new Error('HISTORICAL_EPOCH_KEEPER_' + code); };
const reservations = new Set([
  root + '/operational-evidence/weather-archive-upload/v1.json',
  ...COMPACT_PROGRESS_ARCHIVES.map(({ prefix }) => root + '/' + prefix + '/catalog.json'),
]);

export const HISTORICAL_EPOCH_KEEPER_SLOTS = Object.freeze(['smallest', 'largest-1', 'largest-2', 'largest-3']);

export function selectHistoricalEpochKeeperParts(archives, keeperSlot = 'smallest') {
  const rank = HISTORICAL_EPOCH_KEEPER_SLOTS.indexOf(keeperSlot);
  if (rank < 0) refuse('SELECTION');
  const [first, second] = archives;
  const identity = part => part.sha256 + ':' + part.bytes;
  const match = new Map(second.parts.map(part => [identity(part), part]));
  const count = rank || 1;
  const direction = rank ? -1 : 1;
  const selected = first.parts.filter(part => match.has(identity(part)))
    .sort((a, b) => direction * (a.bytes - b.bytes) || a.path.localeCompare(b.path))
    .slice(0, count);
  if (selected.length !== count || new Set(selected.map(part => part.sha256)).size !== count) refuse('PART');
  return selected.map(primary => {
    if (!Number.isSafeInteger(primary.bytes) || primary.bytes < 1
      || primary.bytes > policy.maximumArchivePartBytes) refuse('PART');
    const alternate = match.get(identity(primary));
    const key = sharedWeatherEpochPartPath(primary.sha256);
    const partIn = (part, archive) => /^[a-f0-9]{64}$/.test(archive.pin.archiveId)
      && new RegExp('^bundles/sha256/' + archive.pin.archiveId + '/part-[0-9]{3}-'
        + primary.sha256 + '\\.json\\.gz\\.part$').test(part.path);
    if (!partIn(primary, first) || !partIn(alternate, second) || primary.path === alternate.path
      || [primary.path, alternate.path].includes(key)) refuse('PART_SCOPE');
    return { primary, alternate, key };
  });
}

export function historicalEpochKeeperSelectionSha256(parts) {
  return sha(JSON.stringify(parts.map(({ primary, alternate, key }) => [primary.path, alternate.path, key, primary.bytes])));
}

// Each dispatch writes just the selected part. The other parts in the selected
// sequence are checked by the separate, cumulative restoration rehearsal.
export async function storeOneHistoricalEpochKeeper({ archives, keeperSlot = 'smallest', fetchImpl = globalThis.fetch,
  accountId = process.env.RAVRADAR_R2_ACCOUNT_ID, ...credentials }) {
  if (!/^[a-f0-9]{32}$/.test(accountId ?? '') || !Array.isArray(archives) || archives.length !== 2) refuse('SCOPE');
  const parts = selectHistoricalEpochKeeperParts(archives, keeperSlot);
  const { primary, alternate, key } = parts.at(-1);
  const selectionSha256 = historicalEpochKeeperSelectionSha256(parts);
  const receipt = { status: 'HISTORICAL_EPOCH_KEEPER_VERIFIED', bytes: primary.bytes, keeperSlot, selectionSha256 };
  const origin = 'https://' + accountId + '.eu.r2.cloudflarestorage.com';
  const object = root + '/' + key;
  const scopedObjects = new Set([object, root + '/' + primary.path, root + '/' + alternate.path]);
  let authorizedBytes = null;
  let keeperMissing = false;
  const scope = async (url, request) => {
    const target = new URL(url);
    const headers = new Headers(request.headers);
    const signed = headers.has('authorization');
    if (target.origin !== origin || target.username || target.password || target.hash || request.redirect !== 'manual') refuse('SCOPE');
    if (request.method === 'PUT') {
      if (!signed || target.pathname !== object || target.search || !authorizedBytes
        || request.body !== authorizedBytes || headers.get('if-none-match') !== '*') refuse('WRITE_SCOPE');
    } else {
      if (request.body !== undefined) refuse('SCOPE');
      if (request.method === 'HEAD') {
        if (!signed || target.search || target.pathname !== root && target.pathname !== object) refuse('SCOPE');
      } else if (request.method === 'GET') {
        if (target.pathname === root) {
          const fields = [...target.searchParams.keys()].sort().join(',');
          if (!signed || target.searchParams.get('list-type') !== '2' || target.searchParams.get('max-keys') !== '1000'
            || !['list-type,max-keys', 'continuation-token,list-type,max-keys'].includes(fields)) refuse('SCOPE');
        } else if (target.search || (!scopedObjects.has(target.pathname) && !(signed && reservations.has(target.pathname)))
          || (!signed && headers.get('range') !== 'bytes=0-0')) refuse('SCOPE');
      } else refuse('SCOPE');
    }
    const response = await fetchImpl(url, { ...request, cache: 'no-store' });
    if (signed && request.method === 'GET' && target.pathname === object) {
      keeperMissing = response.status === 404 && await hasR2MissingObjectCode(response);
    }
    return response;
  };
  const options = { ...credentials, accountId, bucketId: policy.bucketId, maximumObjectBytes: primary.bytes, fetchImpl: scope };
  const reader = createR2PrivateReadDenialStorage({ ...options,
    bucketCeilingBytes: PRIVATE_WEATHER_PUBLICATION_POLICY.bucketCeilingBytes });
  async function verify(part, allowAbsent = false) {
    let body;
    try { body = await reader.download(part); }
    catch (error) { if (allowAbsent && keeperMissing) return null; throw error; }
    if (body.length !== primary.bytes || sha(body) !== primary.sha256) refuse('DIGEST');
    if (!(await reader.anonymousReadDenial(part)).denied) refuse('PRIVACY');
    return body;
  }
  await reader.ensurePrivateBucket();
  if (await verify(key, true)) {
    return { ...receipt, created: false };
  }
  const body = await verify(primary.path);
  await verify(alternate.path);
  // Reuse live journal and compact reservations. Retain the normal next
  // archive and the same part/catalog margin as compact preservation.
  const budget = createOperationalEvidenceR2Slots(options);
  const outstanding = await budget.archiveUploadReservationBytes();
  const ceiling = budget.maximumBucketBytes - policy.maximumArchivePartBytes
    - PRIVATE_WEATHER_UPLOAD_RESERVATION_BYTES - outstanding;
  if (!Number.isSafeInteger(ceiling) || ceiling < primary.bytes) refuse('CAPACITY');
  const writer = createR2PrivateRuntimeStorage({ ...options, bucketCeilingBytes: ceiling });
  authorizedBytes = body;
  let saved;
  try { saved = await writer.uploadImmutable(key, body); }
  finally { authorizedBytes = null; }
  await verify(key);
  return { ...receipt, created: saved.created };
}

// The caller holds the weather archive writer lock and checks the current
// lifecycle rules and restore proof for this exact cumulative selection.
export async function retireOneHistoricalEpochKeeper({ archives, keeperSlot, selectionSha256,
  fetchImpl = globalThis.fetch, accountId = process.env.RAVRADAR_R2_ACCOUNT_ID, ...credentials }) {
  if (!/^[a-f0-9]{32}$/.test(accountId ?? '') || !Array.isArray(archives) || archives.length !== 2
    || !HISTORICAL_EPOCH_KEEPER_SLOTS.slice(1).includes(keeperSlot)) refuse('RETIRE_SCOPE');
  const parts = selectHistoricalEpochKeeperParts(archives, keeperSlot);
  if (selectionSha256 !== historicalEpochKeeperSelectionSha256(parts)) refuse('RETIRE_SELECTION');
  const { primary, alternate, key } = parts.at(-1);
  const originals = [primary.path, alternate.path];
  const keeper = root + '/' + key;
  const originalObjects = new Set(originals.map(part => root + '/' + part));
  const origin = 'https://' + accountId + '.eu.r2.cloudflarestorage.com';
  let armedDelete = null;
  let signedRead = null;

  const scope = async (url, request) => {
    const target = new URL(url);
    const object = target.pathname;
    const headers = new Headers(request.headers);
    const signed = headers.has('authorization');
    if (target.origin !== origin || target.username || target.password || target.hash || target.search
      || request.redirect !== 'manual' || request.body !== undefined) refuse('RETIRE_SCOPE');
    if (request.method === 'DELETE') {
      if (!signed || !originalObjects.has(object) || object !== armedDelete) refuse('RETIRE_WRITE_SCOPE');
      // Disarm before handing off: the shared adapter must never send a
      // second DELETE when the first response is uncertain or retryable.
      armedDelete = null;
      return fetchImpl(url, { ...request, cache: 'no-store' });
    }
    if (request.method === 'HEAD') {
      if (!signed || object !== root) refuse('RETIRE_SCOPE');
    } else if (request.method !== 'GET' || (object !== keeper && !originalObjects.has(object))
      || (!signed && (object !== keeper || headers.get('range') !== 'bytes=0-0'))) refuse('RETIRE_SCOPE');

    if (signed && request.method === 'GET') signedRead = null;
    const response = await fetchImpl(url, { ...request, cache: 'no-store' });
    if (signed && request.method === 'GET') {
      signedRead = { status: response.status, expires: response.headers.has('x-amz-expiration'),
        absent: originalObjects.has(object) && await hasR2MissingObjectCode(response) };
    }
    return response;
  };

  const reader = createR2PrivateReadDenialStorage({ ...credentials, accountId, bucketId: policy.bucketId,
    maximumObjectBytes: primary.bytes, bucketCeilingBytes: PRIVATE_WEATHER_PUBLICATION_POLICY.bucketCeilingBytes,
    fetchImpl: scope });
  async function verify(part) {
    signedRead = null;
    let body;
    try { body = await reader.download(part); }
    catch (error) { if (signedRead?.absent) return false; throw error; }
    if (signedRead?.status !== 200 || body.length !== primary.bytes || sha(body) !== primary.sha256) refuse('DIGEST');
    if (part === key) {
      if (signedRead.expires) refuse('EXPIRATION');
      if (!(await reader.anonymousReadDenial(key)).denied) refuse('PRIVACY');
    }
    return true;
  }

  await reader.ensurePrivateBucket();
  const present = [];
  for (const original of originals) {
    if (await verify(original)) present.push(original);
  }
  for (const original of present) {
    await verify(key);
    armedDelete = root + '/' + original;
    try { await reader.removeExact(original); }
    catch { refuse('RETIRE_WRITE_UNKNOWN'); }
    finally { armedDelete = null; }
    if (await verify(original)) refuse('RETIRE_NOT_ABSENT');
  }
  await verify(key);
  return { status: 'HISTORICAL_EPOCH_KEEPER_ORIGINALS_ABSENT', keeperSlot, selectionSha256,
    bytes: primary.bytes, originalsAbsent: originals.length, deleted: present.length };
}
