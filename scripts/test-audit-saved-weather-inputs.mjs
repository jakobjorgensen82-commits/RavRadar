import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { gzipSync } from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { auditSavedWeatherInputs, auditProtectedBaselineComponentFallback, auditProtectedAcceptedDmiCurrentOriginal,
  auditVoersaaWaterLevelTrace, createReadOnlySavedWeatherClients,
  measureSavedCurrentContexts, measureSavedNativeProofAvailability, withoutSavedAuditSecrets,
  indexSavedRawManifest, measureSavedRawCaptureMatches, inspectSavedRawFileInventory,
  canonicalSavedDmiOriginalCapture, acceptedCurrentRawCaptureFailure,
  savedAuditProgressAuthenticationCode, CURRENT586_ENDPOINT_AUDIT,
  CURRENT586_CACHED_ORIGINAL_AUDIT, COMPACT_429_ARCHIVE_428, compactArchiveMemberCounts,
  verifyCompact429ArchiveSource, inspectCompactArchiveBucket, auditHistoricalPairedEpochCatalogs,
  auditCompactArchiveLifecycle, auditHistoricalKeeperLifecycle, readHistoricalCatalogLocatorReceipt } from './audit-saved-weather-inputs.mjs';
import { WEATHER_STATE_EPOCH_PUBLIC_FILES } from './lib/weather-state-epoch-archive.mjs';
import { createHistoricalEpochVerificationStorage } from './lib/historical-paired-weather-epoch-restore.mjs';
import { DMI_PRODUCER_JOB } from './lib/terminal-dmi-cache.mjs';
import { COMPACT_429_ARCHIVE, COMPACT_462_ARCHIVE, LEGACY_COMPACT_PROGRESS_CIPHER_BYTES, LEGACY_COMPACT_PROGRESS_KEY,
  readSealedLegacyCompactProgress } from './lib/legacy-compact-weather-progress.mjs';
import { cachedCoherentOriginalFailureCode } from './lib/prove-cached-coherent-current-originals.mjs';
import {VOERSAA_WATER_TRACE_TARGETS,VOERSAA_WATER_TRACE_CONTRACTS,VOERSAA_WATER_TRACE_TIMES,openVoersaaWaterTrace,sealVoersaaWaterTrace,validateVoersaaWaterTraceReport,sealVoersaaWaterTraceForRecipient,openVoersaaWaterTraceForRecipient,VOERSAA_WATER_TRACE_RECIPIENT_SPKI_SHA256} from './lib/voersaa-water-level-trace.mjs';
import {buildWaterSourceForecastIndex,applyWaterSourceRouting,packWaterSourceForecastContinuity} from './lib/water-source-forecast-routing.mjs';
import {dmiWaterSourceFixture} from './test-helpers/dmi-water-source-fixture.mjs';
import { createPrivateProductionRuntimeBundle } from './private-production-runtime-bundle.mjs';
import { buildProtectedPrivateRuntimeArchive, PROTECTED_PRIVATE_RUNTIME_POLICY as policy } from './protected-private-production-runtime.mjs';
import { PRIVATE_RUNTIME_BASE_FILES, PRIVATE_WEATHER_COMPONENT_FILES } from './lib/private-weather-component-inventory.mjs';
import { buildPrivateWeatherComponentPack } from './lib/private-weather-component-pack.mjs';
import { weatherComponentProgressCache, WEATHER_PROGRESS_CIPHER_PATH } from './weather-component-progress-cache.mjs';
import { inspectDmiForecastFile } from './lib/dmi-forecast-file.mjs';
import { packDmiPartContinuity } from './lib/dmi-part-continuity.mjs';
import { DMI_FORECAST_HOURS, buildDmiForecastHourly, inspectDmiNativeGridSampling, sameNativeIdentity } from './lib/dmi-forecast-store.mjs';
import { dmiExpectedIdentityForPart, dmiOriginalWireIdentityMatchesCentralIdentity } from './lib/ravscore-production-adapters.mjs';
import { ravScoreModelBinding } from '../js/core/ravscore-model-contract.js';
import { diagnoseCurrent586SelectedEndpoints, buildRavScoreRawCurrentRetention } from './plan-ravscore-current-history.mjs';
import { buildIntegratedPartScoreSeries } from './lib/ravscore-integrated-runtime.mjs';
import { discoverCommittedCoherentOriginalBootstrap } from './lib/coherent-current-original-bootstrap.mjs';
import { inverseCurrent586EndpointDiagnosticTestInput, CURRENT586_ENDPOINT_DIAGNOSTIC_TEST_REVIEW,
  inverseCurrent586IdentityRefinementTestInput, CURRENT586_IDENTITY_REFINEMENT_TEST_REVIEW,
  inverseCurrent586SharedProjectionExportTestInput, CURRENT586_SHARED_PROJECTION_EXPORT_TEST_REVIEW,
  inverseNationalCoherentWorkTestInput } from './lib/alternative-c-caller-test-input.mjs';
import { buildCurrentSupplyMemory } from '../js/core/ravscore-current-supply-memory.js';
import { spawnSync } from 'node:child_process';
import { summarizeSealedCurrentPart, summarizeSealedCurrentNationalParts, validateSealedCurrentSourceTarget,
  SEALED_CURRENT_SOURCE_TARGET as sealedTarget } from './audit-sealed-current-source.mjs';
// The new fixed package has its own immutable target; keep old audit tests intact.
await import('./test-sealed-arrow-score-audit.mjs');

const repositoryRoot = fileURLToPath(new URL('../', import.meta.url));
const credentials = { supabaseUrl: 'https://storage.example.test', serviceRoleKey: 'sb_secret_synthetic-never-real',
  accountId: 'a'.repeat(32), accessKeyId: 'synthetic-access', secretAccessKey: 'synthetic-secret' };
const pointerUrl = `${credentials.supabaseUrl}/rest/v1/admin_documents?document_key=eq.${policy.documentKey}&select=document_key,payload,version&limit=2`;
const encryptionKey = Buffer.alloc(32, 52).toString('base64');
const repository = 'owner/synthetic';
const progressSource = '123456-1';
const progressCacheKey = `weather-private-progress-encrypted-v2-Linux-main-${progressSource}`;

test('compact archive comparison requires the exact original path, length and digest', () => {
  const member = (relativePath, bytes, sha256) => ({ relativePath, bytes, sha256 });
  const members = [member('same', 2, 'a'), member('length', 4, 'b'), member('content', 5, 'c'), member('absent', 2, 'd')];
  const inventory = files => new Map(files.map(file => [file.relativePath, file]));
  const archive = inventory([members[0], member('length', 5, 'b'), member('content', 5, 'd'), member('renamed', 2, 'd')]);
  assert.deepEqual(compactArchiveMemberCounts(members, archive),
    { total: 4, identical: 1, different: 2, absent: 1, unprovedPaths: ['length', 'content', 'absent'] });
  assert.deepEqual(compactArchiveMemberCounts(members, inventory([...members, member('extra', 1, 'e')])),
    { total: 4, identical: 4, different: 0, absent: 0, unprovedPaths: [] });
  assert.throws(() => compactArchiveMemberCounts([], archive), /COMPACT_OVERLAP_EMPTY_MEMBERS/);
});

test('compact archive bucket audit uses signed listing pages and reports only category totals', async () => {
  const credentials = { accountId: 'a'.repeat(32), accessKeyId: 'fixture-key', secretAccessKey: 'fixture-secret' };
  const bundle = 'a'.repeat(64), part = 'b'.repeat(64);
  const entries = [[`bundles/sha256/${bundle}/part-000-${part}.json.gz.part`, 11],
    [`bundles/sha256/${bundle}/part-001-${part}.json.gz.part`, 13],
    ['operational-evidence/compact-progress-preservation/v1/part-0.bin', 17],
    ['operational-evidence/weather-archive-upload/v1.json', 3], ['another-private-key', 19]];
  const page = (rows, token) => new Response(`<ListBucketResult><KeyCount>${rows.length}</KeyCount>`
    + `<IsTruncated>${Boolean(token)}</IsTruncated>${token ? `<NextContinuationToken>${token}</NextContinuationToken>` : ''}`
    + rows.map(([key, bytes]) => `<Contents><Key>${key}</Key><Size>${bytes}</Size></Contents>`).join('')
    + '</ListBucketResult>');
  const tokens = [];
  const output = await inspectCompactArchiveBucket({ ...credentials, fetchImpl: async (url, request) => {
    assert.equal(request.method, 'GET');
    assert.equal(request.body, undefined);
    assert.match(new Headers(request.headers).get('authorization'), /^AWS4-HMAC-SHA256 /);
    const token = new URL(url).searchParams.get('continuation-token');
    tokens.push(token);
    return token ? page(entries.slice(2)) : page(entries.slice(0, 2), 'next');
  }});
  assert.deepEqual(tokens, [null, 'next']);
  assert.deepEqual(output, { usedBytes: 63, objectCount: 5, weatherArchiveGroups: 1,
    largestWeatherArchiveGroupBytes: 24, categories: { weatherArchives: { objects: 2, bytes: 24 },
      compactArchive: { objects: 1, bytes: 17 }, operationalEvidence: { objects: 1, bytes: 3 },
      other: { objects: 1, bytes: 19 } },
    sharedParts: { listedPartIdentities: 0, additionalListedCopyBytes: 0, pairs: 0,
      verifiedBytes: 0, unverifiedPairs: 0 } });
  await assert.rejects(inspectCompactArchiveBucket({ ...credentials, fetchImpl: async () => page([entries[0], entries[0]]) }),
    /COMPACT_BUCKET_LISTING_INVALID/);
});

test('compact archive bucket audit confirms shared bytes only after both groups match the part hash', async () => {
  const credentials = { accountId: 'a'.repeat(32), accessKeyId: 'fixture-key', secretAccessKey: 'fixture-secret' };
  const same = Buffer.from('archive content');
  const hash = crypto.createHash('sha256').update(same).digest('hex');
  const part = (group, index) => `bundles/sha256/${group.repeat(64)}/part-${index}-${hash}.json.gz.part`;
  const first = part('a', '000'), alsoFirst = part('a', '003'), second = part('b', '011'), third = part('c', '014');
  const catalog = `bundles/sha256/${hash}.json.gz`;
  const keys = [first, alsoFirst, second, third, catalog];
  const audit = async change => {
    const reads = [];
    const result = await inspectCompactArchiveBucket({ ...credentials, fetchImpl: async (url, request) => {
      assert.equal(request.method, 'GET');
      assert.equal(request.body, undefined);
      assert.match(new Headers(request.headers).get('authorization'), /^AWS4-HMAC-SHA256 /);
      const target = new URL(url);
      if (target.searchParams.get('list-type') === '2') return new Response(
        `<ListBucketResult><KeyCount>${keys.length}</KeyCount><IsTruncated>false</IsTruncated>`
        + keys.map(key => `<Contents><Key>${key}</Key><Size>${same.length}</Size></Contents>`).join('')
        + '</ListBucketResult>');
      const key = target.pathname.split('/').slice(2).join('/');
      reads.push(key);
      return new Response(key === change ? Buffer.alloc(same.length) : same);
    }});
    assert.deepEqual(reads, [alsoFirst, second]);
    assert.ok(!JSON.stringify(result).includes(hash));
    return result.sharedParts;
  };
  assert.deepEqual(await audit(null), { listedPartIdentities: 1, additionalListedCopyBytes: 2 * same.length,
    pairs: 1, verifiedBytes: same.length, unverifiedPairs: 0 });
  assert.deepEqual(await audit(second), { listedPartIdentities: 1, additionalListedCopyBytes: 2 * same.length,
    pairs: 1, verifiedBytes: 0, unverifiedPairs: 1 });
});

test('weather archive lifecycle reads only fixed EU metadata and handles matching expiry', async () => {
  const { sharedWeatherEpochPartPath } = await import('./weather-state-epoch.mjs');
  const key = sharedWeatherEpochPartPath('2'.repeat(64));
  const accountId = 'a'.repeat(32);
  const token = 'fixed-test-token';
  const expire = prefix => ({ enabled: true, conditions: { prefix },
    deleteObjectsTransition: { condition: { type: 'Age', maxAge: 86400 } } });
  const inspect = (rules, status = 200, expirationHeaderPresent = false) => auditHistoricalKeeperLifecycle({
    accountId, token, expirationHeaderPresent,
    async fetchImpl(url, request) {
      assert.equal(url, 'https://api.cloudflare.com/client/v4/accounts/' + accountId
        + '/r2/buckets/ravradar-private-production-runtime/lifecycle');
      assert.equal(request.method, 'GET');
      assert.equal(request.redirect, 'error');
      assert.equal(request.body, undefined);
      const headers = new Headers(request.headers);
      assert.equal(headers.get('cf-r2-jurisdiction'), 'eu');
      assert.equal(headers.get('authorization'), 'Bearer ' + token);
      return Response.json({ success: true, errors: [], result: { rules } }, { status });
    },
  });
  const compact = (rules, snapshotKey = COMPACT_429_ARCHIVE.snapshotKey) => auditCompactArchiveLifecycle({ snapshotKey,
    accountId, token, fetchImpl: async (url, request) => {
    assert.equal(new URL(url).pathname, '/client/v4/accounts/' + accountId + '/r2/buckets/ravradar-private-production-runtime/lifecycle');
    assert.equal(request.method, 'GET');
    assert.equal(request.body, undefined);
    return Response.json({ success: true, errors: [], result: { rules } });
  } });
  for (const prefix of ['', 'operational-evidence/', COMPACT_429_ARCHIVE.prefix + '/part-2.bin']) {
    assert.equal((await compact([expire(prefix)])).status, 'HISTORICAL_EPOCH_KEEPER_EXPIRATION_PRESENT');
  }
  assert.equal((await compact([expire('bundles/'), expire('operational-evidence/compact-progress-preservation/v1/part-0.bin')])).status,
    'HISTORICAL_EPOCH_KEEPER_EXPIRATION_CLEAR');
  const transition = prefix => ({ enabled: true, conditions: { prefix },
    storageClassTransitions: [{ condition: { type: 'Age', maxAge: 86400 }, storageClass: 'InfrequentAccess' }] });
  assert.equal((await compact([transition('operational-evidence/')])).status, 'COMPACT_429_STORAGE_CLASS_TRANSITION_PRESENT');
  assert.equal((await compact([transition('operational-evidence/')], COMPACT_462_ARCHIVE.snapshotKey)).status,
    'COMPACT_462_STORAGE_CLASS_TRANSITION_PRESENT');
  assert.equal((await compact([transition('bundles/')])).status, 'HISTORICAL_EPOCH_KEEPER_EXPIRATION_CLEAR');
  assert.equal((await compact([{ ...transition(''), storageClassTransitions: { unknown: true } }])).status,
    'HISTORICAL_EPOCH_LIFECYCLE_UNVERIFIED');
  assert.equal((await compact([expire(COMPACT_462_ARCHIVE.prefix + '/part-2.bin')], COMPACT_462_ARCHIVE.snapshotKey)).status,
    'HISTORICAL_EPOCH_KEEPER_EXPIRATION_PRESENT');
  assert.equal((await compact([expire(COMPACT_429_ARCHIVE.prefix + '/')], COMPACT_462_ARCHIVE.snapshotKey)).status,
    'HISTORICAL_EPOCH_KEEPER_EXPIRATION_CLEAR');
  assert.throws(() => compact([], 'weather-private-progress-encrypted-v3-Linux-main-89-1'), /COMPACT_ARCHIVE_LIFECYCLE_SCOPE/);
  const stable = await inspect([expire('unrelated/'), { ...expire(''), enabled: false },
    { enabled: true, conditions: {}, abortMultipartUploadsTransition: {
      condition: { type: 'Age', maxAge: 604800 },
    } }]);
  assert.deepEqual(stable, { status: 'HISTORICAL_EPOCH_KEEPER_EXPIRATION_CLEAR', couldExpireKeeper: false,
    expirationHeaderPresent: false, rules: 3 });
  for (const prefix of ['', 'bundles/', key]) {
    assert.equal((await inspect([expire(prefix)])).status, 'HISTORICAL_EPOCH_KEEPER_EXPIRATION_PRESENT');
  }
  assert.equal((await inspect([{ ...expire(''), conditions: {} }])).status,
    'HISTORICAL_EPOCH_KEEPER_EXPIRATION_PRESENT');
  assert.deepEqual(await inspect([], 200, true), { status: 'HISTORICAL_EPOCH_KEEPER_EXPIRATION_PRESENT',
    couldExpireKeeper: false, expirationHeaderPresent: true, rules: 0 });
  await assert.rejects(auditHistoricalKeeperLifecycle({ accountId, token }), /HISTORICAL_EPOCH_KEEPER_READBACK/);

  const unverified = (reason, httpStatus) =>
    ({ status: 'HISTORICAL_EPOCH_LIFECYCLE_UNVERIFIED', httpStatus, reason });
  const inspectResponse = fetchImpl =>
    auditHistoricalKeeperLifecycle({ accountId, token, expirationHeaderPresent: false, fetchImpl });
  assert.deepEqual(await inspect([expire('')], 403), unverified('HTTP_STATUS', 403));
  assert.deepEqual(await inspect(null), unverified('RULES_UNAVAILABLE', 200));
  assert.deepEqual(await inspectResponse(async () => Response.json({ success: true, errors: [], result: {} })),
    unverified('RULES_UNAVAILABLE', 200));
  for (const conditions of [null, undefined, [], { prefix: null }, { prefix: '', otherFilter: true }]) {
    assert.deepEqual(await inspect([{ ...expire(''), conditions }]), unverified('INVALID_RULE', 200));
  }
  assert.deepEqual(await inspectResponse(async () => { throw new Error('redacted request error'); }),
    unverified('REQUEST_FAILED', null));
  assert.deepEqual(await inspectResponse(async () => new Response(null)), unverified('BODY_UNREADABLE', 200));
  assert.deepEqual(await inspectResponse(async () => new Response('x'.repeat(1024 * 1024 + 1))),
    unverified('BODY_UNREADABLE', 200));
  assert.deepEqual(await inspectResponse(async () => new Response('redacted response')),
    unverified('INVALID_JSON', 200));
  assert.deepEqual(await inspectResponse(async () => Response.json({ success: false, errors: ['redacted response'] })),
    unverified('INVALID_ENVELOPE', 200));
});

test('AS-STORED requires the exact durable locator receipt and rejects missing or altered data', () => {
  const unrelated = Buffer.from(JSON.stringify({
    schema: 'ravradar-private-historical-epoch-locator-escrow-v1',
    repository: 'jakobjorgensen82-commits/RavRadar', retainedArchives: [{ number: 159 }, { number: 160 }],
  })).toString('base64');
  for (const credential of [undefined, '', {}, unrelated, 'A'.repeat(5_468), unrelated + '\n']) {
    assert.throws(() => readHistoricalCatalogLocatorReceipt(credential),
      { message: 'HISTORICAL_EPOCH_LOCATORS_INVALID' });
  }
});

test('historical paired epoch audit binds both complete catalogs and reports only physical size matches', async () => {
  const sha = value => crypto.createHash('sha256').update(value).digest('hex');
  const bBody = Buffer.alloc(73, 5);
  const wirePart = value => Buffer.from(value.slice(0, 17));
  const orderedJson = value => JSON.stringify(value, (_key, item) => item && typeof item === 'object' && !Array.isArray(item)
    ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item);
  function fixture(number, run, job, target, checkpoint = 'fixed checkpoint') {
    const originalBObjects = [{ index: 0, objectPath: 'fixture-original-pointer', objectBytes: bBody.length, objectSha256: sha(bBody) }];
    const originalFiles = ['original-S.json', ...WEATHER_STATE_EPOCH_PUBLIC_FILES].sort().map(relativePath => ({
      role: relativePath === 'original-S.json' ? 'checkpoint' : 'public-snapshot', relativePath, bytes: 11,
      sha256: sha(relativePath === 'original-S.json' ? checkpoint : relativePath),
    }));
    const source = { originalPointerRow: { version: 5 }, originalFileDigests: [], checkpointVersion: 7,
      checkpointDocumentKey: 'fixture-only', publicPackReference: { sha256: sha('fixture public pack') } };
    const identity = { schemaVersion: 1, kind: 'RAVRADAR_WEATHER_STATE_EPOCH_ARCHIVE', admission: 'NO_ADMISSION',
      targetReferenceAt: target.replace('Z', '.000Z'), source, originalBObjects, originalFiles };
    const archiveId = sha(orderedJson(identity));
    const root = 'bundles/sha256/' + archiveId;
    const partPath = (index, digest) => root + '/part-' + String(index).padStart(3, '0') + '-' + digest + '.json.gz.part';
    const bObjects = [{ ...originalBObjects[0], localFile: 'original-b-000.part',
      archivedObjectPath: partPath(0, originalBObjects[0].objectSha256) }];
    const files = originalFiles.map((original, index) => {
      const digest = sha(wirePart(original.sha256));
      return { ...original, localFile: 'original-file-' + String(index).padStart(3, '0') + '.bin',
        encoding: 'GZIP_CHUNKS_OF_EXACT_ORIGINAL_BYTES', chunks: [{ objectPath: partPath(index + 1, digest),
          bytes: 17, sha256: digest, rawBytes: original.bytes, rawSha256: original.sha256 }] };
    });
    const compressed = gzipSync(orderedJson({ ...identity, archiveId, bObjects, files }));
    return { pin: { kind: 'AUTHENTICATED_GH_HISTORICAL_WEATHER_EPOCH_LOCATOR_V1', number, run, job, attempt: 1,
      target, archiveId, catalogSha256: sha(compressed) }, compressed, catalogKey: root + '.json.gz',
      keeperSha: files[0].chunks[0].sha256,
      keeperBodies: new Map([[sha(bBody), bBody], ...files.map(file => [file.chunks[0].sha256, wirePart(file.sha256)])]),
      parts: [[bObjects[0].archivedObjectPath, originalBObjects[0].objectBytes],
        ...files.map(file => [file.chunks[0].objectPath, file.chunks[0].bytes])] };
  }
  const first = fixture(159, 38877518847, 116899764278, '2026-10-16T09:00:00Z');
  const second = fixture(160, 38885455059, 116925602179, '2026-10-16T10:00:00Z');
  const credentialFixture = { accountId: 'a'.repeat(32), accessKeyId: 'test-key', secretAccessKey: 'test-secret' };
  const calls = [];
  const { sharedWeatherEpochPartPath } = await import('./weather-state-epoch.mjs');
  const keeperBodies = new Map([...first.keeperBodies].map(([digest, bytes]) => [sharedWeatherEpochPartPath(digest), bytes]));
  const invoke = async (second, pins = [first.pin, second.pin], checkKeeper = false, keeperSlot = 'smallest') => {
    const sizes = new Map([[first.catalogKey, first.compressed.length], [second.catalogKey, second.compressed.length],
      ...first.parts, ...second.parts.slice(1)]);
    sizes.set(second.parts[1][0], 18);
    return auditHistoricalPairedEpochCatalogs({ ...credentialFixture, pins, checkKeeper, keeperSlot, async fetchImpl(url, request) {
      assert.equal(request.method, 'GET');
      assert.equal(request.redirect, 'manual');
      assert.equal(request.body, undefined);
      const target = new URL(url);
      const signed = new Headers(request.headers).has('authorization');
      if (target.searchParams.get('list-type') === '2') {
        calls.push('listing');
        assert.ok(signed);
        return new Response('<ListBucketResult><IsTruncated>false</IsTruncated>' + [...sizes].map(([key, bytes]) => '<Contents><Key>' + key + '</Key><Size>' + bytes + '</Size></Contents>').join('') + '</ListBucketResult>');
      }
      const key = target.pathname.split('/').slice(2).join('/');
      if (checkKeeper && keeperBodies.has(key)) {
        assert.ok(signed);
        calls.push('keeper');
        const headers = key === sharedWeatherEpochPartPath(first.keeperSha) ? { 'x-amz-expiration': 'fixed-test-expiration' } : {};
        return new Response(keeperBodies.get(key), { headers });
      }
      const item = [first, second].find(archive => archive.catalogKey === key);
      assert.ok(item, 'Part payloads are outside the read-only catalog qualification');
      calls.push(signed ? 'catalog' : 'denial');
      return signed ? new Response(item.compressed) : new Response(null, { status: 403 });
    } });
  };
  const output = await invoke(second);
  assert.deepEqual(calls, ['catalog', 'denial', 'catalog', 'denial', 'listing']);
  assert.deepEqual(output.originals, { sourceMatches: true, bundleMatches: true, checkpointMatches: true,
    publicSnapshotMatches: true });
  assert.deepEqual(output.archive159, { catalogSizeMatches: true, parts: 8, sizeMatches: 8, missing: 0, sizeMismatches: 0 });
  assert.deepEqual(output.archive160, { catalogSizeMatches: true, parts: 8, sizeMatches: 6, missing: 1, sizeMismatches: 1 });
  assert.deepEqual(output.sharedCatalogParts, { parts: 8, bytes: 192 });
  assert.deepEqual(output.sharedListedParts, { parts: 6, bytes: 102 });
  const retention = await invoke(second, undefined, true);
  assert.match(retention.keeper.selectionSha256, /^[a-f0-9]{64}$/);
  assert.deepEqual({ ...retention.keeper, selectionSha256: undefined },
    { bytes: 17, parts: 1, keeperSlot: 'smallest', expirationHeaderPresent: true, selectionSha256: undefined });
  assert.deepEqual(retention.sharedListedPartSizesLargestFirst, Array(6).fill(17));
  assert.equal(calls.at(-1), 'keeper');
  assert.ok(!JSON.stringify(retention).includes(first.keeperSha));
  const cumulative = await invoke(second, undefined, true, 'largest-2');
  assert.deepEqual({ ...cumulative.keeper, selectionSha256: undefined },
    { bytes: 90, parts: 2, keeperSlot: 'largest-2', expirationHeaderPresent: true, selectionSha256: undefined });
  assert.deepEqual(calls.slice(-2), ['keeper', 'keeper']);
  assert.notEqual(cumulative.keeper.selectionSha256, retention.keeper.selectionSha256);
  const displayed = JSON.stringify(output);
  for (const secret of [first.pin.archiveId, second.pin.catalogSha256, 'fixture-original-pointer', 'original-S.json'])
    assert.ok(!displayed.includes(secret));
  const changed = await invoke(fixture(160, 38885455059, 116925602179, '2026-10-16T10:00:00Z', 'different checkpoint'));
  assert.equal(changed.originals.checkpointMatches, false);
  assert.equal(changed.originals.publicSnapshotMatches, true);
  await assert.rejects(invoke(second, [first.pin, { ...second.pin, catalogSha256: '0'.repeat(64) }]), /HISTORICAL_EPOCH_CATALOG_DIGEST/);
  const before = calls.length;
  await assert.rejects(invoke(second, [first.pin, { ...second.pin, attempt: 2 }]), /HISTORICAL_EPOCH_SCOPE/);
  assert.equal(calls.length, before);
});


test('historical epoch scratch fallback signs the actual alternate key and preserves its anonymous refusal', async () => {
  const part = Buffer.from('archive bytes');
  const digest = crypto.createHash('sha256').update(part).digest('hex');
  const primaryId = 'c'.repeat(64), alternateId = 'd'.repeat(64);
  const primary = { path: 'bundles/sha256/' + primaryId + '/part-001-' + digest + '.json.gz.part',
    sha256: digest, bytes: part.length };
  const alternate = { ...primary, path: primary.path.replace(primaryId, alternateId) };
  const nextPart = Buffer.from('second distinct part');
  const nextSha = crypto.createHash('sha256').update(nextPart).digest('hex');
  const nextPrimary = { path: primary.path.replace('part-001-' + digest, 'part-002-' + nextSha),
    sha256: nextSha, bytes: nextPart.length };
  const nextAlternate = { ...nextPrimary, path: nextPrimary.path.replace(primaryId, alternateId) };
  const pairs = [{ primary, alternate }, { primary: nextPrimary, alternate: nextAlternate }];
  function exercise({ payload = part, anonymousStatus = 403, partPairs = pairs } = {}) {
    const calls = [];
    const storage = createHistoricalEpochVerificationStorage({
      archiveId: primaryId, alternateArchiveId: alternateId, partPairs,
      accountId: 'a'.repeat(32), accessKeyId: 'fixture-key', secretAccessKey: 'fixture-secret', delayImpl: async () => {},
      async fetchImpl(url, request) {
        const target = new URL(url), signed = new Headers(request.headers).has('authorization');
        const wanted = [alternate, nextAlternate].find(item => target.pathname === '/' + policy.bucketId + '/' + item.path);
        assert.ok(wanted);
        assert.equal(request.method, 'GET');
        assert.equal(request.body, undefined);
        assert.equal(request.redirect, 'manual');
        calls.push([wanted.path, signed ? 'real-signed-alternate-get' : 'real-anonymous-alternate-get']);
        return signed ? new Response(wanted === alternate ? payload : nextPart) : new Response(null, { status: anonymousStatus });
      },
    });
    return { ...storage, calls };
  }

  const valid = exercise();
  assert.throws(valid.assertAlternateUsed, /ALTERNATE_NOT_PROVED/);
  assert.deepEqual(await valid.storage.download(primary.path), part);
  assert.throws(valid.assertAlternateUsed, /ALTERNATE_NOT_PROVED/, 'One restored part cannot verify both');
  assert.deepEqual(await valid.storage.download(nextPrimary.path), nextPart);
  valid.assertAlternateUsed();
  assert.deepEqual(valid.calls, [alternate.path, nextAlternate.path].flatMap(key => [
    [key, 'real-signed-alternate-get'], [key, 'real-anonymous-alternate-get'],
  ]));
  assert.throws(() => exercise({ partPairs: [pairs[0], pairs[0]] }), /PART_SCOPE/);
  await assert.rejects(valid.storage.download(primary.path), error => error.cause?.message === 'HISTORICAL_EPOCH_RESTORE_REPEATED_ABSENCE');

  const corrupt = exercise({ payload: Buffer.alloc(part.length, 23) });
  await assert.rejects(corrupt.storage.download(primary.path), error => error.cause?.message === 'HISTORICAL_EPOCH_RESTORE_ALTERNATE_DIGEST');
  assert.ok(corrupt.calls.length > 0);
  assert.ok(corrupt.calls.every(([key, kind]) => key === alternate.path && kind === 'real-signed-alternate-get'));
  const publicCopy = exercise({ anonymousStatus: 206 });
  await assert.rejects(publicCopy.storage.download(primary.path), /WEATHER_STATE_EPOCH_ARCHIVE_REQUIRED/);
});

test('compact #429 lookup binds the exact completed producer job and cache before access', async () => {
  const pin = COMPACT_429_ARCHIVE_428, source = '/actions/runs/' + pin.runId + '/attempts/1';
  const repository = { full_name: pin.repository };
  const stock = { total_count: 1, actions_caches: [{ id: pin.cacheId, key: pin.key, ref: 'refs/heads/main',
    version: 'a'.repeat(64), size_in_bytes: pin.archiveBytes, created_at: pin.createdAt }] };
  const run = { id: Number(pin.runId), run_attempt: 1, path: '.github/workflows/run-current-weather-once.yml',
    head_branch: 'main', head_sha: pin.producerHead, repository, head_repository: repository,
    status: 'completed', conclusion: 'success', event: 'workflow_dispatch' };
  const uploader = { name: 'Save only the authenticated encrypted private weather snapshot', number: 163,
    started_at: '2026-11-30T15:12:52Z', completed_at: '2026-11-30T15:13:15Z',
    status: 'completed', conclusion: 'success' };
  const job = { id: pin.producerJobId, name: DMI_PRODUCER_JOB, run_id: Number(pin.runId), run_attempt: 1,
    head_sha: pin.producerHead, head_branch: 'main', steps: [uploader] };
  const transport = ({ cacheId = pin.cacheId, head = pin.producerHead, upload = true } = {}) => async route => {
    const base = '/repos/' + pin.repository;
    if (route === base + '/actions/caches?ref=refs%2Fheads%2Fmain&per_page=100&key=' + pin.key)
      return { ...stock, actions_caches: [{ ...stock.actions_caches[0], id: cacheId }] };
    if (route === base + source) return { ...run, head_sha: head };
    assert.equal(route, base + source + '/jobs?per_page=100');
    return { total_count: 1, jobs: [{ ...job, steps: upload ? [uploader] : [] }] };
  };
  await verifyCompact429ArchiveSource({ getJson: transport() });
  await assert.rejects(verifyCompact429ArchiveSource({ getJson: transport({ cacheId: 11308938094 }) }), /CACHE_UNPROVED/);
  await assert.rejects(verifyCompact429ArchiveSource({ getJson: transport({ head: 'b'.repeat(40) }) }), /PRODUCER_UNPROVED/);
  await assert.rejects(verifyCompact429ArchiveSource({ getJson: transport({ upload: false }) }), /PRODUCER_UNPROVED/);
});

