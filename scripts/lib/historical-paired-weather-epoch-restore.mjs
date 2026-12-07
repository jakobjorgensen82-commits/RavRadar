import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { PROTECTED_PRIVATE_RUNTIME_POLICY } from '../protected-private-production-runtime.mjs';
import { createWeatherEpochR2ReadStorage, sharedWeatherEpochPartPath } from '../weather-state-epoch.mjs';
import { createR2PrivateReadDenialStorage } from './r2-private-read-denial-storage.mjs';
import { PRIVATE_WEATHER_PUBLICATION_POLICY } from './operational-evidence-r2-slots.mjs';
import { assertVerifiedWeatherStateEpochArchive, materializeWeatherStateEpochArchive } from './weather-state-epoch-archive.mjs';

const SHA256 = /^[a-f0-9]{64}$/;
const accountPattern = /^[a-f0-9]{32}$/;
const bucket = PROTECTED_PRIVATE_RUNTIME_POLICY.bucketId;
const rootPath = '/' + bucket;
const archivePartPattern = /^bundles\/sha256\/([a-f0-9]{64})\/part-[0-9]{3}-([a-f0-9]{64})\.json\.gz\.part$/;
const digest = value => createHash('sha256').update(value).digest('hex');
const refuse = code => { throw new Error('HISTORICAL_EPOCH_RESTORE_' + code); };

function archivePart(pathname, archiveId, sha256) {
  const match = archivePartPattern.exec(pathname);
  return match && match[1] === archiveId && (sha256 === undefined || match[2] === sha256);
}

// Local fault injection only. The alternate physical part is read with a fresh
// signed request for its real key. An anonymous read checks that same real key.
export function createHistoricalEpochVerificationStorage({
  archiveId, alternateArchiveId, primary, alternate, fetchImpl = globalThis.fetch,
  accountId = process.env.RAVRADAR_R2_ACCOUNT_ID, ...credentials
}) {
  if (!accountPattern.test(accountId ?? '') || !SHA256.test(archiveId ?? '') || !SHA256.test(alternateArchiveId ?? '')
    || archiveId === alternateArchiveId || !SHA256.test(primary?.sha256 ?? '')
    || primary.sha256 !== alternate?.sha256 || !Number.isSafeInteger(primary.bytes)
    || primary.bytes < 1 || primary.bytes > PROTECTED_PRIVATE_RUNTIME_POLICY.maximumArchivePartBytes
    || primary.bytes !== alternate.bytes || !archivePart(primary.path, archiveId, primary.sha256)
    || !archivePart(alternate.path, alternateArchiveId, primary.sha256)) refuse('PART_SCOPE');

  const origin = 'https://' + accountId + '.eu.r2.cloudflarestorage.com';
  const archiveRoot = 'bundles/sha256/' + archiveId;
  const catalogKey = archiveRoot + '.json.gz';
  const alternateUrl = new URL(rootPath + '/' + alternate.path, origin);
  const sharedKey = sharedWeatherEpochPartPath(primary.sha256);
  const options = { ...credentials, accountId };
  const requireRead = (url, request) => {
    const target = new URL(url);
    if (target.origin !== origin || target.search || target.hash || target.username || target.password
      || request?.redirect !== 'manual' || !['HEAD', 'GET'].includes(request.method) || request.body !== undefined) {
      refuse('READ_ONLY');
    }
    return target;
  };
  const alternateStorage = createR2PrivateReadDenialStorage({
    ...options, bucketId: bucket, maximumObjectBytes: alternate.bytes,
    bucketCeilingBytes: PRIVATE_WEATHER_PUBLICATION_POLICY.bucketCeilingBytes,
    fetchImpl(url, request) {
      if (requireRead(url, request).href !== alternateUrl.href || request.method !== 'GET'
        || !new Headers(request.headers).has('authorization')) refuse('ALTERNATE_SCOPE');
      return fetchImpl(url, request);
    },
  });
  let simulatedAbsence = false;
  let alternateVerified = false;
  let anonymousProbeForwarded = false;
  const storage = createWeatherEpochR2ReadStorage({
    ...options, archiveId, async fetchImpl(url, request) {
      const target = requireRead(url, request);
      if (request.method === 'HEAD') {
        if (target.pathname !== rootPath) refuse('READ_ONLY');
        return fetchImpl(url, request);
      }
      if (!target.pathname.startsWith(rootPath + '/')) refuse('READ_ONLY');
      const key = target.pathname.slice(rootPath.length + 1);
      const headers = new Headers(request.headers);
      const signed = headers.has('authorization');
      if (key === primary.path && signed) {
        if (simulatedAbsence) refuse('REPEATED_ABSENCE');
        simulatedAbsence = true;
        return new Response('<Error><Code>NoSuchKey</Code><Message>The specified key does not exist.</Message></Error>',
          { status: 404, headers: { 'content-type': 'application/xml' } });
      }
      if (key === sharedKey) {
        if (!simulatedAbsence) refuse('UNREQUESTED_ALTERNATE');
        if (signed) {
          if (alternateVerified) refuse('REPEATED_ALTERNATE');
          const bytes = await alternateStorage.download(alternate.path);
          if (bytes.length !== primary.bytes || digest(bytes) !== primary.sha256) refuse('ALTERNATE_DIGEST');
          alternateVerified = true;
          return new Response(bytes, { headers: { 'content-length': String(bytes.length) } });
        }
        if (!alternateVerified || anonymousProbeForwarded || headers.get('range') !== 'bytes=0-0') {
          refuse('ANONYMOUS_SCOPE');
        }
        const response = await fetchImpl(alternateUrl.href, request);
        anonymousProbeForwarded = true;
        return response;
      }
      if (key !== catalogKey && !archivePart(key, archiveId)) refuse('READ_ONLY');
      return fetchImpl(url, request);
    },
  });
  return { storage, assertAlternateUsed() {
    if (!simulatedAbsence || !alternateVerified || !anonymousProbeForwarded) refuse('ALTERNATE_NOT_PROVED');
  } };
}

