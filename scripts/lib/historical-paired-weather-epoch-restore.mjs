import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { PROTECTED_PRIVATE_RUNTIME_POLICY } from '../protected-private-production-runtime.mjs';
import { createWeatherEpochR2ReadStorage, sharedWeatherEpochPartPath } from '../weather-state-epoch.mjs';
import { createR2PrivateReadDenialStorage } from './r2-private-read-denial-storage.mjs';
import { HISTORICAL_EPOCH_KEEPER_SLOTS, historicalEpochKeeperSelectionSha256,
  selectHistoricalEpochKeeperParts } from './historical-paired-weather-epoch-keeper.mjs';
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

// The rehearsal either signs a fresh request to the other original path
// or forwards the normal signed and anonymous reads to the physical keeper.
export function createHistoricalEpochVerificationStorage({
  archiveId, alternateArchiveId, partPairs, physicalKeeper = false, fetchImpl = globalThis.fetch,
  accountId = process.env.RAVRADAR_R2_ACCOUNT_ID, ...credentials
}) {
  if (!accountPattern.test(accountId ?? '') || !SHA256.test(archiveId ?? '') || !SHA256.test(alternateArchiveId ?? '')
    || archiveId === alternateArchiveId || !Array.isArray(partPairs) || partPairs.length === 0
    || (physicalKeeper && partPairs.length >= HISTORICAL_EPOCH_KEEPER_SLOTS.length)) refuse('PART_SCOPE');

  const origin = 'https://' + accountId + '.eu.r2.cloudflarestorage.com';
  const archiveRoot = 'bundles/sha256/' + archiveId;
  const catalogKey = archiveRoot + '.json.gz';
  const byPrimary = new Map();
  const byShared = new Map();
  for (const { primary, alternate } of partPairs) {
    if (!SHA256.test(primary?.sha256 ?? '') || primary.sha256 !== alternate?.sha256
      || !Number.isSafeInteger(primary.bytes) || primary.bytes < 1
      || primary.bytes > PROTECTED_PRIVATE_RUNTIME_POLICY.maximumArchivePartBytes
      || primary.bytes !== alternate.bytes || !archivePart(primary.path, archiveId, primary.sha256)
      || !archivePart(alternate.path, alternateArchiveId, primary.sha256)) refuse('PART_SCOPE');
    const sharedKey = sharedWeatherEpochPartPath(primary.sha256);
    if (byPrimary.has(primary.path) || byShared.has(sharedKey)) refuse('PART_SCOPE');
    const alternateUrl = new URL(rootPath + '/' + alternate.path, origin).href;
    const state = { primary, alternate, alternateUrl, simulatedAbsence: false,
      alternateVerified: false, anonymousProbeForwarded: false };
    byPrimary.set(primary.path, state);
    byShared.set(sharedKey, state);
  }
  const options = { ...credentials, accountId };
  const requireRead = (url, request) => {
    const target = new URL(url);
    if (target.origin !== origin || target.search || target.hash || target.username || target.password
      || request?.redirect !== 'manual' || !['HEAD', 'GET'].includes(request.method) || request.body !== undefined) {
      refuse('READ_ONLY');
    }
    return target;
  };
  function readAlternate({ alternate, alternateUrl }) {
    const reader = createR2PrivateReadDenialStorage({
      ...options, bucketId: bucket, maximumObjectBytes: alternate.bytes,
      bucketCeilingBytes: PRIVATE_WEATHER_PUBLICATION_POLICY.bucketCeilingBytes,
      fetchImpl(url, request) {
        if (requireRead(url, request).href !== alternateUrl || request.method !== 'GET'
          || !new Headers(request.headers).has('authorization')) refuse('ALTERNATE_SCOPE');
        return fetchImpl(url, request);
      },
    });
    return reader.download(alternate.path);
  }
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
      const primary = byPrimary.get(key);
      if (primary && signed) {
        if (primary.simulatedAbsence) refuse('REPEATED_ABSENCE');
        primary.simulatedAbsence = true;
        return new Response('<Error><Code>NoSuchKey</Code><Message>The specified key does not exist.</Message></Error>',
          { status: 404, headers: { 'content-type': 'application/xml' } });
      }
      const shared = byShared.get(key);
      if (shared) {
        if (!shared.simulatedAbsence) refuse('UNREQUESTED_ALTERNATE');
        if (signed) {
          if (shared.alternateVerified) refuse('REPEATED_ALTERNATE');
          if (physicalKeeper) {
            // The ordinary reader checks SHA and privacy, then its unchanged
            // materializer enforces the original catalog's exact part length.
            const response = await fetchImpl(url, request);
            shared.alternateVerified = response.ok;
            return response;
          }
          const bytes = await readAlternate(shared);
          if (bytes.length !== shared.primary.bytes || digest(bytes) !== shared.primary.sha256) refuse('ALTERNATE_DIGEST');
          shared.alternateVerified = true;
          return new Response(bytes, { headers: { 'content-length': String(bytes.length) } });
        }
        if (!shared.alternateVerified || shared.anonymousProbeForwarded || headers.get('range') !== 'bytes=0-0') {
          refuse('ANONYMOUS_SCOPE');
        }
        const response = await fetchImpl(physicalKeeper ? url : shared.alternateUrl, request);
        shared.anonymousProbeForwarded = true;
        return response;
      }
      if (key !== catalogKey && !archivePart(key, archiveId)) refuse('READ_ONLY');
      return fetchImpl(url, request);
    },
  });
  return { storage, assertAlternateUsed() {
    for (const state of byPrimary.values()) {
      if (!state.simulatedAbsence || !state.alternateVerified || !state.anonymousProbeForwarded) refuse('ALTERNATE_NOT_PROVED');
    }
  } };
}