test('sealed #428 read rejects incomplete or damaged archives before consuming private bytes', async () => {
  const digest = '0'.repeat(64);
  const catalogue = { kind: 'RAVRADAR_LEGACY_COMPACT_WEATHER_PROGRESS', schemaVersion: 1,
    snapshotKey: LEGACY_COMPACT_PROGRESS_KEY, originalBaselineBundle: digest, cipherSha256: digest,
    cipherBytes: LEGACY_COMPACT_PROGRESS_CIPHER_BYTES, members: 7111,
    parts: [50_000_000, 50_000_000, 50_000_000, 46_327_382].map(bytes => ({ bytes, sha256: digest })),
    confirmedParts: 3, sealed: false };
  let partReads = 0;
  const refuse = record => readSealedLegacyCompactProgress({
    readCatalog: async () => ({ bytes: Buffer.from(JSON.stringify(record)), etag: '"archive-etag"' }),
    readPart: async () => { partReads += 1; return { bytes: Buffer.from('not an archive part') }; },
  }, () => assert.fail('an unauthenticated part was consumed'));
  await assert.rejects(refuse(catalogue), /LEGACY_COMPACT_PROGRESS_PRESERVATION_REFUSED/);
  assert.equal(partReads, 0);
  await assert.rejects(refuse({ ...catalogue, sealed: true, confirmedParts: 4 }), /LEGACY_COMPACT_PROGRESS_PRESERVATION_REFUSED/);
  assert.equal(partReads, 1);
});

test('sealed #428 read checks complete original order and rejects a catalogue that moved', async () => {
  const slab = Buffer.alloc(policy.maximumArchivePartBytes, 13);
  const parts = [slab, slab, slab, slab.subarray(0, LEGACY_COMPACT_PROGRESS_CIPHER_BYTES - 3 * slab.length)];
  const whole = crypto.createHash('sha256');
  const catalogue = { kind: 'RAVRADAR_LEGACY_COMPACT_WEATHER_PROGRESS', schemaVersion: 1,
    snapshotKey: LEGACY_COMPACT_PROGRESS_KEY, originalBaselineBundle: '0'.repeat(64),
    cipherBytes: LEGACY_COMPACT_PROGRESS_CIPHER_BYTES, members: 7111, confirmedParts: parts.length, sealed: true,
    parts: parts.map(bytes => ({ bytes: bytes.length, sha256: crypto.createHash('sha256').update(bytes).digest('hex') })) };
  for (const part of parts) whole.update(part);
  catalogue.cipherSha256 = whole.digest('hex');
  for (const moved of [false, true]) {
    let catalogueReads = 0;
    const seen = [];
    const result = readSealedLegacyCompactProgress({
      readCatalog: async () => ({ bytes: Buffer.from(JSON.stringify(catalogue)),
        etag: moved && ++catalogueReads === 2 ? '"second"' : '"first"' }),
      readPart: async index => ({ bytes: parts[index] }),
    }, bytes => { seen.push(bytes.length); });
    if (moved) await assert.rejects(result, /LEGACY_COMPACT_PROGRESS_PRESERVATION_REFUSED/);
    else assert.equal((await result).cipherSha256, catalogue.cipherSha256);
    assert.deepEqual(seen, parts.map(part => part.length));
  }
});
test('progress diagnostics expose only exact enumerated crypto and normal unpacker codes', () => {
  assert.equal(savedAuditProgressAuthenticationCode({ progressCode: 'BASELINE_MISMATCH', message: 'secret-error-canary' }), 'BASELINE_MISMATCH');
  for (const code of ['WEATHER_PACK_CP_INVENTORY_UNAVAILABLE', 'WEATHER_PACK_OM_BANK_HASH_INVALID',
    'WEATHER_PACK_REFERENCE_INVENTORY_MISMATCH', 'WEATHER_PACK_JSON_CLOSE_UNPROVED']) {
    assert.equal(savedAuditProgressAuthenticationCode(new Error(code)), code);
    assert.equal(savedAuditProgressAuthenticationCode(new Error(`${code}: secret-error-canary`)), 'UNCLASSIFIED');
  }
  for (const error of [null, undefined, new Error('secret-error-canary'),
    { progressCode: 'secret-error-canary', message: 'private path and diagnostic payload' }]) {
    assert.equal(savedAuditProgressAuthenticationCode(error), 'UNCLASSIFIED');
  }
});
async function temp(t) {
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'rr-saved-input-test-'));
  t.after(() => fs.rm(folder, { recursive: true, force: true }));
  return folder;
}
async function write(root, relative, value) {
  const destination = path.join(root, relative);
  await fs.mkdir(path.dirname(destination), { recursive: true });
  await fs.writeFile(destination, typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value));
}
function safeReport(report, privateRoot) {
  const json = JSON.stringify(report);
  for (const forbidden of ['synthetic-secret', 'synthetic-access', 'sb_secret_', 'rr-synthetic-input',
    'secret-error-canary', 'bundleContentSha256', 'contractHashes', 'bundles/', 'coastal-part-sensitive',
    'currentUMps', 'samplingPoint', 'waterPoint', privateRoot]) assert.equal(json.includes(forbidden), false, forbidden);
}

function nativeFixture(part, reference = '2026-09-29T16:00:00.000Z', rawCaptures = false) {
  const identity = dmiExpectedIdentityForPart(part), epoch = Date.parse(reference);
  // Persisted Python DMI output does not use JavaScript's .000Z spelling.
  // The audit must consume these exact strings, not rewrite the fixture.
  const at = hour => new Date(epoch + hour * 3_600_000).toISOString().replace('.000Z', 'Z');
  const vectorSelection = 'nearest-shared-uv-column-across-dmi-collections-then-deepest-valid-layer';
  const native = [0, 3].map(hour => {
    const source = { provider: 'dmi', fallback: false, collection: 'dkss_idw', collectionFamily: 'marine',
      componentKind: 'ocean-current-vector', fieldSet: ['current-u', 'current-v'],
      spatialSelection: 'nearest-shared-grid-cell-no-spatial-interpolation', vectorSemanticsVersion: 3,
      vectorSelection, verticalLayer: 'depth:1', verticalLayerRankM: 1, ...identity, component: 'current',
      modelRun: at(-12), itemId: `synthetic-private-item-${hour}`, assetIdentitySha256: 'a'.repeat(64),
      nativeValidTime: at(hour), leadTimeHours: hour + 12, acquiredAt: at(-1), itemUpdatedAt: at(-11),
      optionalFieldSet: [], samplingPoint: [...part.waterPoint], gridPoint: [...part.waterPoint],
      gridDefinitionSha256: 'b'.repeat(64), distanceKm: 0, spatialSemanticsVersion: 1 };
    if (rawCaptures) Object.assign(source, { assetIdentitySha256: crypto.createHash('sha256')
      .update(`https://synthetic.invalid/native-${hour}.grib`).digest('hex'),
    contentLengthBytes: 1234, contentSha256: 'c'.repeat(64), assetSizeBytes: 1234, itemCreatedAt: at(-12) });
    return { time: at(hour), 'current-u': 0.1 + hour / 10, 'current-v': 0.2 + hour / 10, sources: { current: source } };
  });
  const header = { currentVectorSemanticsVersion: 3, currentVectorSelection: vectorSelection,
    currentMaxDistanceKm: 5, timeStrideHours: 3, generatedAt: at(0).replace('Z', '.123456+00:00') };
  const donor = selected => ({ ...header, zones: { [identity.entityId]: { ...identity,
    hourly: Object.fromEntries(selected.map(row => [row.time, structuredClone(row)])) } } });
  const hourly = buildDmiForecastHourly({ ocean: native.map(row => ({ step: row.time,
    'current-u': row['current-u'], 'current-v': row['current-v'], provenance: row.sources })),
    generatedAt: at(0), startAt: at(0), hours: DMI_FORECAST_HOURS, sourceCadenceMinutes: 180 }).hourly;
  // Two native endpoints, two interpolated hours and the existing one-hour
  // nearest-native tail. Do not silently redefine the producer's coverage.
  assert.equal(hourly.filter(row => Number.isFinite(row.currentUMps)).length, 5);
  return { identity, hourly, native, donor, reference };
}

async function saveContinuity(root, relative, parts, firstHourly, reference) {
  const emptyHourly = Array.from({ length: DMI_FORECAST_HOURS }, (_, i) => ({
    time: new Date(Date.parse(reference) + i * 3_600_000).toISOString(), sources: {} }));
  const records = new Map(parts.map((part, i) => [part.partId, { zoneId: `PART::${part.partId}`,
    point: part.waterPoint, hourly: i === 0 ? firstHourly : emptyHourly }]));
  await write(root, relative, { zones: {}, partContinuity: await packDmiPartContinuity(records, parts, reference) });
  return inspectDmiForecastFile(path.join(root, relative));
}

test('read facade rejects mutations and every undeclared endpoint before transport', async () => {
  let requests = 0;
  const clients = createReadOnlySavedWeatherClients({ ...credentials, fetchImpl: async () => { requests++; return Response.json([]); } });
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) await assert.rejects(clients.guardedFetch(pointerUrl, { method }), /REMOTE_WRITE_FORBIDDEN/);
  await assert.rejects(clients.guardedFetch(pointerUrl, { body: 'secret-error-canary' }), /REMOTE_WRITE_FORBIDDEN/);
  for (const url of [pointerUrl.replace('storage.example.test', 'other.example.test'), `${pointerUrl}&limit=2`,
    `${pointerUrl}&extra=true`, `${credentials.supabaseUrl}/storage/v1/bucket/${policy.bucketId}`,
    `https://${credentials.accountId}.eu.r2.cloudflarestorage.com/${policy.bucketId}?list-type=2`,
    `https://${credentials.accountId}.eu.r2.cloudflarestorage.com/${policy.bucketId}/bundles/sha256/${'b'.repeat(64)}.json.gz`]) {
    await assert.rejects(clients.guardedFetch(url), /REMOTE_TARGET_FORBIDDEN/);
  }
  await assert.rejects(clients.storage.uploadImmutable(), /REMOTE_WRITE_FORBIDDEN/);
  await assert.rejects(clients.storage.removeExact(), /REMOTE_WRITE_FORBIDDEN/);
  await assert.rejects(clients.storage.anonymousStatus(), /REMOTE_TARGET_FORBIDDEN/);
  assert.equal(requests, 0);
});

test('read bodies, requests and redirects retain their original bounds', async () => {
  for (const response of [() => new Response('{}', { headers: { 'content-length': '3000000' } }),
    () => new Response(Buffer.alloc(2 * 1024 * 1024 + 1))]) {
    const client = createReadOnlySavedWeatherClients({ ...credentials, fetchImpl: async () => response() });
    await assert.rejects(client.guardedFetch(pointerUrl), /REMOTE_BODY_BOUND/);
  }
  const redirect = createReadOnlySavedWeatherClients({ ...credentials, fetchImpl: async () => new Response(null, { status: 302, headers: { location: 'https://other.example.test' } }) });
  await assert.rejects(redirect.guardedFetch(pointerUrl), /REMOTE_REDIRECT_FORBIDDEN/);
  const once = createReadOnlySavedWeatherClients({ ...credentials, maximumRequests: 1, fetchImpl: async () => Response.json([]) });
  await once.guardedFetch(pointerUrl);
  await assert.rejects(once.guardedFetch(pointerUrl), /REMOTE_READ_BOUND/);
});

test('offline CPU gaps do not consume the unchanged cumulative HTTP/body budget', async () => {
  let now = 0, requests = 0;
  const signals = [];
  const durations = [3, 4, 5];
  const client = createReadOnlySavedWeatherClients({ ...credentials, maximumMilliseconds: 12,
    clock: () => now, fetchImpl: async (_url, { signal }) => {
      signals.push(signal); now += durations[requests++]; return Response.json([]);
    } });
  now += 900_000; // Offline work before the first actual read.
  await client.guardedFetch(pointerUrl);
  now += 900_000; // Dense native-proof CPU between protected pointer readbacks.
  await client.guardedFetch(pointerUrl);
  assert.equal(requests, 2);
  assert.ok(signals.every(signal => !signal.aborted));
  now += 900_000;
  await assert.rejects(client.guardedFetch(pointerUrl), /REMOTE_READ_BOUND/);
  assert.equal(requests, 3, '3+4+5 active milliseconds reach the original 12ms test cap');
  await assert.rejects(client.guardedFetch(pointerUrl), /REMOTE_READ_BOUND/);
  assert.equal(requests, 3, 'a timed-out client cannot issue a follow-up read');
});

test('body reads count toward both remaining aggregate time and the fixed 60-second request cap', async () => {
  let now = 0, requestSignal;
  const client = createReadOnlySavedWeatherClients({ ...credentials, maximumMilliseconds: 8, clock: () => now,
    fetchImpl: async (_url, { signal }) => {
      requestSignal = signal; now += 2;
      let reads = 0;
      return new Response(new ReadableStream({ pull(controller) {
        if (++reads === 1) { now += 3; controller.enqueue(new TextEncoder().encode('[]')); }
        else { now += 4; controller.close(); }
      } }, { highWaterMark: 0 }));
    } });
  await assert.rejects(client.guardedFetch(pointerUrl), /REMOTE_READ_BOUND/);
  assert.equal(requestSignal.aborted, true);
  let requestCount = 0;
  const perRequest = createReadOnlySavedWeatherClients({ ...credentials, clock: () => now,
    fetchImpl: async () => { requestCount++; now += 60_000; return Response.json([]); } });
  await assert.rejects(perRequest.guardedFetch(pointerUrl), /REMOTE_READ_BOUND/);
  await assert.rejects(perRequest.guardedFetch(pointerUrl), /REMOTE_READ_BOUND/);
  assert.equal(requestCount, 1, 'unused five-minute budget never permits a >60-second request or overlap after timeout');
});

test('failed fetch and failed body consumption are charged and cannot leak transport diagnostics', async () => {
  let now = 0, attempts = 0;
  const client = createReadOnlySavedWeatherClients({ ...credentials, maximumMilliseconds: 10, clock: () => now,
    fetchImpl: async () => {
      attempts++;
      if (attempts === 1) { now += 3; throw new Error('secret-error-canary'); }
      if (attempts === 2) {
        return new Response(new ReadableStream({ pull(controller) {
          now += 4; controller.error(new Error('secret-error-canary'));
        } }, { highWaterMark: 0 }));
      }
      now += 3; return Response.json([]);
    } });
  for (let i = 0; i < 2; i++) await assert.rejects(client.guardedFetch(pointerUrl), error =>
    error.message === 'REMOTE_READ_FAILED' && error.auditCode === 'REMOTE_READ_FAILED');
  now += 900_000;
  await assert.rejects(client.guardedFetch(pointerUrl), /REMOTE_READ_BOUND/);
  assert.equal(attempts, 3, 'failed transport/body time remains debited before the next read');
});

test('simultaneous reads are rejected without transport or spending another request allowance', async () => {
  let release, requests = 0;
  const wait = new Promise(resolve => { release = resolve; });
  const client = createReadOnlySavedWeatherClients({ ...credentials, maximumRequests: 2,
    fetchImpl: async () => { if (++requests === 1) await wait; return Response.json([]); } });
  const first = client.guardedFetch(pointerUrl);
  await assert.rejects(client.guardedFetch(pointerUrl), /REMOTE_READ_CONCURRENT/);
  assert.equal(requests, 1);
  release(); await first;
  await client.guardedFetch(pointerUrl);
  assert.equal(requests, 2);
  await assert.rejects(client.guardedFetch(pointerUrl), /REMOTE_READ_BOUND/);
});

test('real timers bound non-cooperative fetch/body promises and cancel late responses', async () => {
  let deliver, signal, cancelled = 0, calls = 0;
  const client = createReadOnlySavedWeatherClients({ ...credentials, maximumMilliseconds: 15,
    fetchImpl: async (_url, options) => {
      calls++; signal = options.signal;
      return new Promise(resolve => { deliver = resolve; });
    } });
  await assert.rejects(client.guardedFetch(pointerUrl), /REMOTE_READ_BOUND/);
  assert.equal(signal.aborted, true);
  deliver(new Response(new ReadableStream({ cancel() { cancelled++; } })));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(cancelled, 1);
  await assert.rejects(client.guardedFetch(pointerUrl), /REMOTE_READ_BOUND/);
  assert.equal(calls, 1);
  let bodyCancelled = false;
  const bodyClient = createReadOnlySavedWeatherClients({ ...credentials, maximumMilliseconds: 15,
    fetchImpl: async () => new Response(new ReadableStream({
      pull() { return new Promise(() => {}); },
      cancel() { bodyCancelled = true; return new Promise(() => {}); },
    }, { highWaterMark: 0 })) });
  await assert.rejects(bodyClient.guardedFetch(pointerUrl), /REMOTE_READ_BOUND/);
  assert.equal(bodyCancelled, true, 'even a stalled cancellation cannot hold the caller beyond its deadline');
});

test('successful requests clear their timers instead of aborting while offline work continues', async () => {
  let signal;
  const client = createReadOnlySavedWeatherClients({ ...credentials, maximumMilliseconds: 30,
    fetchImpl: async (_url, options) => { signal = options.signal; return Response.json([]); } });
  await client.guardedFetch(pointerUrl);
  await new Promise(resolve => setTimeout(resolve, 45));
  assert.equal(signal.aborted, false);
  await client.guardedFetch(pointerUrl);
});

test('offline subprocess scope removes secrets and restores them even after failure', async () => {
  const keys = ['RAVRADAR_R2_SECRET_ACCESS_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'WEATHER_PROGRESS_MASTER_SECRET',
    'DMI_API_KEY', 'COPERNICUSMARINE_SERVICE_USERNAME', 'GH_TOKEN', 'SYNTHETIC_PASSWORD'];
  const original = keys.map(key => process.env[key]);
  try {
    for (const key of keys) process.env[key] = 'secret-error-canary';
    await assert.rejects(withoutSavedAuditSecrets(async () => {
      for (const key of keys) assert.equal(process.env[key], undefined);
      assert.ok(process.env.PATH || process.env.Path);
      throw new Error('fixed synthetic failure');
    }), /fixed synthetic failure/);
    for (const key of keys) assert.equal(process.env[key], 'secret-error-canary');
  } finally { keys.forEach((key, i) => { if (original[i] === undefined) delete process.env[key]; else process.env[key] = original[i]; }); }
});

async function fixture(t, { corrupt = false, changedAt = Infinity, wrongContracts = false,
  wrongBaseline = false, cipherTamper = false, forecastAbsent = false,
  nativeProofs = false, baselinePackTamper = false, packReaderBank = null, rawCaptures = false,
  componentSummaryAbsent = false, waterTraceTarget = null, waterTraceFixture = null, waterRuntime = null } = {}) {
  assert.equal(waterRuntime !== null, waterTraceTarget !== null);
  const modelBinding = (waterRuntime?.modelBinding ?? ravScoreModelBinding)();
  const folder = await temp(t);
  const source = path.join(folder, 'source'), privateRoot = path.join(folder, 'private'),
    buildRoot = path.join(folder, 'build'), predecessorRoot = path.join(folder, 'old-reader'), progressRoot = path.join(folder, 'progress');
  for (const dir of [source, privateRoot, buildRoot, predecessorRoot, progressRoot]) await fs.mkdir(dir);
  const conditions = { datasetId: 'rr-synthetic-input', productionReferenceAt: '2026-09-29T16:00:00.000Z', generatedAt: '2026-09-29T17:56:36.000Z',
    weatherEngine: { componentFallback: { before: { wind: { required: 10, valid: 3, missing: 7 } },
      openMeteo: { requests: 7, deferred: 2, privateError: 'secret-error-canary' },
      copernicus: { status: 'SECRET_ERROR_CANARY', transportFailure: 'secret-error-canary' },
      arbitraryPrivatePayload: { currentUMps: 52, password: 'secret-error-canary' } } },
    zones: Object.fromEntries(Array.from({ length: 210 }, (_, i) => [`zone-${i}`, {}])),
    coastalParts: { modelBinding, parts: Object.fromEntries(Array.from({ length: 673 }, (_, i) =>
      [`part-${i}`, { zoneId: `zone-${i % 210}`, waterPoint: [8, 55], landPoint: [8, 55.01], onshoreDirectionDeg: 0 }])) } };
  if(waterTraceTarget){
    conditions.datasetId=waterTraceTarget.datasetId;conditions.productionReferenceAt=waterTraceTarget.productionReferenceAt;
    conditions.generatedAt=new Date(Date.parse(waterTraceTarget.productionReferenceAt)+3600000).toISOString();
    conditions.zones['DK-B02-06']=conditions.zones['zone-0'];delete conditions.zones['zone-0'];
    for(const part of Object.values(conditions.coastalParts.parts))if(part.zoneId==='zone-0')part.zoneId='DK-B02-06';
  }
  if (componentSummaryAbsent) delete conditions.weatherEngine.componentFallback;
  const contractHashes = waterTraceTarget?{...VOERSAA_WATER_TRACE_CONTRACTS}:Object.fromEntries(['continuationStateContractSha256', 'fullRuntimeContractSha256', 'publicProjectionContractSha256'].map(key => [key, 'b'.repeat(64)]));
  const files = [];
  for (const descriptor of PRIVATE_RUNTIME_BASE_FILES) {
    const value = descriptor.id === 'full-conditions' ? conditions
      :waterTraceFixture&&descriptor.id==='dmi-forecast-cache'?waterTraceFixture.forecast
      :waterTraceFixture&&descriptor.id==='dmi-water-stations'?{stations:waterTraceFixture.stations}
      :waterTraceFixture&&descriptor.id==='dmi-bulk-cache'&&waterTraceFixture.bulk?waterTraceFixture.bulk
      : ['dmi-forecast-cache', 'dmi-bulk-cache'].includes(descriptor.id) ? { zones: {} } : {};
    await write(source, descriptor.relativePath, value);
    files.push({ ...descriptor, sourcePath: path.join(source, descriptor.relativePath), privacyClass: 'PRIVATE_PRODUCTION_RUNTIME' });
  }
  let nativeData;
  if (nativeProofs) {
    const parts = Object.entries(conditions.coastalParts.parts).map(([partId, part]) => ({ partId, ...part }));
    nativeData = nativeFixture(parts[0], conditions.productionReferenceAt, rawCaptures);
    await saveContinuity(source, 'data/live/dmi-forecast-cache.json', parts, nativeData.hourly, nativeData.reference);
    await saveContinuity(progressRoot, 'data/live/dmi-forecast-cache.json', parts, nativeData.hourly, nativeData.reference);
    await write(source, 'data/live/dmi-bulk-cache.json', nativeData.donor([]));
    await write(source, PRIVATE_WEATHER_COMPONENT_FILES.dmiActive, nativeData.donor(nativeData.native.slice(0, 1)));
    await write(source, PRIVATE_WEATHER_COMPONENT_FILES.dmiCandidate, nativeData.donor(nativeData.native));
    const ledger = '{"synthetic":"private selection ledger"}';
    await write(source, PRIVATE_WEATHER_COMPONENT_FILES.selectedComponents, ledger);
    conditions.weatherComponentInputs = { schemaVersion: 1, kind: 'PRIVATE_WEATHER_COMPONENT_INPUTS',
      sourceSelectionApplied: true, openMeteoBankSha256: null, copernicusBankSha256: null,
      selectedComponentsSha256: crypto.createHash('sha256').update(ledger).digest('hex') };
    await write(source, 'data/live/conditions.json', conditions);
    const descriptor = await buildPrivateWeatherComponentPack({ repositoryRoot: source, conditions });
    files.push({ ...descriptor, privacyClass: 'PRIVATE_PRODUCTION_RUNTIME' });
    if (baselinePackTamper) {
      // The outer archive below authenticates these bytes. The inner pack's
      // own selected-input hashes must still reject the damaged payload.
      const bytes = await fs.readFile(descriptor.sourcePath); bytes[bytes.length - 1] ^= 1;
      await fs.writeFile(descriptor.sourcePath, bytes);
    }
  }
  if (packReaderBank) {
    assert.equal(nativeProofs, false, 'This own reader fixture does not impersonate native provenance.');
    const ledger = '{"synthetic":"reader-only component ledger"}';
    await write(source, PRIVATE_WEATHER_COMPONENT_FILES.openMeteoBank, packReaderBank);
    await write(source, PRIVATE_WEATHER_COMPONENT_FILES.selectedComponents, ledger);
    conditions.weatherComponentInputs = { schemaVersion: 1, kind: 'PRIVATE_WEATHER_COMPONENT_INPUTS',
      sourceSelectionApplied: true, openMeteoBankSha256: packReaderBank.bankSha256, copernicusBankSha256: null,
      selectedComponentsSha256: crypto.createHash('sha256').update(ledger).digest('hex') };
    await write(source, 'data/live/conditions.json', conditions);
    const descriptor = await buildPrivateWeatherComponentPack({ repositoryRoot: source, conditions });
    files.push({ ...descriptor, privacyClass: 'PRIVATE_PRODUCTION_RUNTIME' });
    await write(progressRoot, PRIVATE_WEATHER_COMPONENT_FILES.openMeteoBank, packReaderBank);
  }
  const bundlePath = path.join(buildRoot, 'bundle');
  const createBundle = waterRuntime?.createBundle ?? createPrivateProductionRuntimeBundle;
  const buildArchive = waterRuntime?.buildArchive ?? buildProtectedPrivateRuntimeArchive;
  await createBundle({ privateRoot: buildRoot, bundlePath, repositoryRoot: source, files,
    metadata: { datasetId: conditions.datasetId, productionReferenceAt: conditions.productionReferenceAt, generatedAt: conditions.generatedAt,
      generationId: 'synthetic-input-audit', zoneCount: 210, partCount: 673, modelBinding, contractHashes, privacyClass: 'PRIVATE_PRODUCTION_RUNTIME' } });
  const built = await buildArchive({ privateRoot: buildRoot, bundlePath, repositoryRoot: source, sourceHead: waterTraceTarget?.sourceHead??'c'.repeat(40) });
  const readerRoot = waterRuntime?.root ?? repositoryRoot;
  await write(predecessorRoot, 'package.json', { type: 'module' });
  await write(predecessorRoot, 'scripts/protected-private-production-runtime.mjs', `export * from ${JSON.stringify(pathToFileURL(path.join(readerRoot, 'scripts/protected-private-production-runtime.mjs')).href)};`);
  await write(predecessorRoot, 'scripts/private-production-runtime-workflow.mjs', `export const privateRuntimeContractHashes = async () => (${JSON.stringify(wrongContracts ? { ...contractHashes, fullRuntimeContractSha256: 'd'.repeat(64) } : contractHashes)});`);
  await write(predecessorRoot, 'js/core/ravscore-model-contract.js', `export const ravScoreModelBinding = () => (${JSON.stringify(modelBinding)});`);
  await write(predecessorRoot,'scripts/staged-private-production-runtime.mjs',`export * from ${JSON.stringify(pathToFileURL(path.join(readerRoot,'scripts/staged-private-production-runtime.mjs')).href)};`);
  for (const file of ['scripts/lib/coastal-point-staging-contract.mjs', 'scripts/lib/ravscore-sampling-context.mjs']) {
    await write(predecessorRoot, file, `export * from ${JSON.stringify(pathToFileURL(path.join(repositoryRoot, file)).href)};`);
  }
  await write(progressRoot, 'data/live/conditions.json', conditions);
  await write(progressRoot, '.cache/dmi-active-complete.json', nativeProofs ? nativeData.donor(nativeData.native.slice(1))
    : { zones: {}, weatherEngine: { componentFallback: { openMeteo: { requests: 999 } } } });
  if (nativeProofs) {
    await write(progressRoot, PRIVATE_WEATHER_COMPONENT_FILES.dmiCandidate, nativeData.donor(nativeData.native));
    await fs.copyFile(path.join(source, PRIVATE_WEATHER_COMPONENT_FILES.selectedComponents),
      path.join(progressRoot, PRIVATE_WEATHER_COMPONENT_FILES.selectedComponents));
  } else if (!forecastAbsent) await write(progressRoot, 'data/live/dmi-forecast-cache.json', { zones: {} });
  const basePath = path.join(progressRoot, 'base.json');
  const captured = await weatherComponentProgressCache({ mode: 'capture-base', repositoryRoot: progressRoot, repository,
    basePath, protectedBundleSha256: wrongBaseline ? 'f'.repeat(64) : built.descriptor.bundleContentSha256 });
  assert.equal(captured.captured, true);
  const saved = await weatherComponentProgressCache({ mode: 'save', repositoryRoot: progressRoot, repository, basePath, encryptionKey });
  assert.equal(saved.saved, true, JSON.stringify(saved));
  const progressFile = path.join(privateRoot, 'progress.encrypted');
  await fs.copyFile(path.join(progressRoot, WEATHER_PROGRESS_CIPHER_PATH), progressFile);
  if (cipherTamper) { const bytes = await fs.readFile(progressFile); bytes[bytes.length - 1] ^= 1; await fs.writeFile(progressFile, bytes); }
  const calls = []; let pointerReads = 0;
  const fetchImpl = async (url, options) => {
    const target = new URL(url); calls.push({ method: options.method, path: target.pathname });
    assert.ok(['GET', 'HEAD'].includes(options.method)); assert.equal(options.redirect, 'error');
    if (target.pathname === '/rest/v1/admin_documents') {
      const current = structuredClone(built.descriptor);
      if (++pointerReads >= changedAt) current.sourceHead = 'e'.repeat(40);
      return Response.json([{ document_key: policy.documentKey, version: 1, payload: { schemaVersion: policy.schemaVersion, kind: policy.pointerKind, current, previous: null } }]);
    }
    if (target.pathname === `/${policy.bucketId}` && options.method === 'HEAD') return new Response(null, { status: 200 });
    const item = built.objects.find(entry => target.pathname === `/${policy.bucketId}/${entry.descriptor.objectPath}`);
    assert.ok(item, 'only exact current R2 objects may be read');
    const bytes = Buffer.from(item.bytes); if (corrupt) bytes[0] ^= 1;
    return new Response(bytes);
  };
  const descriptorPath = path.join(privateRoot, 'source.json');
  const described = await auditSavedWeatherInputs({ mode: 'describe', privateRoot, descriptorPath,
    outputPath: path.join(privateRoot, 'describe.json'), ...credentials, fetchImpl });
  assert.equal(described.status, 'SOURCE_DESCRIBED', JSON.stringify(described));
  return { options: { mode: 'audit', privateRoot, descriptorPath, predecessorRoot, progressFile, progressSource,
    progressCacheKey, repository, encryptionKey, outputPath: path.join(privateRoot, 'audit.json'), ...credentials, fetchImpl },
  calls, folder, source, progressRoot, privateRoot, built, saved, conditions, nativeData, waterRuntime };
}