export async function verifyHistoricalPairedEpochRestores({ archives, scratchRoot, fetchImpl }) {
  if (!path.isAbsolute(scratchRoot) || await fs.realpath(scratchRoot) !== scratchRoot
    || (await fs.readdir(scratchRoot)).length !== 0) refuse('SCRATCH_INVALID');
  // Both part inventories come from independently SHA-pinned catalogs.
  const [first, second] = archives;
  const keyed = new Map(second.parts.map(item => [item.sha256 + ':' + item.bytes, item]));
  const shared = [...first.parts].sort((a, b) => b.bytes - a.bytes || a.path.localeCompare(b.path))
    .find(item => keyed.has(item.sha256 + ':' + item.bytes));
  if (!shared) refuse('NO_SHARED_PART');
  const counterpart = keyed.get(shared.sha256 + ':' + shared.bytes);
  const { withHistoricalPairedEpochSnapshotVerifier } = await import('./historical-paired-weather-epoch-snapshot.mjs');
  for (const [index, [archive, other, primary, alternate]] of [
    [first, second, shared, counterpart], [second, first, counterpart, shared],
  ].entries()) {
    const alternateRead = createHistoricalEpochVerificationStorage({
      archiveId: archive.pin.archiveId, alternateArchiveId: other.pin.archiveId, primary, alternate, fetchImpl,
    });
    const archiveRoot = path.join(scratchRoot, 'archive-' + (index + 1));
    const verifyRoot = path.join(scratchRoot, 'verify-' + (index + 1));
    await fs.mkdir(verifyRoot, { mode: 0o700 });
    let phase = 'FROZEN_READER';
    try {
      await withHistoricalPairedEpochSnapshotVerifier({ scratchRoot: verifyRoot, observedAt: archive.pin.observedAt },
        async verifyOriginalSnapshot => {
          phase = 'ARCHIVE_MATERIALIZATION';
          const handle = await materializeWeatherStateEpochArchive({
            storage: alternateRead.storage, archiveRoot, archiveId: archive.pin.archiveId,
            archiveCatalogSha256: archive.pin.catalogSha256, targetReferenceAt: archive.pin.target,
            verifyOriginalSnapshot: async function verifyArchivedOriginals(snapshot) {
              phase = 'ORIGINAL_VERIFICATION';
              const result = await verifyOriginalSnapshot(snapshot);
              phase = 'ARCHIVE_MATERIALIZATION';
              return result;
            },
          });
          assertVerifiedWeatherStateEpochArchive(handle);
          phase = 'ALTERNATE_READBACK';
          alternateRead.assertAlternateUsed();
        });
    } catch (error) {
      console.error(JSON.stringify({ status: 'HISTORICAL_PAIRED_EPOCH_SCRATCH_RESTORE_REFUSED', archive: 159 + index, phase }));
      throw error;
    } finally {
      await fs.rm(archiveRoot, { recursive: true, force: true });
      await fs.rm(verifyRoot, { recursive: true, force: true });
    }
  }
  return { status: 'HISTORICAL_PAIRED_EPOCH_SCRATCH_RESTORES_VERIFIED', restoredArchives: archives.length,
    sharedPartBytes: shared.bytes, simulatedPrimaryAbsences: archives.length, newSharedObjectVerified: false };
}