export async function verifyHistoricalPairedEpochRestores({
  archives, scratchRoot, fetchImpl, asStored = false, physicalKeeper = false, keeperSlot = 'smallest',
}) {
  if (!path.isAbsolute(scratchRoot) || await fs.realpath(scratchRoot) !== scratchRoot
    || (await fs.readdir(scratchRoot)).length !== 0) refuse('SCRATCH_INVALID');
  if (asStored && (physicalKeeper || keeperSlot !== 'smallest')) refuse('MODE');
  // Both part inventories come from independently SHA-pinned catalogs.
  const [first, second] = archives;
  const forward = physicalKeeper ? selectHistoricalEpochKeeperParts(archives, keeperSlot) : [];
  if (!asStored && !physicalKeeper) {
    const identity = part => part.sha256 + ':' + part.bytes;
    const firstParts = new Map(first.parts.map(part => [identity(part), part]));
    const secondParts = new Map(second.parts.map(part => [identity(part), part]));
    for (const [key, primary] of firstParts) {
      const alternate = secondParts.get(key);
      if (alternate) forward.push({ primary, alternate });
    }
  }
  if (!asStored && forward.length === 0) refuse('NO_SHARED_PART');
  const reverse = forward.map(({ primary, alternate }) => ({ primary: alternate, alternate: primary }));
  const { withHistoricalPairedEpochSnapshotVerifier } = await import('./historical-paired-weather-epoch-snapshot.mjs');
  for (const [index, [archive, other, partPairs]] of [
    [first, second, forward], [second, first, reverse],
  ].entries()) {
    // Use the ordinary signed reader directly to verify genuine storage state after rotation.
    const alternateRead = asStored ? null : createHistoricalEpochVerificationStorage({
      archiveId: archive.pin.archiveId, alternateArchiveId: other.pin.archiveId, partPairs, fetchImpl, physicalKeeper,
    });
    const storage = alternateRead?.storage ?? createWeatherEpochR2ReadStorage({ archiveId: archive.pin.archiveId, fetchImpl });
    const archiveRoot = path.join(scratchRoot, 'archive-' + (index + 1));
    const verifyRoot = path.join(scratchRoot, 'verify-' + (index + 1));
    await fs.mkdir(verifyRoot, { mode: 0o700 });
    let phase = 'FROZEN_READER';
    try {
      await withHistoricalPairedEpochSnapshotVerifier({ scratchRoot: verifyRoot, observedAt: archive.pin.observedAt },
        async verifyOriginalSnapshot => {
          phase = 'ARCHIVE_MATERIALIZATION';
          const handle = await materializeWeatherStateEpochArchive({
            storage, archiveRoot, archiveId: archive.pin.archiveId,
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
          alternateRead?.assertAlternateUsed();
        });
    } catch (error) {
      console.error(JSON.stringify({ status: 'HISTORICAL_PAIRED_EPOCH_SCRATCH_RESTORE_REFUSED', archive: 159 + index, phase }));
      throw error;
    } finally {
      await fs.rm(archiveRoot, { recursive: true, force: true });
      await fs.rm(verifyRoot, { recursive: true, force: true });
    }
  }
  if (asStored) return { status: 'HISTORICAL_PAIRED_EPOCH_AS_STORED_RESTORES_VERIFIED',
    restoredArchives: archives.length, simulatedPrimaryAbsences: 0 };
  return { status: physicalKeeper ? 'HISTORICAL_PAIRED_EPOCH_PHYSICAL_KEEPER_RESTORES_VERIFIED'
    : 'HISTORICAL_PAIRED_EPOCH_SCRATCH_RESTORES_VERIFIED', restoredArchives: archives.length,
    sharedParts: forward.length, sharedPartBytes: forward.reduce((sum, { primary }) => sum + primary.bytes, 0),
    simulatedPrimaryAbsences: forward.length + reverse.length, newSharedObjectVerified: physicalKeeper,
    ...(physicalKeeper ? { keeperSlot, selectionSha256: historicalEpochKeeperSelectionSha256(forward) } : {}) };
}