test('real synthetic archive + exact progress are authenticated and measured, not merged or built', async t => {
  const fixtureData = await fixture(t);
  const { options, calls, privateRoot, built, saved, source, conditions } = fixtureData;
  const report = await auditSavedWeatherInputs(options);
  assert.equal(report.status, 'AUDIT_COMPLETED', JSON.stringify(report));
  assert.equal(report.protectedGenerationReadbackVerified, true);
  assert.equal(report.exactArchivedSourceContractsVerified, true);
  assert.equal(report.exactProgressAuthenticated, true);
  assert.equal(report.normalProgressBaselineUsed, false, 'The default audit retains its original baseline.');
  assert.equal(report.semanticUnionPerformed, false); assert.equal(report.cacheBuilt, false);
  assert.equal(report.futureContextPersistenceProved, false); assert.equal(report.publicDeploymentProved, false);
  for (const key of ['objectBytes', 'objectCount', 'largestObjectBytes', 'envelopeBytes', 'rawPayloadBytes']) {
    assert.equal(report.capacity.protected[key], built.archiveMetrics[key], key);
  }
  assert.equal(report.capacity.progress.encryptedBytes, saved.encryptedBytes);
  assert.equal(report.capacity.protected.files.fileCount, 9);
  assert.equal(report.forecasts.baseline.status, 'PRESENT'); assert.equal(report.forecasts.progress.status, 'PRESENT');
  assert.equal(report.originalContext.registeredParts, 673);
  assert.equal(report.originalContext.baseline.status, 'NOT_PRESENT');
  assert.equal(report.nativeProofAvailability.baseline.status, 'NOT_PRESENT');
  assert.equal(report.nativeProofAvailability.baseline.donorProofs.baselineActive.status, 'NOT_PRESENT');
  assert.equal(report.nativeProofAvailability.artifactGatePassed, false);
  assert.equal(report.protectedBaselineComponentFallback.openMeteo.requests, 7,
    'the authenticated protected conditions summary is not replaced by a progress-file value');
  assert.equal(report.protectedBaselineComponentFallback.before.wind.valid, 3);
  assert.equal(report.protectedBaselineComponentFallback.copernicus.status, null);
  assert.equal(report.protectedBaselineComponentFallback.copernicus.transportFailure, null);
  assert.equal(Object.hasOwn(report.protectedBaselineComponentFallback, 'arbitraryPrivatePayload'), false);
  assert.deepEqual(JSON.parse(await fs.readFile(path.join(source, 'data/live/conditions.json'))), conditions);
  assert.deepEqual((await fs.readdir(privateRoot)).sort(), ['audit.json', 'describe.json', 'progress.encrypted', 'source.json']);
  assert.ok(calls.every(call => ['GET', 'HEAD'].includes(call.method)));
  safeReport(report, privateRoot);
});

test('authenticated baseline component pack and exact progress expose all five native donors without installing them', async t => {
  const { options, privateRoot, source } = await fixture(t, { nativeProofs: true });
  const report = await auditSavedWeatherInputs(options);
  assert.equal(report.status, 'AUDIT_COMPLETED', JSON.stringify(report));
  const native = report.nativeProofAvailability;
  assert.equal(native.geometryScope, 'AUTHENTICATED_BASELINE_PARTS_ONLY');
  assert.equal(native.selectionScope, 'PERSISTED_PART_CURRENT_CONTINUITY');
  assert.equal(native.registeredParts, 673);
  assert.equal(native.crossDonorCombinationChecked, false);
  assert.equal(native.nativeRowsSynthesized, false);
  assert.equal(native.artifactGatePassed, false);
  for (const snapshot of ['baseline', 'progress']) {
    assert.equal(report.originalContext[snapshot].counts.baselineContextAccepted, 5);
    assert.equal(native[snapshot].counts.finiteDmiCurrentSelections, 5);
    assert.equal(native[snapshot].counts.completeProofInAtLeastOneDonor, 5);
    assert.equal(native[snapshot].counts.completeProofInBaselineDonor, 5);
    assert.equal(native[snapshot].counts.completeProofInProgressDonor, 5);
    assert.equal(native[snapshot].counts.notProvedInAnyDonor, 0);
    const counts = Object.fromEntries(Object.entries(native[snapshot].donorProofs)
      .map(([name, proof]) => [name, proof.completeProofPairs]));
    assert.deepEqual(counts, { baselineBulk: 0, baselineActive: 1, baselineCandidate: 5,
      progressActive: 2, progressCandidate: 5 });
    assert.equal(native[snapshot].donorProofs.baselineBulk.rejections.missingEndpoint, 5,
      'an intact original header cannot stand in for absent authentic U/V endpoints');
  }
  assert.equal(report.futureContextPersistenceProved, false);
  assert.equal(report.semanticUnionPerformed, false);
  assert.equal(report.capacity.protected.files.fileCount, 10);
  assert.deepEqual((await fs.readdir(privateRoot)).sort(), ['audit.json', 'describe.json', 'progress.encrypted', 'source.json']);
  await assert.rejects(fs.access(path.join(source, 'baseline-components')));
  safeReport(report, privateRoot);
});

test('embedded sampling categories do not confuse genuine legacy original proof with corrected lookup proof', async t => {
  const folder = await temp(t);
  const part = { partId: 'coastal-part-sensitive', zoneId: 'zone-sensitive', waterPoint: [8, 55] };
  const parts = new Map([[part.partId, part]]);
  for (const variant of ['legacy-absent', 'legacy-null', 'coherent', 'contradictory', 'source-invalid']) {
    const f = nativeFixture(part);
    for (const native of f.native) {
      const source = native.sources.current;
      if (variant === 'legacy-null') source.nativeGridSampling = null;
      if (['coherent', 'source-invalid'].includes(variant)) source.nativeGridSampling = {
        contractId: 'dmi-native-grid-sampling-v1', elementIndex: 71,
        gridIndexIdentitySha256: 'd'.repeat(64), coordinateInterpretation: 'dmi-dkss-grib1-header-endpoints-v1',
        gridDefinitionSha256: source.gridDefinitionSha256, gridPoint: [...source.gridPoint],
        fieldSet: [...source.fieldSet], optionalFieldSet: [...source.optionalFieldSet],
      };
      if (variant === 'contradictory') source.nativeGridSampling = {};
    }
    const hourly = buildDmiForecastHourly({ ocean: f.native.map(row => ({ step: row.time,
      'current-u': row['current-u'], 'current-v': row['current-v'], provenance: row.sources })),
      generatedAt: f.reference, startAt: f.reference, hours: DMI_FORECAST_HOURS, sourceCadenceMinutes: 180 }).hourly;
    if (variant === 'source-invalid') hourly[0].sources.current.entityId += '-different';
    const donor = f.donor(f.native), before = JSON.stringify({ hourly, donor });
    const index = await saveContinuity(folder, variant + '-forecast.json', [part], hourly, f.reference);
    await write(folder, variant + '-donor.json', donor);
    // Synthetic diagnostic split only; the real default caller obtains this
    // time with the authenticated B producer's unchanged normal state parser.
    const bStateTimes = new Map([[part.partId, new Date(Date.parse(f.reference) + 3_600_000).toISOString()]]);
    const report = await measureSavedNativeProofAvailability({ baselineIndex: index, progressIndex: index, parts,
      donorFiles: { baselineBulk: path.join(folder, variant + '-donor.json') }, bStateTimes });
    for (const snapshot of ['baseline', 'progress']) {
      const summary = report[snapshot].embeddedGridSampling, all = summary.all;
      assert.equal(summary.sourceScope, 'PERSISTED_ROW_SOURCES_CURRENT_NOT_REPLAY_SELECTION');
      assert.equal(summary.boundaryScope, 'AUTHENTICATED_B_INTEGRATED_STATE_TIME_NOT_CENTRAL_S');
      assert.equal(summary.boundaryPartsKnown, 1); assert.equal(summary.boundaryPartsUnknown, 0);
      assert.equal(all.rows, 5); assert.equal(summary.atOrBeforeBState.rows, 2);
      assert.equal(summary.afterBState.rows, 3); assert.equal(summary.unknownBState.rows, 0);
      const expected = variant.startsWith('legacy') ? 'unknown'
        : variant === 'contradictory' ? 'contradictory' : 'coherent';
      assert.equal(all[expected], variant === 'source-invalid' ? 4 : 5);
      assert.equal(all.sourceInvalid, variant === 'source-invalid' ? 1 : 0);
      assert.equal(report[snapshot].counts.completeProofInAtLeastOneDonor, variant === 'source-invalid' ? 4 : 5,
        'normal old native proof is separate from embedded applicability status');
      if (variant.startsWith('legacy')) {
        const presence = variant === 'legacy-null' ? 'null' : 'absent';
        assert.equal(all.topReceipt[presence], 5); assert.equal(all.endpointReceipt[presence], 7);
        assert.equal(all.unknownNativeEndpoints, 7);
      }
      if (variant === 'coherent') {
        assert.equal(all.topReceipt.present, 5); assert.equal(all.endpointReceipt.present, 7);
        assert.equal(all.coherentNativeEndpoints, 7);
      }
    }
    assert.equal(JSON.stringify({ hourly, donor }), before, 'diagnosis changes no original or provenance');
    safeReport(report, folder);
    if (variant === 'legacy-absent') {
      const noBoundary = await measureSavedNativeProofAvailability({ baselineIndex: index, parts, donorFiles: {} });
      assert.equal(noBoundary.baseline.embeddedGridSampling.unknownBState.rows, 5);
      assert.equal(noBoundary.baseline.embeddedGridSampling.boundaryPartsKnown, 0);
    }
  }
  await assert.rejects(measureSavedNativeProofAvailability({ parts, donorFiles: {},
    bStateTimes: new Map([['unknown-private-part', 'secret-error-canary']]) }), /NATIVE_PROOF_INSPECTION_FAILED/);
});

test('outer archive authentication cannot excuse a corrupt inner baseline component pack', async t => {
  const { options, privateRoot } = await fixture(t, { nativeProofs: true, baselinePackTamper: true });
  const report = await auditSavedWeatherInputs(options);
  assert.equal(report.status, 'AUDIT_FAILED_CLOSED');
  assert.equal(report.code, 'BASELINE_COMPONENT_PACK_REJECTED', JSON.stringify(report));
  assert.equal(report.exactProgressAuthenticated, false);
  assert.equal((await fs.readdir(privateRoot)).some(name => name.startsWith('saved-input-audit-')), false);
  safeReport(report, privateRoot);
});

test('single-donor native availability distinguishes header-only, split endpoints, changed tuple and geometry', async t => {
  const folder = await temp(t);
  const part = { partId: 'coastal-part-sensitive', zoneId: 'zone-sensitive', waterPoint: [8, 55] };
  const fixtureData = nativeFixture(part), parts = new Map([[part.partId, part]]);
  const index = await saveContinuity(folder, 'forecast.json', [part], fixtureData.hourly, fixtureData.reference);
  const donorFiles = {};
  for (const [label, rows] of [['baselineBulk', []], ['baselineActive', fixtureData.native.slice(0, 1)],
    ['progressActive', fixtureData.native.slice(1)]]) {
    await write(folder, `${label}.json`, fixtureData.donor(rows));
    donorFiles[label] = path.join(folder, `${label}.json`);
  }
  const savedSource = structuredClone(fixtureData.hourly[1].sources.current);
  const report = await measureSavedNativeProofAvailability({ baselineIndex: index, progressIndex: index, parts, donorFiles });
  for (const snapshot of ['baseline', 'progress']) {
    assert.equal(report[snapshot].counts.finiteDmiCurrentSelections, 5);
    assert.equal(report[snapshot].counts.completeProofInAtLeastOneDonor, 3,
      'endpoints split between two donors do not prove an interpolated selection in either single donor');
    assert.equal(report[snapshot].counts.baselineOnlyCompleteProof, 1);
    assert.equal(report[snapshot].counts.progressOnlyCompleteProof, 2);
    assert.equal(report[snapshot].counts.notProvedInAnyDonor, 2);
  }
  assert.equal(report.crossDonorCombinationChecked, false);
  assert.deepEqual(fixtureData.hourly[1].sources.current, savedSource);
  const changedTuple = structuredClone(fixtureData.native);
  changedTuple[0]['current-u'] += 0.1;
  await write(folder, 'changed-tuple.json', fixtureData.donor(changedTuple));
  const changed = await measureSavedNativeProofAvailability({ baselineIndex: index, parts,
    donorFiles: { baselineBulk: path.join(folder, 'changed-tuple.json') } });
  assert.equal(changed.baseline.counts.completeProofInAtLeastOneDonor, 2);
  assert.equal(changed.baseline.donorProofs.baselineBulk.rejections.projectionMismatch, 3);
  const moved = await measureSavedNativeProofAvailability({ baselineIndex: index,
    parts: new Map([[part.partId, { ...part, waterPoint: [8.1, 55] }]]), donorFiles });
  assert.equal(moved.baseline.counts.geometryMismatchEntries, 1);
  assert.equal(moved.baseline.counts.finiteDmiCurrentSelections, 0);
  assert.equal(moved.baseline.counts.completeProofInAtLeastOneDonor, 0);
  const absent = await measureSavedNativeProofAvailability({ baselineIndex: index, parts, donorFiles: {} });
  assert.equal(absent.baseline.counts.finiteDmiCurrentSelections, 5);
  assert.equal(absent.baseline.counts.notProvedInAnyDonor, 5);
  assert.ok(Object.values(absent.baseline.donorProofs).every(donor => donor.status === 'NOT_PRESENT'));
  await assert.rejects(measureSavedNativeProofAvailability({ parts, donorFiles: { 'secret-error-canary': '/private/path' } }), /NATIVE_PROOF_INSPECTION_FAILED/);
  await assert.rejects(measureSavedNativeProofAvailability({ parts: new Map(), donorFiles: {} }), /NATIVE_PROOF_INSPECTION_FAILED/);
  for (const value of [report, changed, moved, absent]) safeReport(value, folder);
});

for (const [name, mutation, code] of [
  ['tampered archive', { corrupt: true }, 'PROTECTED_RESTORE_REJECTED'],
  ['changed pointer before restore', { changedAt: 2 }, 'CURRENT_GENERATION_CHANGED'],
  ['changed pointer after inspection', { changedAt: 5 }, 'CURRENT_GENERATION_CHANGED'],
  ['wrong original producer contract', { wrongContracts: true }, 'PREDECESSOR_CONTRACT_MISMATCH'],
  ['wrong progress baseline', { wrongBaseline: true }, 'PROGRESS_AUTHENTICATION_REJECTED'],
  ['tampered progress', { cipherTamper: true }, 'PROGRESS_AUTHENTICATION_REJECTED'],
]) test(`${name} fails closed with no payload and removes private working files`, async t => {
  const { options, privateRoot } = await fixture(t, mutation);
  const report = await auditSavedWeatherInputs(options);
  assert.equal(report.status, 'AUDIT_FAILED_CLOSED'); assert.equal(report.code, code, JSON.stringify(report));
  assert.equal(report.exactProgressAuthenticated, false);
  assert.equal(report.normalProgressBaselineUsed, false);
  if (mutation.wrongBaseline) assert.equal(report.progressAuthenticationCode, 'BASELINE_MISMATCH');
  if (mutation.cipherTamper) assert.equal(report.progressAuthenticationCode, 'SNAPSHOT_AUTHENTICATION_FAILED');
  assert.equal((await fs.readdir(privateRoot)).some(name => name.startsWith('saved-input-audit-')), false);
  safeReport(report, privateRoot);
});

test('explicit progress baseline target is canonical, newer and rejected before remote reads when invalid', async t => {
  const { options, calls, privateRoot, conditions } = await fixture(t);
  const originalCalls = calls.length;
  const reference = conditions.productionReferenceAt;
  for (const [i, value] of ['', 123, '2026-09-29T17:00:00Z', '2026-09-29T17:01:00.000Z',
    '2026-02-30T17:00:00.000Z', '2026-09-29T17:00:00.000+00:00', reference,
    '2026-09-29T15:00:00.000Z'].entries()) {
    const report = await auditSavedWeatherInputs({ ...options, progressBaselineTargetHour: value,
      outputPath: path.join(privateRoot, `invalid-target-${i}.json`) });
    assert.equal(report.status, 'AUDIT_FAILED_CLOSED');
    assert.equal(report.code, 'PROGRESS_BASELINE_TARGET_INVALID');
    assert.equal(report.normalProgressBaselineUsed, false);
    assert.equal(calls.length, originalCalls, 'Invalid target must be rejected before pointer/archive transport.');
    safeReport(report, privateRoot);
  }
  const described = await auditSavedWeatherInputs({ ...options, mode: 'describe',
    progressBaselineTargetHour: '2026-09-29T17:00:00.000Z',
    outputPath: path.join(privateRoot, 'describe-with-baseline.json') });
  assert.equal(described.code, 'MODE_INVALID');
  assert.equal(calls.length, originalCalls);
});

test('explicit normal baseline cannot borrow the original transition for another model family', async t => {
  const { options, privateRoot, source } = await fixture(t);
  const conditionsPath = path.join(source, 'data/live/conditions.json');
  const before = await fs.readFile(conditionsPath);
  const report = await auditSavedWeatherInputs({ ...options,
    progressBaselineTargetHour: '2026-09-29T17:00:00.000Z' });
  assert.equal(report.status, 'AUDIT_FAILED_CLOSED');
  assert.equal(report.code, 'PROGRESS_BASELINE_RECONSTRUCTION_REJECTED');
  assert.equal(report.normalProgressBaselineUsed, false);
  assert.deepEqual(await fs.readFile(conditionsPath), before);
  assert.equal((await fs.readdir(privateRoot)).some(name => name.startsWith('saved-input-audit-')), false);
  safeReport(report, privateRoot);
});

test('legacy progress without optional forecast is explicit NOT_PRESENT, not semantic completeness', async t => {
  const { options } = await fixture(t, { forecastAbsent: true });
  const report = await auditSavedWeatherInputs(options);
  assert.equal(report.status, 'AUDIT_COMPLETED', JSON.stringify(report));
  assert.equal(report.forecasts.progress.status, 'NOT_PRESENT');
  assert.equal(report.originalContext.progress.status, 'NOT_PRESENT');
  assert.equal(report.semanticUnionPerformed, false);
});

test('private working-directory cleanup failure cannot publish an AUDIT_COMPLETED report', async t => {
  const { options, privateRoot } = await fixture(t);
  const realRemove = fs.rm;
  let failed = false;
  try {
    fs.rm = async (file, ...args) => {
      if (!failed && path.basename(String(file)).startsWith('saved-input-audit-')) {
        failed = true;
        throw new Error('secret-error-canary: private cleanup path');
      }
      return realRemove(file, ...args);
    };
    const report = await auditSavedWeatherInputs(options);
    assert.equal(report.status, 'AUDIT_FAILED_CLOSED');
    assert.equal(report.code, 'PRIVATE_TEMP_CLEANUP_FAILED');
    safeReport(report, privateRoot);
    assert.equal((await fs.readdir(privateRoot)).some(name => name.startsWith('saved-input-audit-')), false,
      'failure cleanup is retried without reporting success');
    const saved = JSON.parse(await fs.readFile(options.outputPath, 'utf8'));
    assert.equal(saved.status, 'AUDIT_FAILED_CLOSED');
  } finally { fs.rm = realRemove; }
});

test('wrong exact cache key, outside cipher and symlinked paths fail closed', async t => {
  const { options, folder, privateRoot } = await fixture(t);
  const wrong = await auditSavedWeatherInputs({ ...options, progressCacheKey: `${progressCacheKey}-other` });
  assert.equal(wrong.code, 'PROGRESS_IDENTITY_INVALID');
  const outside = await auditSavedWeatherInputs({ ...options, outputPath: path.join(privateRoot, 'outside-report.json'), progressFile: path.join(folder, 'outside.encrypted') });
  assert.equal(outside.code, 'PRIVATE_PATH_INVALID');
  const linked = path.join(folder, 'linked-private');
  await fs.symlink(privateRoot, linked, process.platform === 'win32' ? 'junction' : 'dir');
  const report = await auditSavedWeatherInputs({ ...options, privateRoot: linked, outputPath: path.join(linked, 'linked-report.json') });
  assert.equal(report.code, 'PRIVATE_ROOT_INVALID'); safeReport(report, privateRoot);
  const linkedChild = path.join(privateRoot, 'linked-child');
  await fs.symlink(folder, linkedChild, process.platform === 'win32' ? 'junction' : 'dir');
  const child = await auditSavedWeatherInputs({ ...options, outputPath: path.join(linkedChild, 'must-not-write.json') });
  assert.equal(child.code, 'PRIVATE_PATH_INVALID');
  await assert.rejects(fs.access(path.join(folder, 'must-not-write.json')));
});

test('saved original-current-context availability detects loss at the prospective active-context boundary', async t => {
  const folder = await temp(t);
  const part = { partId: 'coastal-part-sensitive', zoneId: 'zone-sensitive', waterPoint: [8, 55], onshoreDirectionDeg: 90 };
  const identity = dmiExpectedIdentityForPart(part);
  const epoch = Date.parse('2026-09-29T16:00:00.000Z'), at = n => new Date(epoch + n * 3_600_000).toISOString();
  const vectorSelection = 'nearest-shared-uv-column-across-dmi-collections-then-deepest-valid-layer';
  const step = { itemId: 'synthetic-private-item', assetIdentitySha256: 'a'.repeat(64), nativeValidTime: at(0), leadTimeHours: 12, acquiredAt: at(-1), itemUpdatedAt: at(-11), optionalFieldSet: [] };
  const source = { provider: 'dmi', fallback: false, collection: 'dkss_idw', collectionFamily: 'marine',
    componentKind: 'ocean-current-vector', fieldSet: ['current-u', 'current-v'],
    spatialSelection: 'nearest-shared-grid-cell-no-spatial-interpolation', vectorSemanticsVersion: 3,
    vectorSelection, verticalLayer: 'depth:1', verticalLayerRankM: 1, ...identity, component: 'current',
    modelRun: at(-12), ...step, samplingPoint: [...part.waterPoint], gridPoint: [...part.waterPoint],
    gridDefinitionSha256: 'b'.repeat(64), distanceKm: 0, spatialSemanticsVersion: 1,
    temporalResolution: 'native', nativeValidTimes: [at(0)], nativeSteps: [step] };
  const hourly = Array.from({ length: DMI_FORECAST_HOURS }, (_, i) => ({ time: at(i),
    currentUMps: i ? null : 0.1, currentVMps: i ? null : 0.2, sources: i ? {} : { current: source } }));
  const records = new Map([[part.partId, { zoneId: identity.entityId, point: part.waterPoint, hourly }]]);
  const continuity = await packDmiPartContinuity(records, [part], at(0));
  const forecastFile = path.join(folder, 'forecast.json');
  await write(folder, 'forecast.json', { zones: {}, partContinuity: continuity });
  const index = await inspectDmiForecastFile(forecastFile);
  const parts = new Map([[part.partId, part]]);
  const baseline = { currentVectorSemanticsVersion: 3, currentVectorSelection: vectorSelection,
    currentMaxDistanceKm: 5, zones: { [identity.entityId]: { ...identity } } };
  const counts = await measureSavedCurrentContexts(index, parts, baseline, { ...baseline, zones: {} });
  assert.equal(counts.counts.finiteCurrentPairs, 1);
  assert.equal(counts.counts.baselineContextAccepted, 1);
  assert.equal(counts.counts.progressContextAccepted, 0);
  assert.equal(counts.counts.baselineOnly, 1);
  assert.equal(counts.counts.noSavedContext, 0);
  const neither = await measureSavedCurrentContexts(index, parts, null, { ...baseline, zones: {} });
  assert.equal(neither.counts.noSavedContext, 1);
  const moved = await measureSavedCurrentContexts(index, new Map([[part.partId, { ...part, waterPoint: [8.1, 55] }]]), baseline, baseline);
  assert.equal(moved.counts.geometryMismatchEntries, 1);
  assert.equal(moved.counts.finiteCurrentPairs, 0);
  safeReport(counts, folder);
  const changedSource = { ...baseline, currentVectorSelection: 'secret-error-canary' };
  const changed = await measureSavedCurrentContexts(index, parts, changedSource, null);
  assert.equal(changed.counts.noSavedContext, 1, 'an arbitrary header cannot replace the original context');
  for (const damaged of [
    { ...continuity, rawBytes: 3 * 1024 * 1024 * 1024 },
    { ...continuity, compressedBytes: 200 * 1024 * 1024 },
    { ...continuity, entries: [{ ...continuity.entries[0], rawSha256: 'f'.repeat(64) }] },
    { ...continuity, entries: [{ ...continuity.entries[0], compressedSha256: 'f'.repeat(64) }] },
    { ...continuity, productionReferenceAt: at(1) },
  ]) {
    await write(folder, 'damaged.json', { zones: {}, partContinuity: damaged });
    const invalid = await inspectDmiForecastFile(path.join(folder, 'damaged.json'));
    await assert.rejects(measureSavedCurrentContexts(invalid, parts, baseline, baseline), /CONTINUITY_INSPECTION_FAILED/);
  }
});


function syntheticRawManifest(native) {
  return { schemaVersion: 2, assets: Object.fromEntries(native.map((row, i) => {
    const canonicalHref = `https://synthetic.invalid/native-${i * 3}.grib`;
    const source = row.sources.current;
    const name = crypto.createHash('sha256').update(canonicalHref).digest('hex').slice(0, 24) + '.grib';
    return [name, { ...source, validTime: source.nativeValidTime, canonicalHref }];
  })) };
}

async function rejectRawFileOpens(t, directory, inspect) {
  const root = await fs.realpath(directory);
  const originalOpen = fs.open, originalRead = fs.readFile;
  let attempts = 0;
  const guard = original => async (file, ...args) => {
    if (typeof file === 'string') {
      const relative = path.relative(root, path.resolve(file));
      if (relative && relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative)
        && path.basename(file) !== 'asset-manifest.json') {
        attempts++;
        throw new Error('secret-error-canary: RAW file must never be opened');
      }
    }
    return original(file, ...args);
  };
  const hooks = [t.mock.method(fs, 'open', guard(originalOpen)), t.mock.method(fs, 'readFile', guard(originalRead))];
  try { return await inspect(); }
  finally {
    for (const hook of hooks.reverse()) hook.mock.restore();
    assert.equal(attempts, 0, 'Filename/size inspection must never open a RAW file.');
  }
}

test('RAW file inventory distinguishes manifested and unmanifested prefix candidates without opening bytes', async t => {
  const folder = await temp(t), raw = path.join(folder, '.cache/dmi-grib');
  await fs.mkdir(raw, { recursive: true });
  const part = { partId: 'coastal-part-sensitive', zoneId: 'zone-sensitive', waterPoint: [8, 55] };
  const f = nativeFixture(part, undefined, true), parts = new Map([[part.partId, part]]);
  const document = f.donor(f.native), manifest = syntheticRawManifest(f.native);
  const first = Object.keys(manifest.assets)[0], source = f.native[0].sources.current;
  const bytes = Buffer.alloc(source.contentLengthBytes, 31);
  await fs.writeFile(path.join(raw, first), bytes);
  await fs.writeFile(path.join(raw, `${source.assetIdentitySha256.slice(0, 24)}.grib.tmp`), bytes);
  await fs.writeFile(path.join(raw, 'asset-manifest.json'), JSON.stringify(manifest));
  const before = JSON.stringify({ document, manifest });
  await rejectRawFileOpens(t, raw, async () => {
    const inventory = await inspectSavedRawFileInventory(folder);
    assert.equal(inventory.status, 'MEASURED');
    assert.equal(inventory.fileCandidates, 1);
    assert.equal(inventory.otherRegularFiles, 2, 'A double suffix is not a normal cached_asset_path filename.');
    const index = indexSavedRawManifest(manifest);
    const measured = measureSavedRawCaptureMatches(document, parts, index, inventory);
    assert.deepEqual(measured.counts, measureSavedRawCaptureMatches(document, parts, index).counts);
    assert.deepEqual(measured.filePresence.manifestAssetIdentityPresent,
      { potentialFileCandidates: 1, missing: 1, ambiguous: 0, sizeMismatch: 0 });
    assert.deepEqual(measured.filePresence.unmanifestedFilenameCandidates,
      { potentialFileCandidates: 0, missing: 0, ambiguous: 0, sizeMismatch: 0 });
    const absent = structuredClone(manifest); delete absent.assets[first];
    const unmanifested = measureSavedRawCaptureMatches(document, parts, indexSavedRawManifest(absent), inventory);
    assert.equal(unmanifested.counts.assetIdentityAbsentRows, 1);
    assert.deepEqual(unmanifested.filePresence.unmanifestedFilenameCandidates,
      { potentialFileCandidates: 1, missing: 0, ambiguous: 0, sizeMismatch: 0 });
    const unavailable = measureSavedRawCaptureMatches(document, parts, indexSavedRawManifest(null), inventory);
    assert.deepEqual(unavailable.filePresence.manifestUnavailable,
      { potentialFileCandidates: 1, missing: 1, ambiguous: 0, sizeMismatch: 0 });
    assert.equal(unavailable.counts.unclassifiedRows, 2);
    for (const result of [measured, unmanifested, unavailable]) safeReport(result, folder);
  });
  assert.equal(JSON.stringify({ document, manifest }), before);
});

test('RAW inventory missing, collision and size mismatch remain metadata categories rather than admission', async t => {
  const folder = await temp(t), raw = path.join(folder, '.cache/dmi-grib');
  const part = { partId: 'coastal-part-sensitive', zoneId: 'zone-sensitive', waterPoint: [8, 55] };
  const f = nativeFixture(part, undefined, true), parts = new Map([[part.partId, part]]);
  const document = f.donor(f.native), index = indexSavedRawManifest(syntheticRawManifest(f.native));
  const missing = await inspectSavedRawFileInventory(folder);
  assert.equal(missing.status, 'MISSING');
  assert.deepEqual(measureSavedRawCaptureMatches(document, parts, index, missing).filePresence.manifestAssetIdentityPresent,
    { potentialFileCandidates: 0, missing: 2, ambiguous: 0, sizeMismatch: 0 });
  await fs.mkdir(raw, { recursive: true });
  const source = f.native[0].sources.current, prefix = source.assetIdentitySha256.slice(0, 24);
  await fs.writeFile(path.join(raw, `${prefix}.grib`), Buffer.alloc(source.contentLengthBytes - 1));
  await rejectRawFileOpens(t, raw, async () => {
    const measured = measureSavedRawCaptureMatches(document, parts, index, await inspectSavedRawFileInventory(folder));
    assert.deepEqual(measured.filePresence.manifestAssetIdentityPresent,
      { potentialFileCandidates: 0, missing: 1, ambiguous: 0, sizeMismatch: 1 });
    assert.equal(measured.counts.exactCaptureMatchRows, 2, 'Physical metadata cannot rewrite manifest-match counts.');
  });
  await fs.writeFile(path.join(raw, `${prefix}.bin`), Buffer.alloc(source.contentLengthBytes));
  await rejectRawFileOpens(t, raw, async () => {
    const measured = measureSavedRawCaptureMatches(document, parts, index, await inspectSavedRawFileInventory(folder));
    assert.deepEqual(measured.filePresence.manifestAssetIdentityPresent,
      { potentialFileCandidates: 0, missing: 1, ambiguous: 1, sizeMismatch: 0 },
    'Two suffix candidates remain ambiguous even when only one has the captured size.');
    safeReport(measured, folder);
  });
});

test('RAW file inventory fails closed on symlinks, nonregular entries and unknown lstat outcomes', async t => {
  const folder = await temp(t), raw = path.join(folder, '.cache/dmi-grib');
  await fs.mkdir(raw, { recursive: true });
  const target = path.join(folder, 'outside-target'); await fs.mkdir(target);
  const name = `${'a'.repeat(24)}.grib`, file = path.join(raw, name);
  await fs.symlink(target, file, process.platform === 'win32' ? 'junction' : 'dir');
  await rejectRawFileOpens(t, raw, async () => {
    await assert.rejects(inspectSavedRawFileInventory(folder), error => error.auditCode === 'RAW_FILE_INVENTORY_REJECTED');
  });
  await fs.unlink(file);
  await fs.mkdir(file);
  await assert.rejects(inspectSavedRawFileInventory(folder), error => error.auditCode === 'RAW_FILE_INVENTORY_REJECTED');
  await fs.rmdir(file);
  await fs.writeFile(file, Buffer.alloc(3));
  const originalLstat = fs.lstat;
  const hook = t.mock.method(fs, 'lstat', async (candidate, ...args) => {
    if (path.basename(String(candidate)) === name) throw new Error('secret-error-canary: unknown physical file outcome');
    return originalLstat(candidate, ...args);
  });
  try {
    await assert.rejects(inspectSavedRawFileInventory(folder), error => {
      assert.equal(error.auditCode, 'RAW_FILE_INVENTORY_REJECTED');
      assert.equal(error.message, 'RAW_FILE_INVENTORY_REJECTED'); return true;
    });
  } finally { hook.mock.restore(); }
});

test('RAW manifest counts distinguish exact, acquisition-only and revision/content absence without RAW reads', () => {
  const part = { partId: 'coastal-part-sensitive', zoneId: 'zone-sensitive', waterPoint: [8, 55] };
  const f = nativeFixture(part, undefined, true), parts = new Map([[part.partId, part]]);
  const document = f.donor(f.native), manifest = syntheticRawManifest(f.native);
  const before = JSON.stringify({ document, manifest });
  const measure = value => measureSavedRawCaptureMatches(document, parts, indexSavedRawManifest(value));
  const capture = canonicalSavedDmiOriginalCapture(f.native[0].sources.current);
  assert(capture);
  const index = indexSavedRawManifest(manifest);
  assert.equal(acceptedCurrentRawCaptureFailure(index, capture), null);
  assert.equal(acceptedCurrentRawCaptureFailure(index, null), 'CURRENT_ORIGINAL_CAPTURE_METADATA_MISSING');
  const ambiguous = indexSavedRawManifest(manifest);
  const [captureKey] = ambiguous.withoutAcquired.keys();
  ambiguous.withoutAcquired.set(captureKey, 2);
  assert.equal(acceptedCurrentRawCaptureFailure(ambiguous, capture), 'CURRENT_ORIGINAL_RAW_MATCH_AMBIGUOUS');
  const positive = measure(manifest);
  assert.equal(positive.counts.nativeCurrentRows, 2);
  assert.equal(positive.counts.exactCaptureMatchRows, 2);
  assert.equal(positive.counts.rejectedNativeRows, 0);
  assert.equal(positive.counts.invalidCaptureRows, 0);
  const first = Object.keys(manifest.assets)[0];
  for (const [key, value, category] of [
    ['acquiredAt', '2026-09-29T15:00:00.000001Z', 'acquiredAtOnlyMismatchRows'],
    ['contentSha256', 'd'.repeat(64), 'otherRevisionOrContentMismatchRows'],
    ['itemUpdatedAt', '2026-09-29T05:00:00.000001Z', 'otherRevisionOrContentMismatchRows'],
    ['itemId', 'different-private-item', 'otherRevisionOrContentMismatchRows'],
  ]) {
    const changed = structuredClone(manifest); changed.assets[first][key] = value;
    const result = measure(changed);
    assert.equal(result.counts[category], 1, key);
    assert.equal(acceptedCurrentRawCaptureFailure(indexSavedRawManifest(changed), capture),
      key === 'acquiredAt' ? null : 'CURRENT_ORIGINAL_RAW_REVISION_MISMATCH', key);
    assert.equal(result.counts.exactCaptureMatchRows, 1, key);
    safeReport(result, 'secret-error-canary');
  }
  const absent = structuredClone(manifest); delete absent.assets[first];
  assert.equal(measure(absent).counts.assetIdentityAbsentRows, 1);
  assert.equal(acceptedCurrentRawCaptureFailure(indexSavedRawManifest(absent), capture), 'CURRENT_ORIGINAL_RAW_ASSET_ABSENT');
  for (const mutation of [
    row => { row.assetIdentitySha256 = 'f'.repeat(64); },
    row => { row.contentLengthBytes = true; },
    row => { row.assetSizeBytes++; },
    row => { row.itemCreatedAt = 'not-a-time'; },
    row => { row.acquiredAt = '2026-02-30T00:00:00Z'; },
    row => { row.canonicalHref = 'https://synthetic.invalid/different.grib'; },
  ]) {
    const bad = structuredClone(manifest); mutation(bad.assets[first]);
    const index = indexSavedRawManifest(bad);
    assert.equal(index.counts.invalidRows, 1);
    assert.equal(measureSavedRawCaptureMatches(document, parts, index).counts.exactCaptureMatchRows, 1);
  }
  for (const malformed of [null, [], { schemaVersion: 1, assets: {} }, { schemaVersion: 2, assets: [] }]) {
    const result = measure(malformed);
    assert.equal(result.status, 'MALFORMED'); assert.equal(result.counts.unclassifiedRows, 2);
    assert.equal(result.counts.assetIdentityAbsentRows, 0, 'malformed is not evidence of absence');
  }
  const equiv = structuredClone(manifest);
  equiv.assets[first].acquiredAt = '2026-09-29T17:00:00.000000+02:00';
  assert.equal(measure(equiv).counts.exactCaptureMatchRows, 2, 'Python UTC and six-digit canonical spelling');
  const derived = structuredClone(document);
  Object.values(derived.zones)[0].hourly[f.native[0].time].sources.current.nativeSteps = [];
  assert.equal(measureSavedRawCaptureMatches(derived, parts, indexSavedRawManifest(manifest)).counts.rejectedNativeRows, 1);
  assert.equal(JSON.stringify({ document, manifest }), before);
  safeReport(positive, 'secret-error-canary');
});

test('RAW manifest receipt presence and current policy exclusions never become RAW repair needs', () => {
  const part = { partId: 'coastal-part-sensitive', zoneId: 'DK-B01-02', waterPoint: [8, 55] };
  const f = nativeFixture(part, undefined, true), parts = new Map([[part.partId, part]]);
  const native = structuredClone(f.native);
  // Deliberately contradictory metadata: presence is not a qualification claim.
  native[0].sources.current.nativeGridSampling = false;
  const document = f.donor(native), manifest = syntheticRawManifest(native);
  const first = Object.keys(manifest.assets)[0];
  manifest.assets[first].acquiredAt = '2026-09-29T15:00:00.000001Z';
  const before = JSON.stringify({ document, manifest });
  const measured = measureSavedRawCaptureMatches(document, parts, indexSavedRawManifest(manifest));
  assert.equal(inspectDmiNativeGridSampling(native[0].sources.current).status, 'contradictory');
  assert.equal(measured.counts.samplingReceiptPresentRows, 1);
  assert.equal(measured.counts.exactCaptureMatchRows, 1);
  assert.equal(measured.counts.acquiredAtOnlyMismatchRows, 0);
  assert.equal(measured.counts.excludedByCurrentPolicyRows, 0);
  assert.equal(JSON.stringify({ document, manifest }), before);
  const lfNative = structuredClone(f.native);
  lfNative[0].sources.current.collection = 'dkss_lf';
  const lfDocument = f.donor(lfNative), lfManifest = syntheticRawManifest(lfNative);
  const lfBefore = JSON.stringify({ lfDocument, lfManifest });
  const excluded = measureSavedRawCaptureMatches(lfDocument, parts, indexSavedRawManifest(lfManifest));
  assert.equal(excluded.counts.rejectedNativeRows, 0, 'genuine normal original verifier still accepts the synthetic LF row');
  assert.equal(excluded.counts.excludedByCurrentPolicyRows, 1, 'normal owner collection policy excludes LF current');
  assert.equal(excluded.counts.exactCaptureMatchRows, 1, 'eligible IDW row remains counted');
  assert.equal(JSON.stringify({ lfDocument, lfManifest }), lfBefore);
  for (const result of [measured, excluded]) {
    const { nativeCurrentRows, ...categories } = result.counts;
    assert.equal(Object.values(categories).reduce((total, value) => total + value, 0), nativeCurrentRows);
    safeReport(result, 'secret-error-canary');
  }
});

test('RAW manifest option uses the normal authenticated donor loop, leaves originals intact and remains default off', async t => {
  const f = await fixture(t, { nativeProofs: true, rawCaptures: true });
  const localRepository = path.join(f.folder, 'diagnostic-repository');
  await fs.mkdir(localRepository);
  await write(localRepository, '.cache/dmi-grib/asset-manifest.json', syntheticRawManifest(f.nativeData.native));
  const rawCacheKey = `dmi-grib-v4-Linux-2026-W40-${progressSource}`;
  const originals = new Map();
  for (const file of [f.options.progressFile, path.join(f.source, 'data/live/conditions.json'),
    path.join(localRepository, '.cache/dmi-grib/asset-manifest.json')]) originals.set(file, await fs.readFile(file));
  const report = await auditSavedWeatherInputs({ ...f.options, repositoryRoot: localRepository, includeRawManifest: true, rawCacheKey });
  assert.equal(report.status, 'AUDIT_COMPLETED', JSON.stringify(report));
  const raw = report.nativeProofAvailability.rawManifestCaptureCounts;
  assert.equal(raw.status, 'MEASURED');
  assert.equal(raw.counts.validMarineRows, 2);
  assert.deepEqual(Object.fromEntries(Object.entries(raw.donors).map(([key, row]) => [key, row.counts?.exactCaptureMatchRows])),
    { baselineBulk: 0, baselineActive: 1, baselineCandidate: 2, progressActive: 1, progressCandidate: 2 });
  assert.equal(raw.rawFilesOpened, false); assert.equal(raw.rawBytesVerified, false); assert.equal(raw.sourceAdmissionPerformed, false);
  assert.equal(Object.hasOwn(raw, 'inventoryMetadataInspected'), false, 'File metadata inspection remains default OFF.');
  assert.ok(Object.values(raw.donors).every(donor => !Object.hasOwn(donor, 'filePresence')));
  assert.equal(report.exactProgressAuthenticated, true);
  assert.equal(report.semanticUnionPerformed, false);
  // Only a manifest exists: even stat/open of a supposed GRIB cannot be needed.
  assert.deepEqual(await fs.readdir(path.join(localRepository, '.cache/dmi-grib')), ['asset-manifest.json']);
  for (const [file, bytes] of originals) assert.deepEqual(await fs.readFile(file), bytes);
  const ordinary = await auditSavedWeatherInputs({ ...f.options, repositoryRoot: localRepository,
    outputPath: path.join(f.privateRoot, 'default-report.json') });
  assert.equal(ordinary.status, 'AUDIT_COMPLETED');
  assert.equal(Object.hasOwn(ordinary.nativeProofAvailability, 'rawManifestCaptureCounts'), false);
  assert.deepEqual(ordinary.nativeProofAvailability, Object.fromEntries(Object.entries(report.nativeProofAvailability)
    .filter(([key]) => key !== 'rawManifestCaptureCounts')));
  const rawDirectory = path.join(localRepository, '.cache/dmi-grib');
  const candidate = Object.keys(syntheticRawManifest(f.nativeData.native).assets)[0];
  await fs.writeFile(path.join(rawDirectory, candidate), Buffer.alloc(f.nativeData.native[0].sources.current.contentLengthBytes, 31));
  // Reuse the actual normal donor loop and its authenticated fixture files.
  // The separate fixed-source scope test below requires the real old-family
  // baseline route; this small current-family fixture cannot impersonate it.
  const withPresence = await rejectRawFileOpens(t, rawDirectory, async () => measureSavedNativeProofAvailability({
    baselineIndex: await inspectDmiForecastFile(path.join(f.source, 'data/live/dmi-forecast-cache.json')),
    progressIndex: await inspectDmiForecastFile(path.join(f.progressRoot, 'data/live/dmi-forecast-cache.json')),
    parts: new Map(Object.entries(f.conditions.coastalParts.parts).map(([partId, part]) => [partId, { ...part, partId }])),
    donorFiles: { baselineBulk: path.join(f.source, 'data/live/dmi-bulk-cache.json'),
      baselineActive: path.join(f.source, PRIVATE_WEATHER_COMPONENT_FILES.dmiActive),
      baselineCandidate: path.join(f.source, PRIVATE_WEATHER_COMPONENT_FILES.dmiCandidate),
      progressActive: path.join(f.progressRoot, PRIVATE_WEATHER_COMPONENT_FILES.dmiActive),
      progressCandidate: path.join(f.progressRoot, PRIVATE_WEATHER_COMPONENT_FILES.dmiCandidate) },
    rawManifest: indexSavedRawManifest(syntheticRawManifest(f.nativeData.native)),
    rawFileInventory: await inspectSavedRawFileInventory(localRepository),
  }));
  const presence = withPresence.rawManifestCaptureCounts;
  assert.equal(presence.inventoryMetadataInspected, true);
  assert.equal(presence.fileInventoryStatus, 'MEASURED');
  assert.equal(presence.fileInventoryCandidates, 1);
  assert.equal(presence.otherRegularInventoryFiles, 1);
  assert.equal(presence.rawFilesOpened, false); assert.equal(presence.rawBytesVerified, false); assert.equal(presence.sourceAdmissionPerformed, false);
  assert.deepEqual(presence.counts, raw.counts);
  for (const [key, donor] of Object.entries(raw.donors)) {
    assert.deepEqual(presence.donors[key].counts, donor.counts);
  }
  assert.deepEqual(presence.donors.progressCandidate.filePresence.manifestAssetIdentityPresent,
    { potentialFileCandidates: 1, missing: 1, ambiguous: 0, sizeMismatch: 0 });
  assert.deepEqual(Object.fromEntries(Object.entries(withPresence)
    .filter(([key]) => key !== 'rawManifestCaptureCounts')), ordinary.nativeProofAvailability);
  for (const [file, bytes] of originals) assert.deepEqual(await fs.readFile(file), bytes);
  for (const options of [{ includeRawManifest: 'true', rawCacheKey },
    { includeRawManifest: true, rawCacheKey: rawCacheKey + '-other' },
    { includeRawManifest: false, rawCacheKey }]) {
    const result = await auditSavedWeatherInputs({ ...f.options, ...options,
      outputPath: path.join(f.privateRoot, 'must-not-be-written.json') });
    assert.equal(result.status, 'AUDIT_FAILED_CLOSED');
    assert.ok(['MODE_INVALID', 'RAW_CACHE_IDENTITY_INVALID'].includes(result.code));
  }
  for (const value of [report, ordinary, withPresence]) safeReport(value, f.privateRoot);
});

test('fixed older RAW source, file-presence opt-in and target guards reject invalid input before transport', async t => {
  const f = await fixture(t), calls = f.calls.length;
  const fixed = { includeRawManifest: true, rawManifestSource: '38577766010-1',
    rawCacheKey: 'dmi-grib-v4-Linux-2026-W42-38577766010-1', progressSource: '38692413809-1',
    progressCacheKey: 'weather-private-progress-encrypted-v2-Linux-main-38692413809-1',
    progressBaselineTargetHour: '2026-10-14T18:00:00.000Z' };
  const sameRunKey = `dmi-grib-v4-Linux-2026-W40-${progressSource}`;
  const cases = [
    [{ ...fixed, rawManifestSource: '38577766010-2' }, 'RAW_CACHE_IDENTITY_INVALID'],
    [{ ...fixed, rawManifestSource: 38577766010 }, 'RAW_CACHE_IDENTITY_INVALID'],
    [{ ...fixed, rawCacheKey: 'dmi-grib-v4-Linux-2026-W43-38577766010-1' }, 'RAW_CACHE_IDENTITY_INVALID'],
    [{ ...fixed, rawCacheKey: sameRunKey }, 'RAW_CACHE_IDENTITY_INVALID'],
    [{ ...fixed, rawManifestSource: null }, 'RAW_CACHE_IDENTITY_INVALID'],
    [{ ...fixed, includeRawManifest: false }, 'RAW_CACHE_IDENTITY_INVALID'],
    [{ ...fixed, mode: 'describe' }, 'MODE_INVALID'],
    [{ includeRawFilePresence: true }, 'MODE_INVALID'],
    [{ includeRawManifest: true, rawCacheKey: sameRunKey, includeRawFilePresence: true }, 'MODE_INVALID'],
    [{ includeRawFilePresence: 'true', ...fixed }, 'MODE_INVALID'],
    [{ ...fixed, progressSource }, 'RAW_CACHE_IDENTITY_INVALID'],
    [{ ...fixed, progressCacheKey: `weather-private-progress-encrypted-v2-Linux-main-${fixed.rawManifestSource}` }, 'RAW_CACHE_IDENTITY_INVALID'],
    [{ ...fixed, progressBaselineTargetHour: null }, 'RAW_CACHE_IDENTITY_INVALID'],
    [{ ...fixed, progressBaselineTargetHour: '2026-09-29T17:00:00Z' }, 'PROGRESS_BASELINE_TARGET_INVALID'],
    [{ ...fixed, progressBaselineTargetHour: f.conditions.productionReferenceAt }, 'RAW_CACHE_IDENTITY_INVALID'],
  ];
  for (const [i, [options, code]] of cases.entries()) {
    const result = await auditSavedWeatherInputs({ ...f.options, ...options,
      outputPath: path.join(f.privateRoot, `invalid-raw-source-${i}.json`) });
    assert.equal(result.status, 'AUDIT_FAILED_CLOSED'); assert.equal(result.code, code, JSON.stringify(result));
    assert.equal(f.calls.length, calls, 'Invalid RAW source/options/target cannot reach protected transport.');
    safeReport(result, f.privateRoot);
  }
  const validScope = await auditSavedWeatherInputs({ ...f.options, ...fixed, includeRawFilePresence: true,
    outputPath: path.join(f.privateRoot, 'valid-fixed-scope-wrong-original-family.json') });
  assert.equal(validScope.status, 'AUDIT_FAILED_CLOSED');
  assert.equal(validScope.phase, 'PROGRESS_BASELINE_RECONSTRUCTION');
  assert.equal(validScope.code, 'PROGRESS_BASELINE_RECONSTRUCTION_REJECTED');
  assert.ok(f.calls.length > calls, 'The exact allowed scope reaches authenticated restore but cannot bypass original-family admission.');
  assert.equal(validScope.normalProgressBaselineUsed, false);
  safeReport(validScope, f.privateRoot);
});

test('RAW manifest CLI rejects malformed boolean before any credential or input read', () => {
  for (const flag of ['--include-raw-manifest', '--include-raw-file-presence']) for (const value of ['1', 'TRUE', 'yes']) {
    const result = spawnSync(process.execPath, ['scripts/audit-saved-weather-inputs.mjs', 'audit',
      flag, value], { cwd: repositoryRoot, encoding: 'utf8' });
    assert.equal(result.status, 1); assert.equal(result.stdout, '');
    assert.equal(result.stderr.trim(), 'SAVED_WEATHER_INPUT_AUDIT_FAILED_CLOSED');
  }
});

test('selected preflight defaults OFF and rejects mixed or undeclared scopes before transport', async t => {
  const f = await fixture(t), before = f.calls.length;
  const fixed = { progressSource: '38692413809-1',
    progressCacheKey: 'weather-private-progress-encrypted-v2-Linux-main-38692413809-1',
    progressBaselineTargetHour: '2026-10-14T18:00:00.000Z', includeSelectedCurrentPreflight: true };
  const newer = { ...fixed, progressSource: '38768040429-1',
    progressCacheKey: 'weather-private-progress-encrypted-v2-Linux-main-38768040429-1',
    progressBaselineTargetHour: '2026-10-15T16:00:00.000Z' };
  for (const mutation of [
    { includeSelectedCurrentPreflight: 'true' },
    { includeSelectedCurrentPreflight: true },
    { ...fixed, mode: 'describe' }, { ...fixed, includeRawManifest: true },
    { ...fixed, includeRawFilePresence: true }, { ...fixed, rawManifestSource: '38577766010-1' },
    { ...fixed, rawCacheKey: 'dmi-grib-v4-Linux-2026-W42-38692413809-1' },
    { ...fixed, progressBaselineTargetHour: newer.progressBaselineTargetHour },
    { ...newer, progressCacheKey: fixed.progressCacheKey },
    { ...fixed, progressSource: '38692413809-2' },
  ]) {
    const report = await auditSavedWeatherInputs({ ...f.options, ...mutation });
    assert.equal(report.status, 'AUDIT_FAILED_CLOSED'); assert.equal(report.code, 'MODE_INVALID');
    assert.equal(f.calls.length, before); assert.equal(Object.hasOwn(report, 'selectedCurrentPreflight'), false);
    safeReport(report, f.privateRoot);
  }
  const ordinary = await auditSavedWeatherInputs(f.options);
  const explicitFalse = await auditSavedWeatherInputs({ ...f.options, includeSelectedCurrentPreflight: false,
    outputPath: path.join(f.privateRoot, 'explicit-false.json') });
  assert.equal(ordinary.status, 'AUDIT_COMPLETED'); assert.equal(explicitFalse.status, 'AUDIT_COMPLETED');
  assert.equal(Object.hasOwn(ordinary, 'selectedCurrentPreflight'), false);
  assert.equal(Object.hasOwn(explicitFalse, 'selectedCurrentPreflight'), false);
  const withoutResources = ({ resources, ...report }) => report;
  assert.deepEqual(withoutResources(explicitFalse), withoutResources(ordinary));
});

test('selected preflight actual CLI accepts exact true/false and rejects invalid booleans without exit13 or network', () => {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
    new Set(['PATH','SYSTEMROOT','WINDIR','TEMP','TMP','TMPDIR','COMSPEC','PATHEXT']).has(key.toUpperCase())));
  const guard = 'data:text/javascript,' + encodeURIComponent(`globalThis.fetch=()=>{process.exit(97);};`);
  const run = args => spawnSync(process.execPath, ['--import', guard, 'scripts/audit-saved-weather-inputs.mjs', 'audit',
    ...args], { cwd: repositoryRoot, env, encoding: 'utf8', timeout: 10_000, maxBuffer: 64 * 1024, windowsHide: true });
  for (const value of ['true','false']) {
    const args = ['--include-selected-current-preflight', value, '--private-root', fileURLToPath(import.meta.url)];
    if (value === 'true') args.push('--progress-source', '38692413809-1', '--progress-cache-key',
      'weather-private-progress-encrypted-v2-Linux-main-38692413809-1', '--progress-baseline-target-hour', '2026-10-14T18:00:00.000Z');
    const result = run(args);
    assert.equal(result.error, undefined); assert.equal(result.signal, null); assert.equal(result.status, 1);
    assert.equal(result.stderr, ''); assert.equal(JSON.parse(result.stdout).code, 'PRIVATE_ROOT_INVALID');
  }
  for (const value of ['1','TRUE','yes']) {
    const result = run(['--include-selected-current-preflight', value]);
    assert.equal(result.status, 1); assert.equal(result.stdout, '');
    assert.equal(result.stderr.trim(), 'SAVED_WEATHER_INPUT_AUDIT_FAILED_CLOSED');
  }
});

test('audit source has no production entrypoint or publication calls', async () => {
  const source = await fs.readFile(new URL('./audit-saved-weather-inputs.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /import\s*\(?\s*['"][^'"]*update-weather/);
  assert.doesNotMatch(source, /mode:\s*['"](?:save|restore)['"]/);
  assert.doesNotMatch(source, /buildRavScoreProductionPartSeries|mergeVerifiedProtectedProgressComponents|\.uploadImmutable\(/);
});

test('sealed diagnosis pins the exact artifact, original attempt, repository, digest and expiry', () => {
  const artifact = { id: sealedTarget.artifactId, name: sealedTarget.artifactName,
    digest: sealedTarget.artifactDigest, size_in_bytes: sealedTarget.artifactBytes,
    expired: false, expires_at: '2026-10-04T18:34:41Z', workflow_run: {
      id: sealedTarget.runId, head_sha: sealedTarget.sourceHead, head_branch: 'main',
      repository_id: sealedTarget.repositoryId, head_repository_id: sealedTarget.repositoryId } };
  const run = { id: sealedTarget.runId, run_attempt: 1, head_sha: sealedTarget.sourceHead,
    status: 'completed', conclusion: 'success', head_branch: 'main', event: 'workflow_dispatch',
    path: '.github/workflows/run-current-weather-once.yml',
    repository: { full_name: sealedTarget.repository }, head_repository: { full_name: sealedTarget.repository } };
  const now = '2026-10-03T20:00:00.000Z';
  assert.equal(validateSealedCurrentSourceTarget(artifact, run, now), true);
  for (const delta of [{ id: artifact.id + 1 }, { digest: 'sha256:' + '0'.repeat(64) },
    { expired: true }, { size_in_bytes: artifact.size_in_bytes + 1 },
    { workflow_run: { ...artifact.workflow_run, head_repository_id: 1 } }]) {
    assert.throws(() => validateSealedCurrentSourceTarget({ ...artifact, ...delta }, run, now), /TARGET_REJECTED/);
  }
  for (const delta of [{ run_attempt: 2 }, { head_sha: 'a'.repeat(40) }, { status: 'in_progress' },
    { head_repository: { full_name: 'untrusted/fork' } }]) {
    assert.throws(() => validateSealedCurrentSourceTarget(artifact, { ...run, ...delta }, now), /TARGET_REJECTED/);
  }
  assert.throws(() => validateSealedCurrentSourceTarget(artifact, run, '2026-10-04T18:34:41.000Z'), /TARGET_REJECTED/);
});

test('sealed current diagnosis reuses actual verifier/replay and publishes only bounded aggregates', () => {
  const reference = '2026-10-03T16:00:00.000Z', epoch = Date.parse(reference);
  const part = { partId: 'dk-b01-02-national-part-01', zoneId: 'DK-B01-02',
    waterPoint: [8.2713201, 56.827], onshoreDirectionDeg: 90 };
  const fixture = nativeFixture(part, reference); // Same existing native-source fixture.
  const evidence = Array.from({ length: 49 }, (_, i) => ({
    time: new Date(epoch + (i - 48) * 3_600_000).toISOString(), strength: 1 }));
  const replay = buildCurrentSupplyMemory(evidence, { referenceTime: reference });
  part.ravScoreModel = { currentState: { time: reference, currentReferenceAt: reference,
    currentEvidence: evidence, currentNativeHoldAuthorization: null, currentNativeHoldIntervalEnds: [],
    currentMemoryWindowHours: 48, currentMemoryReady: replay.memoryReady,
    currentMemoryStatus: replay.status, currentMemoryCoverageHours: replay.coverageHours,
    supplyPotential: replay.supplyPotential } };
  const native = evidence.map((item, i) => {
    const time = item.time.replace('.000Z', 'Z');
    return { time, 'current-u': 0.15, 'current-v': 0, sources: { current: {
      ...fixture.native[0].sources.current, collection: 'dkss_lf',
      gridPoint: [8.2713201, 56.827], distanceKm: 0,
      modelRun: new Date(epoch - 60 * 3_600_000).toISOString().replace('.000Z', 'Z'),
      itemUpdatedAt: new Date(epoch - 59 * 3_600_000).toISOString().replace('.000Z', 'Z'),
      nativeValidTime: time, leadTimeHours: i + 12,
    } } };
  });
  const bulk = fixture.donor(native);
  const before = JSON.stringify({ part, bulk });
  const measured = summarizeSealedCurrentPart(part, bulk);
  assert.equal(measured.replayedSupply, 100);
  assert.equal(measured.sourceCounts.LF_LAND_POINT, 49);
  assert.equal(measured.effectiveDeltaByMatchingSource.LF_LAND_POINT, 100);
  assert.equal(measured.directionCounts.inbound, 49);
  assert.match(measured.attribution, /NOT_CAUSAL_JOIN$/);
  assert.equal(measured.originalGribCellMask, 'NOT_IN_BASE_INVENTORY_NOT_MEASURED');
  assert.equal(JSON.stringify({ part, bulk }), before, 'inspection is byte-neutral in memory');
  safeReport(measured, 'secret-error-canary');
  assert.equal(JSON.stringify(measured).includes('8.2713201'), false);
  const zoneIds = [part.zoneId, ...Array.from({ length: 209 }, (_, i) => `SYNTHETIC-Z${i}`)];
  const nationalParts = Object.fromEntries(Array.from({ length: 673 }, (_, i) => [
    i === 0 ? part.partId : `synthetic-part-${i}`,
    { ...structuredClone(part), zoneId: zoneIds[i % 210] },
  ]));
  const nationalBefore = JSON.stringify(nationalParts);
  const national = summarizeSealedCurrentNationalParts(nationalParts, bulk, zoneIds);
  assert.equal(national.partCount, 673);
  assert.equal(national.zoneCount, 210);
  assert.equal(national.replayedPartCount, 673);
  assert.equal(national.readyPartCount, 673);
  assert.equal(national.allStatesReplayed, true);
  assert.equal(national.sourceCounts.LF_LAND_POINT, 49);
  assert.equal(national.sourceCounts.UNMATCHED, 672 * 49, 'missing matching bulk is not fabricated source attribution');
  assert.equal(national.byZone.length, 210);
  assert.equal(national.byZone.reduce((sum, zone) => sum + zone.parts, 0), 673);
  assert.match(national.pointClassification, /NOT_GLOBAL_LAND_MASK$/);
  assert.ok(Buffer.byteLength(JSON.stringify({ parts: [measured, measured, measured], national })) < 32 * 1024);
  safeReport(national, 'secret-error-canary');
  assert.equal(JSON.stringify(national).includes('8.2713201'), false);
  assert.equal(JSON.stringify(nationalParts), nationalBefore, 'all-part inspection leaves input unchanged');
  const absentState = structuredClone(nationalParts);
  delete absentState['synthetic-part-672'].ravScoreModel.currentState;
  const absent = summarizeSealedCurrentNationalParts(absentState, bulk, zoneIds);
  assert.equal(absent.stateAbsentPartCount, 1);
  assert.equal(absent.replayedPartCount, 672);
  assert.equal(absent.allStatesReplayed, false, 'absent state must not be reported as verified replay');
  assert.throws(() => summarizeSealedCurrentNationalParts(nationalParts, bulk, zoneIds.slice(1)), /NATIONAL_IDENTITY/);
  const wrongIdentity = structuredClone(nationalParts);
  wrongIdentity['synthetic-part-1'].zoneId = 'OUTSIDE-FIXED-ZONES';
  assert.throws(() => summarizeSealedCurrentNationalParts(wrongIdentity, bulk, zoneIds), /PART_IDENTITY/);
  const wrongState = structuredClone(nationalParts);
  wrongState['synthetic-part-1'].ravScoreModel.currentState.supplyPotential--;
  assert.throws(() => summarizeSealedCurrentNationalParts(wrongState, bulk, zoneIds), /STATE_REPLAY_MISMATCH/);
  const mismatched = structuredClone(bulk);
  Object.values(mismatched.zones)[0].hourly[native[0].time]['current-u'] = 0;
  const mixed = summarizeSealedCurrentPart(part, mismatched);
  assert.equal(mixed.sourceCounts.LF_LAND_POINT, 48);
  assert.equal(mixed.sourceCounts.UNMATCHED, 1);
  const noOriginalContext = summarizeSealedCurrentPart(part, { zones: bulk.zones });
  assert.equal(noOriginalContext.sourceCounts.UNMATCHED, 49);
  const bad = structuredClone(part);
  bad.ravScoreModel.currentState.supplyPotential--;
  assert.throws(() => summarizeSealedCurrentPart(bad, bulk), /STATE_REPLAY_MISMATCH/);
  const duplicate = structuredClone(bulk);
  Object.values(duplicate.zones)[0].hourly[reference] = native.at(-1);
  assert.throws(() => summarizeSealedCurrentPart(part, duplicate), /DUPLICATE_INPUT_TIME/);
});

test('sealed CLI failure never logs private path or exception payload', async t => {
  const directory = await temp(t);
  const reportPath = path.join(directory, 'safe.json');
  const outcome = spawnSync(process.execPath, ['scripts/audit-sealed-current-source.mjs', 'open',
    '--repository-root', repositoryRoot, '--input', path.join(directory, 'secret-error-canary-missing.bin'),
    '--report', reportPath], { cwd: repositoryRoot, encoding: 'utf8',
    env: { ...process.env, STAGED_PRIVATE_BUILD_MASTER_SECRET: 'sb_secret_synthetic-never-real' } });
  assert.equal(outcome.status, 1);
  assert.equal(outcome.stdout, '');
  assert.equal(outcome.stderr.trim(), 'SEALED_CURRENT_SOURCE_AUDIT_FAILED_CLOSED');
  const failure = JSON.parse(await fs.readFile(reportPath, 'utf8'));
  assert.deepEqual(failure, { kind: 'SEALED_CURRENT_SOURCE_AUDIT', status: 'FAILED_CLOSED',
    failedMode: 'open', privatePayloadIncluded: false, rawVectorsIncluded: false, productionPointerUnchanged: true });
  safeReport(failure, directory);
});

for (const location of ['baseline', 'progress']) for (const fault of ['close-noop', 'none'])
test('main audit pack JSON lifetime / ' + location + ' / ' + fault, { timeout: 30_000 }, async t => {
  const native = await import('node:fs');
  const { syncBuiltinESMExports } = await import('node:module');
  const childProcess = (await import('node:child_process')).default;
  const { openMeteoPartSha256 } = await import('./lib/open-meteo-part-bank.mjs');
  const body = { kind: 'RAVRADAR_PRIVATE_OPEN_METEO_PART_COMPONENT_BANK', schemaVersion: 1,
    responses: {}, records: [], syntheticReaderOnly: true };
  const packReaderBank = { ...body, bankSha256: openMeteoPartSha256(body) };
  const f = await fixture(t, { packReaderBank });
  const original = { open: fs.open, readFile: fs.readFile, mkdtemp: fs.mkdtemp, rm: fs.rm };
  const preserved = new Map();
  for (const file of [f.options.progressFile, f.options.descriptorPath,
    path.join(f.source, 'data/live/conditions.json'), path.join(f.source, PRIVATE_WEATHER_COMPONENT_FILES.openMeteoBank),
    path.join(f.source, '.cache/weather-component-inputs.pack')]) preserved.set(file, await original.readFile(file));
  const archiveHashes = f.built.objects.map(row => crypto.createHash('sha256').update(row.bytes).digest('hex'));
  const privateRoot = await fs.realpath(f.privateRoot), temporaryParent = await fs.realpath(os.tmpdir());
  let armed = true, reader, fd, identity, actualClose, observationFailure, reads = 0, closes = 0, launches = 0;
  const roots = [], removals = [], hooks = [];
  const probe = () => {
    try { const stat = native.fstatSync(fd); assert.equal(stat.dev, identity.dev); assert.equal(stat.ino, identity.ino); return 'OPEN_SAME_OBJECT'; }
    catch (error) { if (Object.getOwnPropertyDescriptor(error, 'code')?.value === 'EBADF') return 'CLOSED'; throw error; }
  };
  hooks.push(t.mock.method(globalThis, 'fetch', () => { throw Error('NO_REAL_NETWORK_ALLOWED'); }));
  hooks.push(t.mock.method(childProcess, 'spawn', () => { launches++; throw Error('NO_CP_OR_PROVIDER_CHILD_ALLOWED'); }));
  syncBuiltinESMExports();
  hooks.push(t.mock.method(fs, 'mkdtemp', async (...args) => {
    const folder = await Reflect.apply(original.mkdtemp, fs, args);
    if (armed && /^(saved-input-audit-|rr-encrypted-progress-)/.test(path.basename(folder))) {
      const physical = await fs.realpath(folder), stat = await fs.stat(physical);
      const kind = path.basename(folder).startsWith('saved-input-audit-') ? 'baseline' : 'progress';
      roots.push({ folder: physical, requested: path.resolve(folder), kind, dev: stat.dev, ino: stat.ino });
    }
    return folder;
  }));
  hooks.push(t.mock.method(fs, 'rm', async (file, ...args) => {
    const row = roots.find(row => row.folder === path.resolve(String(file)) || row.requested === path.resolve(String(file)));
    if (armed && row) removals.push(row.kind);
    return Reflect.apply(original.rm, fs, [file, ...args]);
  }));
  hooks.push(t.mock.method(fs, 'open', async (file, flags, ...args) => {
    const stack = new Error().stack;
    let selected = false;
    if (armed && !reader && flags === 'r' && typeof file === 'string' && stack.includes('at readSmallJson (')
      && stack.includes('private-weather-component-pack.mjs')) {
      const physical = await fs.realpath(file);
      selected = roots.some(row => row.kind === location && physical === path.join(row.folder,
        location === 'baseline' ? 'baseline-components' : 'verified', PRIVATE_WEATHER_COMPONENT_FILES.openMeteoBank));
    }
    const handle = await Reflect.apply(original.open, fs, [file, flags, ...args]);
    if (selected) {
      reader = handle; fd = handle.fd; actualClose = handle.close.bind(handle); reads++;
      try {
        identity = native.fstatSync(fd); const stat = await fs.stat(await fs.realpath(file));
        assert.equal(identity.dev, stat.dev); assert.equal(identity.ino, stat.ino);
        handle.close = async () => { closes++; if (fault !== 'close-noop') await actualClose(); };
      } catch (error) { observationFailure = { error }; throw error; }
    }
    return handle;
  }));
  try {
    const report = await auditSavedWeatherInputs(f.options); armed = false;
    if (observationFailure) throw observationFailure.error;
    if (!reader) t.diagnostic(JSON.stringify({ location, fault, status: report.status, code: report.code, phase: report.phase, roots: roots.map(row => row.kind) }));
    assert.ok(reader, 'The actual audit reached its own selected normal pack reader.');
    assert.equal(reads, 1); assert.equal(closes, 1); assert.equal(launches, 0);
    const selectedRoot = roots.find(row => row.kind === location);
    const stageExists = await fs.stat(selectedRoot.folder).then(stat => {
      assert.equal(stat.dev, selectedRoot.dev); assert.equal(stat.ino, selectedRoot.ino); return true;
    }, error => { if (error.code === 'ENOENT') return false; throw error; });
    for (const [file, bytes] of preserved) assert.deepEqual(await original.readFile(file), bytes);
    assert.deepEqual(f.built.objects.map(row => crypto.createHash('sha256').update(row.bytes).digest('hex')), archiveHashes);
    safeReport(report, f.privateRoot);
    const fdState = probe();
    t.diagnostic(JSON.stringify({ kind: 'MAIN_AUDIT_PACK_READER', location, fault, status: report.status, code: report.code ?? null,
      phase: report.phase ?? null, fdState, reads, closes, stageExists, cleanupCalls: removals.filter(kind => kind === location).length,
      auditWorkCleanupCalls: removals.filter(kind => kind === 'baseline').length, launches, originalsUnchanged: true,
      ownerClaim: 'none: physical scratch/reader lifetime only' }));
    assert.equal(fdState, fault === 'none' ? 'CLOSED' : 'OPEN_SAME_OBJECT');
    if (fault === 'none') {
      assert.equal(report.status, 'AUDIT_COMPLETED');
      assert.equal(stageExists, false); assert.equal(removals.filter(kind => kind === location).length, 1);
    } else {
      assert.equal(report.status, 'AUDIT_FAILED_CLOSED');
      assert.equal(report.code, location === 'baseline' ? 'BASELINE_COMPONENT_PACK_REJECTED' : 'PROGRESS_AUTHENTICATION_REJECTED');
      if (location === 'progress') assert.equal(report.progressAuthenticationCode, 'WEATHER_PACK_JSON_CLOSE_UNPROVED');
      assert.equal(stageExists, true); assert.equal(removals.filter(kind => kind === location).length, 0);
    }
  } finally {
    armed = false; for (const hook of hooks.reverse()) hook.mock.restore(); syncBuiltinESMExports();
    if (reader && probe() !== 'CLOSED') await actualClose();
    if (reader) assert.equal(probe(), 'CLOSED');
    for (const row of roots) {
      const stat = await fs.stat(row.folder).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
      if (!stat) continue;
      assert.equal(stat.dev, row.dev); assert.equal(stat.ino, row.ino);
      assert.equal(path.dirname(row.folder), row.kind === 'baseline' ? privateRoot : temporaryParent);
      assert.ok(path.basename(row.folder).startsWith(row.kind === 'baseline' ? 'saved-input-audit-' : 'rr-encrypted-progress-'));
      await original.rm(row.folder, { recursive: true, force: true });
    }
  }
});

test('CURRENT586 fixed B-only endpoint diagnostic observes role evidence without admission or scope widening', async () => {
  const part = { partId: 'coastal-part-sensitive', zoneId: 'DK-B01-01',
    name: 'Synthetic diagnostic PART', waterPoint: [8, 55], landPoint: [8.001, 55], onshoreDirectionDeg: 90 };
  const reference = '2026-10-21T14:00:00.000Z';
  const f = nativeFixture(part, reference, true), complete = f.donor(f.native);
  const partial = f.donor([f.native[1]]);
  const state = buildIntegratedPartScoreSeries({ part, zone: { id: part.zoneId, onshoreDirectionDeg: 90 },
    hourly: [{ time: reference }] }).ravScoreState.continuationState;
  const conditions = { datasetId: 'rr-synthetic-diagnostic', productionReferenceAt: reference,
    coastalParts: { parts: { [part.partId]: { ravScoreModel: { currentState: state } } } } };
  const checkpoint = { datasetId: conditions.datasetId, productionReferenceAt: reference,
    generationSha256: 'a'.repeat(64), states: { [part.partId]: state } };
  const options = { registry: { partCount: 1, zones: { [part.zoneId]: [part] } }, conditions, checkpoint,
    productionReferenceAt: CURRENT586_ENDPOINT_AUDIT.targetReferenceAt, protectedBulk: partial,
    progressActive: complete, persistedHourlyByPart: new Map([[part.partId, {
      point: part.waterPoint, hourly: f.hourly }]]), zones: { features: [{ properties: { id: part.zoneId } }] },
    boundary: { datasetId: conditions.datasetId, productionReferenceAt: reference,
      bundleContentSha256: 'b'.repeat(64), conditionsSha256: 'c'.repeat(64),
      checkpointGenerationSha256: checkpoint.generationSha256 } };
  const missing = error => error.originalDependencyCode ===
    'POST_H0_DMI_ORIGINAL_SELECTED_ENDPOINT_PROOF_NATIVE_ENDPOINT_MISSING';
  const before = JSON.stringify(options), beforePersisted = JSON.stringify([...options.persistedHourlyByPart]);
  assert.throws(() => buildRavScoreRawCurrentRetention(options), missing);
  const observed = diagnoseCurrent586SelectedEndpoints(options);
  const role = observed.roles['deployed-private-runtime'];
  assert.equal(observed.normalCollectorEndpointMissingParts, 1);
  assert.equal(role.firstNativeEndpointMissingParts, 1);
  assert.equal(role.originalWrapperAbsent, 1);
  assert(role.unknownSamplingRows > 0);
  assert(role.own.selectionsRejected > 0);
  assert(role.all.selectionsProved > role.own.selectionsProved);
  assert(role.all.exactNativeStepsFound > role.own.exactNativeStepsFound);
  assert.equal(observed.nativeAdmissionPerformed, false);
  assert.throws(() => buildRavScoreRawCurrentRetention(options), missing, 'diagnostic cannot repair the normal refusal');
  const companion = diagnoseCurrent586SelectedEndpoints({ ...options, protectedCompanionContexts: [complete] });
  assert.equal(companion.normalCollectorEndpointMissingParts, 0);
  assert.equal(companion.firstFailureCategory, 'NO_NORMAL_COLLECTOR_REFUSAL');
  assert.equal(companion.scope, 'FIRST_NORMAL_COLLECTOR_FAILURE_ONLY');
  for (const [category, mutate] of [
    ['onlyDerivedNativeAtTime', source => { source.forecastAgeHours = 1; }],
    ['identityMismatch', source => { source.collection = 'dkss_nsbs'; }],
    ['samplingPresenceMismatch', source => { source.nativeGridSampling = {
      contractId: 'dmi-native-grid-sampling-v1', elementIndex: 71,
      gridIndexIdentitySha256: 'd'.repeat(64), coordinateInterpretation: 'dmi-dkss-grib1-header-endpoints-v1',
      gridDefinitionSha256: source.gridDefinitionSha256, gridPoint: [...source.gridPoint],
      fieldSet: [...source.fieldSet], optionalFieldSet: [...source.optionalFieldSet] }; }],
    ['stepFieldsMismatch', source => { source.itemId += '-different'; }],
  ]) {
    const changed = structuredClone(complete);
    mutate(changed.zones[f.identity.entityId].hourly[f.native[0].time].sources.current);
    const result = diagnoseCurrent586SelectedEndpoints({ ...options, progressActive: changed });
    assert(result.roles['deployed-private-runtime'].contextMismatch[category] > 0,
      category + ': ' + JSON.stringify(result.roles['deployed-private-runtime'].contextMismatch));
    assert.throws(() => buildRavScoreRawCurrentRetention({ ...options, progressActive: changed }), missing);
    if (category === 'identityMismatch') {
      const detail = result.roles['deployed-private-runtime'].identityMismatchDetails;
      assert.equal(detail.endpointSteps, result.roles['deployed-private-runtime'].contextMismatch.identityMismatch);
      assert(detail.candidateOccurrences > 0);
      assert.equal(detail.nativeGroups.collectionFamily, detail.nativeMismatch);
      assert.equal(detail.wireMismatch, 0);
      assert.equal(detail.nativeUnclassifiedMismatch, 0);
      assert.equal(detail.countsMayOverlap, true);
      assert.equal(detail.uniqueOriginalsClaimed, false);
      assert.equal(detail.singularCauseClaimed, false);
    }
    safeReport(result, 'secret-error-canary');
  }
  // Exercise the actual private observational helper, not a duplicated comparator
  // or a new public hook. These detached probes cannot admit a forecast/native row.
  const actualPlanner = (await fs.readFile(new URL('./plan-ravscore-current-history.mjs', import.meta.url), 'utf8'))
    .replace(/\r\n/g, '\n');
  const helperBody = actualPlanner.match(/^function current586IdentityDifferenceDetails\([\s\S]+?^\}/m)?.[0];
  assert(helperBody);
  const observe = vm.runInNewContext('(' + helperBody + ')', {
    sameNativeIdentity, dmiOriginalWireIdentityMatchesCentralIdentity, structuredClone });
  const decompose = (...args) => JSON.parse(JSON.stringify(observe(...args)));
  const nativeSource = f.native[0].sources.current, forecastSource = f.hourly[0].sources.current;
  const inputsBefore = JSON.stringify([nativeSource, f.identity, forecastSource]);
  const exact = decompose(nativeSource, f.identity, forecastSource, f.identity);
  assert.equal(exact.wireMismatch, false); assert.equal(exact.nativeMismatch, false);
  assert(Object.values(exact.nativeGroups).every(value => value === false));
  for (const [group, mutate] of [
    ['collectionFamily', value => { value.collection = 'secret-error-canary'; }],
    ['modelRun', value => { value.modelRun = '2026-10-20T00:00:00Z'; }],
    ['entity', value => { value.entityId += '-secret-error-canary'; }],
    ['gridDefinition', value => { value.gridDefinitionSha256 = 'e'.repeat(64); }],
    ['gridLocation', value => { value.gridPoint[0] += 0.01; }],
    ['samplingLocation', value => { value.samplingPoint[0] += 0.01; }],
    ['distance', value => { value.distanceKm += 0.005; }],
    ['vector', value => { value.vectorSelection += '-different'; }],
    ['spatial', value => { value.spatialSelection += '-different'; }],
    ['layer', value => { value.verticalLayerRankM += 1; }],
    ['fieldSet', value => { value.fieldSet = ['current-u']; }],
  ]) {
    const changed = structuredClone(forecastSource); mutate(changed);
    const observed = decompose(nativeSource, f.identity, changed, f.identity);
    assert.equal(observed.nativeMismatch, true, group);
    assert.deepEqual(Object.keys(observed.nativeGroups).filter(key => observed.nativeGroups[key]), [group]);
    assert.equal(observed.nativeUnclassifiedMismatch, false);
    assert.equal(observed.wireMismatch, false);
    safeReport(observed, 'secret-error-canary');
  }
  const tolerance = structuredClone(forecastSource);
  tolerance.gridPoint[0] += 0.00000005; tolerance.distanceKm += 0.0005;
  const tolerated = decompose(nativeSource, f.identity, tolerance, f.identity);
  assert.equal(tolerated.nativeMismatch, false, 'normal native point/distance tolerances remain canonical');
  assert(Object.values(tolerated.nativeGroups).every(value => value === false));
  const double = structuredClone(forecastSource);
  double.collection = 'dkss_nsbs'; double.modelRun = '2026-10-20T00:00:00Z';
  const overlap = decompose(nativeSource, f.identity, double, f.identity);
  assert.equal(overlap.nativeGroups.collectionFamily, true); assert.equal(overlap.nativeGroups.modelRun, true);
  assert.equal(Object.values(overlap.nativeGroups).filter(Boolean).length, 2, 'groups are not singular causes');
  for (const wire of [null, [], { ...f.identity, unexpected: true },
    Object.fromEntries(Object.entries(f.identity).filter(([key]) => key !== 'entityId'))]) {
    const observed = decompose(nativeSource, wire, forecastSource, f.identity);
    assert.equal(observed.wireMismatch, true); assert.equal(observed.wireShapeMismatch, true);
    assert.equal(observed.nativeMismatch, false);
    safeReport(observed, 'secret-error-canary');
  }
  const wrongString = { ...f.identity, entityId: 'secret-error-canary' };
  const stringResult = decompose(nativeSource, wrongString, forecastSource, f.identity);
  assert.equal(stringResult.wireStringMismatch, true); assert.equal(stringResult.wirePointMismatch, false);
  const wrongPoint = { ...f.identity, samplingPoint: [8.01, 55] };
  const pointResult = decompose(nativeSource, wrongPoint, forecastSource, f.identity);
  assert.equal(pointResult.wirePointMismatch, true); assert.equal(pointResult.wireStringMismatch, false);
  const precisionIdentity = { ...f.identity, samplingPoint: [8.123456789, 55.123456789] };
  const wirePrecision = { ...precisionIdentity, samplingPoint: [8.1234568, 55.1234568] };
  assert.equal(decompose(nativeSource, wirePrecision, forecastSource, precisionIdentity).wireMismatch, false,
    'normal exact Python seven-place relation is reused, not a diagnostic tolerance');
  for (const observed of [exact, tolerated, overlap, stringResult, pointResult])
    safeReport(observed, 'secret-error-canary');
  assert.equal(JSON.stringify([nativeSource, f.identity, forecastSource]), inputsBefore);
  assert.equal(JSON.stringify(options), before);
  assert.equal(JSON.stringify([...options.persistedHourlyByPart]), beforePersisted);
  safeReport(observed, 'secret-error-canary');
  assert.throws(() => diagnoseCurrent586SelectedEndpoints({ ...options,
    productionReferenceAt: '2026-10-21T21:00:00.000Z' }), /FIXED_ENDPOINT_DIAGNOSTIC_SCOPE/);
  let reads = 0;
  for (const extra of [{ progressFile: '/private/cipher' }, { includeRawManifest: true },
    { includeCurrentWindowDiagnostic: true }, { progressSource: '39066350748-1' },
    { progressCacheKey: 'weather-private-progress-encrypted-v2-Linux-main-39666991481-1' }]) {
    const result = await auditSavedWeatherInputs({ mode: 'audit', includeCurrent586Endpoints: true,
      progressSource: CURRENT586_ENDPOINT_AUDIT.progressSource,
      fetchImpl: async () => { reads++; throw Error('secret-error-canary'); }, ...extra });
    assert.equal(result.status, 'AUDIT_FAILED_CLOSED'); assert.equal(result.code, 'MODE_INVALID');
  }
  assert.equal(reads, 0, 'colliding old/cipher/RAW scopes refuse before transport');
  // Execute only the actual normal finally-control seam with inert filesystem
  // functions. The installer's unknown internal close must not trigger removal
  // merely because the outer baselinePackInvocation stayed null.
  const auditSource = await fs.readFile(new URL('./audit-saved-weather-inputs.mjs', import.meta.url), 'utf8');
  const metadataBody = auditSource.match(/^function current586BootstrapObservation\([\s\S]+?^\}/m)?.[0];
  assert(metadataBody, 'exercise the actual first-failure report adapter');
  const metadataObservation = vm.runInNewContext('(' + metadataBody + ')', {});
  const metadata = metadataObservation({ discoverCommittedCoherentOriginalBootstrap }, options);
  assert.equal(metadata.scope, 'FIRST_NORMAL_COLLECTOR_FAILURE_PART_METADATA_ONLY');
  assert.equal(metadata.rawAvailability, 'NOT_PROBED');
  assert.equal(metadata.nativeAdmissionPerformed, false);
  safeReport(metadata, 'secret-error-canary');
  const summaryOnly = metadataObservation({ discoverCommittedCoherentOriginalBootstrap: () => ({
    summary: { status: 'METADATA_BOUND', rawAvailability: 'NOT_PROBED' },
    privateRequests: [{ itemId: 'secret-error-canary' }], privateBinding: { datasetId: 'rr-synthetic-input' },
  }) }, options);
  assert.deepEqual(JSON.parse(JSON.stringify(summaryOnly)), {
    status: 'METADATA_BOUND', rawAvailability: 'NOT_PROBED',
    scope: 'FIRST_NORMAL_COLLECTOR_FAILURE_PART_METADATA_ONLY' });
  for (const [message, expectedCode] of [
    ['COHERENT_ORIGINAL_BOOTSTRAP_INPUT_BOUND', 'COHERENT_ORIGINAL_BOOTSTRAP_INPUT_BOUND'],
    ['RAVSCORE_CURRENT_HISTORY_DEMAND_RETENTION_INPUT_INVALID', 'RAVSCORE_CURRENT_HISTORY_DEMAND_RETENTION_INPUT_INVALID'],
    ['COHERENT_ORIGINAL_BOOTSTRAP_SECRET_CANARY', 'UNCLASSIFIED_METADATA_PREPARATION_REFUSAL'],
    ['secret-error-canary', 'UNCLASSIFIED_METADATA_PREPARATION_REFUSAL'],
  ]) {
    const refused = metadataObservation({ discoverCommittedCoherentOriginalBootstrap: () => { throw new Error(message); } }, options);
    assert.equal(refused.status, 'PREPARATION_REFUSED');
    assert.equal(refused.refusalCode, expectedCode);
    safeReport(refused, 'secret-error-canary');
  }
  assert.match(auditSource, /bootstrapMetadata = current586BootstrapObservation\(bootstrapApi, partInputs\)/);
  assert.equal(JSON.stringify(options), before);
  assert.equal(JSON.stringify([...options.persistedHourlyByPart]), beforePersisted);
  const cleanup = auditSource.match(/    if \(work && !includeCurrent586Endpoints && \(baselinePackInvocation === null[\s\S]+?await fs\.rm\(work, \{ recursive: true, force: true \}\)\.catch\(\(\) => \{\}\);/)?.[0];
  assert(cleanup, 'qualify the actual new-mode finalizer, not a copied predicate');
  for (const [includeCurrent586Endpoints, prepareCurrent586Originals] of [[true, false], [false, false], [false, true]]) {
    let removals = 0;
    const privateRoot = path.join(os.tmpdir(), 'synthetic-unclosed-audit');
    const firstError = new Error('synthetic-first-error');
    const scope = { work: path.join(privateRoot, 'saved-input-audit-owned'), privateRoot, path,
      includeCurrent586Endpoints, includeCurrent586CachedOriginals: false, prepareCurrent586Originals, baselinePackInvocation: null,
      privateWeatherPackJsonReadsClosed: () => false, firstError,
      fs: { realpath: async () => privateRoot, rm: async () => { removals++; } } };
    await assert.rejects(vm.runInNewContext('(async () => { try { throw firstError; } finally {' + cleanup + '} })()', scope),
      error => error === firstError, 'unknown close/cleanup cannot replace the original failure');
    assert.equal(removals, includeCurrent586Endpoints || prepareCurrent586Originals ? 0 : 1,
      'new-mode uncertain work is retained; old mode behavior is unchanged');
  }
  const row = CURRENT586_ENDPOINT_DIAGNOSTIC_TEST_REVIEW;
  const exportedWhole = inverseNationalCoherentWorkTestInput((await fs.readFile(new URL('./plan-ravscore-current-history.mjs', import.meta.url), 'utf8')).replace(/\r\n/g, '\n'), row.path);
  const sharedExports = CURRENT586_SHARED_PROJECTION_EXPORT_TEST_REVIEW;
  assert.equal(Buffer.byteLength(exportedWhole), sharedExports.after.bytes);
  assert.equal(crypto.createHash('sha256').update(exportedWhole).digest('hex'), sharedExports.after.sha256);
  const refinedWhole = inverseCurrent586SharedProjectionExportTestInput(exportedWhole, row.path);
  assert.equal(Buffer.byteLength(refinedWhole), sharedExports.before.bytes);
  assert.equal(crypto.createHash('sha256').update(refinedWhole).digest('hex'), sharedExports.before.sha256);
  assert.equal(inverseCurrent586SharedProjectionExportTestInput(refinedWhole, row.path), refinedWhole,
    'The export-only inverse must not remove the identity-refinement layer');
  for (const edit of sharedExports.edits) {
    assert.equal(exportedWhole.slice(edit.offset, edit.offset + edit.after.length), edit.after);
    const changed = exportedWhole.slice(0, edit.offset) + (edit.after[0] === 'X' ? 'Y' : 'X') + exportedWhole.slice(edit.offset + 1);
    assert.throws(() => inverseCurrent586SharedProjectionExportTestInput(changed, row.path), /ALTERNATIVE_C_TEST_INPUT_CHANGED/);
  }
  assert.throws(() => inverseCurrent586SharedProjectionExportTestInput(exportedWhole + '// unknown shared-export drift\n', row.path),
    /ALTERNATIVE_C_TEST_INPUT_CHANGED/);
  assert.throws(() => inverseCurrent586SharedProjectionExportTestInput(exportedWhole, 'scripts/unknown.mjs'),
    /ALTERNATIVE_C_TEST_INPUT_CHANGED/);
  const refinement = CURRENT586_IDENTITY_REFINEMENT_TEST_REVIEW;
  const whole = inverseCurrent586IdentityRefinementTestInput(refinedWhole, row.path);
  assert.equal(Buffer.byteLength(whole), refinement.before.bytes);
  assert.equal(crypto.createHash('sha256').update(whole).digest('hex'), refinement.before.sha256);
  assert.equal(inverseCurrent586IdentityRefinementTestInput(whole, row.path), whole);
  for (const edit of refinement.edits) {
    assert.equal(refinedWhole.slice(edit.offset, edit.offset + edit.after.length), edit.after);
    const changed = refinedWhole.slice(0, edit.offset) + (edit.after[0] === 'X' ? 'Y' : 'X') + refinedWhole.slice(edit.offset + 1);
    assert.throws(() => inverseCurrent586IdentityRefinementTestInput(changed, row.path), /ALTERNATIVE_C_TEST_INPUT_CHANGED/);
  }
  assert.throws(() => inverseCurrent586IdentityRefinementTestInput(refinedWhole + '// unknown refinement drift\n', row.path),
    /ALTERNATIVE_C_TEST_INPUT_CHANGED/);
  const old = inverseCurrent586EndpointDiagnosticTestInput(whole, row.path);
  assert.equal(Buffer.byteLength(old), row.before.bytes);
  assert.equal(crypto.createHash('sha256').update(old).digest('hex'), row.before.sha256);
  assert.equal(inverseCurrent586EndpointDiagnosticTestInput(old, row.path), old);
  for (const edit of row.edits) {
    assert.equal(whole.slice(edit.offset, edit.offset + edit.after.length), edit.after);
    const changed = whole.slice(0, edit.offset) + (edit.after[0] === 'X' ? 'Y' : 'X') + whole.slice(edit.offset + 1);
    assert.throws(() => inverseCurrent586EndpointDiagnosticTestInput(changed, row.path), /ALTERNATIVE_C_TEST_INPUT_CHANGED/);
  }
  assert.throws(() => inverseCurrent586EndpointDiagnosticTestInput(whole + '// unknown drift\n', row.path),
    /ALTERNATIVE_C_TEST_INPUT_CHANGED/);
});

test('CURRENT586 pilot fingerprint uses the actual normal Python target projection, not full registry JSON', async t => {
  const directory = await temp(t), registryPath = path.join(directory, 'data/live/coastal-parts-v2.json');
  const registry = { schemaVersion: 2, partCount: 2, zones: {
    'synthetic-parent-b': [{ partId: 'synthetic-part-b', sourceZoneId: 'synthetic-parent-b',
      name: 'Does not enter target identity', waterPoint: [8.123456789, 55.123456789] }],
    'synthetic-parent-a': [{ partId: 'synthetic-part-a', sourceZoneId: 'synthetic-parent-a',
      name: 'Also excluded', waterPoint: [9.765432101, 56.765432101] }],
  } };
  await fs.mkdir(path.dirname(registryPath), { recursive: true });
  await fs.writeFile(registryPath, JSON.stringify(registry));
  const modulePath = path.join(directory, 'scripts/lib/copernicus_target_identity.py');
  await fs.mkdir(path.dirname(modulePath), { recursive: true });
  const originalModule = await fs.readFile(new URL('./lib/copernicus_target_identity.py', import.meta.url));
  await fs.writeFile(modulePath, originalModule);
  assert.deepEqual(await fs.readFile(modulePath), originalModule);
  const audit = await fs.readFile(new URL('./audit-saved-weather-inputs.mjs', import.meta.url), 'utf8');
  const literal = audit.match(/const pilotTargetFingerprint = \(await local\(\['-c',\s*('(?:\\.|[^'\\\r\n])*')\s*,/)?.[1];
  assert(literal, 'extract exactly the actual fixed audit command, never a copied fingerprint algorithm');
  const command = vm.runInNewContext(literal, Object.create(null));
  const python = process.env.PYTHON ?? (process.platform === 'win32' ? 'python' : 'python3');
  const run = async (body, cwd, args = []) => withoutSavedAuditSecrets(async () => {
    const value = spawnSync(python, ['-c', body, ...args], { cwd, encoding: 'utf8',
      env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' }, timeout: 20_000, maxBuffer: 1024 * 1024 });
    assert.equal(value.error, undefined); assert.equal(value.status, 0);
    assert.equal(value.stderr, ''); return value.stdout.trim();
  });
  const actual = await run(command, directory);
  const expected = await run('from pathlib import Path; import sys; from scripts.lib.copernicus_target_identity import target_fingerprint, targets_from_registry; print(target_fingerprint(targets_from_registry(Path(sys.argv[1]))))',
    repositoryRoot, [registryPath]);
  assert.match(actual, /^sha256:[a-f0-9]{64}$/); assert.equal(actual, expected);
  const fullRegistry = JSON.stringify(registry, (_key, value) => value && typeof value === 'object'
    && !Array.isArray(value) ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]])) : value);
  assert.notEqual(actual, 'sha256:' + crypto.createHash('sha256').update(fullRegistry).digest('hex'));
  assert.match(audit, /pilotFingerprintAlgorithm: 'NORMAL_COPERNICUS_TARGET_IDENTITY'/);
});

test('CURRENT586 cached originals: separate scope rejects every mixed transport before filesystem or network', async () => {
  let reads = 0;
  for (const extra of [{ includeCurrent586CachedOriginals: 'true' }, { includeCurrent586Endpoints: true },
    { includeCurrentWindowDiagnostic: true }, { includeSelectedCurrentPreflight: true },
    { includeRawManifest: true }, { includeRawFilePresence: true }, { rawCacheKey: 'secret-error-canary' },
    { rawManifestSource: 'secret-error-canary' }, { progressFile: '/private/cipher' },
    { progressCacheKey: 'secret-error-canary' }, { progressBaselineTargetHour: '2026-10-21T20:00:00.000Z' },
    { progressSource: '39066350748-1' }, { prepareCurrentForwardOriginals: true }]) {
    const result = await auditSavedWeatherInputs({ mode: 'audit', includeCurrent586CachedOriginals: true,
      progressSource: CURRENT586_ENDPOINT_AUDIT.progressSource,
      fetchImpl: async () => { reads++; throw Error('secret-error-canary'); }, ...extra });
    assert.equal(result.status, 'AUDIT_FAILED_CLOSED'); assert.equal(result.code, 'MODE_INVALID');
    assert.equal(result.nativeAdmissionPerformed, false);
    safeReport(result, 'secret-error-canary');
  }
  assert.equal(reads, 0);
  assert.equal(CURRENT586_CACHED_ORIGINAL_AUDIT.rawCacheKey, 'dmi-grib-v4-Linux-2026-W43-39520623069-1');
  assert.equal(CURRENT586_CACHED_ORIGINAL_AUDIT.rawCacheId, 9250979458);
  assert.equal(CURRENT586_CACHED_ORIGINAL_AUDIT.rawCacheBytes, 2729841089);
});

test('CURRENT586 cached originals: exact worker refusal codes survive without raw text; uncertain scratch stays owned', async () => {
  for (const suffix of ['RAW_CAPTURE_UNAVAILABLE', 'RAW_ACQUISITION_UNRESOLVED', 'OWNED_CAPTURE_MISMATCH', 'DECODE_FAILED',
    'RAW_CAPTURE_FILE_MISSING', 'RAW_CAPTURE_METADATA_UNMATCHED_PREFIX_PRESENT',
    'RAW_CAPTURE_METADATA_UNMATCHED_PREFIX_ABSENT',
    'DECODE_MISMATCH', 'PRODUCER_PATH_INVALID', 'RAW_PATH_INVALID', 'OUTPUT_PATH_INVALID', 'OUTPUT_BOUND',
    'OUTPUT_WRITE_FAILED', 'OUTPUT_CLOSE_UNPROVED', 'ARGUMENT_INVALID', 'SUPERVISOR_ARGUMENT_INVALID',
    'SUPERVISOR_SOURCE_INVALID', 'SUPERVISOR_OUTPUT_BOUND', 'SUPERVISOR_OUTPUT_INVALID']) {
    const code = 'COHERENT_CURRENT_ORIGINAL_' + suffix;
    assert.equal(cachedCoherentOriginalFailureCode(new Error(code)), code);
  }
  for (const message of ['secret-error-canary', 'COHERENT_CURRENT_ORIGINAL_SECRET_CANARY',
    'COHERENT_CURRENT_ORIGINAL_RAW_CAPTURE_UNAVAILABLE: secret-error-canary']) {
    assert.equal(cachedCoherentOriginalFailureCode(new Error(message)), 'COHERENT_CURRENT_CACHED_PROOF_UNCLASSIFIED');
  }
  const source = await fs.readFile(new URL('./audit-saved-weather-inputs.mjs', import.meta.url), 'utf8');
  const cleanup = source.match(/    if \(work && !includeCurrent586Endpoints && \(baselinePackInvocation === null[\s\S]+?await fs\.rm\(work, \{ recursive: true, force: true \}\)\.catch\(\(\) => \{\}\);/)?.[0];
  assert(cleanup);
  const privateRoot = path.join(os.tmpdir(), 'synthetic-cached-current-owner');
  let removals = 0;
  const firstError = new Error('synthetic-first-error');
  const scope = { work: path.join(privateRoot, 'saved-input-audit-owned'), privateRoot, path,
    includeCurrent586Endpoints: false, includeCurrent586CachedOriginals: true, baselinePackInvocation: null,
    privateWeatherPackJsonReadsClosed: () => false, firstError,
    fs: { realpath: async () => privateRoot, rm: async () => { removals++; } } };
  await assert.rejects(vm.runInNewContext('(async () => { try { throw firstError; } finally {' + cleanup + '} })()', scope),
    error => error === firstError);
  assert.equal(removals, 0, 'unknown CURRENT worker/read ownership must not be discarded');
});

test('CURRENT586 restoration S facade: fixed checkpoint GET is default OFF',async()=>{
  const query='?document_key=eq.ravscore-continuation-checkpoint&select=document_key,payload,version&limit=2';
  let requested=0;
  for(const includeCurrent586Checkpoint of [undefined,false]){
    const clients=createReadOnlySavedWeatherClients({...credentials,includeCurrent586Checkpoint,
      fetchImpl:async()=>{requested++;return Response.json([]);}});
    await assert.rejects(clients.request(query),/REMOTE_TARGET_FORBIDDEN/);
  }
  assert.throws(()=>createReadOnlySavedWeatherClients({...credentials,includeCurrent586Checkpoint:'true',
    fetchImpl:async()=>{requested++;return Response.json([]);}}),/READ_CREDENTIALS_UNAVAILABLE/);
  assert.equal(requested,0);
});

test('CURRENT586 restoration S facade: only explicit fixed GET key and shape reach transport',async()=>{
  const query='?document_key=eq.ravscore-continuation-checkpoint&select=document_key,payload,version&limit=2';
  const expected=credentials.supabaseUrl+'/rest/v1/admin_documents'+query,calls=[];
  const rows=[{document_key:'ravscore-continuation-checkpoint',payload:{synthetic:true},version:7}];
  const clients=createReadOnlySavedWeatherClients({...credentials,includeCurrent586Checkpoint:true,
    fetchImpl:async(url,options)=>{calls.push({url,method:options.method,redirect:options.redirect});return Response.json(rows);}});
  assert.deepEqual(await clients.request(query),rows);
  assert.deepEqual(calls,[{url:expected,method:'GET',redirect:'error'}]);
  for(const target of [
    expected.replace('storage.example.test','other.example.test'),expected+'&extra=true',expected+'&limit=2',
    expected.replace('document_key,payload,version','document_key,version'),expected.replace('limit=2','limit=3'),
    expected.replace('eq.ravscore-continuation-checkpoint','eq.another-checkpoint')]){
    await assert.rejects(clients.guardedFetch(target),/REMOTE_TARGET_FORBIDDEN/);
  }
  await assert.rejects(clients.guardedFetch(expected,{method:'HEAD'}),/REMOTE_TARGET_FORBIDDEN/);
  for(const method of ['POST','PUT','PATCH','DELETE'])await assert.rejects(clients.guardedFetch(expected,{method}),/REMOTE_WRITE_FORBIDDEN/);
  await assert.rejects(clients.guardedFetch(expected,{body:'forbidden'}),/REMOTE_WRITE_FORBIDDEN/);
  await assert.rejects(clients.storage.uploadImmutable(),/REMOTE_WRITE_FORBIDDEN/);
  assert.equal(calls.length,1);
});

test('CURRENT586 restoration S facade: actual normal checkpoint body and shared request budgets stay bounded',async()=>{
  const {PROTECTED_RAVSCORE_CHECKPOINT_RESTORE_MAXIMUM_RESPONSE_BYTES:maximum}=await import('./protected-ravscore-continuation-checkpoint.mjs');
  assert.ok(maximum>2*1024*1024);
  const query='?document_key=eq.ravscore-continuation-checkpoint&select=document_key,payload,version&limit=2';
  const rows=[{document_key:'ravscore-continuation-checkpoint',payload:{padding:'x'.repeat(2*1024*1024)},version:7}];
  const positive=createReadOnlySavedWeatherClients({...credentials,includeCurrent586Checkpoint:true,
    fetchImpl:async()=>Response.json(rows)});
  const actual=await positive.request(query);
  assert.equal(actual[0].payload.padding.length,2*1024*1024);assert.equal(actual[0].version,7);
  let requests=0;
  const tooLarge=createReadOnlySavedWeatherClients({...credentials,includeCurrent586Checkpoint:true,
    fetchImpl:async()=>{requests++;return new Response('{}',{headers:{'content-length':String(maximum+1)}});}});
  await assert.rejects(tooLarge.request(query),/REMOTE_BODY_BOUND/);assert.equal(requests,1);
  const onlyOnce=createReadOnlySavedWeatherClients({...credentials,includeCurrent586Checkpoint:true,maximumRequests:1,
    fetchImpl:async()=>Response.json([])});
  await onlyOnce.request(query);await assert.rejects(onlyOnce.request(query),/REMOTE_READ_BOUND/);
  let now=0;
  const timed=createReadOnlySavedWeatherClients({...credentials,includeCurrent586Checkpoint:true,
    maximumMilliseconds:1000,clock:()=>now,fetchImpl:async()=>{now+=600;return Response.json([]);}});
  await timed.request(query);await assert.rejects(timed.request(query),/REMOTE_READ_BOUND/);
});

const bOnlyOptions = f => ({ ...credentials, fetchImpl: f.options.fetchImpl,
  privateRoot: f.privateRoot, descriptorPath: f.options.descriptorPath,
  predecessorRoot: f.options.predecessorRoot, outputPath: f.options.outputPath,
  expectedDatasetId: f.conditions.datasetId,
  expectedProductionReferenceAt: f.conditions.productionReferenceAt });

test('accepted current original audit requires the exact archived B and matching remote S before decoding', async t => {
  const f = await fixture(t);
  for (const file of ['ravscore-continuation-checkpoint.mjs', 'protected-ravscore-continuation-checkpoint.mjs']) {
    await write(f.options.predecessorRoot, 'scripts/' + file,
      `export * from ${JSON.stringify(pathToFileURL(path.join(repositoryRoot, 'scripts', file)).href)};`);
  }
  const scope = { ...bOnlyOptions(f), expectedSourceHead: 'c'.repeat(40),
    expectedPairSha256: 'd'.repeat(64) };
  const readsBefore = f.calls.length;
  const missingRun = await auditProtectedAcceptedDmiCurrentOriginal({ ...scope, expectedPartId: 'target-part' });
  assert.equal(missingRun.code, 'MODE_INVALID');
  assert.equal(f.calls.length, readsBefore);
  const officialWithoutPart = await auditProtectedAcceptedDmiCurrentOriginal({ ...scope, sourceRunId: '42',
    officialOriginal: 'true' });
  assert.equal(officialWithoutPart.code, 'MODE_INVALID');
  const officialOutsideHostedArchive = await auditProtectedAcceptedDmiCurrentOriginal({ ...scope, sourceRunId: '42',
    officialOriginal: 'true', expectedPartId: 'target-part' });
  assert.equal(officialOutsideHostedArchive.code, 'MODE_INVALID');
  assert.equal(f.calls.length, readsBefore);
  const invalidPart = await auditProtectedAcceptedDmiCurrentOriginal({ ...scope, sourceRunId: '42', expectedPartId: './target' });
  assert.equal(invalidPart.code, 'MODE_INVALID');
  assert.equal(f.calls.length, readsBefore);
  const wrongHead = await auditProtectedAcceptedDmiCurrentOriginal({ ...scope, expectedSourceHead: 'e'.repeat(40),
    outputPath: path.join(f.privateRoot, 'wrong-source.json') });
  assert.equal(wrongHead.code, 'SOURCE_IDENTITY_INVALID');
  assert.equal(f.calls.length, readsBefore);

  const checkpointReads = [];
  const report = await auditProtectedAcceptedDmiCurrentOriginal({ ...scope,
    fetchImpl: async (url, options) => {
      if (new URL(url).searchParams.get('document_key') === 'eq.ravscore-continuation-checkpoint') {
        checkpointReads.push({ method: options.method, body: options.body });
        return Response.json([]); // B exists, but its actual paired S could not be authenticated.
      }
      return f.options.fetchImpl(url, options);
    },
  });
  assert.equal(report.status, 'AUDIT_FAILED_CLOSED', JSON.stringify(report));
  assert.equal(report.code, 'CURRENT_ORIGINAL_PAIR_MISMATCH');
  assert.equal(Object.hasOwn(report, 'proof'), false);
  assert.deepEqual(checkpointReads, [{ method: 'GET', body: undefined }]);
  assert.ok(f.calls.every(call => ['GET', 'HEAD'].includes(call.method)));
  assert.equal((await fs.readdir(f.privateRoot)).some(name => name.startsWith('accepted-current-')), false);
  safeReport(report, f.privateRoot);
});

test('B-only component summary: actual authenticated B works without progress or component unpacking', async t => {
  // Outer B is authenticated normally; an intentionally invalid INNER pack
  // proves that this scope never unpacks/adopts it or depends on RAW proofs.
  const f = await fixture(t, { nativeProofs: true, baselinePackTamper: true });
  await fs.rm(f.options.progressFile);
  const beforeConditions = await fs.readFile(path.join(f.source, 'data/live/conditions.json'));
  const report = await auditProtectedBaselineComponentFallback(bOnlyOptions(f));
  assert.equal(report.status, 'AUDIT_COMPLETED', JSON.stringify(report));
  assert.equal(report.readScope, 'PROTECTED_BASELINE_COMPONENT_FALLBACK_ONLY');
  assert.equal(report.protectedGenerationReadbackVerified, true);
  assert.equal(report.exactArchivedSourceContractsVerified, true);
  for (const key of ['encryptedProgressRead', 'rawCacheRead', 'componentPackUnpacked',
    'semanticUnionPerformed', 'cacheBuilt', 'futureContextPersistenceProved', 'publicDeploymentProved']) {
    assert.equal(report[key], false, key);
  }
  assert.equal(report.summaryPresent, true);
  const summary = report.protectedBaselineComponentFallback;
  assert.equal(summary.openMeteo.requests, 7);
  assert.equal(summary.openMeteo.deferred, 2);
  assert.equal(summary.before.wind.valid, 3);
  assert.equal(summary.after.wind.valid, null, 'unreported observations remain unknown');
  assert.equal(summary.copernicus.status, null);
  assert.equal(summary.copernicus.transportFailure, null);
  assert.equal(Object.hasOwn(summary, 'arbitraryPrivatePayload'), false);
  assert.equal(Object.hasOwn(report, 'nativeProofAvailability'), false);
  assert.equal(Object.hasOwn(report.capacity, 'progress'), false);
  for (const key of ['objectBytes', 'objectCount', 'largestObjectBytes', 'envelopeBytes', 'rawPayloadBytes']) {
    assert.equal(report.capacity.protected[key], f.built.archiveMetrics[key], key);
  }
  const authenticatedManifest = JSON.parse(await fs.readFile(path.join(f.folder, 'build/bundle/manifest.json'), 'utf8'));
  const conditionsFiles = authenticatedManifest.files.filter(file => file.relativePath === 'data/live/conditions.json');
  assert.equal(conditionsFiles.length, 1);
  assert.equal(report.capacity.protected.conditionsBytes, conditionsFiles[0].bytes);
  assert.equal(report.capacity.protected.conditionsBytes, beforeConditions.length);
  const samples = report.capacity.protected.dmiCheckpointInputs;
  assert.deepEqual(Object.keys(samples), ['gzipLevel', 'forecast', 'bulk']);
  assert.equal(samples.gzipLevel, 1);
  for (const [role, file] of [['forecast', 'dmi-forecast-cache.json'], ['bulk', 'dmi-bulk-cache.json']]) {
    const bytes = await fs.readFile(path.join(f.source, 'data/live', file));
    assert.deepEqual(samples[role], { rawBytes: bytes.length, gzipBytes: gzipSync(bytes, { level: 1 }).length });
  }
  assert(Number.isSafeInteger(report.capacity.protected.conditionsBytes) && report.capacity.protected.conditionsBytes > 0);
  assert(report.capacity.protected.conditionsBytes <= report.capacity.limits.conditionsBytes);
  assert(report.capacity.protected.conditionsBytes <= policy.maximumFilePayloadBytes);
  assert.equal(report.capacity.limits.archiveBytes, policy.maximumArchiveAggregateBytes);
  assert.equal(report.capacity.limits.rawPayloadBytes, policy.maximumRawPayloadBytes);
  assert.deepEqual(await fs.readFile(path.join(f.source, 'data/live/conditions.json')), beforeConditions);
  assert.deepEqual((await fs.readdir(f.privateRoot)).sort(), ['audit.json', 'describe.json', 'source.json']);
  assert.ok(f.calls.every(call => ['GET', 'HEAD'].includes(call.method)));
  assert.ok(f.calls.filter(call => call.path === '/rest/v1/admin_documents').length >= 5,
    'fresh exact pointer is checked before restore and after all inspection');
  assert.deepEqual(JSON.parse(await fs.readFile(f.options.outputPath, 'utf8')), report);
  safeReport(report, f.privateRoot);
});

test('B-only component summary: missing saved summary is unknown rather than zero or a successful provider claim', async t => {
  const f = await fixture(t, { componentSummaryAbsent: true });
  await fs.rm(f.options.progressFile);
  const report = await auditProtectedBaselineComponentFallback(bOnlyOptions(f));
  assert.equal(report.status, 'AUDIT_COMPLETED', JSON.stringify(report));
  assert.equal(report.summaryPresent, false);
  const summary = report.protectedBaselineComponentFallback;
  assert.equal(summary.openMeteo.requests, null);
  assert.equal(summary.openMeteo.deferred, null);
  assert.equal(summary.openMeteo.transport.httpAttempts, null);
  assert.equal(summary.before.wind.required, null);
  assert.equal(summary.failureCount, null);
  safeReport(report, f.privateRoot);
});

test('B-only component summary: pointer changes, corrupt archives and archived-contract drift fail closed', async t => {
  for (const options of [{ changedAt: 3 }, { changedAt: 5 }, { corrupt: true }, { wrongContracts: true }]) {
    const f = await fixture(t, options), report = await auditProtectedBaselineComponentFallback(bOnlyOptions(f));
    assert.equal(report.status, 'AUDIT_FAILED_CLOSED', JSON.stringify(options));
    assert.equal(Object.hasOwn(report, 'protectedBaselineComponentFallback'), false);
    assert.ok(f.calls.every(call => ['GET', 'HEAD'].includes(call.method)));
    assert.equal((await fs.readdir(f.privateRoot)).some(name => name.startsWith('component-summary-')), false);
    if (options.wrongContracts) assert.equal(report.code, 'PREDECESSOR_CONTRACT_MISMATCH');
    if (options.corrupt) assert.equal(report.code, 'PROTECTED_RESTORE_REJECTED');
    if (options.changedAt) assert.equal(report.code, 'CURRENT_GENERATION_CHANGED');
    safeReport(report, f.privateRoot);
  }
});

test('B-only component summary: exact expected generation and exclusive options are checked before archive I/O', async t => {
  for (const change of [
    { expectedDatasetId: 'rr-other' },
    { expectedProductionReferenceAt: '2026-09-29T17:00:00.000Z' },
  ]) {
    const f = await fixture(t), before = f.calls.length;
    const report = await auditProtectedBaselineComponentFallback({ ...bOnlyOptions(f), ...change });
    assert.equal(report.status, 'AUDIT_FAILED_CLOSED');
    assert.equal(report.code, 'SOURCE_IDENTITY_INVALID');
    assert.equal(f.calls.length, before);
    safeReport(report, f.privateRoot);
  }
  let reads = 0;
  const base = { privateRoot: '/unreadable-private-root', expectedDatasetId: 'rr-synthetic-input',
    expectedProductionReferenceAt: '2026-09-29T16:00:00.000Z', fetchImpl: () => { reads++; } };
  for (const change of [
    { progressFile: '/forbidden' }, { progressSource: '40762325224-1' },
    { progressCacheKey: 'forbidden' }, { encryptionKey: 'forbidden' },
    { rawCacheKey: 'forbidden' }, { includeRawManifest: false }, { includeCurrent586Endpoints: false },
    { expectedDatasetId: '' }, { expectedProductionReferenceAt: '2026-09-29T16:01:00.000Z' },
    { expectedProductionReferenceAt: '2026-02-30T16:00:00.000Z' },
  ]) {
    const report = await auditProtectedBaselineComponentFallback({ ...base, ...change });
    assert.equal(report.code, 'MODE_INVALID', JSON.stringify(change));
    assert.equal(report.phase, 'SETUP');
  }
  assert.equal(reads, 0);
});

test('B-only component summary: failed private cleanup never publishes success or retries deletion', async t => {
  const f = await fixture(t), realRemove = fs.rm;
  let attempted = 0;
  try {
    fs.rm = async (file, ...args) => {
      if (path.basename(String(file)).startsWith('component-summary-')) {
        attempted++;
        throw new Error('secret-error-canary cleanup');
      }
      return realRemove(file, ...args);
    };
    const report = await auditProtectedBaselineComponentFallback(bOnlyOptions(f));
    assert.equal(report.status, 'AUDIT_FAILED_CLOSED');
    assert.equal(report.code, 'PRIVATE_TEMP_CLEANUP_FAILED');
    assert.equal(attempted, 1);
    assert.equal(Object.hasOwn(report, 'protectedBaselineComponentFallback'), false);
    assert.equal(JSON.parse(await fs.readFile(f.options.outputPath)).status, 'AUDIT_FAILED_CLOSED');
    safeReport(report, f.privateRoot);
  } finally { fs.rm = realRemove; }
});

test('B-only component summary: normal CLI rejects mixed scopes and expected pins in legacy modes before transport', () => {
  const allowedEnvironment = new Set(['PATH', 'SYSTEMROOT', 'WINDIR', 'TEMP', 'TMP', 'TMPDIR', 'COMSPEC', 'PATHEXT']);
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => allowedEnvironment.has(key.toUpperCase())));
  const guard = 'data:text/javascript,' + encodeURIComponent('globalThis.fetch=()=>{process.exit(97);};');
  const six = ['--private-root', '/unreadable-private-root', '--descriptor', '/source.json',
    '--predecessor-root', '/predecessor', '--output', '/report.json', '--expected-dataset', 'rr-synthetic-input',
    '--expected-reference', '2026-09-29T16:00:00.000Z'];
  for (const args of [
    ['component-summary', ...six, '--expected-current-part-id', 'target-part'],
    ['component-summary', ...six, '--progress-file', '/forbidden'],
    ['component-summary', ...six, '--include-raw-manifest', 'false'],
    ['component-summary', ...six, '--expected-dataset', 'rr-duplicate'],
    ['component-summary', ...six.slice(0, -2)],
    ['describe', '--expected-dataset', 'rr-synthetic-input'],
    ['audit', '--expected-reference', '2026-09-29T16:00:00.000Z'],
  ]) {
    const result = spawnSync(process.execPath, ['--import', guard, 'scripts/audit-saved-weather-inputs.mjs', ...args],
      { cwd: repositoryRoot, env, encoding: 'utf8', timeout: 10_000, maxBuffer: 64 * 1024, windowsHide: true });
    assert.equal(result.error, undefined); assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr.trim(), 'SAVED_WEATHER_INPUT_AUDIT_FAILED_CLOSED');
  }
});

// Additive fixed water scope. Uses this file's existing real synthetic B,
// archive, archived-reader and read-only transport fixtures unchanged by default.
const waterMaster='synthetic-water-trace-master-secret-never-real-20261101';
const waterContext={repository,runId:'90001',runAttempt:'1',sourceHead:'d'.repeat(40),masterSecret:waterMaster};
async function waterTraceData(target,{badInner=false,rawRunSpelling=false}={}){
  const stations=[{sourceKey:'oceanobs:fixture-A',stationId:'fixture-A',name:'Synthetic Frederikshavn II',point:[8,55],sourceType:'observation-station'},
    {sourceKey:'tidewater:fixture-B',stationId:'fixture-B',name:'Synthetic Hals Havn',point:[9,55],sourceType:'forecast-point'}];
  const times=Array.from({length:121},(_,n)=>new Date(Date.parse(target.productionReferenceAt)+n*3600000).toISOString());
  const bulk={generatedAt:target.productionReferenceAt,timeStrideHours:1,zones:Object.fromEntries(stations.map((station,i)=>[
    'SOURCE::'+station.sourceKey,{hourly:Object.fromEntries(times.map((time,n)=>[time,dmiWaterSourceFixture(station,time,10+i*20+n,target.productionReferenceAt)]))}]))};
  if(rawRunSpelling)for(const zone of Object.values(bulk.zones))for(const row of Object.values(zone.hourly)){
    row.sources.waterLevel.modelRun=row.sources.waterLevel.modelRun.replace('.000Z','Z');
    row.sources.waterLevel.nativeValidTime=row.sources.waterLevel.nativeValidTime.replace('.000Z','Z');}
  const index=buildWaterSourceForecastIndex(stations,bulk,target.productionReferenceAt);
  assert.equal(index.size,2,'Normal SOURCE qualification must actually pass');
  const forecast={schemaVersion:1,generatedAt:target.productionReferenceAt,zones:{'DK-B02-06':{zoneId:'DK-B02-06',point:[8.5,55],
    generatedAt:target.productionReferenceAt,hourly:times.map(time=>({time,waterLevelCm:50,waterLevelTrendCm3h:0,sources:{waterLevel:{provider:'dmi'}}}))}}};
  const output={zones:{'DK-B02-06':{current:{},forecast:{hourly:structuredClone(forecast.zones['DK-B02-06'].hourly)}}}};
  const route={zones:{'DK-B02-06':{enabled:true,requireAll:true,method:'inverse-distance',stations:stations.map(s=>({sourceKey:s.sourceKey,stationId:s.stationId}))}}};
  applyWaterSourceRouting({features:[{properties:{id:'DK-B02-06',name:'Synthetic Voersaa',dataPoint:[8.5,55]}}],output,
    forecastStore:forecast,sources:stations,index,routing:route,haversineKm:(_point,sourcePoint)=>Math.abs(sourcePoint[0]-8.5)*100,
    generatedAt:target.productionReferenceAt});
  forecast.waterSourceContinuity=await packWaterSourceForecastContinuity(index,target.productionReferenceAt);
  if(badInner)forecast.waterSourceContinuity.entries[0].compressedSha256='f'.repeat(64);
  return {forecast,stations};
}
// The diagnosis is pinned to 594 original B. Build the synthetic originals
// with the immutable issuers from those exact Git heads, never the active model.
const fixedWaterRuntimes=new Map();
let fixedWaterRuntimeRoot;
test.after(async()=>{
  if(fixedWaterRuntimeRoot)await fs.rm(fixedWaterRuntimeRoot,{recursive:true,force:true});
});
async function fixedWaterRuntime(target){
  assert(VOERSAA_WATER_TRACE_TARGETS.includes(target));
  if(!fixedWaterRuntimeRoot)fixedWaterRuntimeRoot=await fs.mkdtemp(path.join(os.tmpdir(),'rr-fixed-water-test-runtime-'));
  if(!fixedWaterRuntimes.has(target))fixedWaterRuntimes.set(target,(async()=>{
    const root=path.join(fixedWaterRuntimeRoot,target.readerDirectory),archive=root+'.tar';
    await fs.mkdir(root);
    const git=spawnSync('git',['-c','protocol.allow=never','archive','--format=tar','--output='+archive,target.sourceHead,'--',
      'package.json','js/core','scripts/lib','scripts/rollback-assets','scripts/ravscore-continuation-checkpoint.mjs',
      'scripts/private-production-runtime-bundle.mjs','scripts/protected-private-production-runtime.mjs',
      'scripts/staged-private-production-runtime.mjs'],{cwd:repositoryRoot,encoding:'utf8',timeout:30000,
      env:{...process.env,GIT_NO_LAZY_FETCH:'1',GIT_NO_REPLACE_OBJECTS:'1',GIT_TERMINAL_PROMPT:'0'}});
    assert.equal(git.status,0,git.stderr);
    const tar=spawnSync('tar',['-xf',archive,'-C',root],{encoding:'utf8',timeout:30000});
    assert.equal(tar.status,0,tar.stderr);await fs.unlink(archive);
    const load=file=>import(pathToFileURL(path.join(root,file)).href);
    const [{ravScoreModelBinding:modelBinding},{createPrivateProductionRuntimeBundle:createBundle},
      {buildProtectedPrivateRuntimeArchive:buildArchive},{sealStagedPrivateProductionRuntime:sealStage}]=await Promise.all([
      load('js/core/ravscore-model-contract.js'),load('scripts/private-production-runtime-bundle.mjs'),
      load('scripts/protected-private-production-runtime.mjs'),load('scripts/staged-private-production-runtime.mjs')]);
    return {root,modelBinding,createBundle,buildArchive,sealStage};
  })());
  return fixedWaterRuntimes.get(target);
}
async function fixedWaterCase(t,{changedAt=Infinity,corrupt=false,badInner=false,missing4145=false,rawRunSpelling=false,mutateTraceData=null,componentSummaryAbsent=false}={}){
  const fixtures=[];
  for(const target of VOERSAA_WATER_TRACE_TARGETS){const data=await waterTraceData(target,{badInner:badInner&&target.key==='original4145',rawRunSpelling});
    if(mutateTraceData)await mutateTraceData(data,target);
    fixtures.push(await fixture(t,{waterTraceTarget:target,waterTraceFixture:data,componentSummaryAbsent,waterRuntime:await fixedWaterRuntime(target)}));}
  const [old,current]=fixtures,readers=path.join(old.folder,'fixed-readers');await fs.mkdir(readers);
  for(let i=0;i<2;i++)await fs.cp(fixtures[i].options.predecessorRoot,path.join(readers,VOERSAA_WATER_TRACE_TARGETS[i].readerDirectory),{recursive:true,errorOnExist:true});
  const state={pointerReads:0,storageReads:0,calls:[],pointer:{schemaVersion:policy.schemaVersion,kind:policy.pointerKind,
    current:structuredClone(current.built.descriptor),previous:missing4145?null:structuredClone(old.built.descriptor)}};
  const transport=async(url,options)=>{
    const target=new URL(url);state.calls.push(target.pathname);
    assert(['GET','HEAD'].includes(options.method));assert.equal(options.redirect,'error');
    if(target.pathname==='/rest/v1/admin_documents'){
      const payload=structuredClone(state.pointer);state.pointerReads++;
      if(state.pointerReads>=changedAt)payload.current.sourceHead='e'.repeat(40);
      return Response.json([{document_key:policy.documentKey,version:71,payload}]);
    }
    if(target.pathname===`/${policy.bucketId}`&&options.method==='HEAD')return new Response(null,{status:200});
    const item=fixtures.flatMap(f=>f.built.objects).find(entry=>target.pathname===`/${policy.bucketId}/${entry.descriptor.objectPath}`);
    assert(item,'Only explicitly selected original immutable R2 objects');state.storageReads++;
    const bytes=Buffer.from(item.bytes);if(corrupt)bytes[0]^=1;return new Response(bytes);
  };
  const outputPath=path.join(old.privateRoot,'water-safe.json');
  const options={...credentials,...waterContext,privateRoot:old.privateRoot,predecessorRoot:readers,outputPath,fetchImpl:transport};
  options.githubToken='';
  return {fixtures,old,current,state,options,transport};
}
test('Voersaa fixed water trace: actual normal B current/previous and strict private envelope',async t=>{
  const f=await fixedWaterCase(t),before=await fs.readFile(path.join(f.old.source,'data/live/conditions.json'));
  const originalCipher=await fs.readFile(f.old.options.progressFile),logs=[];
  const originalLog=console.log,originalError=console.error;
  console.log=(...args)=>logs.push(args.join(' '));console.error=(...args)=>logs.push(args.join(' '));
  let safe;try{safe=await auditVoersaaWaterLevelTrace(f.options);}finally{console.log=originalLog;console.error=originalError;}
  assert.equal(safe.status,'AUDIT_COMPLETED',JSON.stringify(safe));assert.equal(safe.exactArchivedSourceContractsVerified,true);safeReport(safe,f.old.privateRoot);
  const encrypted=await fs.readFile(f.options.outputPath+'.encrypted'),report=openVoersaaWaterTrace(encrypted,waterContext);
  assert.equal(report.generations[0].inputDisposition,'EXACT_PREVIOUS');assert.equal(report.generations[1].inputDisposition,'EXACT_CURRENT');
  assert.deepEqual(report.generations.map(g=>g.hours.map(h=>h.time)),[VOERSAA_WATER_TRACE_TIMES,VOERSAA_WATER_TRACE_TIMES]);
  const midnight=report.generations[0].hours.find(h=>h.time==='2026-10-31T23:00:00.000Z');
  assert.equal(midnight.waterLevelCm,25);assert.deepEqual(midnight.selectedSources.map(s=>s.waterLevelCm),[15,35]);
  assert(midnight.selectedSources.every(s=>s.disposition==='QUALIFIED_SAVED_SOURCE_HOUR'&&s.modelRun==='2026-10-31T18:00:00.000Z'));
  assert.equal(report.generations[1].hours[0].disposition,'OUTSIDE_ORIGINAL_HORIZON');
  assert.deepEqual(report.generations[0].savedZoneInterpolation,{disposition:'PERSISTED_ZONE_METADATA_ONLY',method:'inverse-distance-water-sources',stations:[
    {sourceKey:'oceanobs:fixture-A',weight:0.5},{sourceKey:'tidewater:fixture-B',weight:0.5}]});
  assert.deepEqual(midnight.collections,['dkss_idw']);assert.deepEqual(midnight.nativeValidTimes,['2026-10-31T23:00:00.000Z']);
  assert(midnight.selectedSources.every(s=>s.collection==='dkss_idw'&&s.nativeValidTimes[0]==='2026-10-31T23:00:00.000Z'));
  for(const g of report.generations)assert.deepEqual(g.partReconstruction,{disposition:'UNKNOWN_MISSING_AUTHENTIC_SAVED_CONFIG',isReconstruction:true,performed:false});
  for(const forbidden of ['samplingPoint','gridPoint','waterPoint','landPoint','currentUMps','currentVMps','gzipBase64','synthetic-secret','secret-error-canary'])
    assert(!JSON.stringify(report).includes(forbidden),forbidden);
  assert(!encrypted.includes(Buffer.from('Synthetic Hals Havn')));
  const recipientMagic=Buffer.from('RR-PRIVATE-VOERSAA-WATER-TRACE-2\n');
  assert(encrypted.subarray(0,recipientMagic.length).equals(recipientMagic));
  const recipientHeader=JSON.parse(encrypted.subarray(recipientMagic.length+4,
    recipientMagic.length+4+encrypted.readUInt32BE(recipientMagic.length)));
  assert.equal(recipientHeader.recipientSpkiSha256,VOERSAA_WATER_TRACE_RECIPIENT_SPKI_SHA256);
  assert(!JSON.stringify(safe).includes('waterLevelCm'));assert(!logs.join('\n').includes('fixture-A'));assert(!logs.join('\n').includes('Synthetic Hals Havn'));
  for(const position of [0,encrypted.length-1,Math.floor(encrypted.length/2)]){const changed=Buffer.from(encrypted);changed[position]^=1;assert.throws(()=>openVoersaaWaterTrace(changed,waterContext));}
  for(const change of [{runId:'90002'},{runAttempt:'2'},{sourceHead:'a'.repeat(40)},{repository:'other/synthetic'},{masterSecret:'other-synthetic-master-secret-never-real'}])
    assert.throws(()=>openVoersaaWaterTrace(encrypted,{...waterContext,...change}));
  const bad=structuredClone(report);bad.generations[0].hours[0].waterPoint=[8,55];
  assert.throws(()=>validateVoersaaWaterTraceReport(bad),/OUTPUT_KEYS/);assert.throws(()=>sealVoersaaWaterTrace(bad,waterContext));
  assert.deepEqual(await fs.readFile(path.join(f.old.source,'data/live/conditions.json')),before);
  assert.deepEqual(await fs.readFile(f.old.options.progressFile),originalCipher,'Unowned original progress is not cleaned');
  assert(!(await fs.readdir(f.old.privateRoot)).some(name=>name.startsWith('voersaa-water-')));
  await t.test('Voersaa fixed water trace: recipient codec keeps legacy master and authenticates the whole new header',async()=>{
  const recipientCodecLegacy=sealVoersaaWaterTrace(report,waterContext);
  assert(recipientCodecLegacy.subarray(0,Buffer.byteLength('RR-PRIVATE-VOERSAA-WATER-TRACE-1\n')).equals(Buffer.from('RR-PRIVATE-VOERSAA-WATER-TRACE-1\n')));
  assert.deepEqual(openVoersaaWaterTrace(recipientCodecLegacy,waterContext),report);
  // Test-only ephemeral keys, never the local diagnosis recipient's private key.
  const recipientCodecPair=crypto.generateKeyPairSync('rsa',{modulusLength:3072});
  const {masterSecret,...identity}=waterContext,recipientCodecRecipientContext={...identity,recipientPrivateKey:recipientCodecPair.privateKey};
  const recipientCodecBytes=sealVoersaaWaterTraceForRecipient(report,waterContext,{recipientPublicKey:recipientCodecPair.publicKey});
  assert.deepEqual(openVoersaaWaterTrace(recipientCodecBytes,waterContext),report);
  assert.deepEqual(openVoersaaWaterTraceForRecipient(recipientCodecBytes,recipientCodecRecipientContext),report);
  assert.throws(()=>openVoersaaWaterTraceForRecipient(recipientCodecLegacy,recipientCodecRecipientContext));
  const recipientCodecMagic=Buffer.byteLength('RR-PRIVATE-VOERSAA-WATER-TRACE-2\n'),recipientCodecSize=recipientCodecBytes.readUInt32BE(recipientCodecMagic),recipientCodecAt=recipientCodecMagic+4;
  const recipientCodecHeader=JSON.parse(recipientCodecBytes.subarray(recipientCodecAt,recipientCodecAt+recipientCodecSize)),recipientCodecSaltAt=recipientCodecAt+recipientCodecSize;
  assert.equal(recipientCodecHeader.recipientSpkiSha256,crypto.createHash('sha256').update(recipientCodecPair.publicKey.export({type:'spki',format:'der'})).digest('hex'));
  const recipientCodecChangeHeader=recipientCodecChange=>{const recipientCodecNext=structuredClone(recipientCodecHeader);recipientCodecChange(recipientCodecNext);const recipientCodecEncoded=Buffer.from(JSON.stringify(recipientCodecNext)),recipientCodecLength=Buffer.alloc(4);
    recipientCodecLength.writeUInt32BE(recipientCodecEncoded.length);return Buffer.concat([recipientCodecBytes.subarray(0,recipientCodecMagic),recipientCodecLength,recipientCodecEncoded,recipientCodecBytes.subarray(recipientCodecAt+recipientCodecSize)]);};
  const recipientCodecChanged=[
    recipientCodecChangeHeader(h=>{h.recipientSpkiSha256=(h.recipientSpkiSha256[0]==='0'?'1':'0')+h.recipientSpkiSha256.slice(1);}),
    recipientCodecChangeHeader(h=>{h.wrappedKey=(h.wrappedKey[0]==='A'?'B':'A')+h.wrappedKey.slice(1);}),
    recipientCodecChangeHeader(h=>{h.keyAlgorithm='RSA-OAEP-SHA1';}),recipientCodecChangeHeader(h=>{h.extra='unknown';}),
  ];
  for(const recipientCodecPosition of [recipientCodecSaltAt,recipientCodecSaltAt+16,recipientCodecBytes.length-1]){const recipientCodecNext=Buffer.from(recipientCodecBytes);recipientCodecNext[recipientCodecPosition]^=1;recipientCodecChanged.push(recipientCodecNext);}
  for(const recipientCodecNext of recipientCodecChanged){assert.throws(()=>openVoersaaWaterTrace(recipientCodecNext,waterContext));
    assert.throws(()=>openVoersaaWaterTraceForRecipient(recipientCodecNext,recipientCodecRecipientContext));}
  for(const recipientCodecChange of [{repository:'other/synthetic'},{runId:'90002'},{runAttempt:'2'},{sourceHead:'a'.repeat(40)}])
    assert.throws(()=>openVoersaaWaterTraceForRecipient(recipientCodecBytes,{...recipientCodecRecipientContext,...recipientCodecChange}),recipientCodecContextError=>recipientCodecContextError?.code==='ERR_ASSERTION'&&recipientCodecContextError.message.includes('WATER_TRACE_ENVELOPE_CONTEXT'));
  assert.throws(()=>openVoersaaWaterTrace(recipientCodecBytes,{...waterContext,masterSecret:'other-synthetic-master-secret-never-real'}));
  const recipientCodecOther=crypto.generateKeyPairSync('rsa',{modulusLength:3072});
  assert.throws(()=>openVoersaaWaterTraceForRecipient(recipientCodecBytes,{...identity,recipientPrivateKey:recipientCodecOther.privateKey}));
  let recipientCodecRequests=0;const recipientCodecRefused=await auditVoersaaWaterLevelTrace({...f.options,recipientPublicKey:recipientCodecPair.publicKey,
    fetchImpl:()=>{recipientCodecRequests++;throw Error('NO_TRANSPORT_ALLOWED');}});
  assert.equal(recipientCodecRefused.code,'MODE_INVALID');assert.equal(recipientCodecRequests,0,'Pure codec option grants no audit/data authority');
  });
});
test('Voersaa fixed water trace: pointer/absence/archive/inner proofs fail closed without plaintext output',async t=>{
  for(const options of [{changedAt:2},{corrupt:true},{badInner:true},{missing4145:true}]){
    const f=await fixedWaterCase(t,options),safe=await auditVoersaaWaterLevelTrace(f.options);
    assert.equal(safe.status,'AUDIT_FAILED_CLOSED',JSON.stringify(safe));safeReport(safe,f.old.privateRoot);
    assert.equal(await fs.stat(f.options.outputPath+'.encrypted').catch(()=>null),null);
    assert(!(await fs.readdir(f.old.privateRoot)).some(name=>name.startsWith('voersaa-water-')));
    if(options.changedAt){assert.equal(safe.code,'CURRENT_GENERATION_CHANGED');assert.equal(f.state.storageReads,0);}
    if(options.missing4145){assert.equal(safe.code,'EXACT_COMPLETED_STAGE_UNAVAILABLE');assert.equal(f.state.storageReads,0);}
    assert(!JSON.stringify(safe).includes('fixture-A'));
  }
});
test('Voersaa fixed water trace: same read facade retains whole network/body lifetime and closed-target bounds',async()=>{
  const target=VOERSAA_WATER_TRACE_TARGETS[0];let now=0,calls=0;
  const clients=createReadOnlySavedWeatherClients({...credentials,waterTraceTarget:target.key,maximumMilliseconds:1000,clock:()=>now,
    fetchImpl:async()=>{calls++;now+=600;return Response.json([]);}});
  await clients.request('?document_key=eq.'+policy.documentKey+'&select=document_key,payload,version&limit=2');
  await assert.rejects(clients.request('?document_key=eq.'+policy.documentKey+'&select=document_key,payload,version&limit=2'),/REMOTE_READ_BOUND/);
  assert.equal(calls,2);
  assert.throws(()=>createReadOnlySavedWeatherClients({...credentials,waterTraceTarget:'free-generation'}),/READ_CREDENTIALS_UNAVAILABLE/);
  const blocked=createReadOnlySavedWeatherClients({...credentials,waterTraceTarget:target.key,fetchImpl:async()=>{throw Error('must not transport');}});
  await assert.rejects(blocked.guardedFetch('https://example.invalid/raw-question'),/REMOTE_TARGET_FORBIDDEN/);
});
test('Voersaa fixed water trace: real CLI rejects descriptor/interval/provider overrides before transport',async t=>{
  const script=path.join(repositoryRoot,'scripts/audit-saved-weather-inputs.mjs'),own=await temp(t);
  const expectedSha=process.env.RAVRADAR_PRIVATE_EXPECTED_AUDIT_SHA256??crypto.createHash('sha256').update(await fs.readFile(script)).digest('hex');
  const wrapper=String.raw`import fs from 'node:fs';import crypto from 'node:crypto';import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
const target=pathToFileURL(process.argv[1]).href;let actualSha=null,fetchCalls=0;
registerHooks({load(url,context,next){const result=next(url,context);if(url===target){if(result.source==null)throw Error('CLI_CODE_BYTES_UNAVAILABLE');actualSha=crypto.createHash('sha256').update(result.source).digest('hex');}return result;}});
globalThis.fetch=()=>{fetchCalls++;throw Error('CLI_TRANSPORT_FORBIDDEN');};
process.on('exit',()=>fs.writeFileSync(process.env.RAVRADAR_TEST_CLI_PROOF,JSON.stringify({target,actualSha,fetchCalls,entry:process.argv[1]}),{flag:'wx'}));
await import(target);`;
  let n=0;for(const extra of [['--descriptor','/forbidden'],['--progress-file','/forbidden'],['--expected-dataset','rr-free'],['--expected-reference','2026-11-01T00:00:00.000Z']]){
    const proof=path.join(own,'child-'+(n++)+'.json');
    const child=spawnSync(process.execPath,['--input-type=module','-e',wrapper,script,'water-level-voersaa-20261101','--private-root','/forbidden',
      '--predecessor-root','/forbidden','--output','/forbidden',...extra],{encoding:'utf8',timeout:10000,env:{...process.env,RAVRADAR_TEST_CLI_PROOF:proof}});
    assert.equal(child.status,1);assert.match(child.stdout+child.stderr,/SAVED_WEATHER_INPUT_AUDIT_FAILED_CLOSED/);
    assert(!(child.stdout+child.stderr).includes('synthetic-secret'));assert(!(child.stdout+child.stderr).includes('waterLevelCm'));
    const loaded=JSON.parse(await fs.readFile(proof));assert.equal(loaded.actualSha,expectedSha,'Actual child audit code must be the candidate');
    assert.equal(loaded.fetchCalls,0);assert.equal(loaded.entry,script);
  }
  t.diagnostic(JSON.stringify({actualChildAuditSha256:expectedSha,normalCliChildren:4,fetchCalls:0,normalExit:1}));
});
async function waterStageFixture(f){
  const target=VOERSAA_WATER_TRACE_TARGETS[0],cipher=path.join(f.old.folder,'original-stage.encrypted');
  await f.old.waterRuntime.sealStage({privateRoot:path.join(f.old.folder,'build'),bundlePath:path.join(f.old.folder,'build/bundle'),
    repositoryRoot:f.old.source,expected:{datasetId:target.datasetId,productionReferenceAt:target.productionReferenceAt,
      generatedAt:f.old.conditions.generatedAt,modelBinding:f.old.conditions.coastalParts.modelBinding,contractHashes:VOERSAA_WATER_TRACE_CONTRACTS},
    sourceHead:target.sourceHead,repository,runId:target.runId,runAttempt:target.runAttempt,outputPath:cipher,masterSecret:waterMaster});
  const zipPath=path.join(f.old.folder,'original-stage.zip');
  const python=spawnSync(process.env.PYTHON||'python',['-X','utf8','-c',
    'import pathlib,stat,sys,zipfile\np=pathlib.Path(sys.argv[1]);z=zipfile.ZipFile(sys.argv[2],"w",compression=zipfile.ZIP_STORED);i=zipfile.ZipInfo("sealed.bin");i.create_system=3;i.external_attr=(stat.S_IFREG|0o600)<<16;z.writestr(i,p.read_bytes());z.close()',cipher,zipPath],
    {encoding:'utf8',timeout:30000});assert.equal(python.status,0,python.stderr);
  const zip=await fs.readFile(zipPath),at=minute=>new Date(Date.parse(target.productionReferenceAt)+(180+minute)*60000).toISOString();
  const run={id:Number(target.runId),run_attempt:1,repository:{id:123,full_name:repository},head_repository:{id:123,full_name:repository},
    path:'.github/workflows/run-current-weather-once.yml',event:'workflow_dispatch',head_branch:'main',head_sha:target.sourceHead,
    status:'completed',conclusion:'failure',run_started_at:at(0),updated_at:at(20)};
  run.path='.github/workflows/update-and-deploy.yml';
  const job={id:456,run_id:run.id,run_attempt:1,head_sha:run.head_sha,head_branch:'main',
    name:'Build and prepare weather production through reusable workflow / build-and-prepare',status:'completed',conclusion:'failure',started_at:at(1),completed_at:at(19),
    steps:['Update central weather cache','Build private production runtime bundle specification','Create the next private production runtime bundle atomically',
      'Encrypt exact completed private build for late-failure recovery','Save only encrypted completed private build for one day'].map((name,i)=>({name,number:i+10,status:'completed',
        conclusion:'success',started_at:at(i*2+2),completed_at:at(i*2+3)}))};
  const artifact={id:789,name:`ravradar-private-build-stage-${target.runId}-1`,expired:false,size_in_bytes:zip.length,
    digest:'sha256:'+crypto.createHash('sha256').update(zip).digest('hex'),
    workflow_run:{id:run.id,repository_id:123,head_repository_id:123,head_sha:run.head_sha,head_branch:'main'},created_at:at(10),updated_at:at(11),
    expires_at:new Date(Date.now()+24*3600000).toISOString()};
  const state={run,job,artifact,zip,githubCalls:0};
  state.fetchImpl=async(url,options)=>{
    const u=new URL(url);if(u.hostname!=='api.github.com')return f.transport(url,options);
    state.githubCalls++;assert(state.githubCalls<=5);assert.equal(options.redirect,'manual');
    const base='/repos/'+repository;
    if(u.pathname===`${base}/actions/runs/${target.runId}/attempts/1`)return Response.json(state.run);
    if(u.pathname===`${base}/actions/runs/${target.runId}/attempts/1/jobs`)return Response.json({total_count:1,jobs:[state.job]});
    if(u.pathname===`${base}/actions/runs/${target.runId}/artifacts`)return Response.json({total_count:1,artifacts:[state.artifact]});
    assert.equal(u.pathname,`${base}/actions/artifacts/789/zip`);return new Response(state.zip);
  };
  return {state,cipher};
}
test('Voersaa fixed water trace: normal completed-stage metadata/ZIP/GCM/B opens exact old original only',async t=>{
  const f=await fixedWaterCase(t,{missing4145:true}),stage=await waterStageFixture(f);
  const before=await fs.readFile(stage.cipher),safe=await auditVoersaaWaterLevelTrace({...f.options,githubToken:'synthetic-github-token',fetchImpl:stage.state.fetchImpl});
  assert.equal(safe.status,'AUDIT_COMPLETED',JSON.stringify({...safe,syntheticGithubCalls:stage.state.githubCalls}));
  const report=openVoersaaWaterTrace(await fs.readFile(f.options.outputPath+'.encrypted'),waterContext);
  assert.equal(report.generations[0].inputDisposition,'EXACT_COMPLETED_STAGE');assert.equal(report.generations[1].inputDisposition,'EXACT_CURRENT');
  assert.equal(stage.state.githubCalls,4);assert.deepEqual(await fs.readFile(stage.cipher),before,'Original sealed fixture was not deleted or changed');
  assert.equal(report.generations[0].hours[0].waterLevelCm,25);
});
test('Voersaa fixed water trace: fixed old stage wrong head/missing step/expiry and GCM tamper stay closed',async t=>{
  for(const fault of ['head','workflow','step','expiry','gcm']){
    const f=await fixedWaterCase(t,{missing4145:true}),stage=await waterStageFixture(f);
    if(fault==='head')stage.state.run.head_sha=VOERSAA_WATER_TRACE_TARGETS[1].sourceHead;
    if(fault==='workflow')stage.state.run.path='.github/workflows/run-current-weather-once.yml';
    if(fault==='step')stage.state.job.steps.pop();
    if(fault==='expiry')stage.state.artifact.expired=true;
    if(fault==='gcm'){
      const bytes=await fs.readFile(stage.cipher);bytes[bytes.length-1]^=1;await fs.writeFile(stage.cipher,bytes);
      const zipPath=path.join(f.old.folder,'tampered-stage.zip');
      const python=spawnSync(process.env.PYTHON||'python',['-X','utf8','-c','import sys,zipfile\nz=zipfile.ZipFile(sys.argv[2],"w",compression=zipfile.ZIP_STORED);z.write(sys.argv[1],"sealed.bin");z.close()',stage.cipher,zipPath],{encoding:'utf8',timeout:30000});
      assert.equal(python.status,0,python.stderr);stage.state.zip=await fs.readFile(zipPath);stage.state.artifact.size_in_bytes=stage.state.zip.length;
      stage.state.artifact.digest='sha256:'+crypto.createHash('sha256').update(stage.state.zip).digest('hex');
    }
    const safe=await auditVoersaaWaterLevelTrace({...f.options,githubToken:'synthetic-github-token',fetchImpl:stage.state.fetchImpl});
    assert.equal(safe.status,'AUDIT_FAILED_CLOSED',fault+JSON.stringify(safe));safeReport(safe,f.old.privateRoot);
    assert.equal(await fs.stat(f.options.outputPath+'.encrypted').catch(()=>null),null);
    assert(stage.state.githubCalls<=4);assert(!(await fs.readdir(f.old.privateRoot)).some(n=>n.startsWith('voersaa-water-')));
  }
});

test('Voersaa fixed water trace: exact stored collection/native spelling/weights, unknown keys and controllers',async t=>{
  const f=await fixedWaterCase(t,{rawRunSpelling:true,mutateTraceData:data=>{
    const meta=data.forecast.zones['DK-B02-06'].waterLevelInterpolation;meta.stations[0].weight=0.634;meta.stations[1].weight=0.366;
  }});
  const safe=await auditVoersaaWaterLevelTrace(f.options);assert.equal(safe.status,'AUDIT_COMPLETED',JSON.stringify(safe));
  const report=openVoersaaWaterTrace(await fs.readFile(f.options.outputPath+'.encrypted'),waterContext);
  const first=report.generations[0],hour=first.hours[0];
  assert.deepEqual(first.savedZoneInterpolation.stations.map(s=>s.weight),[0.634,0.366],'Persisted metadata quoted without recomputation');
  assert.equal(hour.selectedSources[0].modelRun,'2026-10-31T18:00:00Z');
  assert.deepEqual(hour.selectedSources[0].nativeValidTimes,['2026-10-31T23:00:00Z']);
  const mismatch=await fixedWaterCase(t,{mutateTraceData:data=>{data.forecast.zones['DK-B02-06'].waterLevelInterpolation.stations[0].sourceKey='oceanobs:other';}});
  const second=await auditVoersaaWaterLevelTrace(mismatch.options);assert.equal(second.status,'AUDIT_COMPLETED',JSON.stringify(second));
  const unknown=openVoersaaWaterTrace(await fs.readFile(mismatch.options.outputPath+'.encrypted'),waterContext);
  assert.deepEqual(unknown.generations[0].savedZoneInterpolation,{disposition:'UNKNOWN',method:null,stations:[]});
  for(const fault of ['collection','native-time']){
    const bad=await fixedWaterCase(t,{mutateTraceData:data=>{const source=data.forecast.zones['DK-B02-06'].hourly[0].sources.waterLevel;
      if(fault==='collection')source.collections=['unknown-controller'];else source.nativeValidTimes=['2099-01-01T00:00:00Z'];}});
    const denied=await auditVoersaaWaterLevelTrace(bad.options);assert.equal(denied.status,'AUDIT_FAILED_CLOSED',JSON.stringify(denied));
    assert.equal(await fs.stat(bad.options.outputPath+'.encrypted').catch(()=>null),null);
  }
});

test('Voersaa fixed water trace: same authenticated B yields only approved DMI metadata and safe component counts',async t=>{
  const f=await fixedWaterCase(t,{mutateTraceData:(data,target)=>{
    const at=hours=>new Date(Date.parse(target.productionReferenceAt)+hours*3600000).toISOString().replace('.000Z','Z');
    data.bulk={zones:{},generatedAt:at(1),sourceUpdatedAt:at(-12),refreshStatus:'partial',
      diagnostics:{runtimeBudgetSeconds:480,assetsProcessedThisInvocation:2,reusedAssets:3,
        collectionsAttempted:['wam_dw','dkss_idw'],collectionsSucceeded:['dkss_idw'],collectionsPartial:['dkss_lf'],zeroProgressCollections:[],
        errors:['PRIVATE_ERROR_CANARY'],sampleItems:{waterPoint:[8,55]},
        stacByCollection:{dkss_idw:{latestRun:at(-6),selectedRun:at(-12),latestRunFutureHorizonHours:120,selectedRunFutureHorizonHours:117,
          selectedRunLagBehindLatestHours:6,selectedNativeRunComplete:false,requiredHorizonEndCovered:false,
          incompleteLatestRunDeferred:true,catalogInventoryComplete:false,officialRequiredAssets:'PRIVATE_ASSET_CANARY'}}},
      runs:{dkss_idw:{referenceTime:at(-12),processedValidTimes:[at(0),at(117),at(120)],processedSteps:'PRIVATE_STEPS_CANARY',modelSelections:{point:[8,55]}}}};
  }});
  const safe=await auditVoersaaWaterLevelTrace(f.options);assert.equal(safe.status,'AUDIT_COMPLETED',JSON.stringify(safe));
  const report=openVoersaaWaterTrace(await fs.readFile(f.options.outputPath+'.encrypted'),waterContext);
  for(let i=0;i<2;i++){
    const g=report.generations[i],m=g.bulkMetadata,target=VOERSAA_WATER_TRACE_TARGETS[i];
    assert.equal(m.status,'PRESENT');assert.equal(m.freshnessClaimed,false);
    assert.equal(m.sourceUpdatedAt,new Date(Date.parse(target.productionReferenceAt)-12*3600000).toISOString().replace('.000Z','Z'));
    assert.equal(m.diagnostics.runtimeBudgetSeconds,480);assert.deepEqual(m.diagnostics.collectionsAttempted,['dkss_idw']);
    const c=m.collections.dkss_idw;assert.equal(c.stac.selectedNativeRunComplete,false);assert.equal(c.stac.incompleteLatestRunDeferred,true);
    assert.deepEqual(c.run.processedValidTimes,{count:3,min:target.productionReferenceAt.replace('.000Z','Z'),
      max:new Date(Date.parse(target.productionReferenceAt)+120*3600000).toISOString().replace('.000Z','Z'),containsH117:true,containsH120:true});
    assert.equal(m.collections.dkss_nsbs.run.processedValidTimes.count,null);assert.equal(m.collections.dkss_nsbs.run.processedValidTimes.containsH120,null);
    assert.equal(g.componentFallback.before.wind.valid,3);
  }
  for(const raw of ['PRIVATE_ERROR_CANARY','PRIVATE_ASSET_CANARY','PRIVATE_STEPS_CANARY','modelSelections','processedSteps','officialRequiredAssets','sampleItems','waterPoint'])
    assert(!JSON.stringify(report).includes(raw),raw);
  const extra=structuredClone(report);extra.generations[0].bulkMetadata.collections.dkss_idw.run.processedSteps=[];
  assert.throws(()=>validateVoersaaWaterTraceReport(extra),/OUTPUT_KEYS/);
  const extraSummary=structuredClone(report);extraSummary.generations[0].componentFallback.point=[8,55];
  assert.throws(()=>validateVoersaaWaterTraceReport(extraSummary),/OUTPUT_KEYS/);
});
test('Voersaa fixed water trace: optional metadata and saved component absence remain unknown, never zero',async t=>{
  const f=await fixedWaterCase(t,{componentSummaryAbsent:true,mutateTraceData:data=>{data.bulk={zones:{},generatedAt:'not-a-date',
    refreshStatus:'private-status-canary',diagnostics:{runtimeBudgetSeconds:'480',assetsProcessedThisInvocation:false,collectionsSucceeded:['unknown-controller']}};}});
  const safe=await auditVoersaaWaterLevelTrace(f.options);assert.equal(safe.status,'AUDIT_COMPLETED',JSON.stringify(safe));
  const report=openVoersaaWaterTrace(await fs.readFile(f.options.outputPath+'.encrypted'),waterContext);
  for(const g of report.generations){assert.equal(g.bulkMetadata.generatedAt,null);assert.equal(g.bulkMetadata.refreshStatus,null);
    assert.equal(g.bulkMetadata.diagnostics.runtimeBudgetSeconds,null);assert.equal(g.bulkMetadata.diagnostics.assetsProcessedThisInvocation,null);
    assert.equal(g.bulkMetadata.diagnostics.collectionsSucceeded,null);assert.equal(g.componentFallback,null);}
});

test('Voersaa fixed water trace: normal runner temp is separate from system TMPDIR, including original stage',async t=>{
  const own=await temp(t),systemTemp=path.join(own,'system-temp'),runnerTemp=path.join(own,'runner-temp');
  await fs.mkdir(systemTemp);await fs.mkdir(runnerTemp);
  const keys=['TEMP','TMP','TMPDIR','RUNNER_TEMP'],saved=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
  try{
    process.env.TEMP=systemTemp;process.env.TMP=systemTemp;process.env.TMPDIR=systemTemp;process.env.RUNNER_TEMP=runnerTemp;
    assert.equal(await fs.realpath(os.tmpdir()),await fs.realpath(systemTemp));
    assert.notEqual(await fs.realpath(os.tmpdir()),await fs.realpath(process.env.RUNNER_TEMP));
    const f=await fixedWaterCase(t,{missing4145:true}),stage=await waterStageFixture(f);
    const readers=path.join(runnerTemp,'fixed-readers');await fs.rename(f.options.predecessorRoot,readers);
    const privateRoot=path.join(runnerTemp,'private-trace');await fs.mkdir(privateRoot);
    const outputPath=path.join(privateRoot,'safe.json');
    const safe=await auditVoersaaWaterLevelTrace({...f.options,privateRoot,predecessorRoot:readers,outputPath,
      githubToken:'synthetic-github-token',fetchImpl:stage.state.fetchImpl});
    assert.equal(safe.status,'AUDIT_COMPLETED',JSON.stringify(safe));
    const report=openVoersaaWaterTrace(await fs.readFile(outputPath+'.encrypted'),waterContext);
    assert.equal(report.generations[0].inputDisposition,'EXACT_COMPLETED_STAGE');assert.equal(stage.state.githubCalls,4);
    assert.equal(report.generations[1].inputDisposition,'EXACT_CURRENT');
    assert(!(await fs.readdir(systemTemp)).some(n=>n.startsWith('rr-ordinary-completed-stage-')),'Only normal owned artifact copies were cleaned');
    assert(!(await fs.readdir(privateRoot)).some(n=>n.startsWith('voersaa-water-')));
  }finally{for(const k of keys){if(saved[k]===undefined)delete process.env[k];else process.env[k]=saved[k];}}
});


// Metadata-only WAM route; no synthetic result claims a production capture.
const wamSyntheticCapture = {"collection": "wam_dw", "modelRun": "2026-01-01T00:00:00Z", "validTime": "2026-01-01T03:00:00Z", "itemId": "synthetic-metadata-only", "assetIdentitySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "assetSizeBytes": null, "itemCreatedAt": null, "itemUpdatedAt": null, "acquiredAt": "2026-01-01T01:00:00.123456Z", "contentLengthBytes": 11, "contentSha256": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb", "bytes": 11};
const wamSyntheticRevisionSha256 = "b8cec60a09eaebca1d5e74da4daf6c2a290c800f2614bc5be2d826d3b5368776";

test('WAM245 metadata: pure normal capture projection validates revision and rejects incomplete metadata', async () => {
  const {projectWamRawMetadataCapture}=await import('./audit-saved-weather-inputs.mjs');
  const expected={...wamSyntheticCapture,assetRevisionSha256:wamSyntheticRevisionSha256};
  const result=projectWamRawMetadataCapture(wamSyntheticCapture,expected);
  assert.equal(result.manifestDeclaredContentLengthBytes,11);
  assert.equal(result.manifestDeclaredContentSha256,'b'.repeat(64));
  assert.equal(result.assetRevisionSha256,wamSyntheticRevisionSha256);
  assert.equal(Object.hasOwn(result,'canonicalHref'),false);
  for(const change of[{contentSha256:'invalid'},{contentLengthBytes:0},{assetSizeBytes:12},
    {acquiredAt:'2026-02-30T00:00:00Z'},{modelRun:'2026-01-02T00:00:00Z'},
    {itemCreatedAt:'2025-12-31T23:00:00Z'}]){
    assert.throws(()=>projectWamRawMetadataCapture({...wamSyntheticCapture,...change},expected),
      error=>['WAM_RAW_CAPTURE_IDENTITY_MISMATCH','WAM_RAW_CAPTURE_INVALID','WAM_RAW_CAPTURE_REVISION_MISMATCH'].includes(error.auditCode));
  }
});

test('WAM245 metadata: actual fixed reader refuses missing ambiguous invalid and revision drift without RAW open', async t => {
  const {auditFixedWam245RawManifest,WAM_RAW_MANIFEST_245}=await import('./audit-saved-weather-inputs.mjs');
  assert.equal(WAM_RAW_MANIFEST_245.targets.length,14);
  const temporary=await fs.mkdtemp(path.join(os.tmpdir(),'rr-wam245-metadata-'));
  t.after(()=>fs.rm(temporary,{recursive:true,force:true}));
  const repository=path.join(temporary,'repository'),privateRoot=path.join(temporary,'private');
  await fs.mkdir(path.join(repository,'.cache/dmi-grib'),{recursive:true});await fs.mkdir(privateRoot);
  const manifest=path.join(repository,'.cache/dmi-grib/asset-manifest.json');
  const canonicalManifest=path.join(await fs.realpath(path.dirname(manifest)),path.basename(manifest));
  let opened=0;const unexpectedOpens=[];const originalOpen=fs.open;
  t.mock.method(fs,'open',async function(file,...rest){
    if(path.resolve(String(file))!==canonicalManifest){unexpectedOpens.push('UNEXPECTED_FILE_OPEN');throw Error('FIXTURE_UNEXPECTED_FILE_OPEN');}
    opened++;return originalOpen.call(this,file,...rest);
  });
  const target=WAM_RAW_MANIFEST_245.targets[0],leaf=target.assetIdentitySha256.slice(0,24)+'.grib';
  const capture={...wamSyntheticCapture,...target,assetSizeBytes:null,itemCreatedAt:null,itemUpdatedAt:null};
  delete capture.assetRevisionSha256;
  await fs.writeFile(path.join(repository,'.cache/dmi-grib',leaf),'NOT_A_GRIB');
  const faults=[
    [{},'WAM_RAW_CAPTURE_MISSING'],
    [{[leaf]:capture,[leaf+'.duplicate']:capture},'WAM_RAW_CAPTURE_AMBIGUOUS'],
    [{[leaf]:{...capture,contentSha256:'invalid'}},'WAM_RAW_CAPTURE_INVALID'],
    [{[leaf]:{...capture,modelRun:'2026-01-01T00:00:00Z'}},'WAM_RAW_CAPTURE_IDENTITY_MISMATCH'],
    [{[leaf]:capture},'WAM_RAW_CAPTURE_REVISION_MISMATCH'],
  ];
  for(let i=0;i<faults.length;i++){
    const [assets,reason]=faults[i];await fs.writeFile(manifest,JSON.stringify({schemaVersion:2,assets}));
    const result=await auditFixedWam245RawManifest({repositoryRoot:repository,privateRoot,
      rawCacheKey:WAM_RAW_MANIFEST_245.rawCacheKey,outputPath:path.join(privateRoot,'case-'+i+'.json')});
    assert.deepEqual(unexpectedOpens,[],'unexpected fixture file routes cannot be swallowed by product refusal');
    assert.equal(result.status,'WAM_RAW_METADATA_REFUSED');assert.equal(result.reasonCode,reason);
    assert.equal(result.rawBytesVerified,false);assert.equal(result.decoderExecuted,false);
    assert.equal(result.protectedBRead,false);assert.equal(result.encryptedProgressRead,false);
    assert.deepEqual(result.entries,[]);
  }
  assert.equal(opened,faults.length);
  await assert.rejects(auditFixedWam245RawManifest({repositoryRoot:repository,privateRoot,
    rawCacheKey:WAM_RAW_MANIFEST_245.rawCacheKey+'-wrong',outputPath:path.join(privateRoot,'bad.json')}),
    {auditCode:'WAM_RAW_SCOPE_INVALID'});
  assert.equal(opened,faults.length);
});

test('WAM245 metadata: normal CLI rejects mixed scopes before credentials or local reads',async()=>{
  const {spawnSync}=await import('node:child_process');
  const cli=fileURLToPath(new URL('./audit-saved-weather-inputs.mjs',import.meta.url));
  const candidateBytes=await fs.readFile(cli);
  assert(candidateBytes.includes(Buffer.from('export async function auditFixedWam245RawManifest')));
  for(const extra of[['--include-raw-manifest','true'],['--expected-dataset','unknown'],['--descriptor','unavailable']]){
    const child=spawnSync(process.execPath,[cli,'wam-raw-manifest-245','--private-root','unavailable',
      '--raw-cache-key','dmi-grib-v4-Linux-2026-W45-41577449483-1','--output','unavailable',...extra],
      {encoding:'utf8',timeout:10000,maxBuffer:1024*1024,windowsHide:true,
       env:{PATH:process.env.PATH,...(process.env.SystemRoot?{SystemRoot:process.env.SystemRoot}:{})}});
    assert.equal(child.error,undefined);assert.equal(child.signal,null);
    assert.equal(child.status,1);assert.equal(child.stdout,'');
    assert.equal(child.stderr.trim(),'SAVED_WEATHER_INPUT_AUDIT_FAILED_CLOSED');
  }
});

test('one historical epoch keeper checks fresh reservations and resumes only its fixed key', async () => {
  const { historicalEpochKeeperSelectionSha256, selectHistoricalEpochKeeperParts,
    storeOneHistoricalEpochKeeper } = await import('./lib/historical-paired-weather-epoch-keeper.mjs');
  const { sharedWeatherEpochPartPath } = await import('./weather-state-epoch.mjs');
  const part = Buffer.from('real keeper fixture payload');
  const digest = crypto.createHash('sha256').update(part).digest('hex');
  const largerPart = Buffer.alloc(policy.maximumArchivePartBytes, 37);
  const largerDigest = crypto.createHash('sha256').update(largerPart).digest('hex');
  const largerBytes = largerPart.length;
  const { PRIVATE_WEATHER_PUBLICATION_POLICY, PRIVATE_WEATHER_UPLOAD_RESERVATION_BYTES } =
    await import('./lib/operational-evidence-r2-slots.mjs');
  const { RETIREMENT_MARKER_BYTES } = await import('./lib/private-weather-runtime-retirement.mjs');
  const keeperCeiling = PRIVATE_WEATHER_PUBLICATION_POLICY.bucketCeilingBytes
    - PRIVATE_WEATHER_PUBLICATION_POLICY.reserveBytes - policy.maximumArchiveAggregateBytes
    - policy.maximumArchivePartBytes - RETIREMENT_MARKER_BYTES - 2 * PRIVATE_WEATHER_UPLOAD_RESERVATION_BYTES;
  const headroom = 20_561_001;
  const stockWithLimitedRoom = keeperCeiling - headroom;
  assert.ok(part.length <= headroom && largerBytes > headroom);
  const archives = ['c'.repeat(64), 'd'.repeat(64)].map(archiveId => ({ pin: { archiveId }, parts: [
    { path: `bundles/sha256/${archiveId}/part-000-${largerDigest}.json.gz.part`, sha256: largerDigest, bytes: largerBytes },
    { path: `bundles/sha256/${archiveId}/part-001-${digest}.json.gz.part`, sha256: digest, bytes: part.length },
  ] }));
  const root = '/' + policy.bucketId;
  const missing = () => new Response('<Error><Code>NoSuchKey</Code><Message>The specified key does not exist.</Message></Error>',
    { status: 404, headers: { 'content-type': 'application/xml' } });
  function session({ initial = null, stock = stockWithLimitedRoom - 50_000_000, badSource = false, publicKeeper = false,
    losePutResponse = false, journal = null, keeperSlot = 'smallest' } = {}) {
    const index = keeperSlot === 'smallest' ? 1 : 0;
    const expectedPart = index === 1 ? part : largerPart;
    const originals = archives.map(row => row.parts[index].path);
    const keeper = sharedWeatherEpochPartPath(archives[0].parts[index].sha256);
    let current = initial;
    const calls = [];
    const store = () => storeOneHistoricalEpochKeeper({ archives, keeperSlot, accountId: 'a'.repeat(32),
      accessKeyId: 'synthetic-key', secretAccessKey: 'synthetic-secret', delayImpl: async () => {},
      async fetchImpl(url, request) {
        const target = new URL(url), headers = new Headers(request.headers), signed = headers.has('authorization');
        const object = target.pathname.slice(root.length + 1);
        assert.equal(target.hostname, 'a'.repeat(32) + '.eu.r2.cloudflarestorage.com');
        assert.equal(request.redirect, 'manual');
        calls.push([request.method, object, signed]);
        if (request.method === 'HEAD') {
          assert.ok(!object || object === keeper);
          assert.ok(signed);
          return new Response(null, { status: object === keeper && !current ? 404 : 200 });
        }
        if (request.method === 'PUT') {
          assert.equal(object, keeper);
          assert.ok(signed);
          assert.equal(headers.get('if-none-match'), '*');
          assert.deepEqual(request.body, expectedPart);
          if (current) return new Response(null, { status: 412 });
          current = Buffer.from(request.body);
          if (losePutResponse) throw new Error('test interrupted after accepted PUT');
          return new Response(null, { status: 201 });
        }
        assert.equal(request.method, 'GET');
        assert.equal(request.body, undefined);
        if (!object) {
          assert.ok(signed);
          assert.equal(target.searchParams.get('list-type'), '2');
          return new Response(`<ListBucketResult><IsTruncated>false</IsTruncated><Contents><Key>existing-stock</Key><Size>${stock}</Size></Contents></ListBucketResult>`);
        }
        if (object === 'operational-evidence/weather-archive-upload/v1.json'
          || object === 'operational-evidence/compact-progress-preservation/v1/catalog.json'
          || object === COMPACT_429_ARCHIVE.prefix + '/catalog.json'
          || object === COMPACT_462_ARCHIVE.prefix + '/catalog.json') {
          assert.ok(signed);
          return journal && object.includes('weather-archive-upload')
            ? new Response(JSON.stringify(journal), { headers: { etag: '"fixture"' } }) : missing();
        }
        assert.ok(object === keeper || originals.includes(object), 'Only the chosen keeper and its originals may be accessed');
        if (signed) {
          if (object === keeper) return current ? new Response(current) : missing();
          return new Response(badSource && object === originals[1] ? Buffer.alloc(expectedPart.length, 42) : expectedPart);
        }
        assert.equal(headers.get('range'), 'bytes=0-0');
        return new Response(null, { status: object === keeper && publicKeeper ? 206 : 403 });
      },
    });
    return { store, calls, originals, keeper };
  }
  const healthy = session({ stock: stockWithLimitedRoom });
  const smallReceipt = { status: 'HISTORICAL_EPOCH_KEEPER_VERIFIED', bytes: part.length, keeperSlot: 'smallest',
    selectionSha256: historicalEpochKeeperSelectionSha256(selectHistoricalEpochKeeperParts(archives)) };
  assert.deepEqual(await healthy.store(), { ...smallReceipt, created: true });
  const put = healthy.calls.findIndex(([method]) => method === 'PUT');
  for (const original of healthy.originals) assert.ok(healthy.calls.slice(0, put).some(([m, key, signed]) => m === 'GET' && key === original && signed));
  assert.ok(healthy.calls.slice(0, put).some(([m, key]) => m === 'GET' && key.includes('weather-archive-upload')));
  assert.ok(!healthy.calls.slice(0, put).some(([m, key]) => m === 'GET' && key.includes('compact-progress-preservation')));
  assert.ok(healthy.calls.slice(0, put).some(([m, key]) => m === 'GET' && key === ''));
  assert.deepEqual(await healthy.store(), { ...smallReceipt, created: false });
  assert.equal(healthy.calls.filter(([method]) => method === 'PUT').length, 1);
  const large = session({ keeperSlot: 'largest-1', losePutResponse: true });
  const largeReceipt = await large.store();
  assert.deepEqual(largeReceipt, {
    status: 'HISTORICAL_EPOCH_KEEPER_VERIFIED', bytes: largerBytes, keeperSlot: 'largest-1',
    selectionSha256: historicalEpochKeeperSelectionSha256(selectHistoricalEpochKeeperParts(archives, 'largest-1')),
    created: false,
  });
  assert.deepEqual(await large.store(), largeReceipt);
  assert.ok(large.calls.some(([method, key]) => method === 'PUT' && key === sharedWeatherEpochPartPath(largerDigest)));
  assert.ok(large.calls.filter(([method]) => method === 'PUT').every(([, key]) => key === large.keeper));
  const noLargeRoom = session({ keeperSlot: 'largest-1', stock: stockWithLimitedRoom });
  await assert.rejects(noLargeRoom.store(), /safety ceiling/);
  assert.ok(!noLargeRoom.calls.some(([method]) => method === 'PUT'));

  const full = session({ stock: keeperCeiling });
  await assert.rejects(full.store(), /safety ceiling/);
  assert.ok(!full.calls.some(([method]) => method === 'PUT'));
  const reserved = session({ journal: { kind: 'RAVRADAR_PRIVATE_WEATHER_ARCHIVE_UPLOAD_V1',
    revision: 'a'.repeat(36), pending: [
      { path: 'bundles/sha256/' + 'e'.repeat(64) + '.json.gz', bytes: 40_000_000 },
      { path: 'bundles/sha256/' + 'f'.repeat(64) + '.json.gz', bytes: 35_000_000 },
    ] } });
  await assert.rejects(reserved.store(), /safety ceiling/);
  assert.ok(!reserved.calls.some(([method]) => method === 'PUT'));
  const unknown = session({ badSource: true });
  await assert.rejects(unknown.store(), /HISTORICAL_EPOCH_KEEPER_DIGEST/);
  assert.ok(!unknown.calls.some(([method]) => method === 'PUT'));
  const publiclyReadable = session({ initial: part, publicKeeper: true });
  await assert.rejects(publiclyReadable.store(), /HISTORICAL_EPOCH_KEEPER_PRIVACY/);
  assert.ok(!publiclyReadable.calls.some(([method]) => method === 'PUT'));
  const interrupted = session({ losePutResponse: true });
  assert.equal((await interrupted.store()).created, false);
  assert.ok(interrupted.calls.filter(([method]) => method === 'PUT').every(([, object]) => object === interrupted.keeper));
});

test('historical epoch pair retirement preserves live keys and can finish after a partial deletion', async () => {
  const { retireHistoricalEpochPair, selectHistoricalEpochKeeperParts } =
    await import('./lib/historical-paired-weather-epoch-keeper.mjs');
  const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
  const bodies = ['fixture-largest', 'fixture-second', 'fixture-third', 'tiny'].map(value => Buffer.from(value));
  const catalogs = ['first catalog', 'second catalog'].map(value => Buffer.from(value));
  const pins = ['a'.repeat(64), 'b'.repeat(64)].map((archiveId, index) =>
    ({ archiveId, catalogSha256: digest(catalogs[index]) }));
  const archives = pins.map(({ archiveId }, index) => ({
    pin: pins[index], catalogKey: `bundles/sha256/${archiveId}.json.gz`, catalogBytes: catalogs[index].length,
    parts: bodies.map((body, ordinal) => ({ path: `bundles/sha256/${archiveId}/part-00${ordinal}-${digest(body)}.json.gz.part`,
      sha256: digest(body), bytes: body.length })),
  }));
  const keeper = selectHistoricalEpochKeeperParts(archives, 'largest-1')[0].key;
  const live = `bundles/sha256/${'d'.repeat(64)}.json.gz`;
  const accountId = 'c'.repeat(32);
  const initial = new Map(archives.flatMap((archive, index) => [[archive.catalogKey, catalogs[index]],
    ...archive.parts.map((part, ordinal) => [part.path, bodies[ordinal]])]));
  initial.set(keeper, bodies[0]);
  initial.set(live, Buffer.from('keep'));
  const objects = new Map(initial);
  const deletes = [];
  let protectedPaths = [live];
  let failDelete;
  async function run(available = archives) {
    return retireHistoricalEpochPair({ pins, archives: available, accountId,
      accessKeyId: 'synthetic-key', secretAccessKey: 'synthetic-secret', delayImpl: async () => {},
      listObjects: async () => new Map([...objects].map(([key, bytes]) => [key, bytes.length])),
      readProtectedPaths: async () => protectedPaths,
      async fetchImpl(url, options) {
        assert.ok(new Headers(options.headers).has('authorization'));
        const key = new URL(url).pathname.slice(policy.bucketId.length + 2);
        if (options.method === 'GET') return objects.has(key) ? new Response(objects.get(key))
          : new Response('<Error><Code>NoSuchKey</Code></Error>', { status: 404, headers: { 'content-type': 'application/xml' } });
        assert.equal(options.method, 'DELETE');
        assert.notEqual(key, live);
        deletes.push(key);
        if (key === failDelete) return new Response(null, { status: 503 });
        objects.delete(key);
        return new Response(null, { status: 204 });
      },
    });
  }

  protectedPaths = [live, keeper];
  await assert.rejects(run(), /GROUP_PROTECTED/);
  protectedPaths = [live];
  await assert.rejects(run([null, archives[1]]), /GROUP_INVENTORY/);
  const original = archives[0].parts[0];
  objects.set(original.path, Buffer.alloc(original.bytes));
  await assert.rejects(run(), /GROUP_DIGEST/);
  assert.deepEqual(deletes, []);
  objects.set(original.path, bodies[0]);

  failDelete = archives[1].catalogKey;
  await assert.rejects(run(), /GROUP_WRITE_UNKNOWN/);
  assert.deepEqual(deletes.slice(-2), archives.map(archive => archive.catalogKey));
  assert.equal(objects.has(keeper), false);
  assert.equal(objects.has(live), true);
  failDelete = undefined;
  assert.deepEqual(await run([null, archives[1]]), { status: 'HISTORICAL_EPOCH_PAIR_ABSENT', deleted: 1,
    freedBytes: archives[1].catalogBytes });
  assert.deepEqual(await run([null, null]), { status: 'HISTORICAL_EPOCH_PAIR_ABSENT', deleted: 0, freedBytes: 0 });
  assert.deepEqual([...objects.keys()], [live]);
});

test('historical epoch keeper retirement only removes the two verified originals for one large slot', async () => {
  const { historicalEpochKeeperSelectionSha256, retireOneHistoricalEpochKeeper, selectHistoricalEpochKeeperParts }
    = await import('./lib/historical-paired-weather-epoch-keeper.mjs');
  const keeperSlot = 'largest-2';
  const bodies = ['fixture-largest', 'fixture-second', 'fixture-third', 'tiny'].map(value => Buffer.from(value));
  const archives = ['a'.repeat(64), 'b'.repeat(64)].map(archiveId => ({ pin: { archiveId }, parts: bodies.map((body, index) => {
    const sha256 = crypto.createHash('sha256').update(body).digest('hex');
    return { path: `bundles/sha256/${archiveId}/part-00${index}-${sha256}.json.gz.part`, sha256, bytes: body.length };
  }) }));
  const selected = selectHistoricalEpochKeeperParts(archives, keeperSlot);
  const selectionSha256 = historicalEpochKeeperSelectionSha256(selected);
  const { primary, alternate, key: keeper } = selected.at(-1);
  assert.equal(primary.path, archives[0].parts[1].path);
  const root = '/' + policy.bucketId;
  const accountId = 'c'.repeat(32);
  const responseMissing = () => new Response('<Error><Code>NoSuchKey</Code></Error>',
    { status: 404, headers: { 'content-type': 'application/xml' } });

  function session({ expiry = false, publicKeeper = false, untypedMissing = false, firstDelete } = {}) {
    const objects = new Map(archives.flatMap(archive => archive.parts.map((part, index) => [part.path, bodies[index]])));
    for (const [index, part] of selected.entries()) objects.set(part.key, bodies[index]);
    const calls = [];
    const deletes = [];
    const run = (overrides = {}) => retireOneHistoricalEpochKeeper({ archives, keeperSlot, selectionSha256, accountId,
      accessKeyId: 'synthetic-key', secretAccessKey: 'synthetic-secret', delayImpl: async () => {},
      async fetchImpl(url, request) {
        const target = new URL(url);
        const object = target.pathname.slice(root.length + 1);
        const headers = new Headers(request.headers);
        const signed = headers.has('authorization');
        assert.equal(target.origin, `https://${accountId}.eu.r2.cloudflarestorage.com`);
        assert.equal(target.search, '');
        assert.equal(request.body, undefined);
        assert.equal(request.redirect, 'manual');
        calls.push([request.method, object, signed, objects.has(object)]);
        if (request.method === 'HEAD') {
          assert.equal(target.pathname, root);
          assert.ok(signed);
          return new Response(null, { status: 200 });
        }
        assert.ok([primary.path, alternate.path, keeper].includes(object));
        if (request.method === 'DELETE') {
          assert.ok(signed && [primary.path, alternate.path].includes(object));
          deletes.push(object);
          if (firstDelete && deletes.length === 1) return firstDelete(objects, object);
          objects.delete(object);
          return new Response(null, { status: 204 });
        }
        assert.equal(request.method, 'GET');
        if (!signed) {
          assert.equal(object, keeper);
          assert.equal(headers.get('range'), 'bytes=0-0');
          return new Response(null, { status: publicKeeper ? 206 : 403 });
        }
        if (!objects.has(object)) return untypedMissing ? new Response(null, { status: 404 }) : responseMissing();
        return new Response(objects.get(object), { headers: object === keeper && expiry
          ? { 'x-amz-expiration': 'fixture expiry' } : {} });
      }, ...overrides,
    });
    return { run, calls, deletes, objects };
  }

  const receipt = { status: 'HISTORICAL_EPOCH_KEEPER_ORIGINALS_ABSENT', keeperSlot, selectionSha256,
    bytes: primary.bytes, originalsAbsent: 2, deleted: 2 };
  const healthy = session();
  assert.deepEqual(await healthy.run(), receipt);
  assert.deepEqual(healthy.deletes, [primary.path, alternate.path]);
  assert.equal(healthy.objects.size, 8);
  const firstWrite = healthy.calls.findIndex(([method]) => method === 'DELETE');
  const secondWrite = healthy.calls.findLastIndex(([method]) => method === 'DELETE');
  for (const key of [primary.path, alternate.path, keeper]) {
    assert.ok(healthy.calls.slice(0, firstWrite).some(([m, object, signed, present]) => m === 'GET'
      && object === key && signed && present));
  }
  assert.deepEqual(healthy.calls.slice(firstWrite + 1, secondWrite), [
    ['GET', primary.path, true, false], ['GET', keeper, true, true], ['GET', keeper, false, true],
  ]);
  assert.deepEqual(await healthy.run(), { ...receipt, deleted: 0 });
  assert.equal(healthy.deletes.length, 2);

  const wrongSelection = session();
  await assert.rejects(wrongSelection.run({ selectionSha256: '0'.repeat(64) }), /RETIRE_SELECTION/);
  await assert.rejects(wrongSelection.run({ keeperSlot: 'smallest' }), /RETIRE_SCOPE/);
  assert.deepEqual(wrongSelection.calls, []);
  const invalidOriginal = session();
  invalidOriginal.objects.set(alternate.path, Buffer.alloc(primary.bytes));
  await assert.rejects(invalidOriginal.run(), /DIGEST/);
  assert.deepEqual(invalidOriginal.deletes, []);
  const untyped = session({ untypedMissing: true });
  untyped.objects.delete(alternate.path);
  await assert.rejects(untyped.run(), /download failed closed/);
  assert.deepEqual(untyped.deletes, []);
  for (const [options, error] of [[{ expiry: true }, /EXPIRATION/], [{ publicKeeper: true }, /PRIVACY/]]) {
    const unsafe = session(options);
    await assert.rejects(unsafe.run(), error);
    assert.deepEqual(unsafe.deletes, []);
  }

  for (const loseResponse of [true, false]) {
    const uncertain = session({ firstDelete(objects, key) {
      objects.delete(key);
      if (loseResponse) throw new Error('test lost response from first DELETE');
      return new Response(null, { status: 503 });
    } });
    await assert.rejects(uncertain.run(), /RETIRE_WRITE_UNKNOWN/);
    assert.deepEqual(uncertain.deletes, [primary.path]);
    assert.equal(uncertain.calls.at(-1)[0], 'DELETE');
    assert.deepEqual(await uncertain.run(), { ...receipt, deleted: 1 });
    assert.deepEqual(uncertain.deletes, [primary.path, alternate.path]);
  }
  const unsuccessful = session({ firstDelete: () => new Response(null, { status: 204 }) });
  await assert.rejects(unsuccessful.run(), /RETIRE_NOT_ABSENT/);
  assert.deepEqual(unsuccessful.deletes, [primary.path]);
  const vanishedKeeper = session({ firstDelete(objects, key) {
    objects.delete(key);
    objects.delete(keeper);
    return new Response(null, { status: 204 });
  } });
  await assert.rejects(vanishedKeeper.run(), /download failed closed/);
  assert.deepEqual(vanishedKeeper.deletes, [primary.path]);
});

test('physical epoch keeper is read from the same real key for both archives', async () => {
  const { sharedWeatherEpochPartPath } = await import('./weather-state-epoch.mjs');
  const { historicalEpochKeeperSelectionSha256, selectHistoricalEpochKeeperParts } =
    await import('./lib/historical-paired-weather-epoch-keeper.mjs');
  const body = Buffer.from('small exact bytes');
  const otherBody = Buffer.from('the longer matched part remains at original locations');
  const newestBody = Buffer.alloc(otherBody.length, 13);
  const fixture = (archiveId, index, input) => {
    const sha256 = crypto.createHash('sha256').update(input).digest('hex');
    return { sha256, bytes: input.length, path: `bundles/sha256/${archiveId}/part-00${index}-${sha256}.json.gz.part` };
  };
  const archives = ['c'.repeat(64), 'd'.repeat(64)].map(archiveId => ({ pin: { archiveId },
    parts: [fixture(archiveId, 0, otherBody), fixture(archiveId, 1, body), fixture(archiveId, 2, newestBody)] }));
  const [{ primary, alternate, key }] = selectHistoricalEpochKeeperParts(archives);
  assert.equal(primary.path, archives[0].parts[1].path);
  assert.equal(alternate.path, archives[1].parts[1].path);
  const bucket = '/' + policy.bucketId + '/';
  const ranked = selectHistoricalEpochKeeperParts(archives, 'largest-2');
  assert.deepEqual(ranked.map(entry => entry.primary.path), [archives[0].parts[0].path, archives[0].parts[2].path]);
  assert.deepEqual(selectHistoricalEpochKeeperParts(archives, 'largest-3').slice(0, 2), ranked);
  assert.notEqual(historicalEpochKeeperSelectionSha256(ranked),
    historicalEpochKeeperSelectionSha256(selectHistoricalEpochKeeperParts(archives, 'largest-3')));
  assert.throws(() => selectHistoricalEpochKeeperParts(archives, 'largest-4'), /KEEPER_SELECTION/);
  const bodies = [otherBody, body, newestBody];
  function exercise(index, { present = true, anonymousStatus = 403, indices = [1] } = {}) {
    const archive = archives[index], other = archives[1 - index];
    const calls = [];
    const selected = new Map(indices.map(part => [
      sharedWeatherEpochPartPath(archive.parts[part].sha256), bodies[part],
    ]));
    const testStorage = createHistoricalEpochVerificationStorage({
      archiveId: archive.pin.archiveId, alternateArchiveId: other.pin.archiveId,
      physicalKeeper: true, partPairs: indices.map(part => ({ primary: archive.parts[part], alternate: other.parts[part] })),
      accountId: 'a'.repeat(32), accessKeyId: 'fixture-key', secretAccessKey: 'fixture-secret', delayImpl: async () => {},
      async fetchImpl(url, request) {
        const target = new URL(url);
        assert.equal(request.method, 'GET');
        assert.equal(request.body, undefined);
        assert.equal(request.redirect, 'manual');
        const headers = new Headers(request.headers), signed = headers.has('authorization');
        const object = target.pathname.slice(bucket.length);
        calls.push([object, signed]);
        if (selected.has(object)) {
          if (signed) return present ? new Response(selected.get(object)) : new Response(null, { status: 404 });
          assert.equal(headers.get('range'), 'bytes=0-0');
          return new Response(null, { status: anonymousStatus });
        }
        const part = archive.parts.findIndex(entry => entry.path === object);
        assert.ok(part >= 0 && !indices.includes(part), 'Unselected parts use their unchanged original paths');
        assert.ok(signed);
        return new Response(bodies[part]);
      },
    });
    return { ...testStorage, calls };
  }
  for (const [index, archive] of archives.entries()) {
    const result = exercise(index);
    assert.deepEqual(await result.storage.download(archive.parts[0].path), otherBody);
    assert.throws(result.assertAlternateUsed, /ALTERNATE_NOT_PROVED/);
    assert.deepEqual(await result.storage.download(archive.parts[1].path), body);
    assert.deepEqual(result.calls, [[archive.parts[0].path, true], [key, true], [key, false]]);
    result.assertAlternateUsed();
    const cumulative = exercise(index, { indices: [0, 2] });
    assert.deepEqual(await cumulative.storage.download(archive.parts[0].path), otherBody);
    assert.throws(cumulative.assertAlternateUsed, /ALTERNATE_NOT_PROVED/);
    assert.deepEqual(await cumulative.storage.download(archive.parts[1].path), body);
    assert.deepEqual(await cumulative.storage.download(archive.parts[2].path), newestBody);
    cumulative.assertAlternateUsed();
    assert.deepEqual(cumulative.calls, [[ranked[0].key, true], [ranked[0].key, false], [archive.parts[1].path, true],
      [ranked[1].key, true], [ranked[1].key, false]]);
  }
  const absent = exercise(0, { present: false });
  await assert.rejects(absent.storage.download(primary.path), /R2 private runtime download failed closed/);
  assert.deepEqual(absent.calls, [[key, true]], 'A missing physical keeper cannot use the other original');
  assert.throws(absent.assertAlternateUsed, /ALTERNATE_NOT_PROVED/);
  const publicKeeper = exercise(1, { anonymousStatus: 206 });
  await assert.rejects(publicKeeper.storage.download(alternate.path), /WEATHER_STATE_EPOCH_ARCHIVE_REQUIRED/);
});
