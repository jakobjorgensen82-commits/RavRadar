#!/usr/bin/env node
// Stage A only: authenticated saved bytes and original-context availability.
// Default: no providers, union, scoring or remote writes. One exact opt-in
// may rebuild normal inputs/score only in private scratch; no production authority.
import { createReadStream } from 'node:fs';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { isDeepStrictEqual, promisify } from 'node:util';
import os from 'node:os';
import path from 'node:path';
import { Readable, Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createGunzip, createGzip, gunzipSync } from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as protectedApi from './protected-private-production-runtime.mjs';
import { buildSupabaseAdminHeaders } from './lib/supabase-admin-rest.mjs';
import { createR2PrivateRuntimeStorage } from './lib/r2-private-runtime-storage.mjs';
import { createR2PrivateReadDenialStorage } from './lib/r2-private-read-denial-storage.mjs';
import { WEATHER_STATE_EPOCH_PUBLIC_FILES } from './lib/weather-state-epoch-archive.mjs';
import { sharedWeatherEpochPartPath } from './weather-state-epoch.mjs';
import { createLegacyCompactProgressR2, privateWeatherArchivePartGroup, privateWeatherArchivePartSha,
  PRIVATE_WEATHER_PUBLICATION_POLICY } from './lib/operational-evidence-r2-slots.mjs';
import { COMPACT_429_SOURCE, COMPACT_PROGRESS_ARCHIVES, LEGACY_COMPACT_PROGRESS_ARCHIVE,
  LEGACY_COMPACT_PROGRESS_KEY, readSealedLegacyCompactProgress } from './lib/legacy-compact-weather-progress.mjs';
import { DMI_PRODUCER_JOB } from './lib/terminal-dmi-cache.mjs';
import { proveCompactProgressProducer } from './lib/verified-compact-progress-rotation.mjs';
import { PRIVATE_RUNTIME_BASE_FILES, PRIVATE_WEATHER_COMPONENT_FILES,
  PRIVATE_WEATHER_COMPONENT_PACK_FILE, PRIVATE_PUBLIC_HOUR_DELIVERY_PACK_FILE,
  privateWeatherComponentMarker } from './lib/private-weather-component-inventory.mjs';
import { inspectDmiForecastFile, readDmiForecastRecord } from './lib/dmi-forecast-file.mjs';
import { readDmiBulkDocument } from './lib/dmi-bulk-storage.mjs';
import { canonicalSavedDmiOriginalCapture as rawCapture } from './lib/saved-dmi-original-capture.mjs';
import { unpackDmiPartContinuity, assertDmiPartContinuityTotalSize } from './lib/dmi-part-continuity.mjs';
import { originalContextForProtectedDmiCurrent } from './lib/protected-dmi-current-context.mjs';
import { createProtectedDmiNativeCurrentInspector } from './lib/protected-dmi-native-current-proofs.mjs';
import { readPublishedModelInputParts } from './find-raw-rotation-artifact.mjs';
import { auditCachedAcceptedDirectCurrent, prepareAcceptedDirectCurrentAuditFromForecast }
  from './lib/audit-accepted-dmi-current-original.mjs';
import { cachedCoherentOriginalFailureCode } from './lib/prove-cached-coherent-current-originals.mjs';
import { COHERENT_DISTINCT_READ_CAPTURE_MODE } from './lib/reproject-coherent-current-originals.mjs';
import { rawRotationPairDigest } from './lib/raw-rotation-handoff.mjs';
import { inspectDmiForecastGridSampling } from './lib/dmi-forecast-store.mjs';
import { dmiExpectedIdentityForPart, verifiedDmiNativeComponentSource,
  eligibleDmiNativeComponentSource, verifiedBulkCurrent } from './lib/ravscore-production-adapters.mjs';
import { unpackPrivateWeatherComponentPack, privateWeatherPackJsonReadsClosed } from './lib/private-weather-component-pack.mjs';
import { safeWeatherComponentSummary } from './lib/weather-component-safe-summary.mjs';
import {VOERSAA_WATER_TRACE_TARGETS,matchesVoersaaWaterTarget} from './lib/voersaa-water-level-trace.mjs';
import { compareAuthenticatedCompactProgress, weatherComponentProgressCache, withAuthenticatedWeatherProgress,
  WEATHER_PROGRESS_CIPHER_PATH, WEATHER_PROGRESS_MAX_CIPHER_BYTES } from './weather-component-progress-cache.mjs';
import { buildCurrentGridSamplingOriginalRestoreExpectation } from './lib/bounded-conditions-predecessor-transition.mjs';
import { migratePostCutoverPrivateRuntime } from './migrate-post-cutover-private-runtime.mjs';
import { SAVED_DMI_ORIGINAL_SCOPES, savedDmiOriginalHistoryDemand,
  inspectSelectedSavedDmiOriginalCaptures, createSavedDmiOriginalDependencyDiscovery,
  buildSavedDmiOriginalRestorePlan, writeSavedDmiOriginalRestorePlan }
  from './prepare-saved-dmi-original-restore.mjs';

import { PROTECTED_RAVSCORE_CHECKPOINT_DOCUMENT_KEY, PROTECTED_RAVSCORE_CHECKPOINT_RESTORE_MAXIMUM_RESPONSE_BYTES }
  from './protected-ravscore-continuation-checkpoint.mjs';
import { requireCurrent586ExactOriginalExecution, buildCurrent586ExactOriginalPlan, writeCurrent586ExactOriginalPlan,
  validateCurrent586ExactOriginalPlan, current586OriginalCanonical, assertCurrent586ClosedOriginalTransport }
  from './lib/current586-exact-original-plan.mjs';

const REPOSITORY = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Fixed actual failed ordinary attempt. Bundle/binding pins come from its
// complete private log; source head follows the actual logged 585->586 route
// and its normal GITHUB_SHA publication (not a direct pointer payload read).
export const CURRENT586_ENDPOINT_AUDIT = Object.freeze({
  scope: 'CURRENT586_ENDPOINTS_39666991481_1', progressSource: '39666991481-1',
  failedHead: '94b2b6173747b9d1f7d261c5110042a657af0cac',
  targetReferenceAt: '2026-10-21T20:00:00.000Z',
  bundleContentSha256: 'e9e7b9327df875133b7c2c00ef6440bc411ef2178a9edf9d6cb1ba1a3e7555c3',
  modelId: 'RRS-COASTAL-PROCESS-INTEGRATED-1.1.0', stateSchemaVersion: '6.0.0',
  modelContractSha256: 'a226e7d10f5c9fa94e122c0e4e3dc1367f1d5e44e763593e4568ac8a3ed1b14b',
  modelBundleSha256: '6d8f7cca203b5f7ee5155f3c0cdb39403a02fd0eb30fecaca5070ef9f814a805',
});
const runLocalReader = promisify(execFile);
export const CURRENT586_CACHED_ORIGINAL_AUDIT = Object.freeze({
  scope: 'CURRENT586_CACHED_ORIGINAL_PROJECTION_39666991481_1',
  rawCacheKey: 'dmi-grib-v4-Linux-2026-W43-39520623069-1',
  rawCacheId: 9250979458, rawCacheBytes: 2729841089,
});
function assertCurrent586Source(source, manifest = null) {
  if (source.sourceHead !== CURRENT586_ENDPOINT_AUDIT.failedHead
    || source.bundleContentSha256 !== CURRENT586_ENDPOINT_AUDIT.bundleContentSha256
    || !['modelId', 'stateSchemaVersion', 'modelContractSha256', 'modelBundleSha256']
      .every(key => source.modelBinding?.[key] === CURRENT586_ENDPOINT_AUDIT[key])
    || source.expectedZoneCount !== 210 || source.expectedPartCount !== 673
    || Date.parse(source.productionReferenceAt) >= Date.parse(CURRENT586_ENDPOINT_AUDIT.targetReferenceAt)
    || manifest !== null && (manifest.files?.length !== 11
      || manifest.bundleContentSha256 !== source.bundleContentSha256)) fail('CURRENT586_SOURCE_MISMATCH');
}

async function readCurrent586PublicRegistry(fetchImpl) {
  const url = 'https://ravradar.dk/data/live/coastal-parts-v2.json';
  const response = await fetchImpl(url, { method: 'GET', redirect: 'error',
    signal: AbortSignal.timeout(20_000) });
  if (response.status !== 200 || response.redirected
    || response.headers.has('content-length') && (!Number.isSafeInteger(Number(response.headers.get('content-length')))
      || Number(response.headers.get('content-length')) < 0 || Number(response.headers.get('content-length')) > 3 * 1024 * 1024)) {
    fail('CURRENT586_REGISTRY_MISMATCH');
  }
  const reader = response.body?.getReader();
  if (!reader) fail('CURRENT586_REGISTRY_MISMATCH');
  const chunks = []; let count = 0;
  try {
    for (;;) {
      const item = await reader.read();
      if (item.done) break;
      count += item.value.length;
      if (count > 3 * 1024 * 1024) fail('CURRENT586_REGISTRY_MISMATCH');
      chunks.push(Buffer.from(item.value));
    }
  } finally { try { await reader.cancel(); } catch {} reader.releaseLock(); }
  const bytes = Buffer.concat(chunks, count);
  if (count !== 2158637 || crypto.createHash('sha256').update(bytes).digest('hex') !==
    'cc21aa4e6768adf5d569f8b557cfddfad45536985a18ce55bea503831a732c31') fail('CURRENT586_REGISTRY_MISMATCH');
  const registry = JSON.parse(bytes);
  if (registry.schemaVersion !== 2 || registry.enabled !== true || registry.partCount !== 673
    || registry.zoneCount !== 210 || registry.sourceRunId !== '31764242827' || registry.datasetVersion !== '4.0.193'
    || 'sha256:' + crypto.createHash('sha256').update(stable(registry)).digest('hex') !==
      'sha256:dbf13b8293d1322ab132dda00c0e170dfb3b3a63e1c78fd93b6eb0740a30aba4') fail('CURRENT586_REGISTRY_MISMATCH');
  return { registry, bytes };
}

function current586BootstrapObservation(bootstrapApi, options) {
  try {
    // Only the fixed safe summary is retained. Private requests, captures and
    // binding values never enter a report or become native proof.
    const { summary } = bootstrapApi.discoverCommittedCoherentOriginalBootstrap(options);
    return { ...summary, scope: 'FIRST_NORMAL_COLLECTOR_FAILURE_PART_METADATA_ONLY' };
  } catch (error) {
    const known = /^(?:COHERENT_ORIGINAL_BOOTSTRAP_(?:WORK_BOUND|RUNTIME_BOUND|METADATA_RESERVOIR_BOUND|INPUT_BOUND|INPUT_INVALID|CAPTURE_BOUND|REFERENCE_BOUND|REQUEST_BYTES_BOUND|REQUEST_BOUND)|RAVSCORE_CURRENT_HISTORY_DEMAND_RETENTION_(?:INPUT_INVALID|COMMITTED_STATE_REQUIRED))$/;
    return { schemaVersion: 1, kind: 'COHERENT_ORIGINAL_BOOTSTRAP_METADATA',
      status: 'PREPARATION_REFUSED',
      scope: 'FIRST_NORMAL_COLLECTOR_FAILURE_PART_METADATA_ONLY',
      refusalCode: known.test(error?.message ?? '') ? error.message : 'UNCLASSIFIED_METADATA_PREPARATION_REFUSAL',
      rawAvailability: 'NOT_PROBED', missingRawFiles: null, privatePayloadIncluded: false,
      authenticationPerformed: false, rawReadPerformed: false, decoderExecuted: false,
      nativeAdmissionPerformed: false, selectedRowsChanged: false, sourcePriorityChanged: false };
  }
}

async function measureCurrent586Endpoints({ ctx, work, payloadRoot, source, conditions, manifest,
  pythonExecutable, oldWorkflow, registryFetchImpl, cachedOriginalProof = false,
  prepareCurrent586Originals = false, clients = null }) {
  const scratch = await noSymlinks(ctx.root, path.join(ctx.root, 'current586-source'));
  if (!(await fs.lstat(scratch)).isDirectory()) fail('CURRENT586_SCRATCH_INVALID');
  assertCurrent586Source(source, manifest);
  const imported = async file => import(pathToFileURL(await noSymlinks(scratch, path.join(scratch, file))).href);
  // Normal installer, ONLY in owned scratch. Original B is never rewritten.
  await withoutSavedAuditSecrets(() => oldWorkflow.installRestoredPrivateRuntime({
    restoredRoot: payloadRoot, repositoryRoot: scratch }));
  const parts = originalParts(conditions);
  const { registry, bytes: registryBytes } = await readCurrent586PublicRegistry(registryFetchImpl);
  const seen = new Set();
  for (const [zoneId, entries] of Object.entries(registry.zones)) for (const part of entries) {
    const original = conditions.coastalParts.parts[part.partId];
    if (!original || seen.has(part.partId) || original.zoneId !== zoneId || original.name !== part.name
      || !['waterPoint', 'landPoint', 'onshoreDirectionDeg'].every(key => same(original[key], part[key]))) {
      fail('CURRENT586_REGISTRY_MISMATCH');
    }
    seen.add(part.partId);
  }
  if (seen.size !== 673 || Object.keys(registry.zones).length !== 210) fail('CURRENT586_REGISTRY_MISMATCH');
  const features = Object.entries(conditions.zones).map(([zoneId, row]) => {
    if (!object(row)) fail('ORIGINAL_GEOMETRY_INVALID');
    return { properties: { ...row, id: zoneId } };
  });
  await fs.writeFile(path.join(scratch, 'data/live/coastal-parts-v2.json'), registryBytes);
  const protectedBulk = await bulk(path.join(payloadRoot, 'data/live/dmi-bulk-cache.json'));
  await fs.copyFile(path.join(payloadRoot, 'data/live/dmi-bulk-cache.json'),
    path.join(scratch, '.cache/deployed-dmi-bulk-cache.json'), fs.constants.COPYFILE_EXCL);
  const activeFile = path.join(scratch, PRIVATE_WEATHER_COMPONENT_FILES.dmiActive);
  const candidateFile = path.join(scratch, PRIVATE_WEATHER_COMPONENT_FILES.dmiCandidate);
  const exists = async file => {
    const stat = await fs.lstat(file).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
    if (stat && (!stat.isFile() || stat.isSymbolicLink() || stat.size < 2)) fail('CURRENT586_SCRATCH_INVALID');
    return Boolean(stat);
  };
  const kind = await exists(activeFile) ? 'active' : await exists(candidateFile) ? 'candidate' : 'deployed';
  const originalFile = kind === 'active' ? activeFile : kind === 'candidate' ? candidateFile
    : path.join(scratch, 'data/live/dmi-bulk-cache.json');
  if (!await exists(originalFile)) fail('CURRENT586_SCRATCH_INVALID'); // never invent empty input
  const materialized = path.join(work, 'normal-generation-materialized.json');
  const local = async args => withoutSavedAuditSecrets(() => runLocalReader(pythonExecutable, args, {
    cwd: scratch, timeout: 90_000, maxBuffer: 1024 * 1024, windowsHide: true }));
  await local(['scripts/materialize-dmi-bulk-storage.py', '--input', originalFile, '--output', materialized]);
  let strict = false, reference = null;
  if (kind !== 'candidate') {
    try {
      reference = (await local(['scripts/check-dmi-bulk-operational-ready.py', '--cache', materialized])).stdout.trim();
      if (!/^\d{4}-\d\d-\d\dT\d\d:00:00(?:\.000)?Z$/.test(reference)) fail('CURRENT586_GENERATION_PREPARE_REJECTED');
      strict = true;
    } catch { if (kind === 'active') fail('CURRENT586_GENERATION_PREPARE_REJECTED'); }
  }
  if (strict) {
    await local(['scripts/build-copernicus-target-registry.py', '--require-strict-dmi-ledger',
      '--targets', 'data/live/coastal-parts-v2.json', '--dmi', materialized,
      '--output', path.join(work, 'normal-generation-targets.json'), '--at', reference]);
    await fs.copyFile(materialized, activeFile);
    await fs.copyFile(materialized, path.join(scratch, 'data/live/dmi-bulk-cache.json'));
  } else await fs.copyFile(materialized, candidateFile);
  const [planner, checkpointApi, companionApi, pilotApi, bundleApi, bootstrapApi] = await Promise.all([
    imported('scripts/plan-ravscore-current-history.mjs'), imported('scripts/ravscore-continuation-checkpoint.mjs'),
    imported('scripts/read-authenticated-dmi-current-companions.mjs'), imported('scripts/lib/live-current-pilot.mjs'),
    imported('scripts/private-production-runtime-bundle.mjs'),
    imported('scripts/lib/coherent-current-original-bootstrap.mjs')]);
  const verify = () => bundleApi.verifyPrivateProductionRuntimeBundle({
    privateRoot: work, bundlePath: path.dirname(payloadRoot), repositoryRoot: scratch, expected: source });
  const verified = await verify();
  const companions = await withoutSavedAuditSecrets(() => companionApi.readAuthenticatedCurrentCompanions(verified, conditions));
  const checkpointPath = path.join(work, 'derived-checkpoint.json');
  await checkpointApi.saveRavScoreContinuationCheckpoint({ sourcePath: path.join(payloadRoot, 'data/live/conditions.json'),
    checkpointPath, expectedPartCount: 673, repositoryRoot: scratch });
  const checkpoint = await readJson(checkpointPath, 256 * 1024 * 1024);
  let remoteCheckpoint=null, remoteRows=null;
  const checkpointQuery='?document_key=eq.'+encodeURIComponent(PROTECTED_RAVSCORE_CHECKPOINT_DOCUMENT_KEY)
    +'&select=document_key,payload,version&limit=2';
  if(prepareCurrent586Originals){
    const remoteApi=await imported('scripts/protected-ravscore-continuation-checkpoint.mjs');
    const remotePath=path.join(work,'remote-S/.cache/ravscore-continuation-checkpoint/checkpoint.json');
    const request=async(suffix,options={})=>{
      if(suffix!==checkpointQuery||Object.keys(options).length)fail('CURRENT586_SOURCE_MISMATCH');
      const rows=await clients.request(suffix,options);
      if(remoteRows!==null&&!same(remoteRows,rows))fail('CURRENT_GENERATION_CHANGED');
      remoteRows=rows;return rows;
    };
    const restoredS=await remoteApi.restoreProtectedRavScoreContinuationCheckpoint({
      checkpointPath:remotePath,targetReference:CURRENT586_ENDPOINT_AUDIT.targetReferenceAt,request});
    if(restoredS.restored!==true||!Array.isArray(remoteRows)||remoteRows.length!==1
      ||!Number.isSafeInteger(remoteRows[0].version)||remoteRows[0].version<1)fail('CURRENT586_SOURCE_MISMATCH');
    remoteCheckpoint=await readJson(remotePath,256*1024*1024);
    if(!same(remoteCheckpoint,checkpoint))fail('CURRENT586_SOURCE_MISMATCH');
  }
  const boundary = { datasetId: source.datasetId, productionReferenceAt: source.productionReferenceAt,
    bundleContentSha256: source.bundleContentSha256, checkpointGenerationSha256: checkpoint.generationSha256,
    conditionsSha256: crypto.createHash('sha256').update(await fs.readFile(path.join(payloadRoot, 'data/live/conditions.json'))).digest('hex') };
  const forecast = await forecastIndex(path.join(payloadRoot, 'data/live/dmi-forecast-cache.json'));
  const candidate = await exists(candidateFile) ? await bulk(candidateFile) : null;
  const active = await exists(activeFile) ? await bulk(activeFile) : null;
  const liveCurrentPilot = await withoutSavedAuditSecrets(() => pilotApi.readLiveCurrentPilot(registry));
  let aggregate = null, bootstrapMetadata = null, cachedProof = null, visitedParts = 0;
  const restorationDiscoveries=[];let restorationBytes=2;
  const byPart = new Map();
  const registryByPart = new Map(Object.entries(registry.zones).flatMap(([zoneId, entries]) =>
    entries.map(part => [part.partId, { zoneId, part }])));
  const orderedParts = [];
  if (forecast?.continuity) {
    const meta = forecast.continuity.metadata;
    if (meta.partCount !== 673 || forecast.continuity.entries.length !== 673) fail('CONTINUITY_INSPECTION_FAILED');
    assertDmiPartContinuityTotalSize(meta.rawBytes, meta.compressedBytes);
    let raw = 0, compressed = 0;
    for (const descriptor of forecast.continuity.entries) {
      const entry = await readDmiForecastRecord(forecast, descriptor);
      if (!parts.has(entry.partId) || byPart.has(entry.partId)) fail('CONTINUITY_INSPECTION_FAILED');
      byPart.set(entry.partId, descriptor); orderedParts.push(registryByPart.get(entry.partId));
      raw += entry.rawBytes; compressed += entry.compressedBytes;
    }
    if (raw !== meta.rawBytes || compressed !== meta.compressedBytes) fail('CONTINUITY_INSPECTION_FAILED');
  }
  else orderedParts.push(...registryByPart.values());
  const begun = Date.now();
  outer: for (const { zoneId, part } of orderedParts) {
    if (Date.now() - begun > 600_000 || visitedParts >= 673) fail('CURRENT586_DIAGNOSTIC_BOUND');
    let persisted = new Map();
    if (forecast?.continuity) {
      const entry = await readDmiForecastRecord(forecast, byPart.get(part.partId));
      persisted = await unpackDmiPartContinuity({ ...forecast.continuity.metadata, partCount: 1,
        rawBytes: entry.rawBytes, compressedBytes: entry.compressedBytes, entries: [entry] }, [{ ...part, zoneId }],
      CURRENT586_ENDPOINT_AUDIT.targetReferenceAt);
      if (!persisted.has(part.partId)) fail('CONTINUITY_INSPECTION_FAILED');
    }
    const partInputs = {
      registry: { ...registry, partCount: 1, zones: { [zoneId]: [part] } },
      conditions: { ...conditions, coastalParts: { ...conditions.coastalParts,
        parts: { [part.partId]: conditions.coastalParts.parts[part.partId] } } },
      checkpoint: { ...checkpoint, states: { [part.partId]: checkpoint.states[part.partId] } },
      boundary, zones: { features }, productionReferenceAt: CURRENT586_ENDPOINT_AUDIT.targetReferenceAt,
      protectedBulk, progressCandidate: candidate ?? active, progressActive: active, historicalBulk: null,
      protectedCompanionContexts: companions, persistedHourlyByPart: persisted, liveCurrentPilot };
    if(prepareCurrent586Originals){
      const result=bootstrapApi.discoverCommittedCoherentOriginalBootstrap({...partInputs,includeSavedForecast121:true});
      if(!['METADATA_BOUND','NO_BOOTSTRAP_REQUIRED'].includes(result.summary.status))fail('CURRENT586_SOURCE_MISMATCH');
      restorationBytes+=Buffer.byteLength(stable(result.privateRequests))+2;
      if(restorationBytes>192*1024*1024)fail('CURRENT586_DIAGNOSTIC_BOUND');
      restorationDiscoveries.push({partId:part.partId,result});visitedParts++;continue outer;
    }
    aggregate = planner.diagnoseCurrent586SelectedEndpoints(partInputs);
    visitedParts++;
    if (aggregate.firstFailureCategory !== 'NO_NORMAL_COLLECTOR_REFUSAL') {
      bootstrapMetadata = current586BootstrapObservation(bootstrapApi, partInputs);
      if (cachedOriginalProof) {
        const proofApi = await imported('scripts/lib/prove-cached-coherent-current-originals.mjs');
        // Only the cache restored by this fixed read-only workflow is moved.
        // Remote archive/cache bytes and original B/S are not modified. Keep
        // the standard restore path/version, then the standard decoder's ROOT.
        const restoredRaw = await noSymlinks(REPOSITORY, path.join(REPOSITORY, '.cache/dmi-grib'));
        const targetParent = await noSymlinks(scratch, path.join(scratch, '.cache'));
        const targetRaw = path.join(targetParent, 'dmi-grib');
        const rawBefore = await fs.lstat(restoredRaw), parentBefore = await fs.lstat(targetParent);
        const targetPresent = await fs.lstat(targetRaw).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
        if (!rawBefore.isDirectory() || rawBefore.isSymbolicLink() || !parentBefore.isDirectory()
          || parentBefore.isSymbolicLink() || targetPresent || rawBefore.dev !== parentBefore.dev) fail('CURRENT586_SCRATCH_INVALID');
        await fs.rename(restoredRaw, targetRaw); // exact owned diagnostic copy, no fallback or overwrite
        const rawAfter = await fs.lstat(targetRaw);
        if (!rawAfter.isDirectory() || rawAfter.isSymbolicLink()
          || rawAfter.dev !== rawBefore.dev || rawAfter.ino !== rawBefore.ino) fail('CURRENT586_SCRATCH_INVALID');
        try {
          cachedProof = await withoutSavedAuditSecrets(() => proofApi.proveCachedCoherentCurrentOriginals({
            input: partInputs, pythonExecutable }));
        } catch (error) {
          const refusal = new Error('CURRENT586_CACHED_ORIGINAL_PROOF_REFUSED');
          refusal.auditCode = refusal.message;
          refusal.cachedOriginalCode = proofApi.cachedCoherentOriginalFailureCode(error);
          throw refusal;
        }
      }
      break outer;
    }
  }
  if(prepareCurrent586Originals){
    if(visitedParts!==673||!same(remoteRows,await clients.request(checkpointQuery)))fail('CURRENT_GENERATION_CHANGED');
    await verify();
    const privateBinding={datasetId:boundary.datasetId,committedReferenceAt:boundary.productionReferenceAt,
      targetReferenceAt:CURRENT586_ENDPOINT_AUDIT.targetReferenceAt,bundleContentSha256:boundary.bundleContentSha256,
      conditionsSha256:boundary.conditionsSha256,checkpointGenerationSha256:boundary.checkpointGenerationSha256};
    return {current586OriginalPlan:buildCurrent586ExactOriginalPlan({source,privateBinding,
      discoveries:restorationDiscoveries,remoteCheckpoint,derivedCheckpoint:checkpoint,
      remoteCheckpointVersion:remoteRows[0].version,executionHead:process.env.GITHUB_SHA})};
  }
  if (!aggregate) fail('AUDIT_COUNTER_INVALID');
  // The pilot hashes the normal sorted PART/parent/water-point projection,
  // not the complete public registry JSON. A different hash algorithm is not
  // evidence of changed geometry or an unqualified regional original scope.
  const pilotTargetFingerprint = (await local(['-c',
    'from pathlib import Path; from scripts.lib.copernicus_target_identity import target_fingerprint_from_registry; print(target_fingerprint_from_registry(Path("data/live/coastal-parts-v2.json")))',
  ])).stdout.trim();
  if (!/^sha256:[a-f0-9]{64}$/.test(pilotTargetFingerprint)) fail('CURRENT586_REGISTRY_MISMATCH');
  const pilotRegistryFingerprintMatches = liveCurrentPilot?.targetFingerprint === pilotTargetFingerprint;
  const report = { ...baseReport('AUDIT_COMPLETED'), protectedGenerationReadbackVerified: true,
    exactArchivedSourceContractsVerified: true,
    fixedScope: cachedOriginalProof ? CURRENT586_CACHED_ORIGINAL_AUDIT.scope : CURRENT586_ENDPOINT_AUDIT.scope,
    originalBGeometryUsed: true, freshCentralRegistryProved: false, actualSParityProved: false,
    wholeFailedStepReproduced: false, pilotRegistryFingerprintMatches,
    pilotFingerprintAlgorithm: 'NORMAL_COPERNICUS_TARGET_IDENTITY',
    pilotProofStatus: pilotApi.controlledLiveCurrentProofStatus(liveCurrentPilot),
    regionalScopeEquivalenceProved: false, fullCoverageClaimed: false,
    observedScope: 'FIRST_NORMAL_COLLECTOR_FAILURE_ONLY', visitedParts, registeredParts: 673,
    encryptedProgressRead: false, rawCacheRead: cachedProof?.rawReadPerformed === true, remoteSRead: false,
    normalGenerationPreparation: { sourceRole: kind, strictReady: strict },
    endpointAvailability: aggregate, bootstrapMetadata,
    ...(cachedOriginalProof ? { cachedOriginalProof: cachedProof } : {}) };
  if (cachedOriginalProof && cachedProof?.status !== 'FIRST_PART_PROVED_PRIVATE_ONLY') fail('CURRENT586_CACHED_ORIGINAL_PROOF_REFUSED');
  if (Buffer.byteLength(JSON.stringify(report)) > 64 * 1024) fail('CURRENT586_DIAGNOSTIC_BOUND');
  await verify();
  return report;
}

const policy = protectedApi.PROTECTED_PRIVATE_RUNTIME_POLICY;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const stable = value => JSON.stringify(value, (_key, item) => object(item)
  ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item);
const same = (a, b) => stable(a) === stable(b);
const fail = code => { const error = new Error(code); error.auditCode = code; throw error; };
const inside = (root, file) => { const rel = path.relative(root, file); return rel === ''
  || rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel); };
const integer = value => Number.isSafeInteger(value) && value >= 0;
const safeCode = new Set(['MODE_INVALID', 'PRIVATE_ROOT_INVALID', 'PRIVATE_PATH_INVALID',
  'LOCAL_METADATA_INVALID', 'SOURCE_IDENTITY_INVALID', 'PREDECESSOR_ROOT_INVALID',
  'PREDECESSOR_CONTRACT_MISMATCH', 'CURRENT_GENERATION_CHANGED', 'PROTECTED_RESTORE_REJECTED',
  'EXACT_CURRENT_NOT_RESTORED', 'BUNDLE_IDENTITY_MISMATCH', 'READ_CREDENTIALS_UNAVAILABLE',
  'REMOTE_WRITE_FORBIDDEN', 'REMOTE_READ_BOUND', 'REMOTE_READ_CONCURRENT', 'REMOTE_READ_FAILED',
  'REMOTE_TARGET_FORBIDDEN', 'REMOTE_BODY_BOUND',
  'REMOTE_REDIRECT_FORBIDDEN', 'POINTER_READ_FAILED', 'PRIVATE_BUCKET_UNAVAILABLE',
  'ARCHIVE_MEASUREMENT_INVALID', 'PROGRESS_IDENTITY_INVALID', 'PROGRESS_BINDING_FAILED',
  'PROGRESS_AUTHENTICATION_REJECTED', 'FORECAST_INSPECTION_FAILED', 'ORIGINAL_GEOMETRY_INVALID',
  'BULK_CONTEXT_INVALID', 'CONTINUITY_INSPECTION_FAILED', 'AUDIT_COUNTER_INVALID', 'OUTPUT_ALREADY_EXISTS',
  'PRIVATE_TEMP_CLEANUP_FAILED', 'BASELINE_COMPONENT_PACK_REJECTED', 'NATIVE_PROOF_INSPECTION_FAILED',
  'RAW_MANIFEST_BOUND', 'RAW_CACHE_IDENTITY_INVALID', 'RAW_FILE_INVENTORY_REJECTED', 'PROGRESS_BASELINE_TARGET_INVALID',
  'PROGRESS_BASELINE_RECONSTRUCTION_REJECTED', 'CURRENT586_SOURCE_MISMATCH',
  'CURRENT586_SCRATCH_INVALID', 'CURRENT586_GENERATION_PREPARE_REJECTED', 'CURRENT586_DIAGNOSTIC_BOUND', 'CURRENT586_REGISTRY_MISMATCH',
  'CURRENT586_CACHED_ORIGINAL_PROOF_REFUSED', 'CURRENT_ORIGINAL_PAIR_MISMATCH',
  'CURRENT_ORIGINAL_NO_CACHED_SELECTION', 'CURRENT_ORIGINAL_SELECTION_REFUSED', 'CURRENT_ORIGINAL_DECODE_REFUSED',
  'CURRENT_ORIGINAL_RAW_MISSING', 'CURRENT_ORIGINAL_CAPTURE_METADATA_MISSING',
  'CURRENT_ORIGINAL_RAW_ASSET_ABSENT', 'CURRENT_ORIGINAL_RAW_REVISION_MISMATCH',
  'CURRENT_ORIGINAL_RAW_MATCH_AMBIGUOUS', 'CURRENT_ORIGINAL_OFFICIAL_RESTORE_REFUSED',
  'CURRENT_ORIGINAL_OFFICIAL_METADATA_UNAVAILABLE', 'CURRENT_ORIGINAL_OFFICIAL_REVISION_MISMATCH',
  'CURRENT_ORIGINAL_OFFICIAL_CONTENT_MISMATCH']);
const safeProgressAuthenticationCodes = new Set(['SIZE_BUDGET_INVALID', 'REPOSITORY_INVALID', 'ROOT_INVALID',
  'BASE_INVALID', 'ENCRYPTION_KEY_UNAVAILABLE', 'ENCRYPTION_KEY_INVALID', 'BASELINE_MISMATCH',
  'PATH_INVALID', 'SYMLINK_REJECTED', 'FILE_INVALID', 'SNAPSHOT_ABSENT', 'SNAPSHOT_INVALID',
  'SNAPSHOT_SCOPE_MISMATCH', 'SNAPSHOT_AUTHENTICATION_FAILED', 'SIZE_LIMIT', 'TEMPORARY_CLEANUP_FAILED']);
const safeProgressPackCodes = new Set(['WEATHER_PACK_PATH_NOT_ALLOWLISTED', 'WEATHER_PACK_SYMLINK_REJECTED',
  'WEATHER_PACK_FILE_SIZE_INVALID', 'WEATHER_PACK_STREAM_CLOSE_UNPROVED', 'WEATHER_PACK_JSON_SIZE_INVALID',
  'WEATHER_PACK_JSON_INVALID', 'WEATHER_PACK_JSON_CLOSE_UNPROVED', 'WEATHER_PACK_CP_INVENTORY_TIMEOUT',
  'WEATHER_PACK_CP_INVENTORY_UNAVAILABLE', 'WEATHER_PACK_CP_ORIGINALS_INVALID', 'WEATHER_PACK_CP_INVENTORY_INVALID',
  'WEATHER_PACK_OM_BANK_HASH_INVALID', 'WEATHER_PACK_REQUIRED_INPUT_MISSING_OR_CHANGED',
  'WEATHER_PACK_CP_PROGRESS_WITHOUT_BANK', 'WEATHER_PACK_CP_REFERENCE_INVALID', 'WEATHER_PACK_CP_ORIGINAL_CHANGED',
  'WEATHER_PACK_SIZE_LIMIT', 'WEATHER_PACK_TRUNCATED', 'WEATHER_PACK_FORMAT_INVALID',
  'WEATHER_PACK_MANIFEST_SIZE_INVALID', 'WEATHER_PACK_MANIFEST_INVALID', 'WEATHER_PACK_ENTRY_INVALID',
  'WEATHER_PACK_SIZE_INVALID', 'WEATHER_PACK_OUTPUT_CLOSE_UNPROVED', 'WEATHER_PACK_ENTRY_HASH_INVALID',
  'WEATHER_PACK_REFERENCE_INVENTORY_MISMATCH', 'WEATHER_PACK_ARCHIVE_CLOSE_UNPROVED']);

export function savedAuditProgressAuthenticationCode(error) {
  if (safeProgressAuthenticationCodes.has(error?.progressCode)) return error.progressCode;
  // The normal unpacker emits fixed codes as Error.message. Only an entire,
  // explicitly enumerated code may cross this boundary, never raw error text.
  return safeProgressPackCodes.has(error?.message) ? error.message : 'UNCLASSIFIED';
}

// The separate preparation CLI may retain only the audit's existing fixed
// categories and the normal GCM/pack selector, never an arbitrary error string.
export function savedAuditOriginalPreparationFailureCode(error) {
  try {
    if (safeCode.has(error?.auditCode)) return error.auditCode;
    const progressCode = savedAuditProgressAuthenticationCode(error);
    if (progressCode !== 'UNCLASSIFIED') return progressCode;
  } catch { /* Unknown/accessor-backed errors have no reporting authority. */ }
  return 'SAVED_DMI_ORIGINAL_PREPARATION_REFUSED';
}

function validateProgressBaselineTargetHour(value, source = null) {
  if (value === null) return;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:00:00\.000Z$/.test(value)
    || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString() !== value
    || source !== null && Date.parse(value) <= Date.parse(source.productionReferenceAt)) fail('PROGRESS_BASELINE_TARGET_INVALID');
}

function identity(value) {
  const keys = 'bundleContentSha256,contractHashes,datasetId,expectedPartCount,expectedZoneCount,generatedAt,kind,modelBinding,privatePayloadIncluded,productionReferenceAt,schemaVersion,sourceHead';
  if (!object(value) || Object.keys(value).sort().join(',') !== keys
    || value.schemaVersion !== '1.0.0' || value.kind !== policy.currentSourceKind
    || !/^[a-f0-9]{40}$/.test(value.sourceHead ?? '') || !/^[a-f0-9]{64}$/.test(value.bundleContentSha256 ?? '')
    || !/^rr-[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(value.datasetId ?? '')
    || value.expectedPartCount !== 673 || value.expectedZoneCount !== 210 || value.privatePayloadIncluded !== false
    || !object(value.modelBinding) || !object(value.contractHashes)
    || Object.keys(value.contractHashes).length < 3 || Object.keys(value.contractHashes).length > 16
    || !['continuationStateContractSha256', 'fullRuntimeContractSha256', 'publicProjectionContractSha256']
      .every(key => Object.hasOwn(value.contractHashes, key))
    || Object.entries(value.contractHashes).some(([key, hash]) => !/^[a-z][A-Za-z0-9]{0,63}Sha256$/.test(key)
      || !/^[a-f0-9]{64}$/.test(hash))) fail('SOURCE_IDENTITY_INVALID');
  for (const field of ['productionReferenceAt', 'generatedAt']) if (typeof value[field] !== 'string'
    || !Number.isFinite(Date.parse(value[field])) || new Date(value[field]).toISOString() !== value[field]) fail('SOURCE_IDENTITY_INVALID');
  return value;
}

// Credentials may be write-capable; this facade is not. Archived readers only
// receive these methods, never a mutating storage client or unrestricted fetch.
export function createReadOnlySavedWeatherClients({
  supabaseUrl = process.env.SUPABASE_URL, serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY,
  accountId = process.env.RAVRADAR_R2_ACCOUNT_ID, accessKeyId = process.env.RAVRADAR_R2_ACCESS_KEY_ID,
  secretAccessKey = process.env.RAVRADAR_R2_SECRET_ACCESS_KEY, fetchImpl = globalThis.fetch,
  describeOnly = false, maximumRequests = 40, maximumMilliseconds = 300_000,
  includeCurrent586Checkpoint = false, waterTraceTarget = null,
  clock = () => performance.now(),
} = {}) {
  const fixedWaterTarget=waterTraceTarget===null?null:VOERSAA_WATER_TRACE_TARGETS.find(target=>target.key===waterTraceTarget);
  if(waterTraceTarget!==null&&!fixedWaterTarget)fail('READ_CREDENTIALS_UNAVAILABLE');
  let base;
  try { base = new URL(supabaseUrl); } catch { fail('READ_CREDENTIALS_UNAVAILABLE'); }
  if (base.protocol !== 'https:' || base.username || base.password || base.pathname !== '/' || base.search || base.hash
    || typeof serviceRoleKey !== 'string' || !serviceRoleKey.trim()
    || typeof includeCurrent586Checkpoint !== 'boolean'
    || !integer(maximumRequests) || maximumRequests < 1 || maximumRequests > 40
    || !integer(maximumMilliseconds) || maximumMilliseconds < 1 || maximumMilliseconds > 300_000) fail('READ_CREDENTIALS_UNAVAILABLE');
  if (!describeOnly && (!/^[a-f0-9]{32}$/.test(accountId ?? '') || !accessKeyId || !secretAccessKey)) fail('READ_CREDENTIALS_UNAVAILABLE');
  const r2Origin = describeOnly ? null : `https://${accountId}.eu.r2.cloudflarestorage.com`;
  const bucketPath = `/${policy.bucketId}`;
  let requests = 0, transferredBytes = 0, currentDescriptor = null;
  let networkMilliseconds = 0, reading = false, timedOut = false;
  const objects = new Map();
  const allowedObjects = new Set();
  async function guardedFetch(target, options = {}) {
    const method = String(options.method ?? 'GET').toUpperCase();
    if (!['GET', 'HEAD'].includes(method) || options.body != null) fail('REMOTE_WRITE_FORBIDDEN');
    let url;
    try { url = new URL(target); } catch { fail('REMOTE_TARGET_FORBIDDEN'); }
    const pointer = method === 'GET' && url.origin === base.origin && url.pathname === '/rest/v1/admin_documents'
      && [...url.searchParams.keys()].sort().join(',') === 'document_key,limit,select'
      && url.searchParams.get('document_key') === `eq.${policy.documentKey}`
      && url.searchParams.get('select') === 'document_key,payload,version' && url.searchParams.get('limit') === '2';
    const checkpoint = includeCurrent586Checkpoint && method==='GET' && url.origin===base.origin
      && url.pathname==='/rest/v1/admin_documents'
      && [...url.searchParams.keys()].sort().join(',')==='document_key,limit,select'
      && url.searchParams.get('document_key')==='eq.'+PROTECTED_RAVSCORE_CHECKPOINT_DOCUMENT_KEY
      && url.searchParams.get('select')==='document_key,payload,version' && url.searchParams.get('limit')==='2';
    const bucket = method === 'HEAD' && url.origin === r2Origin && url.pathname === bucketPath && !url.search;
    const objectPath = url.pathname.startsWith(`${bucketPath}/`) ? url.pathname.slice(bucketPath.length + 1) : null;
    const archive = method === 'GET' && url.origin === r2Origin && !url.search && allowedObjects.has(objectPath);
    if (url.username || url.password || url.hash || !(pointer || checkpoint || bucket || archive)) fail('REMOTE_TARGET_FORBIDDEN');
    if (reading) fail('REMOTE_READ_CONCURRENT');
    if (timedOut || requests >= maximumRequests || networkMilliseconds >= maximumMilliseconds) fail('REMOTE_READ_BOUND');
    const started = clock();
    if (!Number.isFinite(started)) fail('REMOTE_READ_BOUND');
    const allowance = Math.min(60_000, maximumMilliseconds - networkMilliseconds);
    requests++; reading = true;
    const controller = new AbortController();
    const boundError = Object.assign(new Error('REMOTE_READ_BOUND'), { auditCode: 'REMOTE_READ_BOUND' });
    let response = null, reader = null, expired = false, rejectDeadline;
    const deadline = new Promise((_resolve, reject) => { rejectDeadline = reject; });
    deadline.catch(() => {});
    const cancelUnawaited = () => {
      try { Promise.resolve(reader ? reader.cancel() : response?.body?.cancel?.()).catch(() => {}); } catch {}
    };
    const expire = () => {
      if (expired) return;
      expired = true; timedOut = true; controller.abort();
      cancelUnawaited(); rejectDeadline(boundError);
    };
    const timer = setTimeout(expire, allowance);
    const assertTime = () => {
      const elapsed = clock() - started;
      if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed >= allowance) expire();
      if (expired) throw boundError;
    };
    const readWithinBudget = async operation => {
      Promise.resolve(operation).catch(() => {});
      assertTime();
      const result = await Promise.race([operation, deadline]);
      assertTime();
      return result;
    };
    const chunks = []; let bytes = 0;
    try {
      const fetchPromise = Promise.resolve().then(() => fetchImpl(url.href, { ...options, method,
        redirect: 'error', signal: controller.signal }));
      // A non-cooperative transport may settle after timeout. Cancel its late
      // body, and keep this client closed rather than start an overlapping GET.
      fetchPromise.then(lateResponse => {
        if (expired) { try { Promise.resolve(lateResponse.body?.cancel?.()).catch(() => {}); } catch {} }
      }, () => {});
      response = await readWithinBudget(fetchPromise);
      if (response.redirected || response.status >= 300 && response.status < 400) fail('REMOTE_REDIRECT_FORBIDDEN');
      const maximum = checkpoint ? PROTECTED_RAVSCORE_CHECKPOINT_RESTORE_MAXIMUM_RESPONSE_BYTES
        : archive ? policy.maximumArchiveBytes : 2 * 1024 * 1024;
      const declared = response.headers?.get?.('content-length');
      if (declared != null && (!/^\d+$/.test(declared) || Number(declared) > maximum)) fail('REMOTE_BODY_BOUND');
      if (method === 'HEAD') {
        await readWithinBudget(Promise.resolve(response.body?.cancel?.()));
        return new Response(null, { status: response.status });
      }
      if (response.body) {
        reader = response.body.getReader();
        while (true) {
          const item = await readWithinBudget(reader.read()); if (item.done) break;
          bytes += item.value.byteLength; transferredBytes += item.value.byteLength;
          if (bytes > maximum || transferredBytes > 2 * policy.maximumArchiveAggregateBytes + 16 * 1024 * 1024) fail('REMOTE_BODY_BOUND');
          chunks.push(Buffer.from(item.value));
        }
      }
      assertTime();
    } catch (error) {
      if (!expired) {
        try { await readWithinBudget(Promise.resolve(reader ? reader.cancel() : response?.body?.cancel?.())); }
        catch (cleanupError) { if (expired) throw boundError; }
      }
      if (expired) throw boundError;
      if (safeCode.has(error?.auditCode)) throw error;
      fail('REMOTE_READ_FAILED');
    } finally {
      clearTimeout(timer);
      const elapsed = clock() - started;
      // Only active HTTP/body-read sections consume the five-minute total.
      // Offline archive/crypto/native-proof CPU between requests does not.
      networkMilliseconds += Number.isFinite(elapsed) && elapsed >= 0 ? elapsed : allowance;
      if (expired || !Number.isFinite(elapsed) || elapsed < 0) timedOut = true;
      try { reader?.releaseLock(); } catch {}
      reading = false;
    }
    const body = Buffer.concat(chunks, bytes);
    if (pointer && response.ok) {
      let rows;
      try { rows = JSON.parse(body.toString('utf8')); } catch { fail('POINTER_READ_FAILED'); }
      const pointer=rows?.[0]?.payload;
      const descriptor=fixedWaterTarget?[pointer?.current,pointer?.previous].filter(Boolean)
        .find(item=>matchesVoersaaWaterTarget(item,fixedWaterTarget)):pointer?.current;
      if (object(descriptor)) {
        // The original protected reader performs full descriptor validation.
        // Default remains current-only. The closed water scope may read only
        // its exact original target from CURRENT/PREVIOUS, never another B.
        currentDescriptor = descriptor;
        allowedObjects.clear();
        for (const entry of descriptor.objects ?? [descriptor]) if (typeof entry?.objectPath === 'string'
          && /^bundles\/sha256\/(?:[a-f0-9]{64}\.json\.gz|[a-f0-9]{64}\/part-\d{3}-[a-f0-9]{64}\.json\.gz\.part)$/.test(entry.objectPath)) allowedObjects.add(entry.objectPath);
      }
    }
    if (archive && response.ok) objects.set(objectPath, body);
    return new Response(body, { status: response.status, headers: response.headers });
  }
  const request = async (suffix = '', options = {}) => {
    const response = await guardedFetch(`${base.origin}/rest/v1/admin_documents${suffix}`,
      { ...options, headers: buildSupabaseAdminHeaders(serviceRoleKey) });
    if (!response.ok) fail('POINTER_READ_FAILED');
    try { return await response.json(); } catch { fail('POINTER_READ_FAILED'); }
  };
  let storage;
  if (!describeOnly) {
    const r2 = createR2PrivateRuntimeStorage({ accountId, accessKeyId, secretAccessKey,
      bucketId: policy.bucketId, maximumObjectBytes: policy.maximumArchiveBytes,
      fetchImpl: guardedFetch, delayImpl: async () => {} });
    storage = { download: r2.download, ensurePrivateBucket: r2.ensurePrivateBucket,
      uploadImmutable: async () => fail('REMOTE_WRITE_FORBIDDEN'), removeExact: async () => fail('REMOTE_WRITE_FORBIDDEN'),
      anonymousStatus: async () => fail('REMOTE_TARGET_FORBIDDEN') };
  }
  return { request, storage, guardedFetch,
    async archiveMetrics() {
      const entries = currentDescriptor?.objects ?? (currentDescriptor ? [currentDescriptor] : []);
      if (!entries.length || entries.length !== objects.size) fail('ARCHIVE_MEASUREMENT_INVALID');
      const buffers = entries.map(entry => objects.get(entry.objectPath));
      if (buffers.some((bytes, i) => !bytes || bytes.length !== entries[i].objectBytes)) fail('ARCHIVE_MEASUREMENT_INVALID');
      let envelopeBytes = 0;
      await pipeline(Readable.from(buffers), createGunzip(), new Writable({ write(chunk, _encoding, done) {
        envelopeBytes += chunk.length;
        if (envelopeBytes > policy.maximumEnvelopeBytes) done(Object.assign(new Error('ARCHIVE_MEASUREMENT_INVALID'), { auditCode: 'ARCHIVE_MEASUREMENT_INVALID' }));
        else done();
      } }));
      const result = { objectBytes: buffers.reduce((sum, bytes) => sum + bytes.length, 0),
        objectCount: buffers.length, largestObjectBytes: Math.max(...buffers.map(bytes => bytes.length)), envelopeBytes };
      objects.clear();
      return result;
    },
  };
}

async function noSymlinks(root, candidate, { missingLeaf = false } = {}) {
  const requested = path.resolve(candidate);
  if (!inside(root, requested) || requested === root) fail('PRIVATE_PATH_INVALID');
  const segments = path.relative(root, requested).split(path.sep); let current = root;
  for (let i = 0; i < segments.length; i++) {
    current = path.join(current, segments[i]);
    const stat = await fs.lstat(current).catch(error => { if (missingLeaf && i === segments.length - 1 && error.code === 'ENOENT') return null; throw error; });
    if (!stat) return requested;
    if (stat.isSymbolicLink() || i < segments.length - 1 && !stat.isDirectory()) fail('PRIVATE_PATH_INVALID');
  }
  return requested;
}
async function context(privateRoot, repositoryRoot) {
  const requested = path.resolve(privateRoot);
  const stat = await fs.lstat(requested);
  if (!stat.isDirectory() || stat.isSymbolicLink()) fail('PRIVATE_ROOT_INVALID');
  const root = await fs.realpath(requested), repository = await fs.realpath(repositoryRoot);
  const requestedTemps = [path.resolve(os.tmpdir()), ...(process.env.RUNNER_TEMP ? [path.resolve(process.env.RUNNER_TEMP)] : [])];
  const temps = await Promise.all(requestedTemps.map(temp => fs.realpath(temp)));
  if (inside(root, repository) || inside(repository, root) || !temps.some(temp => root !== temp && inside(temp, root))) fail('PRIVATE_ROOT_INVALID');
  // A symlink in an ancestor must not make an outside path appear private.
  const temp = [...requestedTemps, ...temps].find(item => inside(item, requested));
  if (!temp) fail('PRIVATE_ROOT_INVALID');
  await noSymlinks(temp, requested);
  return { root, repository };
}
async function readJson(file, maximum = 1024 * 1024) {
  const stat = await fs.lstat(file);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.size < 2 || stat.size > maximum) fail('LOCAL_METADATA_INVALID');
  try { return JSON.parse(await fs.readFile(file, 'utf8')); } catch { fail('LOCAL_METADATA_INVALID'); }
}
async function newOutput(root, file) {
  const target = await noSymlinks(root, file, { missingLeaf: true });
  if (await fs.lstat(target).catch(error => { if (error.code === 'ENOENT') return null; throw error; })) fail('OUTPUT_ALREADY_EXISTS');
  return target;
}
const fixedFiles = new Map([...PRIVATE_RUNTIME_BASE_FILES, PRIVATE_WEATHER_COMPONENT_PACK_FILE,
  PRIVATE_PUBLIC_HOUR_DELIVERY_PACK_FILE].map(file => [file.relativePath, file.id]));
const progressFiles = new Map(Object.entries(PRIVATE_WEATHER_COMPONENT_FILES).map(([id, file]) => [file, id]));
progressFiles.set('data/live/dmi-forecast-cache.json', 'dmiForecast');
progressFiles.set('data/live/dmi-water-stations.json', 'dmiStations');
function fileMetrics(files, names) {
  const named = {}; let bytes = 0, largestFileBytes = 0, otherFiles = 0, otherBytes = 0;
  for (const file of files) {
    if (!integer(file.bytes)) fail('AUDIT_COUNTER_INVALID');
    bytes += file.bytes; largestFileBytes = Math.max(largestFileBytes, file.bytes);
    const name = names.get(file.relativePath);
    if (name) named[name] = file.bytes;
    else { otherFiles++; otherBytes += file.bytes; }
  }
  return { fileCount: files.length, bytes, largestFileBytes, named, otherFiles, otherBytes };
}
const DMI_CHECKPOINT_SAMPLE_GZIP_LEVEL = 1;

async function measureDmiCheckpointInputs(payloadRoot, files) {
  const result = { gzipLevel: DMI_CHECKPOINT_SAMPLE_GZIP_LEVEL };
  for (const [role, id] of [['forecast', 'dmi-forecast-cache'], ['bulk', 'dmi-bulk-cache']]) {
    const expected = PRIVATE_RUNTIME_BASE_FILES.find(file => file.id === id);
    const entry = files.find(file => file.id === id && file.relativePath === expected.relativePath);
    if (!entry || !integer(entry.bytes) || entry.bytes < 1 || entry.bytes > policy.maximumFilePayloadBytes) {
      fail('AUDIT_COUNTER_INVALID');
    }
    const file = await noSymlinks(payloadRoot, path.join(payloadRoot, expected.relativePath));
    if (!(await fs.lstat(file)).isFile()) fail('PRIVATE_PATH_INVALID');
    const hash = crypto.createHash('sha256');
    let rawBytes = 0, gzipBytes = 0;
    async function* countSource(stream) {
      for await (const chunk of stream) {
        rawBytes += chunk.length;
        if (rawBytes > entry.bytes) fail('AUDIT_COUNTER_INVALID');
        hash.update(chunk);
        yield chunk;
      }
    }
    await pipeline(createReadStream(file), countSource, createGzip({ level: DMI_CHECKPOINT_SAMPLE_GZIP_LEVEL }), new Writable({
      write(chunk, _encoding, done) { gzipBytes += chunk.length; done(); },
    }));
    if (rawBytes !== entry.bytes || hash.digest('hex') !== entry.sha256) fail('BUNDLE_IDENTITY_MISMATCH');
    result[role] = { rawBytes, gzipBytes };
  }
  return result;
}

async function forecastIndex(file) {
  if (!file) return null;
  try { return await inspectDmiForecastFile(file); } catch { fail('FORECAST_INSPECTION_FAILED'); }
}
function forecastMetrics(index) {
  return index ? { status: 'PRESENT', bytes: index.bytes, zoneCount: index.zones.size,
    largestRecordBytes: index.largestRecordBytes, continuityEntries: index.continuity?.entries.length ?? 0,
    maximumBytes: policy.maximumFilePayloadBytes } : { status: 'NOT_PRESENT' };
}
function originalParts(conditions) {
  if (!object(conditions?.zones) || Object.keys(conditions.zones).length !== 210
    || !object(conditions.coastalParts?.parts) || Object.keys(conditions.coastalParts.parts).length !== 673) fail('ORIGINAL_GEOMETRY_INVALID');
  const parts = new Map();
  for (const [partId, row] of Object.entries(conditions.coastalParts.parts)) {
    if (!partId || !object(row) || typeof row.zoneId !== 'string' || !Object.hasOwn(conditions.zones, row.zoneId)
      || !Array.isArray(row.waterPoint) || row.waterPoint.length !== 2 || !row.waterPoint.every(Number.isFinite)
      || Math.abs(row.waterPoint[0]) > 180 || Math.abs(row.waterPoint[1]) > 90) fail('ORIGINAL_GEOMETRY_INVALID');
    parts.set(partId, { partId, zoneId: row.zoneId, waterPoint: row.waterPoint,
      landPoint: row.landPoint, onshoreDirectionDeg: row.onshoreDirectionDeg });
  }
  return parts;
}
async function bulk(file) { if (!file) return null; try { return await readDmiBulkDocument(file); } catch { fail('BULK_CONTEXT_INVALID'); } }

async function visitSavedPartCurrents(index, parts, inspectRow = () => {}, inspectPart = null) {
  const counts = { entries: 0, rows: 0, finiteCurrentPairs: 0, geometryMismatchEntries: 0 };
  if (!index?.continuity) return { status: 'NOT_PRESENT', counts };
  const meta = index.continuity.metadata;
  if (meta.partCount !== parts.size || index.continuity.entries.length !== parts.size) fail('CONTINUITY_INSPECTION_FAILED');
  let rawBytes = 0, compressedBytes = 0, lastId = null;
  try {
    if (!integer(meta.rawBytes) || meta.rawBytes < 1 || !integer(meta.compressedBytes) || meta.compressedBytes < 1) fail('CONTINUITY_INSPECTION_FAILED');
    assertDmiPartContinuityTotalSize(meta.rawBytes, meta.compressedBytes);
    for (const descriptor of index.continuity.entries) {
      const entry = await readDmiForecastRecord(index, descriptor);
      const part = parts.get(entry.partId);
      if (!part || lastId !== null && entry.partId.localeCompare(lastId) <= 0) fail('CONTINUITY_INSPECTION_FAILED');
      lastId = entry.partId;
      // Same existing per-entry validator, bounded to one authentic entry.
      // Original aggregate framing is independently checked below.
      const decoded = await unpackDmiPartContinuity({ ...meta, partCount: 1, rawBytes: entry.rawBytes,
        compressedBytes: entry.compressedBytes, entries: [entry] }, [part], meta.productionReferenceAt);
      rawBytes += entry.rawBytes; compressedBytes += entry.compressedBytes; counts.entries++;
      if (!decoded.has(entry.partId)) { counts.geometryMismatchEntries++; continue; }
      if (inspectPart) await inspectPart(decoded.get(entry.partId), part);
      for (const row of decoded.get(entry.partId).hourly) {
        counts.rows++;
        if (!Number.isFinite(row.currentUMps) || !Number.isFinite(row.currentVMps)) continue;
        counts.finiteCurrentPairs++;
        await inspectRow(row, part);
      }
    }
    if (rawBytes !== meta.rawBytes || compressedBytes !== meta.compressedBytes) fail('CONTINUITY_INSPECTION_FAILED');
  } catch (error) {
    if (error?.originalPlanCode) throw error;
    fail('CONTINUITY_INSPECTION_FAILED');
  }
  return { status: 'MEASURED', rawBytes, compressedBytes, counts };
}

export async function measureSavedCurrentContexts(index, parts, baselineContext, progressContext) {
  const counts = { baselineContextAccepted: 0, progressContextAccepted: 0,
    eitherContextAccepted: 0, baselineOnly: 0, progressOnly: 0, noSavedContext: 0 };
  const measured = await visitSavedPartCurrents(index, parts, (row, part) => {
    const oldAccepted = Boolean(originalContextForProtectedDmiCurrent(row, [baselineContext], `PART::${part.partId}`, part));
    const progressAccepted = Boolean(originalContextForProtectedDmiCurrent(row, [progressContext], `PART::${part.partId}`, part));
    if (oldAccepted) counts.baselineContextAccepted++;
    if (progressAccepted) counts.progressContextAccepted++;
    if (oldAccepted || progressAccepted) counts.eitherContextAccepted++; else counts.noSavedContext++;
    if (oldAccepted && !progressAccepted) counts.baselineOnly++;
    if (progressAccepted && !oldAccepted) counts.progressOnly++;
  });
  return { ...measured, counts: { ...measured.counts, ...counts } };
}

const RAW_MANIFEST = '.cache/dmi-grib/asset-manifest.json';
const RAW_MANIFEST_MAX_BYTES = 16 * 1024 * 1024;
const RAW_MARINE_COLLECTIONS = new Set(['dkss_idw', 'dkss_nsbs', 'dkss_lf']);
const FIXED_RAW_MANIFEST_SOURCE = '38577766010-1';
const FIXED_RAW_MANIFEST_CACHE_KEY = `dmi-grib-v4-Linux-2026-W42-${FIXED_RAW_MANIFEST_SOURCE}`;
const FIXED_RAW_PROGRESS_SOURCE = '38692413809-1';
const FIXED_RAW_PROGRESS_CACHE_KEY = `weather-private-progress-encrypted-v2-Linux-main-${FIXED_RAW_PROGRESS_SOURCE}`;
const FIXED_RAW_PROGRESS_BASELINE_TARGET = '2026-10-14T18:00:00.000Z';
const RAW_INVENTORY_MAX_FILES = 200_000;
const rawSha = value => crypto.createHash('sha256').update(value).digest('hex');

// Exact metadata projection shared only with the separately invoked original
// restore planner. Exporting it adds no audit mode, transport or write ability.
export { rawCapture as canonicalSavedDmiOriginalCapture };
const withoutAcquiredAt = capture => Object.fromEntries(Object.entries(capture).filter(([key]) => key !== 'acquiredAt'));

export function indexSavedRawManifest(document) {
  const counts = { manifestRows: 0, validMarineRows: 0, otherCollectionRows: 0, invalidRows: 0 };
  const index = { status: 'MALFORMED', counts, exact: new Map(), withoutAcquired: new Map(), assets: new Set() };
  if (!object(document) || document.schemaVersion !== 2 || !object(document.assets)) return index;
  const rows = Object.entries(document.assets);
  if (rows.length > 200_000) fail('RAW_MANIFEST_BOUND');
  index.status = 'MEASURED';
  for (const [name, asset] of rows) {
    counts.manifestRows++;
    if (object(asset) && typeof asset.collection === 'string' && !RAW_MARINE_COLLECTIONS.has(asset.collection.trim())) {
      counts.otherCollectionRows++; continue;
    }
    const capture = rawCapture(asset), href = asset?.canonicalHref;
    if (!capture || typeof href !== 'string' || !href || href.length > 8192) { counts.invalidRows++; continue; }
    const canonicalHref = href.split('?')[0].split('#')[0];
    const suffix = path.posix.extname(canonicalHref);
    const expectedName = rawSha(canonicalHref).slice(0, 24) + (suffix && suffix !== '.' ? suffix : '.grib');
    if (name !== expectedName || path.posix.basename(name) !== name || name.includes('\\')
      || rawSha(href.trim().split('?')[0].split('#')[0]) !== capture.assetIdentitySha256) {
      counts.invalidRows++; continue;
    }
    counts.validMarineRows++;
    const exact = stable(capture), relaxed = stable(withoutAcquiredAt(capture));
    index.exact.set(exact, (index.exact.get(exact) ?? 0) + 1);
    index.withoutAcquired.set(relaxed, (index.withoutAcquired.get(relaxed) ?? 0) + 1);
    index.assets.add(capture.assetIdentitySha256);
  }
  return index;
}

// Bounded diagnostics for one proved selection. A manifest match is still only metadata.
export function acceptedCurrentRawCaptureFailure(index, capture) {
  if (capture === null) return 'CURRENT_ORIGINAL_CAPTURE_METADATA_MISSING';
  const matches = index.withoutAcquired.get(stable(withoutAcquiredAt(capture))) ?? 0;
  if (matches === 1) return null;
  if (matches > 1) return 'CURRENT_ORIGINAL_RAW_MATCH_AMBIGUOUS';
  return index.assets.has(capture.assetIdentitySha256)
    ? 'CURRENT_ORIGINAL_RAW_REVISION_MISMATCH' : 'CURRENT_ORIGINAL_RAW_ASSET_ABSENT';
}

async function savedRawManifest(repositoryRoot) {
  const file = path.join(repositoryRoot, RAW_MANIFEST);
  let checked;
  try { checked = await noSymlinks(repositoryRoot, file); }
  catch (error) {
    if (error.code === 'ENOENT') return { ...indexSavedRawManifest(null), status: 'MISSING' };
    throw error;
  }
  const stat = await fs.lstat(checked);
  if (!stat.isFile() || stat.size < 2 || stat.size > RAW_MANIFEST_MAX_BYTES) fail('RAW_MANIFEST_BOUND');
  // No RAW file path is opened or hashed. The cache is not provenance authority.
  let document;
  try { document = JSON.parse(await fs.readFile(checked, 'utf8')); }
  catch { return indexSavedRawManifest(null); }
  return indexSavedRawManifest(document);
}


// Fixed metadata projection only. Cache metadata is never RAW-byte/native authority.
export const WAM_RAW_MANIFEST_245 = Object.freeze({
  "scope": "WAM_RAW_MANIFEST_245_METADATA_ONLY",
  "runId": "41577449483",
  "runAttempt": 1,
  "dataProducerHead": "6fb3fc1682b68bcf51b5ed73c14a84ead7676371",
  "datasetId": "rr-20261103055623-210",
  "productionReferenceAt": "2026-11-03T04:00:00.000Z",
  "publicManifestSha256": "c6771e445404beef352a783958db9732be7e8d9116b7fe3eb6b6703f734e8e8f",
  "rawCacheKey": "dmi-grib-v4-Linux-2026-W45-41577449483-1",
  "targets": [
    {
      "collection": "wam_dw",
      "modelRun": "2026-11-02T18:00:00Z",
      "validTime": "2026-11-05T15:00:00Z",
      "itemId": "WAM_DW_SF_2026-11-02T180000Z_2026-11-05T150000Z.grib",
      "assetIdentitySha256": "730c4a3d739fe7e91748082ebf0f940281bddb291093362d065943320856ca2d",
      "assetRevisionSha256": "960c944f7635d894446d0b0843197c1c87e1d2ef392146c65cd65f9bde1cc794"
    },
    {
      "collection": "wam_dw",
      "modelRun": "2026-11-02T18:00:00Z",
      "validTime": "2026-11-05T18:00:00Z",
      "itemId": "WAM_DW_SF_2026-11-02T180000Z_2026-11-05T180000Z.grib",
      "assetIdentitySha256": "2258aa0fb6febcbb35a8ececa0517c6de9664bcd405977d3d3cbb811a1229a10",
      "assetRevisionSha256": "f8904f99c4e77b8a733d094b9962b0b51125cb20da5adedba4613c34c1c07387"
    },
    {
      "collection": "wam_dw",
      "modelRun": "2026-11-02T18:00:00Z",
      "validTime": "2026-11-05T21:00:00Z",
      "itemId": "WAM_DW_SF_2026-11-02T180000Z_2026-11-05T210000Z.grib",
      "assetIdentitySha256": "778eb63b1ebdfb048a65f5eeefeb7271b1ef7daf238bf43a90f1a6822db90019",
      "assetRevisionSha256": "7995a23ad88f96dc4f4f2cd635c1363ea88f855bfdbbb82c480a878b1a33b0e4"
    },
    {
      "collection": "wam_dw",
      "modelRun": "2026-11-02T18:00:00Z",
      "validTime": "2026-11-06T09:00:00Z",
      "itemId": "WAM_DW_SF_2026-11-02T180000Z_2026-11-06T090000Z.grib",
      "assetIdentitySha256": "5255c2732b1be90255dc77b60141c33914aa64964d7e9b8bc34d510361255d59",
      "assetRevisionSha256": "6fd13e4f02cbf58c11120b291d0f120eeb9aa6462270a6d3e85dc1b3006d002c"
    },
    {
      "collection": "wam_dw",
      "modelRun": "2026-11-02T18:00:00Z",
      "validTime": "2026-11-06T12:00:00Z",
      "itemId": "WAM_DW_SF_2026-11-02T180000Z_2026-11-06T120000Z.grib",
      "assetIdentitySha256": "59c0343f4d94426ab9ccc07096e65f3e0f632350b11e90592e1d30a6c6ab098c",
      "assetRevisionSha256": "b9e7f1dc6fe8664f16ecf1544c5794572bd9c5e8ec54266303a6262fd292ae9c"
    },
    {
      "collection": "wam_dw",
      "modelRun": "2026-11-03T00:00:00Z",
      "validTime": "2026-11-04T06:00:00Z",
      "itemId": "WAM_DW_SF_2026-11-03T000000Z_2026-11-04T060000Z.grib",
      "assetIdentitySha256": "bd09d7f46bdcb91dd237aa75e9ab088a04090b05a25371133b60e2ccf2bc3dad",
      "assetRevisionSha256": "071e6cd9f7854296681ee716263a5883267a1980cbe572199252dd7bd358898a"
    },
    {
      "collection": "wam_dw",
      "modelRun": "2026-11-03T00:00:00Z",
      "validTime": "2026-11-04T03:00:00Z",
      "itemId": "WAM_DW_SF_2026-11-03T000000Z_2026-11-04T030000Z.grib",
      "assetIdentitySha256": "19905b40ce9e541cbf8b8bec3b4028129933dfc750ab112d80e15be564b105d8",
      "assetRevisionSha256": "a6f6bd4428c3b4585650ef5c8e032cd4cc21ef0cfad44cea5a5def828df896a7"
    },
    {
      "collection": "wam_dw",
      "modelRun": "2026-11-03T00:00:00Z",
      "validTime": "2026-11-05T15:00:00Z",
      "itemId": "WAM_DW_SF_2026-11-03T000000Z_2026-11-05T150000Z.grib",
      "assetIdentitySha256": "12a1e873c595960b1932e6b5b0a483e393fae7bdeb8d899a0617e321c5dc96c4",
      "assetRevisionSha256": "fc0953c8ff54389e533c87d1b8a859cd0aa5a50d9dda33711bc0ca889d16e420"
    },
    {
      "collection": "wam_dw",
      "modelRun": "2026-11-03T00:00:00Z",
      "validTime": "2026-11-05T18:00:00Z",
      "itemId": "WAM_DW_SF_2026-11-03T000000Z_2026-11-05T180000Z.grib",
      "assetIdentitySha256": "865551310d58de90169812c2b89927864e8cd9d0c59d4e2ed8739bc51ad8026a",
      "assetRevisionSha256": "825c4acb57167e957acd2c43335c544dedbdad104b3a1f927ae9372fe164a5df"
    },
    {
      "collection": "wam_dw",
      "modelRun": "2026-11-03T00:00:00Z",
      "validTime": "2026-11-05T21:00:00Z",
      "itemId": "WAM_DW_SF_2026-11-03T000000Z_2026-11-05T210000Z.grib",
      "assetIdentitySha256": "94798ad78c14e74f27ab210dfcbad00907dcffa2bbc58d4de4a39d0e4a98c98d",
      "assetRevisionSha256": "71ea83ebe9bf42913a14116720d79fc450dc0a4e5f627aee5f4fe92045b328a0"
    },
    {
      "collection": "wam_dw",
      "modelRun": "2026-11-03T00:00:00Z",
      "validTime": "2026-11-06T09:00:00Z",
      "itemId": "WAM_DW_SF_2026-11-03T000000Z_2026-11-06T090000Z.grib",
      "assetIdentitySha256": "a997e2e07896351831b2397cde89d953f22ae04255950d9af003f3c4b9ae4912",
      "assetRevisionSha256": "85f8229c789e0543245723008b4cbf2f2f7ea8932867167ee8766bb16b7be49d"
    },
    {
      "collection": "wam_dw",
      "modelRun": "2026-11-03T00:00:00Z",
      "validTime": "2026-11-06T12:00:00Z",
      "itemId": "WAM_DW_SF_2026-11-03T000000Z_2026-11-06T120000Z.grib",
      "assetIdentitySha256": "4c106c362bb8292344ec845e07f5581253aced65a89ae001ccc08ebc187de2a5",
      "assetRevisionSha256": "3a40f407533d0116aec2405c61a69b9e61120cc3d3f72b3d26baf1f3baae2422"
    },
    {
      "collection": "wam_dw",
      "modelRun": "2026-11-03T00:00:00Z",
      "validTime": "2026-11-06T00:00:00Z",
      "itemId": "WAM_DW_SF_2026-11-03T000000Z_2026-11-06T000000Z.grib",
      "assetIdentitySha256": "1321d4d47c1f19f49be2932d1f1e8c75ff52bb5c9fe779d90cc1821ff502d4cb",
      "assetRevisionSha256": "b54016ead726d6d9540ddb5e193a273561034d4a9f3fc7aeb6a4a709118fd672"
    },
    {
      "collection": "wam_dw",
      "modelRun": "2026-11-03T00:00:00Z",
      "validTime": "2026-11-06T15:00:00Z",
      "itemId": "WAM_DW_SF_2026-11-03T000000Z_2026-11-06T150000Z.grib",
      "assetIdentitySha256": "9d940bd9a80018b08e245b4f60187ea0ebf54d8ebefc69b93f85cdafcf50427c",
      "assetRevisionSha256": "e95f78ad4a5739325e6b724cacb26df557757020483402a8782d2b6c9077ad0f"
    }
  ]
});
Object.freeze(WAM_RAW_MANIFEST_245.targets);
for(const target of WAM_RAW_MANIFEST_245.targets)Object.freeze(target);

// Pure DATA seam. It grants no file, source, decode, native or production authority.
export function projectWamRawMetadataCapture(row, expected) {
  if (!object(row) || !object(expected) || !['wam_dw','wam_nsb'].includes(row.collection)
      || ['collection','modelRun','validTime','itemId','assetIdentitySha256'].some(k=>row[k]!==expected[k]))
    fail('WAM_RAW_CAPTURE_IDENTITY_MISMATCH');
  const timestamp=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?Z$/.test(v)
    && Number.isFinite(Date.parse(v)) && new Date(Date.parse(v)).toISOString().slice(0,19)===v.slice(0,19);
  if (!timestamp(row.acquiredAt) || !integer(row.contentLengthBytes) || row.contentLengthBytes<1
      || !/^[a-f0-9]{64}$/.test(row.contentSha256??'') || !/^[a-f0-9]{64}$/.test(row.assetIdentitySha256??'')
      || row.assetSizeBytes!=null&&(!integer(row.assetSizeBytes)||row.assetSizeBytes!==row.contentLengthBytes)
      || row.itemCreatedAt!=null&&!timestamp(row.itemCreatedAt)
      || row.itemUpdatedAt!=null&&!timestamp(row.itemUpdatedAt)) fail('WAM_RAW_CAPTURE_INVALID');
  const revision={collection:row.collection,modelRun:row.modelRun,validTime:row.validTime,itemId:row.itemId,
    assetIdentitySha256:row.assetIdentitySha256,size:row.assetSizeBytes??null,
    itemCreatedAt:row.itemCreatedAt??null,itemUpdatedAt:row.itemUpdatedAt??null};
  const assetRevisionSha256=rawSha(stable(revision));
  if(assetRevisionSha256!==expected.assetRevisionSha256)fail('WAM_RAW_CAPTURE_REVISION_MISMATCH');
  return {collection:row.collection,modelRun:row.modelRun,validTime:row.validTime,itemId:row.itemId,
    assetIdentitySha256:row.assetIdentitySha256,assetRevisionSha256,
    manifestDeclaredContentSha256:row.contentSha256,manifestDeclaredContentLengthBytes:row.contentLengthBytes};
}

export async function auditFixedWam245RawManifest(options={}) {
  const allowed=['privateRoot','outputPath','rawCacheKey','repositoryRoot'];
  if(!object(options)||Object.keys(options).some(k=>!allowed.includes(k))
      ||options.rawCacheKey!==WAM_RAW_MANIFEST_245.rawCacheKey)fail('WAM_RAW_SCOPE_INVALID');
  const ctx=await context(options.privateRoot,options.repositoryRoot??REPOSITORY);
  // Reuse the normal audit's verified Windows TEMP-alias mapping only.
  const requestedRoot=path.resolve(options.privateRoot);
  const requestedOutput=typeof options.outputPath==='string'&&inside(requestedRoot,path.resolve(options.outputPath))
    ?path.join(ctx.root,path.relative(requestedRoot,path.resolve(options.outputPath))):options.outputPath;
  const output=await newOutput(ctx.root,requestedOutput);
  const report={schemaVersion:1,scope:WAM_RAW_MANIFEST_245.scope,status:'WAM_RAW_METADATA_REFUSED',
    sourceRun:WAM_RAW_MANIFEST_245.runId+'-1',rawCacheKey:WAM_RAW_MANIFEST_245.rawCacheKey,
    expectedEntries:14,entries:[],rawBytesVerified:false,decoderExecuted:false,
    protectedBRead:false,encryptedProgressRead:false,partRegistryAuthenticated:false,
    nativeAdmissionPerformed:false,productionAuthority:false};
  const known=new Set(['WAM_RAW_MANIFEST_INVALID','WAM_RAW_MANIFEST_CHANGED','WAM_RAW_CAPTURE_MISSING',
    'WAM_RAW_CAPTURE_AMBIGUOUS','WAM_RAW_CAPTURE_IDENTITY_MISMATCH','WAM_RAW_CAPTURE_INVALID',
    'WAM_RAW_CAPTURE_REVISION_MISMATCH','WAM_RAW_FILE_NAME_INVALID','WAM_RAW_LOCAL_DEADLINE']);
  const deadline=Date.now()+30000,checkTime=()=>{if(Date.now()>deadline)fail('WAM_RAW_LOCAL_DEADLINE');};
  let handle;
  try {
    const file=await noSymlinks(ctx.repository,path.join(ctx.repository,RAW_MANIFEST));checkTime();
    const before=await fs.lstat(file);
    if(!before.isFile()||before.isSymbolicLink()||before.size<2||before.size>RAW_MANIFEST_MAX_BYTES)
      fail('WAM_RAW_MANIFEST_INVALID');
    handle=await fs.open(file,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW??0));checkTime();
    const opened=await handle.stat(),raw=await handle.readFile();checkTime();
    const readAfter=await handle.stat();await handle.close();handle=null;
    await noSymlinks(ctx.repository,file);const after=await fs.lstat(file);checkTime();
    const identity=s=>[s.dev,s.ino,s.size,s.mtimeMs];
    if(!same(identity(before),identity(opened))||!same(identity(opened),identity(readAfter))
        ||!same(identity(readAfter),identity(after))||raw.length!==opened.size)fail('WAM_RAW_MANIFEST_CHANGED');
    let document;try{document=JSON.parse(raw.toString('utf8'));}catch{fail('WAM_RAW_MANIFEST_INVALID');}
    if(!object(document)||document.schemaVersion!==2||!object(document.assets)
        ||Object.keys(document.assets).length>RAW_INVENTORY_MAX_FILES)fail('WAM_RAW_MANIFEST_INVALID');
    const rows=Object.entries(document.assets),entries=[];
    for(const [index,target]of WAM_RAW_MANIFEST_245.targets.entries()){
      const matches=rows.filter(([,v])=>object(v)&&v.assetIdentitySha256===target.assetIdentitySha256);
      if(matches.length===0)fail('WAM_RAW_CAPTURE_MISSING');
      if(matches.length!==1)fail('WAM_RAW_CAPTURE_AMBIGUOUS');
      const [name,row]=matches[0];
      if(typeof name!=='string'||!new RegExp('^'+target.assetIdentitySha256.slice(0,24)+'\\.[^./\\\\?#\\x00]+$').test(name)
          ||row.bytes!==row.contentLengthBytes)fail('WAM_RAW_FILE_NAME_INVALID');
      entries.push({index,...projectWamRawMetadataCapture(row,target)});checkTime();
    }
    report.status='WAM_RAW_METADATA_COMPLETED';report.entries=entries;
    report.manifest={sha256:rawSha(raw),bytes:raw.length,stableFileIdentity:true};
  } catch(error) {
    const code=Object.getOwnPropertyDescriptor(error??{},'auditCode')?.value;
    report.reasonCode=known.has(code)?code:'WAM_RAW_METADATA_UNAVAILABLE';
    report.entries=[];
  } finally {if(handle)await handle.close().catch(()=>{});}
  await fs.writeFile(output,JSON.stringify(report)+'\n',{flag:'wx',mode:0o600});
  return report;
}

// Filename/size metadata only. A 24-hex prefix is deliberately weaker than
// the full captured asset identity and can never qualify content or new use.
export async function inspectSavedRawFileInventory(repositoryRoot) {
  try {
    const root = await fs.realpath(repositoryRoot);
    const requested = path.join(root, path.posix.dirname(RAW_MANIFEST));
    let directory;
    try { directory = await noSymlinks(root, requested); }
    catch (error) {
      if (error.code === 'ENOENT') return { status: 'MISSING', byPrefix: new Map(), fileCandidates: 0, otherRegularFiles: 0 };
      throw error;
    }
    const before = await fs.lstat(directory);
    if (!before.isDirectory() || before.isSymbolicLink()) fail('RAW_FILE_INVENTORY_REJECTED');
    const names = await fs.readdir(directory);
    if (names.length > RAW_INVENTORY_MAX_FILES) fail('RAW_FILE_INVENTORY_REJECTED');
    const byPrefix = new Map();
    let fileCandidates = 0, otherRegularFiles = 0;
    for (const name of names) {
      if (path.basename(name) !== name || /[\\/\0]/.test(name)) fail('RAW_FILE_INVENTORY_REJECTED');
      // The producer emits hash[:24] + Path(canonicalHref).suffix, or
      // '.grib' when suffix is empty. The suffix contains exactly one dot.
      const match = /^([a-f0-9]{24})(\.[^./\\?#\0]+)$/.exec(name);
      const stat = await fs.lstat(path.join(directory, name));
      if (stat.isSymbolicLink() || !stat.isFile() || !integer(stat.size)) fail('RAW_FILE_INVENTORY_REJECTED');
      if (!match) { otherRegularFiles++; continue; }
      const candidates = byPrefix.get(match[1]) ?? [];
      candidates.push(stat.size);
      byPrefix.set(match[1], candidates);
      fileCandidates++;
    }
    await noSymlinks(root, directory);
    const after = await fs.lstat(directory);
    if (!after.isDirectory() || after.isSymbolicLink() || after.dev !== before.dev || after.ino !== before.ino
      || after.mtimeMs !== before.mtimeMs) fail('RAW_FILE_INVENTORY_REJECTED');
    return { status: 'MEASURED', byPrefix, fileCandidates, otherRegularFiles };
  } catch { fail('RAW_FILE_INVENTORY_REJECTED'); }
}

const rawFileCandidateCounts = () => ({ potentialFileCandidates: 0, missing: 0, ambiguous: 0, sizeMismatch: 0 });

export function measureSavedRawCaptureMatches(document, parts, index, rawFileInventory = null) {
  const counts = { nativeCurrentRows: 0, rejectedNativeRows: 0,
    excludedByCurrentPolicyRows: 0, samplingReceiptPresentRows: 0, invalidCaptureRows: 0,
    exactCaptureMatchRows: 0, ambiguousExactCaptureRows: 0, acquiredAtOnlyMismatchRows: 0,
    assetIdentityAbsentRows: 0, otherRevisionOrContentMismatchRows: 0, unclassifiedRows: 0 };
  const filePresence = rawFileInventory ? { manifestAssetIdentityPresent: rawFileCandidateCounts(),
    unmanifestedFilenameCandidates: rawFileCandidateCounts(), manifestUnavailable: rawFileCandidateCounts() } : null;
  for (const part of parts.values()) {
    const expected = dmiExpectedIdentityForPart(part), zone = document?.zones?.[expected?.entityId];
    if (!object(zone?.hourly)) continue;
    if (Object.keys(zone.hourly).length > 10_000) fail('RAW_MANIFEST_BOUND');
    for (const row of Object.values(zone.hourly)) {
      if (!Number.isFinite(row?.['current-u']) || !Number.isFinite(row?.['current-v'])) continue;
      const source = row.sources?.current;
      counts.nativeCurrentRows++;
      if (!object(source) || ['nativeSteps', 'nativeValidTimes', 'temporalResolution', 'forecastAgeHours'].some(key => Object.hasOwn(source, key))
        || !verifiedDmiNativeComponentSource(source, row.time, 'current', expected)
        || !verifiedBulkCurrent(document, zone, part.waterPoint, source, row.time, expected)) {
        counts.rejectedNativeRows++; continue;
      }
      if (!eligibleDmiNativeComponentSource(source, row.time, 'current', expected)) {
        counts.excludedByCurrentPolicyRows++; continue;
      }
      // Receipt presence is the planner's skip rule, not a coherence assertion.
      if (source.nativeGridSampling != null) { counts.samplingReceiptPresentRows++; continue; }
      const capture = rawCapture(source);
      if (!capture) { counts.invalidCaptureRows++; continue; }
      if (filePresence) {
        const group = index.status !== 'MEASURED' ? filePresence.manifestUnavailable
          : index.assets.has(capture.assetIdentitySha256) ? filePresence.manifestAssetIdentityPresent
          : filePresence.unmanifestedFilenameCandidates;
        const candidates = rawFileInventory.byPrefix.get(capture.assetIdentitySha256.slice(0, 24)) ?? [];
        if (candidates.length === 0) group.missing++;
        else if (candidates.length > 1) group.ambiguous++;
        else if (candidates[0] !== capture.contentLengthBytes) group.sizeMismatch++;
        else group.potentialFileCandidates++;
      }
      if (index.status !== 'MEASURED') { counts.unclassifiedRows++; continue; }
      const exact = index.exact.get(stable(capture)) ?? 0;
      if (exact === 1) counts.exactCaptureMatchRows++;
      else if (exact > 1) counts.ambiguousExactCaptureRows++;
      else if (index.withoutAcquired.has(stable(withoutAcquiredAt(capture)))) counts.acquiredAtOnlyMismatchRows++;
      else if (!index.assets.has(capture.assetIdentitySha256)) counts.assetIdentityAbsentRows++;
      else counts.otherRevisionOrContentMismatchRows++;
    }
  }
  return { status: index.status, counts, ...(filePresence ? { filePresence } : {}) };
}

const NATIVE_DONORS = Object.freeze(['baselineBulk', 'baselineActive', 'baselineCandidate',
  'progressActive', 'progressCandidate']);
const NATIVE_REJECTIONS = Object.freeze({
  DMI_NATIVE_PROOF_SELECTION_INVALID: 'invalidSelection',
  DMI_NATIVE_PROOF_NATIVE_ENDPOINT_MISSING: 'missingEndpoint',
  DMI_NATIVE_PROOF_NATIVE_CONFLICT: 'conflictingNative',
  DMI_NATIVE_PROOF_PROJECTION_MISMATCH: 'projectionMismatch',
  DMI_NATIVE_PROOF_ENDPOINT_MISMATCH: 'endpointMismatch',
  DMI_NATIVE_PROOF_CONTEXT_INVALID: 'invalidContext',
  DMI_NATIVE_PROOF_CONTEXT_CONFLICT: 'invalidContext',
  DMI_NATIVE_PROOF_DONOR_BOUND: 'donorBound',
});
const nativeRejections = () => Object.fromEntries([...new Set(Object.values(NATIVE_REJECTIONS)),
  'otherRejected'].map(key => [key, 0]));

// Diagnostic only: exact persisted forecast source, never a donor-based receipt repair.
function savedSamplingCounter() {
  return { rows: 0, coherent: 0, unknown: 0, contradictory: 0, sourceInvalid: 0,
    coherentNativeEndpoints: 0, unknownNativeEndpoints: 0, contradictoryNativeEndpoints: 0,
    topReceipt: { absent: 0, null: 0, present: 0 },
    endpointReceipt: { absent: 0, null: 0, present: 0, invalidStep: 0 }, missingEndpointList: 0 };
}
function savedReceiptShape(value) {
  return !object(value) || !Object.hasOwn(value, 'nativeGridSampling') ? 'absent'
    : value.nativeGridSampling === null ? 'null' : 'present';
}
function savedSamplingSummary(parts, bStateTimes) {
  return { sourceScope: 'PERSISTED_ROW_SOURCES_CURRENT_NOT_REPLAY_SELECTION',
    boundaryScope: 'AUTHENTICATED_B_INTEGRATED_STATE_TIME_NOT_CENTRAL_S',
    boundaryPartsKnown: bStateTimes?.size ?? 0, boundaryPartsUnknown: parts.size - (bStateTimes?.size ?? 0),
    all: savedSamplingCounter(), atOrBeforeBState: savedSamplingCounter(),
    afterBState: savedSamplingCounter(), unknownBState: savedSamplingCounter() };
}
function countSavedSampling(summary, row, part, bStateTimes) {
  const source = row.sources.current;
  const inspected = inspectDmiForecastGridSampling(source, 'current', row.time, dmiExpectedIdentityForPart(part));
  const stateTime = bStateTimes?.get(part.partId);
  const boundary = stateTime === undefined ? 'unknownBState'
    : Date.parse(row.time) <= Date.parse(stateTime) ? 'atOrBeforeBState' : 'afterBState';
  for (const counter of [summary.all, summary[boundary]]) {
    counter.rows++;
    counter[inspected.status === 'source-invalid' ? 'sourceInvalid' : inspected.status]++;
    counter.coherentNativeEndpoints += inspected.coherentNativeCount;
    counter.unknownNativeEndpoints += inspected.unknownNativeCount;
    counter.contradictoryNativeEndpoints += inspected.contradictoryNativeCount;
    counter.topReceipt[savedReceiptShape(source)]++;
    if (!Array.isArray(source.nativeSteps)) counter.missingEndpointList++;
    else for (const step of source.nativeSteps) {
      if (!object(step)) counter.endpointReceipt.invalidStep++;
      else counter.endpointReceipt[savedReceiptShape(step)]++;
    }
  }
}
function authenticatedBStateTimes(conditions, parts, staging, sampling) {
  const times = new Map();
  for (const [partId, part] of parts) {
    const state = conditions.coastalParts.parts[partId]?.ravScoreModel?.currentState;
    try {
      staging.assertIntegratedCoastalPointContinuation(state, {
        samplingContextKey: sampling.ravScoreSamplingContextKey(part),
      });
      // No timestamp, identifier, state or exception leaves the aggregate.
      times.set(partId, state.time);
    } catch { /* No fabricated boundary for a legacy/missing/incompatible B state. */ }
  }
  return times;
}

// Inspect one authentic donor at a time, with only small PART/hour bit masks
// retained between passes. A complete proof in one donor is not a semantic
// union, an artifactgate pass, or proof that a future generation saves it.
export async function measureSavedNativeProofAvailability({ baselineIndex, progressIndex,
  parts, donorFiles, rawManifest = null, rawFileInventory = null, bStateTimes = null } = {}) {
  if (!(parts instanceof Map) || parts.size < 1 || parts.size > 673 || !object(donorFiles)
    || Object.keys(donorFiles).some(key => !NATIVE_DONORS.includes(key))
    || bStateTimes !== null && (!(bStateTimes instanceof Map) || bStateTimes.size > parts.size
      || [...bStateTimes].some(([partId, time]) => !parts.has(partId) || typeof time !== 'string'
        || !/^\d{4}-\d\d-\d\dT\d\d:00:00\.000Z$/.test(time) || !Number.isFinite(Date.parse(time))
        || new Date(Date.parse(time)).toISOString() !== time))
    || rawFileInventory !== null && (rawManifest === null || !object(rawFileInventory)
      || !(rawFileInventory.byPrefix instanceof Map) || !['MEASURED', 'MISSING'].includes(rawFileInventory.status)
      || !integer(rawFileInventory.fileCandidates) || !integer(rawFileInventory.otherRegularFiles))) fail('NATIVE_PROOF_INSPECTION_FAILED');
  const snapshots = Object.entries({ baseline: baselineIndex, progress: progressIndex }).map(([name, index]) => ({
    name, index, masks: new Map(), counts: null, embeddedGridSampling: null, donorProofs: Object.fromEntries(NATIVE_DONORS.map(label => [label,
      { status: donorFiles[label] ? 'PRESENT' : 'NOT_PRESENT', completeProofPairs: 0,
        unprovedPairs: 0, rejections: nativeRejections() }])) }));
  const rawDonors = rawManifest ? Object.fromEntries(NATIVE_DONORS.map(label => [label, { status: 'NOT_PRESENT' }])) : null;
  for (const [donorNumber, label] of NATIVE_DONORS.entries()) {
    if (!donorFiles[label]) continue;
    // Loading the next donor only happens after the preceding inspector and
    // document fall out of scope. No five-document national heap is built.
    await inspectDonor(donorFiles[label], donorNumber, label);
  }
  async function inspectDonor(file, donorNumber, label) {
    const document = await bulk(file);
    if (rawDonors) rawDonors[label] = measureSavedRawCaptureMatches(document, parts, rawManifest, rawFileInventory);
    const inspector = createProtectedDmiNativeCurrentInspector({ contexts: [document] });
    for (const snapshot of snapshots) {
      const sampling = snapshot.embeddedGridSampling ? null : savedSamplingSummary(parts, bStateTimes);
      let finiteDmiCurrentSelections = 0;
      const measured = await visitSavedPartCurrents(snapshot.index, parts, (row, part) => {
        if (row.sources?.current?.provider !== 'dmi') return;
        finiteDmiCurrentSelections++;
        if (sampling) countSavedSampling(sampling, row, part, bStateTimes);
        const key = `${part.partId}\u0000${row.time}`;
        if (!snapshot.masks.has(key)) {
          if (snapshot.masks.size >= 673 * 121) fail('NATIVE_PROOF_INSPECTION_FAILED');
          snapshot.masks.set(key, 0);
        }
        const result = inspector.inspect({ part, row });
        const counts = snapshot.donorProofs[label];
        if (result?.ok === true) {
          counts.completeProofPairs++;
          snapshot.masks.set(key, snapshot.masks.get(key) | (1 << donorNumber));
        } else {
          counts.unprovedPairs++;
          const reason = Object.hasOwn(NATIVE_REJECTIONS, result?.code)
            ? NATIVE_REJECTIONS[result.code] : 'otherRejected';
          counts.rejections[reason]++;
        }
      });
      const counts = { ...measured.counts, finiteDmiCurrentSelections,
        nonDmiCurrentSelections: measured.counts.finiteCurrentPairs - finiteDmiCurrentSelections };
      if (snapshot.counts && !same(snapshot.counts, counts)) fail('NATIVE_PROOF_INSPECTION_FAILED');
      snapshot.counts = counts;
      if (sampling) snapshot.embeddedGridSampling = sampling;
    }
  }
  const result = {};
  for (const snapshot of snapshots) {
    if (!snapshot.counts) {
      const sampling = savedSamplingSummary(parts, bStateTimes);
      let finiteDmiCurrentSelections = 0;
      const measured = await visitSavedPartCurrents(snapshot.index, parts, (row, part) => {
        if (row.sources?.current?.provider === 'dmi') {
          finiteDmiCurrentSelections++;
          countSavedSampling(sampling, row, part, bStateTimes);
        }
      });
      snapshot.embeddedGridSampling = sampling;
      snapshot.counts = { ...measured.counts, finiteDmiCurrentSelections,
        nonDmiCurrentSelections: measured.counts.finiteCurrentPairs - finiteDmiCurrentSelections };
    }
    const counts = { ...snapshot.counts, completeProofInAtLeastOneDonor: 0,
      completeProofInBaselineDonor: 0, completeProofInProgressDonor: 0,
      baselineOnlyCompleteProof: 0, progressOnlyCompleteProof: 0, notProvedInAnyDonor: 0 };
    for (const mask of snapshot.masks.values()) {
      const baseline = Boolean(mask & 7), progress = Boolean(mask & 24);
      if (mask) counts.completeProofInAtLeastOneDonor++;
      if (baseline) counts.completeProofInBaselineDonor++;
      if (progress) counts.completeProofInProgressDonor++;
      if (baseline && !progress) counts.baselineOnlyCompleteProof++;
      if (progress && !baseline) counts.progressOnlyCompleteProof++;
    }
    counts.notProvedInAnyDonor = counts.finiteDmiCurrentSelections - counts.completeProofInAtLeastOneDonor;
    result[snapshot.name] = { status: snapshot.index?.continuity ? 'MEASURED' : 'NOT_PRESENT',
      counts, donorProofs: snapshot.donorProofs, embeddedGridSampling: snapshot.embeddedGridSampling };
  }
  return { geometryScope: 'AUTHENTICATED_BASELINE_PARTS_ONLY',
    selectionScope: 'PERSISTED_PART_CURRENT_CONTINUITY', registeredParts: parts.size,
    crossDonorCombinationChecked: false, nativeRowsSynthesized: false,
    artifactGatePassed: false, ...result,
    ...(rawManifest ? { rawManifestCaptureCounts: { status: rawManifest.status,
      counts: rawManifest.counts, donors: rawDonors, rawFilesOpened: false,
      rawBytesVerified: false, sourceAdmissionPerformed: false,
      ...(rawFileInventory ? { inventoryMetadataInspected: true, fileInventoryStatus: rawFileInventory.status,
        fileInventoryCandidates: rawFileInventory.fileCandidates,
        otherRegularInventoryFiles: rawFileInventory.otherRegularFiles } : {}) } } : {}) };
}

// Only the normal selected collector is observed. No native union, restore
// plan or admission is built, and each failed part stops at its FIRST failure.
export async function measureSelectedSavedDmiOriginalPreflight({ baselineIndex, parts, demands,
  protectedBulk, progressCandidate = null, targetReferenceAt } = {}) {
  if (!(parts instanceof Map) || parts.size < 1 || parts.size > 673
    || !Array.isArray(demands) || demands.length !== parts.size
    || new Set(demands.map(row => row.partId)).size !== parts.size) fail('NATIVE_PROOF_INSPECTION_FAILED');
  const result = { status: 'UNAVAILABLE', inspectionScope: 'FIRST_FAILURE_PER_PART',
    selectionScope: 'NORMAL_PRIVATE_SELECTED_SOURCES', timeRelationKind: 'TARGET_48H_DIAGNOSTIC_RELATION',
    partsExpected: parts.size, partsVisited: 0, partsPassingCollector: 0, partsFirstFailure: 0,
    fullSelectedCoverageProved: false, originalFilesAvailableProved: false, artifactGatePassed: false,
    rawFilesOpened: false, firstFailureCounts: null, reasonCounts: null, codeCounts: null, timeRelationCounts: null };
  if (!baselineIndex?.continuity) return result;
  result.firstFailureCounts = { INSPECT_ORIGINALS_REJECTED: 0, SANITIZER_LOSS_UNCOVERED: 0, HOLD_SUPPORT_UNAVAILABLE: 0 };
  result.reasonCounts = Object.fromEntries([...Object.keys(NATIVE_REJECTIONS), 'DMI_NATIVE_PROOF_INVALID',
    'SANITIZER_CURRENT_LOSS_UNCOVERED', 'HOLD_SUPPORT_UNAVAILABLE'].map(code => [code, 0]));
  result.codeCounts = { SAVED_DMI_ORIGINAL_SELECTED_ENDPOINT_UNAVAILABLE: 0, SAVED_DMI_ORIGINAL_HOLD_SUPPORT_UNAVAILABLE: 0 };
  result.timeRelationCounts = { WITHIN_TARGET_48H: 0, BEFORE_TARGET_48H: 0, AFTER_TARGET: 0, UNAVAILABLE: 0 };
  const byPart = new Map(demands.map(row => [row.partId, row]));
  const dependencyDiscovery = createSavedDmiOriginalDependencyDiscovery({ protectedBulk, progressCandidate });
  const visited = await visitSavedPartCurrents(baselineIndex, parts, () => {}, (record, part) => {
    const measured = inspectSelectedSavedDmiOriginalCaptures({ protectedBulk, progressCandidate,
      persistedHourlyByPart: new Map([[part.partId, record]]), parts: new Map([[part.partId, part]]),
      demands: [byPart.get(part.partId)], targetReferenceAt, dependencyDiscovery });
    result.partsVisited++;
    if (measured.status === 'MEASURED') { result.partsPassingCollector++; return; }
    const failure = measured.firstFailure;
    if (measured.status !== 'PARTIAL' || !object(failure)
      || !Object.hasOwn(result.firstFailureCounts, failure.branch) || !Object.hasOwn(result.reasonCounts, failure.reasonCode)
      || !Object.hasOwn(result.codeCounts, failure.code) || !Object.hasOwn(result.timeRelationCounts, failure.target48hRelation)) fail('NATIVE_PROOF_INSPECTION_FAILED');
    result.partsFirstFailure++;
    result.firstFailureCounts[failure.branch]++; result.reasonCounts[failure.reasonCode]++;
    result.codeCounts[failure.code]++; result.timeRelationCounts[failure.target48hRelation]++;
  });
  if (visited.status !== 'MEASURED' || visited.counts.entries !== parts.size
    || visited.counts.geometryMismatchEntries !== 0 || result.partsVisited !== parts.size) fail('CONTINUITY_INSPECTION_FAILED');
  result.status = result.partsFirstFailure ? 'PARTIAL' : 'MEASURED';
  return result;
}

function baseReport(status) {
  return { schemaVersion: 1, kind: 'SAVED_WEATHER_INPUT_AUDIT', status,
    protectedGenerationReadbackVerified: false, exactArchivedSourceContractsVerified: false,
    exactProgressAuthenticated: false, normalProgressBaselineUsed: false, providerRequestsPerformed: false, remoteWrites: false,
    semanticUnionPerformed: false, replayPerformed: false, cacheBuilt: false,
    futureContextPersistenceProved: false, publicDeploymentProved: false, privatePayloadIncluded: false };
}

// Existing credential-free pack validation may spawn Python. Do not let those
// local children inherit storage, provider or GitHub credentials. The network
// clients and decryption arguments have already captured their exact inputs.
export async function withoutSavedAuditSecrets(inspect) {
  const removed = Object.entries(process.env).filter(([key]) => /(?:SECRET|TOKEN|PASSWORD|API_KEY|ACCESS_KEY)/i.test(key)
    || /^(?:SUPABASE_|RAVRADAR_R2_|WEATHER_PROGRESS_|DMI_|COPERNICUS|CMEMS_|OPEN_METEO_|MET_NORWAY_)/i.test(key));
  try {
    for (const [key] of removed) delete process.env[key];
    return await inspect();
  } finally {
    for (const [key, value] of removed) process.env[key] = value;
  }
}

// Reconstruct only the normal acquisition binder in separate private scratch.
// Inspection still reads the original authenticated archive, never this successor.
export async function prepareSavedAuditProgressBaseline({ privateRoot, workRoot = privateRoot, bundlePath, descriptorPath,
  repositoryRoot = REPOSITORY, progressBaselineTargetHour = null } = {}) {
  validateProgressBaselineTargetHour(progressBaselineTargetHour);
  const ctx = await context(privateRoot, repositoryRoot);
  const resolvePrivate = value => typeof value === 'string' && inside(path.resolve(privateRoot), path.resolve(value))
    ? path.join(ctx.root, path.relative(path.resolve(privateRoot), path.resolve(value))) : value;
  workRoot = resolvePrivate(workRoot);
  bundlePath = resolvePrivate(bundlePath);
  descriptorPath = resolvePrivate(descriptorPath);
  const workingRoot = path.resolve(workRoot) === ctx.root ? ctx.root : await noSymlinks(ctx.root, workRoot);
  if (!(await fs.lstat(workingRoot)).isDirectory()) fail('PRIVATE_ROOT_INVALID');
  const checkedBundle = await noSymlinks(ctx.root, bundlePath);
  const payloadRoot = await noSymlinks(ctx.root, path.join(checkedBundle, 'payload'));
  if (progressBaselineTargetHour === null) return { repositoryRoot: payloadRoot, normalProgressBaselineUsed: false };
  const source = identity(await readJson(await noSymlinks(ctx.root, descriptorPath)));
  validateProgressBaselineTargetHour(progressBaselineTargetHour, source);
  const expected = await buildCurrentGridSamplingOriginalRestoreExpectation({
    sourceDescription: source, targetReferenceAt: progressBaselineTargetHour,
  });
  if (expected === null) fail('PROGRESS_BASELINE_RECONSTRUCTION_REJECTED');
  const outputRoot = await newOutput(ctx.root, path.join(workingRoot, 'normal-progress-baseline'));
  const targetDescriptor = await newOutput(ctx.root, path.join(workingRoot, 'normal-progress-baseline-source.json'));
  const reportPath = await newOutput(ctx.root, path.join(workingRoot, 'normal-progress-baseline-report.json'));
  // The exact current generation has already been restored and read back.
  // The normal migrant consumes its target descriptor; preserve every other
  // authenticated field and keep the original descriptor and payload untouched.
  await fs.writeFile(targetDescriptor, `${JSON.stringify({ ...source, kind: policy.targetSourceKind })}\n`,
    { flag: 'wx', mode: 0o600 });
  const report = await migratePostCutoverPrivateRuntime({ sourceRoot: payloadRoot, outputRoot,
    bundleManifestPath: await noSymlinks(ctx.root, path.join(checkedBundle, 'manifest.json')),
    predecessorDescriptorPath: targetDescriptor, predecessorRoot: null, repositoryRoot: ctx.repository,
    expectedSourceHead: source.sourceHead, reportPath, currentGridOriginalOnly: true,
    currentGridOriginalExpectation: expected,
  });
  if (report.transitionKind !== 'CURRENT_GRID_ORIGINAL_ARCHIVE_BRIDGE'
    || report.measurementsChanged !== false || report.candidateStatesChanged !== false) fail('PROGRESS_BASELINE_RECONSTRUCTION_REJECTED');
  return { repositoryRoot: outputRoot, normalProgressBaselineUsed: true };
}

async function restoreAcceptedOfficialCurrentOriginal(predecessor, target) {
  const requests = target.metadata.privateRequests;
  if (requests.length !== 1 || !requests[0].capture) fail('CURRENT_ORIGINAL_OFFICIAL_RESTORE_REFUSED');
  const bytes = Buffer.from(JSON.stringify(requests[0].capture) + '\n');
  if (bytes.length > 4096) fail('CURRENT_ORIGINAL_OFFICIAL_RESTORE_REFUSED');
  const scratchCache = path.join(predecessor, '.cache');
  await fs.mkdir(scratchCache, { mode: 0o700 });
  await fs.writeFile(path.join(scratchCache, 'accepted-current-original-capture.json'), bytes, { flag: 'wx', mode: 0o600 });
  const sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
  const receipt = await runLocalReader('python3', ['-I', '-B', '-u',
    path.join(REPOSITORY, 'scripts/audit-accepted-dmi-original-restore.py'), predecessor, sha256], {
    cwd: predecessor, maxBuffer: 4096,
    env: { PATH: process.env.PATH, RUNNER_TEMP: process.env.RUNNER_TEMP, RUNNER_ENVIRONMENT: 'github-hosted',
      DMI_BULK_MAX_RUNTIME_SECONDS: '120', DMI_BULK_MAX_DOWNLOAD_MB: '32' },
  }).then(({ stdout, stderr }) => stderr ? null : JSON.parse(stdout)).catch(() => null);
  if (receipt?.physicalGroupClosed !== true) fail('CURRENT_ORIGINAL_OFFICIAL_RESTORE_REFUSED');
  if (receipt.code === 'CURRENT_ORIGINAL_OFFICIAL_RESTORE_VERIFIED') return;
  if (receipt.code === 'DMI_EXACT_ORIGINAL_METADATA_UNAVAILABLE') fail('CURRENT_ORIGINAL_OFFICIAL_METADATA_UNAVAILABLE');
  if (receipt.code === 'DMI_EXACT_ORIGINAL_REVISION_MISMATCH') fail('CURRENT_ORIGINAL_OFFICIAL_REVISION_MISMATCH');
  if (['DMI_EXACT_ORIGINAL_CONTENT_MISMATCH', 'DMI_EXACT_ORIGINAL_LENGTH_MISMATCH'].includes(receipt.code)) {
    fail('CURRENT_ORIGINAL_OFFICIAL_CONTENT_MISMATCH');
  }
  fail('CURRENT_ORIGINAL_OFFICIAL_RESTORE_REFUSED');
}

async function measureAcceptedCurrentOriginal({ source, manifest, conditions, payloadRoot, work,
  predecessor, importOld, clients, bVersion, expectedPairSha256, sourceRunId, repositoryRoot, expectedPartId, officialOriginal }) {
  const parts = originalParts(conditions);
  const [producer, protectedCheckpoint] = await Promise.all([
    importOld('scripts/ravscore-continuation-checkpoint.mjs'),
    importOld('scripts/protected-ravscore-continuation-checkpoint.mjs'),
  ]);
  const checkpointPath = path.join(work, 'remote-S/.cache/ravscore-continuation-checkpoint/checkpoint.json');
  const derivedPath = path.join(work, 'derived-checkpoint.json');
  const query = '?document_key=eq.' + encodeURIComponent(PROTECTED_RAVSCORE_CHECKPOINT_DOCUMENT_KEY)
    + '&select=document_key,payload,version&limit=2';
  let readback;
  const restored = await protectedCheckpoint.restoreProtectedRavScoreContinuationCheckpoint({
    checkpointPath, targetReference: source.productionReferenceAt, request: async (suffix, options = {}) => {
      if (suffix !== query || Object.keys(options).length) fail('CURRENT_ORIGINAL_PAIR_MISMATCH');
      readback = await clients.request(suffix, options);
      return readback;
    },
  });
  const sVersion = readback?.[0]?.version;
  if (restored.restored !== true || readback?.length !== 1 || !Number.isSafeInteger(sVersion) || sVersion < 1
    || rawRotationPairDigest({ ...source, bSourceHead: source.sourceHead, bVersion, sVersion }) !== expectedPairSha256) {
    fail('CURRENT_ORIGINAL_PAIR_MISMATCH');
  }
  await withoutSavedAuditSecrets(() => producer.saveRavScoreContinuationCheckpoint({
    sourcePath: path.join(payloadRoot, 'data/live/conditions.json'), checkpointPath: derivedPath,
    expectedPartCount: source.expectedPartCount, repositoryRoot: predecessor,
  }));
  const checkpoint = await readJson(checkpointPath, 256 * 1024 * 1024);
  if (!same(checkpoint, await readJson(derivedPath, 256 * 1024 * 1024))) fail('CURRENT_ORIGINAL_PAIR_MISMATCH');
  const file = manifest.files.find(item => item.relativePath === 'data/live/conditions.json');
  if (!file || !/^[a-f0-9]{64}$/.test(file.sha256 ?? '')) fail('BUNDLE_IDENTITY_MISMATCH');
  const modelPartIds = sourceRunId === undefined ? [] : await readPublishedModelInputParts({
    runId: Number(sourceRunId), head: source.sourceHead, productionReferenceAt: source.productionReferenceAt,
    expectedPartId, officialOriginal: officialOriginal === 'true',
  });
  if ((expectedPartId !== undefined && (modelPartIds.length !== 1 || modelPartIds[0] !== expectedPartId))
    || modelPartIds.some(partId => !parts.has(partId))) fail('CURRENT_ORIGINAL_SELECTION_REFUSED');
  const rawIndex = await savedRawManifest(repositoryRoot);
  if (rawIndex.status === 'MISSING') fail('CURRENT_ORIGINAL_RAW_MISSING');
  if (rawIndex.status !== 'MEASURED') fail('CURRENT_ORIGINAL_SELECTION_REFUSED');
  let captureFailure = null;
  const target = await prepareAcceptedDirectCurrentAuditFromForecast({
    forecastPath: path.join(payloadRoot, 'data/live/dmi-forecast-cache.json'),
    parts, checkpoint, modelInputParts: modelPartIds.length ? new Set(modelPartIds) : null,
    hasCachedCapture: capture => {
      captureFailure = acceptedCurrentRawCaptureFailure(rawIndex, capture);
      return captureFailure === null || officialOriginal === 'true' && captureFailure === 'CURRENT_ORIGINAL_RAW_ASSET_ABSENT';
    },
    onCaptureMetadataMissing: () => { captureFailure = acceptedCurrentRawCaptureFailure(rawIndex, null); },
    boundary: { datasetId: source.datasetId, productionReferenceAt: source.productionReferenceAt,
      conditionsSha256: file.sha256, bundleContentSha256: source.bundleContentSha256,
      checkpointGenerationSha256: checkpoint.generationSha256 },
  }).catch(() => fail('CURRENT_ORIGINAL_SELECTION_REFUSED'));
  if (!target) fail((expectedPartId === undefined ? null : captureFailure) ?? 'CURRENT_ORIGINAL_NO_CACHED_SELECTION');
  const officialOriginalRead = officialOriginal === 'true' && captureFailure === 'CURRENT_ORIGINAL_RAW_ASSET_ABSENT';
  let decode = auditCachedAcceptedDirectCurrent;
  if (officialOriginalRead) {
    // Import the unchanged decoder rooted in the already verified producer archive.
    const archived = await importOld('scripts/lib/audit-accepted-dmi-current-original.mjs')
      .catch(() => fail('CURRENT_ORIGINAL_OFFICIAL_RESTORE_REFUSED'));
    decode = archived.auditCachedAcceptedDirectCurrent;
    if (typeof decode !== 'function') fail('CURRENT_ORIGINAL_OFFICIAL_RESTORE_REFUSED');
    await withoutSavedAuditSecrets(() => restoreAcceptedOfficialCurrentOriginal(predecessor, target));
  }
  const proof = await withoutSavedAuditSecrets(() => decode({
    ...target, pythonExecutable: 'python3', captureMode: COHERENT_DISTINCT_READ_CAPTURE_MODE,
  })).catch(error => {
    const reason = cachedCoherentOriginalFailureCode(error);
    if (['COHERENT_CURRENT_ORIGINAL_RAW_CAPTURE_UNAVAILABLE', 'COHERENT_CURRENT_ORIGINAL_RAW_CAPTURE_FILE_MISSING',
      'COHERENT_CURRENT_ORIGINAL_RAW_CAPTURE_METADATA_UNMATCHED_PREFIX_ABSENT'].includes(reason)) {
      fail('CURRENT_ORIGINAL_RAW_MISSING');
    }
    fail('CURRENT_ORIGINAL_DECODE_REFUSED');
  });
  if (!same(readback, await clients.request(query))) fail('CURRENT_GENERATION_CHANGED');
  return { proof, remoteCheckpointReadbackVerified: true, rawFileCompared: true,
    ravscoreInputVerified: modelPartIds.length > 0,
    ...(officialOriginalRead ? { providerRequestsPerformed: true, officialOriginalVerified: true } : {}) };
}

// Both callers observe the exact currently protected B. The explicit original
// audit can read one DMI original, and neither caller writes remotely.
async function auditCurrentProtectedWeather(options, currentOriginal) {
  let work = null, safeOutput = null, phase = 'SETUP', cleanupAttempted = false;
  const readScope = currentOriginal ? 'PROTECTED_ACCEPTED_DMI_CURRENT_ORIGINAL'
    : 'PROTECTED_BASELINE_COMPONENT_FALLBACK_ONLY';
  try {
    const allowed = new Set(['privateRoot', 'descriptorPath', 'predecessorRoot', 'outputPath',
      'repositoryRoot', 'expectedDatasetId', 'expectedProductionReferenceAt',
      'supabaseUrl', 'serviceRoleKey', 'accountId', 'accessKeyId', 'secretAccessKey', 'fetchImpl']);
    if (currentOriginal) for (const key of ['expectedSourceHead', 'expectedPairSha256', 'sourceRunId', 'expectedPartId', 'officialOriginal']) allowed.add(key);
    if (!object(options) || Object.keys(options).some(key => !allowed.has(key))) fail('MODE_INVALID');
    let { privateRoot, descriptorPath, predecessorRoot, outputPath,
      repositoryRoot = REPOSITORY, expectedDatasetId, expectedProductionReferenceAt } = options;
    if (typeof expectedDatasetId !== 'string' || !/^rr-[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(expectedDatasetId)
      || typeof expectedProductionReferenceAt !== 'string'
      || !/^\d{4}-\d{2}-\d{2}T\d{2}:00:00\.000Z$/.test(expectedProductionReferenceAt)
      || !Number.isFinite(Date.parse(expectedProductionReferenceAt))
      || new Date(expectedProductionReferenceAt).toISOString() !== expectedProductionReferenceAt) fail('MODE_INVALID');
    const { expectedSourceHead, expectedPairSha256, sourceRunId, expectedPartId, officialOriginal } = options;
    if (currentOriginal && (!/^[a-f0-9]{40}$/.test(expectedSourceHead ?? '')
      || !/^[a-f0-9]{64}$/.test(expectedPairSha256 ?? '')
      || sourceRunId !== undefined && (typeof sourceRunId !== 'string' || !/^[1-9][0-9]{0,14}$/.test(sourceRunId))
      || expectedPartId !== undefined && (sourceRunId === undefined || typeof expectedPartId !== 'string'
        || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(expectedPartId)))) fail('MODE_INVALID');
    if (officialOriginal !== undefined && (officialOriginal !== 'true' || expectedPartId === undefined
      || process.platform !== 'linux' || process.env.RUNNER_ENVIRONMENT !== 'github-hosted'
      || process.env.GITHUB_ACTIONS !== 'true' || process.env.GITHUB_EVENT_NAME !== 'workflow_dispatch'
      || process.env.GITHUB_RUN_ATTEMPT !== '1'
      || process.env.GITHUB_WORKFLOW_REF !== 'jakobjorgensen82-commits/RavRadar/.github/workflows/audit-saved-weather-inputs.yml@refs/heads/main'
      || !process.env.RUNNER_TEMP || typeof predecessorRoot !== 'string'
      || path.resolve(predecessorRoot) !== path.join(process.env.RUNNER_TEMP, 'ravradar-saved-input-predecessor'))) {
      fail('MODE_INVALID');
    }
    const ctx = await context(privateRoot, repositoryRoot);
    const resolvePrivate = value => typeof value === 'string' && inside(path.resolve(privateRoot), path.resolve(value))
      ? path.join(ctx.root, path.relative(path.resolve(privateRoot), path.resolve(value))) : value;
    descriptorPath = resolvePrivate(descriptorPath);
    outputPath = resolvePrivate(outputPath);
    safeOutput = await newOutput(ctx.root, outputPath);
    phase = 'SOURCE_VALIDATION';
    const source = identity(await readJson(await noSymlinks(ctx.root, descriptorPath)));
    if (source.datasetId !== expectedDatasetId || source.productionReferenceAt !== expectedProductionReferenceAt
      || currentOriginal && source.sourceHead !== expectedSourceHead) fail('SOURCE_IDENTITY_INVALID');
    const requestedPredecessor = path.resolve(predecessorRoot);
    const predecessorStat = await fs.lstat(requestedPredecessor);
    const predecessor = await fs.realpath(requestedPredecessor);
    if (!predecessorStat.isDirectory() || predecessorStat.isSymbolicLink()
      || inside(ctx.root, predecessor) || inside(predecessor, ctx.root)
      || inside(ctx.repository, predecessor) || inside(predecessor, ctx.repository)) fail('PREDECESSOR_ROOT_INVALID');
    const predecessorTemp = [path.resolve(os.tmpdir()), ...(process.env.RUNNER_TEMP ? [path.resolve(process.env.RUNNER_TEMP)] : [])]
      .find(temp => inside(temp, requestedPredecessor));
    if (!predecessorTemp) fail('PREDECESSOR_ROOT_INVALID');
    await noSymlinks(predecessorTemp, requestedPredecessor);
    const importOld = async relative => import(`${pathToFileURL(await noSymlinks(predecessor, path.join(predecessor, relative))).href}?componentSummary=${source.sourceHead}`);
    const [oldProtected, oldWorkflow, oldBinding] = await Promise.all([
      importOld('scripts/protected-private-production-runtime.mjs'),
      importOld('scripts/private-production-runtime-workflow.mjs'),
      importOld('js/core/ravscore-model-contract.js')]);
    if (!same(oldBinding.ravScoreModelBinding(), source.modelBinding)
      || !same(await oldWorkflow.privateRuntimeContractHashes({ repositoryRoot: predecessor }), source.contractHashes)) fail('PREDECESSOR_CONTRACT_MISMATCH');
    const credentialNames = ['supabaseUrl', 'serviceRoleKey', 'accountId', 'accessKeyId', 'secretAccessKey', 'fetchImpl'];
    const credentials = Object.fromEntries(credentialNames.filter(key => Object.hasOwn(options, key)).map(key => [key, options[key]]));
    const clients = createReadOnlySavedWeatherClients({ ...credentials, includeCurrent586Checkpoint: currentOriginal });
    let bVersion;
    const describe = () => oldProtected.describeCurrentProtectedPrivateProductionRuntime(currentOriginal ? {
      ...clients, request: async (suffix, options) => {
        const rows = await clients.request(suffix, options);
        const version = rows?.[0]?.version;
        if (rows?.length !== 1 || !Number.isSafeInteger(version) || version < 1
          || bVersion !== undefined && version !== bVersion) fail('CURRENT_GENERATION_CHANGED');
        bVersion = version;
        return rows;
      },
    } : clients);
    if (!same(await describe(), source)) fail('CURRENT_GENERATION_CHANGED');
    work = await fs.mkdtemp(path.join(ctx.root, currentOriginal ? 'accepted-current-' : 'component-summary-'));
    const bundlePath = path.join(work, 'bundle');
    phase = 'PROTECTED_RESTORE';
    const restored = await withoutSavedAuditSecrets(() => oldProtected.restoreProtectedPrivateProductionRuntime({ ...clients,
      privateRoot: work, bundlePath, repositoryRoot: predecessor,
      expected: { modelBinding: source.modelBinding, contractHashes: source.contractHashes,
        datasetId: source.datasetId, productionReferenceAt: source.productionReferenceAt, generatedAt: source.generatedAt,
        targetReferenceAt: source.productionReferenceAt, minimumReferenceAt: source.productionReferenceAt, minimumGeneratedAt: source.generatedAt },
    })).catch(() => fail('PROTECTED_RESTORE_REJECTED'));
    if (restored.restored !== true || restored.rollbackSelected !== false || restored.bundleContentSha256 !== source.bundleContentSha256) fail('EXACT_CURRENT_NOT_RESTORED');
    if (!same(await describe(), source)) fail('CURRENT_GENERATION_CHANGED');
    const manifest = await readJson(path.join(bundlePath, 'manifest.json'));
    if (manifest.bundleContentSha256 !== source.bundleContentSha256) fail('BUNDLE_IDENTITY_MISMATCH');
    phase = currentOriginal ? 'ACCEPTED_CURRENT_ORIGINAL' : 'COMPONENT_SUMMARY';
    const archive = currentOriginal ? null : await clients.archiveMetrics();
    const payloadRoot = path.join(bundlePath, 'payload');
    const conditions = await readJson(path.join(payloadRoot, 'data/live/conditions.json'), 535_822_312);
    let report;
    if (currentOriginal) {
      const result = await measureAcceptedCurrentOriginal({ source, manifest, conditions, payloadRoot, work,
        predecessor, importOld, clients, bVersion, expectedPairSha256, sourceRunId, expectedPartId, officialOriginal,
        repositoryRoot: ctx.repository });
      report = { ...baseReport('AUDIT_COMPLETED'), readScope, ...result,
        protectedGenerationReadbackVerified: true, exactArchivedSourceContractsVerified: true };
    } else {
      originalParts(conditions);
      const summary = conditions.weatherEngine?.componentFallback;
      const conditionsFiles = manifest.files.filter(file => file.relativePath === 'data/live/conditions.json');
      if (conditionsFiles.length !== 1 || !integer(conditionsFiles[0].bytes) || conditionsFiles[0].bytes < 1
        || conditionsFiles[0].bytes > policy.maximumFilePayloadBytes || conditionsFiles[0].bytes > 535_822_312) fail('AUDIT_COUNTER_INVALID');
      const conditionsBytes = conditionsFiles[0].bytes;
      const rawPayloadBytes = manifest.files.reduce((total, file) => total + file.bytes, 0)
        + (await fs.stat(path.join(bundlePath, 'manifest.json'))).size;
      if (!integer(rawPayloadBytes)) fail('AUDIT_COUNTER_INVALID');
      const dmiCheckpointInputs = await measureDmiCheckpointInputs(payloadRoot, manifest.files);
      report = { ...baseReport('AUDIT_COMPLETED'), readScope,
        protectedGenerationReadbackVerified: true, exactArchivedSourceContractsVerified: true,
        encryptedProgressRead: false, rawCacheRead: false, componentPackUnpacked: false,
        summaryPresent: object(summary), protectedBaselineComponentFallback: safeWeatherComponentSummary(summary),
        capacity: { protected: { ...archive, rawPayloadBytes, conditionsBytes, dmiCheckpointInputs }, limits: {
          archiveBytes: policy.maximumArchiveAggregateBytes, rawPayloadBytes: policy.maximumRawPayloadBytes,
          fileBytes: policy.maximumFilePayloadBytes, conditionsBytes: 535_822_312 } } };
    }
    phase = 'FINAL_READBACK';
    if (!same(await describe(), source)) fail('CURRENT_GENERATION_CHANGED');
    phase = 'PRIVATE_CLEANUP';
    cleanupAttempted = true;
    try { await fs.rm(work, { recursive: true, force: true }); work = null; }
    catch { fail('PRIVATE_TEMP_CLEANUP_FAILED'); }
    await fs.writeFile(safeOutput, `${JSON.stringify(report)}\n`, { flag: 'wx', mode: 0o600 });
    return report;
  } catch (error) {
    const code = safeCode.has(error?.auditCode) ? error.auditCode : 'AUDIT_FAILED_CLOSED';
    if (work !== null && !cleanupAttempted) {
      cleanupAttempted = true;
      try { await fs.rm(work, { recursive: true, force: true }); work = null; }
      catch { /* Failed cleanup never becomes a successful observation. */ }
    }
    const report = { ...baseReport('AUDIT_FAILED_CLOSED'), readScope, phase, code,
      ...(options?.officialOriginal === 'true' && phase === 'ACCEPTED_CURRENT_ORIGINAL' ? { providerRequestsPerformed: null } : {}) };
    if (safeOutput !== null) await fs.writeFile(safeOutput, `${JSON.stringify(report)}\n`, { flag: 'wx', mode: 0o600 });
    return report;
  }
}

export async function auditProtectedBaselineComponentFallback(options = {}) {
  return auditCurrentProtectedWeather(options, false);
}

export async function auditProtectedAcceptedDmiCurrentOriginal(options = {}) {
  return auditCurrentProtectedWeather(options, true);
}

// Fixed observation of two genuine originals; not a restore/publication route.
export async function auditVoersaaWaterLevelTrace(options = {}) {
  const allowed=new Set(['privateRoot','predecessorRoot','outputPath','repositoryRoot','repository','runId','runAttempt','sourceHead',
    'masterSecret','githubToken','supabaseUrl','serviceRoleKey','accountId','accessKeyId','secretAccessKey','fetchImpl']);
  let phase='SETUP',safeOutput=null,encryptedOutput=null,owned=[],ctx,cleanupAttempted=false;
  const readScope='VOERSAA_WATER_LEVEL_20261101_FIXED_ORIGINALS';
  const failed=code=>{const error=new Error(code);error.waterTraceCode=code;throw error;};
  async function own(directory,normalArtifact=false){
    const resolved=path.resolve(directory),real=await fs.realpath(resolved),stat=await fs.lstat(resolved,{bigint:true});
    if(real!==resolved||!stat.isDirectory()||stat.isSymbolicLink()||stat.ino<=0n
      ||(normalArtifact?path.dirname(real)!==await fs.realpath(os.tmpdir())||!path.basename(real).startsWith('rr-ordinary-completed-stage-')
        :!inside(ctx.root,real)||real===ctx.root))failed('PRIVATE_SCRATCH_UNPROVED');
    owned.push({directory:real,dev:stat.dev,ino:stat.ino,birthtimeNs:stat.birthtimeNs});return real;
  }
  async function cleanup(){
    while(owned.length){const entry=owned.at(-1),stat=await fs.lstat(entry.directory,{bigint:true});
      if(!stat.isDirectory()||stat.isSymbolicLink()||await fs.realpath(entry.directory)!==entry.directory
        ||stat.dev!==entry.dev||stat.ino!==entry.ino||stat.birthtimeNs!==entry.birthtimeNs)failed('PRIVATE_CLEANUP_UNPROVED');
      await fs.rm(entry.directory,{recursive:true,force:false});owned.pop();}
  }
  try {
    if(!object(options)||Object.keys(options).some(key=>!allowed.has(key)))failed('MODE_INVALID');
    const {privateRoot,predecessorRoot,outputPath,repositoryRoot=REPOSITORY,
      repository=process.env.GITHUB_REPOSITORY,runId=process.env.GITHUB_RUN_ID,runAttempt=process.env.GITHUB_RUN_ATTEMPT,
      sourceHead=process.env.GITHUB_SHA,masterSecret=process.env.WEATHER_PROGRESS_MASTER_SECRET,
      githubToken=process.env.GITHUB_TOKEN??process.env.GH_TOKEN,fetchImpl=globalThis.fetch}=options;
    if(typeof masterSecret!=='string'||masterSecret.length<32||!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository??'')
      ||!/^[1-9][0-9]*$/.test(String(runId??''))||!/^[1-9][0-9]*$/.test(String(runAttempt??''))
      ||!/^[a-f0-9]{40}$/.test(sourceHead??''))failed('ENCRYPTION_CONTEXT_INVALID');
    phase='PRIVATE_CONTEXT';ctx=await context(privateRoot,repositoryRoot);
    // Same existing component-summary realpath seam; Windows TEMP may be a short alias.
    const resolvePrivate=value=>typeof value==='string'&&inside(path.resolve(privateRoot),path.resolve(value))
      ?path.join(ctx.root,path.relative(path.resolve(privateRoot),path.resolve(value))):value;
    phase='PRIVATE_OUTPUT';safeOutput=await newOutput(ctx.root,resolvePrivate(outputPath));encryptedOutput=await newOutput(ctx.root,resolvePrivate(outputPath+'.encrypted'));
    phase='ARCHIVED_READER_PARENT';const requested=path.resolve(predecessorRoot),readerParent=await fs.realpath(requested),readerStat=await fs.lstat(requested);
    const tempRoots=await Promise.all([path.resolve(os.tmpdir()),...(process.env.RUNNER_TEMP?[path.resolve(process.env.RUNNER_TEMP)]:[])]
      .map(async root=>({requested:root,real:await fs.realpath(root)})));
    const selectedTemp=tempRoots.find(root=>requested!==root.requested&&readerParent!==root.real
      &&inside(root.requested,requested)&&inside(root.real,readerParent));
    if(!readerStat.isDirectory()||readerStat.isSymbolicLink()||!selectedTemp
      ||inside(ctx.root,readerParent)||inside(readerParent,ctx.root)||inside(ctx.repository,readerParent))failed('PREDECESSOR_ROOT_INVALID');
    // One and the same configured temp root owns requested path, realpath and link proof.
    await noSymlinks(selectedTemp.requested,requested);
    phase='TRACE_HELPER_LOAD';const trace=await import('./lib/voersaa-water-level-trace.mjs');
    const credentialNames=['supabaseUrl','serviceRoleKey','accountId','accessKeyId','secretAccessKey'];
    const credentials=Object.fromEntries(credentialNames.filter(key=>Object.hasOwn(options,key)).map(key=>[key,options[key]]));
    const pointerClient=createReadOnlySavedWeatherClients({...credentials,fetchImpl,describeOnly:true});
    const query='?document_key=eq.'+encodeURIComponent(policy.documentKey)+'&select=document_key,payload,version&limit=2';
    async function pointer(){
      const rows=await pointerClient.request(query,{},'read');
      if(!Array.isArray(rows)||rows.length!==1||rows[0].document_key!==policy.documentKey
        ||!Number.isSafeInteger(rows[0].version)||rows[0].version<=0)failed('CURRENT_POINTER_INVALID');
      protectedApi.validateProtectedPrivateRuntimePointer(rows[0].payload,{allowHistoricalCurrentModelBinding:true});return rows;
    }
    phase='CURRENT_PIN';const before=await pointer();
    const stableCurrent=async()=>{if(!same(await pointer(),before))failed('CURRENT_GENERATION_CHANGED');};
    const work=await own(await fs.mkdtemp(path.join(ctx.root,'voersaa-water-'))),generations=[];
    for(const target of trace.VOERSAA_WATER_TRACE_TARGETS){
      phase='GENUINE_READER_'+target.key;
      const predecessor=await noSymlinks(readerParent,path.join(readerParent,target.readerDirectory));
      const load=async relative=>import(pathToFileURL(await noSymlinks(predecessor,path.join(predecessor,relative))).href);
      const [oldProtected,oldWorkflow,oldBinding,oldStage]=await Promise.all([
        load('scripts/protected-private-production-runtime.mjs'),load('scripts/private-production-runtime-workflow.mjs'),
        load('js/core/ravscore-model-contract.js'),load('scripts/staged-private-production-runtime.mjs')]);
      const binding=oldBinding.ravScoreModelBinding(),contracts=await oldWorkflow.privateRuntimeContractHashes({repositoryRoot:predecessor});
      if(binding.modelBundleSha256!=='08750e3667e5a221374762fccadccf08abf5e9f1ae8814ccc97bfc11880bf36c'
        ||binding.modelContractSha256!=='a226e7d10f5c9fa94e122c0e4e3dc1367f1d5e44e763593e4568ac8a3ed1b14b'
        ||!same(contracts,trace.VOERSAA_WATER_TRACE_CONTRACTS))failed('GENUINE_READER_CONTRACT_MISMATCH');
      const targetRoot=path.join(work,target.key);await fs.mkdir(targetRoot);const bundlePath=path.join(targetRoot,'bundle');
      const matches=['current','previous'].flatMap(role=>{
        const descriptor=before[0].payload[role];return trace.matchesVoersaaWaterTarget(descriptor,target)?[{role,descriptor}]:[];});
      if(matches.length>1&&!same(matches[0].descriptor,matches[1].descriptor))failed('AMBIGUOUS_EXACT_GENERATION');
      const expected={modelBinding:binding,contractHashes:contracts,datasetId:target.datasetId,productionReferenceAt:target.productionReferenceAt,
        targetReferenceAt:target.productionReferenceAt,minimumReferenceAt:target.productionReferenceAt,minimumGeneratedAt:target.productionReferenceAt};
      let restored,inputDisposition;
      await stableCurrent();
      if(matches.length){
        phase='EXACT_POINTER_B_'+target.key;
        const {descriptor,role}=matches[0];
        if(!same(descriptor.modelBinding,binding)||!same(descriptor.contractHashes,contracts))failed('EXACT_GENERATION_CONTRACT_MISMATCH');
        const clients=createReadOnlySavedWeatherClients({...credentials,fetchImpl,waterTraceTarget:target.key});
        const request=async(...args)=>{const rows=await clients.request(...args);if(!same(rows,before))failed('CURRENT_GENERATION_CHANGED');return rows;};
        restored=await withoutSavedAuditSecrets(()=>oldProtected.restoreProtectedPrivateProductionRuntime({
          privateRoot:targetRoot,bundlePath,repositoryRoot:predecessor,expected:{...expected,generatedAt:descriptor.generatedAt,
            bundleContentSha256:descriptor.bundleContentSha256,minimumGeneratedAt:descriptor.generatedAt},request,storage:clients.storage}));
        if(restored.restored!==true||restored.bundleContentSha256!==descriptor.bundleContentSha256
          ||restored.objectSha256!==descriptor.objectSha256||restored.centralVersion!==before[0].version)failed('EXACT_POINTER_B_NOT_RESTORED');
        inputDisposition=role==='current'?'EXACT_CURRENT':'EXACT_PREVIOUS';
      }else{
        phase='EXACT_COMPLETED_STAGE_'+target.key;
        if(typeof githubToken!=='string'||!githubToken)failed('EXACT_COMPLETED_STAGE_UNAVAILABLE');
        const {downloadOrdinaryCompletedStageArtifact}=await import('./ordinary-completed-stage-artifact.mjs');
        phase='COMPLETED_STAGE_DOWNLOAD_'+target.key;
        const artifact=await downloadOrdinaryCompletedStageArtifact({repository,runId:target.runId,runAttempt:target.runAttempt,
          sourceHead:target.sourceHead,token:githubToken,fetchImpl});
        await own(artifact.privateDirectory,true);
        phase='COMPLETED_STAGE_GCM_'+target.key;
        restored=await withoutSavedAuditSecrets(()=>oldStage.openStagedPrivateProductionRuntime({
          inputPath:artifact.sealedPath,privateRoot:targetRoot,bundlePath,repositoryRoot:predecessor,expected,
          sourceHead:target.sourceHead,repository,runId:target.runId,runAttempt:target.runAttempt,masterSecret}));
        if(restored.restored!==true||restored.productionPointerUnchanged!==true)failed('EXACT_COMPLETED_STAGE_NOT_RESTORED');
        inputDisposition='EXACT_COMPLETED_STAGE';
      }
      await stableCurrent();
      phase='BOUND_TRACE_'+target.key;
      const manifest=await readJson(path.join(bundlePath,'manifest.json'));
      if(manifest.datasetId!==target.datasetId||manifest.productionReferenceAt!==target.productionReferenceAt
        ||manifest.bundleContentSha256!==restored.bundleContentSha256||!same(manifest.modelBinding,binding)
        ||!same(manifest.contractHashes,contracts))failed('BUNDLE_IDENTITY_MISMATCH');
      const bundleIdentitySha256=crypto.createHash('sha256').update(stable({sourceHead:target.sourceHead,
        datasetId:manifest.datasetId,productionReferenceAt:manifest.productionReferenceAt,generatedAt:manifest.generatedAt,
        bundleContentSha256:manifest.bundleContentSha256,modelBinding:binding,contractHashes:contracts})).digest('hex');
      const generationTrace=await trace.readVoersaaWaterTrace({payloadRoot:path.join(bundlePath,'payload'),target,inputDisposition,bundleIdentitySha256});
      // Existing B-only reader and safe helper; never hydrate/replay the hourly or component packs.
      let conditions=await readJson(path.join(bundlePath,'payload/data/live/conditions.json'),535_822_312);
      generationTrace.componentFallback=object(conditions.weatherEngine?.componentFallback)?safeWeatherComponentSummary(conditions.weatherEngine.componentFallback):null;
      conditions=null;generations.push(generationTrace);
      await stableCurrent();
    }
    phase='FINAL_CURRENT_READBACK';await stableCurrent();
    const privateReport=trace.voersaaWaterTraceReport(crypto.createHash('sha256').update(stable(before)).digest('hex'),generations);
    phase='OWNED_SCRATCH_CLEANUP';cleanupAttempted=true;await cleanup();
    phase='PRIVATE_ENVELOPE';const ciphertext=trace.sealVoersaaWaterTraceForRecipient(privateReport,{repository,runId,runAttempt,sourceHead,masterSecret});
    await fs.writeFile(encryptedOutput,ciphertext,{flag:'wx',mode:0o600});
    const report={...baseReport('AUDIT_COMPLETED'),readScope,protectedGenerationReadbackVerified:true,exactArchivedSourceContractsVerified:true,
      exactOriginalGenerations:2,privateTraceEncrypted:true,privatePayloadIncluded:false};
    await fs.writeFile(safeOutput,JSON.stringify(report)+'\n',{flag:'wx',mode:0o600});return report;
  }catch(error){
    let code=/^(?:MODE_INVALID|ENCRYPTION_CONTEXT_INVALID|PREDECESSOR_ROOT_INVALID|CURRENT_POINTER_INVALID|CURRENT_GENERATION_CHANGED|GENUINE_READER_CONTRACT_MISMATCH|AMBIGUOUS_EXACT_GENERATION|EXACT_GENERATION_CONTRACT_MISMATCH|EXACT_POINTER_B_NOT_RESTORED|EXACT_COMPLETED_STAGE_UNAVAILABLE|EXACT_COMPLETED_STAGE_NOT_RESTORED|BUNDLE_IDENTITY_MISMATCH|PRIVATE_SCRATCH_UNPROVED|PRIVATE_CLEANUP_UNPROVED)$/.test(error?.waterTraceCode??'')
      ?error.waterTraceCode:'WATER_TRACE_FAILED_CLOSED';
    if(safeCode.has(error?.auditCode))code=error.auditCode;
    // Exact existing normal transport codes only; never exception text.
    if(new Set(["ORDINARY_STAGE_ARTIFACT_DIGEST","ORDINARY_STAGE_ARTIFACT_IDENTITY","ORDINARY_STAGE_BODY_BOUND","ORDINARY_STAGE_BODY_INVALID","ORDINARY_STAGE_BODY_LENGTH","ORDINARY_STAGE_BODY_UNAVAILABLE","ORDINARY_STAGE_DOWNLOAD_HTTP","ORDINARY_STAGE_EXTRACTION_REFUSED","ORDINARY_STAGE_JOB_IDENTITY","ORDINARY_STAGE_LIST_INCOMPLETE","ORDINARY_STAGE_METADATA_HTTP","ORDINARY_STAGE_METADATA_JSON","ORDINARY_STAGE_PRODUCER_IDENTITY","ORDINARY_STAGE_READ_FAILED","ORDINARY_STAGE_REDIRECT_REFUSED","ORDINARY_STAGE_REQUEST","ORDINARY_STAGE_REQUEST_BOUND","ORDINARY_STAGE_REQUIRED_STEP","ORDINARY_STAGE_TRANSPORT_FAILED","ORDINARY_STAGE_WRITE_FAILED","ORDINARY_STAGE_ZIP_REFUSED_UNKNOWN"]).has(error?.code))code=error.code;
    if(owned.length&&!cleanupAttempted)try{cleanupAttempted=true;await cleanup();}catch{code='PRIVATE_CLEANUP_UNPROVED';}
    const report={...baseReport('AUDIT_FAILED_CLOSED'),readScope,phase,code,privateTraceEncrypted:false};
    if(safeOutput!==null)await fs.writeFile(safeOutput,JSON.stringify(report)+'\n',{flag:'wx',mode:0o600}).catch(()=>{});
    return report;
  }
}

export async function auditSavedWeatherInputs({ mode, privateRoot, descriptorPath, predecessorRoot,
  progressFile, progressSource, progressCacheKey, outputPath, repositoryRoot = REPOSITORY,
  includeRawManifest = false, rawCacheKey = null, rawManifestSource = null,
  includeRawFilePresence = false, progressBaselineTargetHour = null, includeSelectedCurrentPreflight = false,
  includeCurrentWindowDiagnostic = false, includeCurrent586Endpoints = false,
  includeCurrent586CachedOriginals = false,
  prepareCurrentForwardOriginals = false, prepareCurrent586Originals = false,
  repository = process.env.GITHUB_REPOSITORY, pythonExecutable = process.env.PYTHON ?? 'python',
  encryptionKey = process.env.WEATHER_PROGRESS_ENCRYPTION_KEY,
  masterSecret = process.env.WEATHER_PROGRESS_MASTER_SECRET,
  ...credentials
} = {}) {
  let work = null, safeOutput = null, phase = 'SETUP';
  let baselinePackInvocation = null;
  let normalProgressBaselineUsed = false;
  try {
    if(typeof prepareCurrent586Originals!=='boolean')fail('MODE_INVALID');
    if(prepareCurrent586Originals){
      requireCurrent586ExactOriginalExecution();
      if(mode!=='audit'||progressSource!==CURRENT586_ENDPOINT_AUDIT.progressSource
        ||progressFile!=null||progressCacheKey!=null||progressBaselineTargetHour!==null
        ||includeCurrent586Endpoints||includeCurrent586CachedOriginals||includeCurrentWindowDiagnostic
        ||includeSelectedCurrentPreflight||includeRawManifest||includeRawFilePresence
        ||rawCacheKey!==null||rawManifestSource!==null||prepareCurrentForwardOriginals)fail('MODE_INVALID');
    }
    if (typeof includeCurrent586CachedOriginals !== 'boolean'
      || includeCurrent586CachedOriginals && (mode !== 'audit' || progressSource !== CURRENT586_ENDPOINT_AUDIT.progressSource
        || includeCurrent586Endpoints || progressFile != null || progressCacheKey != null || progressBaselineTargetHour !== null
        || includeCurrentWindowDiagnostic || includeSelectedCurrentPreflight || includeRawManifest
        || includeRawFilePresence || rawCacheKey !== null || rawManifestSource !== null
        || prepareCurrentForwardOriginals)) fail('MODE_INVALID');
    if (typeof includeCurrent586Endpoints !== 'boolean'
      || includeCurrent586Endpoints && (mode !== 'audit' || progressSource !== CURRENT586_ENDPOINT_AUDIT.progressSource
        || progressFile != null || progressCacheKey != null || progressBaselineTargetHour !== null
        || includeCurrentWindowDiagnostic || includeSelectedCurrentPreflight || includeRawManifest
        || includeRawFilePresence || rawCacheKey !== null || rawManifestSource !== null
        || prepareCurrentForwardOriginals)) fail('MODE_INVALID');
    if (typeof includeCurrentWindowDiagnostic !== 'boolean') fail('MODE_INVALID');
    const currentReplayDiagnostic = includeCurrentWindowDiagnostic && progressSource === '39066350748-1';
    if (typeof prepareCurrentForwardOriginals !== 'boolean'
      || prepareCurrentForwardOriginals && !currentReplayDiagnostic) fail('MODE_INVALID');
    if (currentReplayDiagnostic && (mode !== 'audit' || includeRawManifest || includeRawFilePresence
      || includeSelectedCurrentPreflight || rawCacheKey !== null || rawManifestSource !== null
      || progressCacheKey !== 'weather-private-progress-encrypted-v2-Linux-main-39066350748-1'
      || progressBaselineTargetHour !== '2026-10-17T20:00:00.000Z')) fail('MODE_INVALID');
    if (!currentReplayDiagnostic) {
    if (includeCurrentWindowDiagnostic && (mode !== 'audit' || includeRawManifest || includeRawFilePresence
      || includeSelectedCurrentPreflight || rawCacheKey !== null || rawManifestSource !== null
      || progressSource !== '39005745097-1'
      || progressCacheKey !== 'weather-private-progress-encrypted-v2-Linux-main-39005745097-1'
      || progressBaselineTargetHour !== '2026-10-17T05:00:00.000Z')) fail('MODE_INVALID');
    }
    if (!['describe', 'audit'].includes(mode) || typeof includeRawManifest !== 'boolean'
      || typeof includeSelectedCurrentPreflight !== 'boolean'
      || typeof includeRawFilePresence !== 'boolean' || includeRawFilePresence && !includeRawManifest
      || includeRawFilePresence && rawManifestSource !== FIXED_RAW_MANIFEST_SOURCE
      || mode !== 'audit' && (includeRawManifest || rawManifestSource !== null || progressBaselineTargetHour !== null)) fail('MODE_INVALID');
    if (includeSelectedCurrentPreflight && (mode !== 'audit' || includeRawManifest || includeRawFilePresence
      || rawCacheKey !== null || rawManifestSource !== null || !SAVED_DMI_ORIGINAL_SCOPES.some(scope =>
        scope.progressSource === progressSource && scope.progressCacheKey === progressCacheKey
        && scope.progressBaselineTargetHour === progressBaselineTargetHour))) fail('MODE_INVALID');
    validateProgressBaselineTargetHour(progressBaselineTargetHour);
    if (includeRawManifest ? typeof rawCacheKey !== 'string'
      || !/^dmi-grib-v4-Linux-\d{4}-W(?:0[1-9]|[1-4]\d|5[0-3])-\d+-[1-9]\d*$/.test(rawCacheKey)
      || (rawManifestSource === null ? !rawCacheKey.endsWith(`-${progressSource}`)
        : rawManifestSource !== FIXED_RAW_MANIFEST_SOURCE || rawCacheKey !== FIXED_RAW_MANIFEST_CACHE_KEY)
      : rawCacheKey !== null || rawManifestSource !== null) fail('RAW_CACHE_IDENTITY_INVALID');
    if (rawManifestSource !== null && (progressSource !== FIXED_RAW_PROGRESS_SOURCE
      || progressCacheKey !== FIXED_RAW_PROGRESS_CACHE_KEY
      || progressBaselineTargetHour !== FIXED_RAW_PROGRESS_BASELINE_TARGET)) fail('RAW_CACHE_IDENTITY_INVALID');
    const ctx = await context(privateRoot, repositoryRoot);
    // Windows may spell the same verified temp root with its 8.3 alias. Map
    // only lexical children of that already checked root, then inspect every
    // child component for symlinks using the canonical spelling.
    const resolvePrivate = value => typeof value === 'string' && inside(path.resolve(privateRoot), path.resolve(value))
      ? path.join(ctx.root, path.relative(path.resolve(privateRoot), path.resolve(value))) : value;
    descriptorPath = resolvePrivate(descriptorPath);
    progressFile = resolvePrivate(progressFile);
    outputPath = resolvePrivate(outputPath);
    safeOutput = await newOutput(ctx.root, outputPath);
    if (mode === 'describe') {
      const descriptor = await newOutput(ctx.root, descriptorPath);
      if (descriptor === safeOutput) fail('PRIVATE_PATH_INVALID');
      phase = 'DESCRIBE';
      const clients = createReadOnlySavedWeatherClients({ ...credentials, describeOnly: true });
      const source = identity(await protectedApi.describeCurrentProtectedPrivateProductionRuntime(clients));
      await fs.writeFile(descriptor, `${JSON.stringify(source)}\n`, { flag: 'wx', mode: 0o600 });
      const report = baseReport('SOURCE_DESCRIBED');
      await fs.writeFile(safeOutput, `${JSON.stringify(report)}\n`, { flag: 'wx', mode: 0o600 });
      return report;
    }
    phase = 'SOURCE_VALIDATION';
    const source = identity(await readJson(await noSymlinks(ctx.root, descriptorPath)));
    // Reject malformed, same-hour and older targets before any remote read.
    validateProgressBaselineTargetHour(progressBaselineTargetHour, source);
    let cipher = null;
    if (!includeCurrent586Endpoints && !includeCurrent586CachedOriginals && !prepareCurrent586Originals) {
    if (!/^\d+-[1-9]\d*$/.test(progressSource ?? '') || progressCacheKey !== `weather-private-progress-encrypted-v2-Linux-main-${progressSource}`
      || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository ?? '')) fail('PROGRESS_IDENTITY_INVALID');
    cipher = await noSymlinks(ctx.root, progressFile);
    const cipherStat = await fs.lstat(cipher);
    if (!cipherStat.isFile() || cipherStat.size < 1 || cipherStat.size > WEATHER_PROGRESS_MAX_CIPHER_BYTES) fail('PROGRESS_IDENTITY_INVALID');
    } else assertCurrent586Source(source);
    const requestedPredecessor = path.resolve(predecessorRoot);
    const predecessorStat = await fs.lstat(requestedPredecessor);
    const predecessor = await fs.realpath(requestedPredecessor);
    if (!predecessorStat.isDirectory() || predecessorStat.isSymbolicLink()
      || inside(ctx.root, predecessor) || inside(predecessor, ctx.root)
      || inside(ctx.repository, predecessor) || inside(predecessor, ctx.repository)) fail('PREDECESSOR_ROOT_INVALID');
    const predecessorTemp = [path.resolve(os.tmpdir()), ...(process.env.RUNNER_TEMP ? [path.resolve(process.env.RUNNER_TEMP)] : [])]
      .find(temp => inside(temp, requestedPredecessor));
    if (!predecessorTemp) fail('PREDECESSOR_ROOT_INVALID');
    await noSymlinks(predecessorTemp, requestedPredecessor);
    const importOld = async relative => import(`${pathToFileURL(await noSymlinks(predecessor, path.join(predecessor, relative))).href}?savedInput=${source.sourceHead}`);
    const [oldProtected, oldWorkflow, oldBinding, oldStaging, oldSampling] = await Promise.all([
      importOld('scripts/protected-private-production-runtime.mjs'), importOld('scripts/private-production-runtime-workflow.mjs'), importOld('js/core/ravscore-model-contract.js'),
      importOld('scripts/lib/coastal-point-staging-contract.mjs'), importOld('scripts/lib/ravscore-sampling-context.mjs')]);
    if (!same(oldBinding.ravScoreModelBinding(), source.modelBinding)
      || !same(await oldWorkflow.privateRuntimeContractHashes({ repositoryRoot: predecessor }), source.contractHashes)) fail('PREDECESSOR_CONTRACT_MISMATCH');
    const clients = createReadOnlySavedWeatherClients({...credentials,includeCurrent586Checkpoint:prepareCurrent586Originals});
    if (!same(await oldProtected.describeCurrentProtectedPrivateProductionRuntime(clients), source)) fail('CURRENT_GENERATION_CHANGED');
    work = await fs.mkdtemp(path.join(ctx.root, 'saved-input-audit-'));
    const bundlePath = path.join(work, 'bundle');
    phase = 'PROTECTED_RESTORE';
    const restored = await withoutSavedAuditSecrets(() => oldProtected.restoreProtectedPrivateProductionRuntime({ ...clients,
      privateRoot: work, bundlePath, repositoryRoot: predecessor,
      expected: { modelBinding: source.modelBinding, contractHashes: source.contractHashes,
        datasetId: source.datasetId, productionReferenceAt: source.productionReferenceAt, generatedAt: source.generatedAt,
        targetReferenceAt: source.productionReferenceAt, minimumReferenceAt: source.productionReferenceAt, minimumGeneratedAt: source.generatedAt },
    })).catch(() => fail('PROTECTED_RESTORE_REJECTED'));
    if (restored.restored !== true || restored.rollbackSelected !== false || restored.bundleContentSha256 !== source.bundleContentSha256) fail('EXACT_CURRENT_NOT_RESTORED');
    if (!same(await oldProtected.describeCurrentProtectedPrivateProductionRuntime(clients), source)) fail('CURRENT_GENERATION_CHANGED');
    const manifest = await readJson(path.join(bundlePath, 'manifest.json'));
    if (manifest.bundleContentSha256 !== source.bundleContentSha256) fail('BUNDLE_IDENTITY_MISMATCH');
    phase = 'CAPACITY';
    const archive = await clients.archiveMetrics();
    const payloadRoot = path.join(bundlePath, 'payload');
    const protectedFiles = fileMetrics(manifest.files, fixedFiles);
    const conditions = await readJson(path.join(payloadRoot, 'data/live/conditions.json'), 535_822_312);
    const parts = originalParts(conditions);
    const bStateTimes = authenticatedBStateTimes(conditions, parts, oldStaging, oldSampling);
    if (includeCurrent586Endpoints || includeCurrent586CachedOriginals || prepareCurrent586Originals) {
      phase = includeCurrent586CachedOriginals ? 'CURRENT586_CACHED_ORIGINAL_PROOF' : 'CURRENT586_ENDPOINT_INSPECTION';
      const report = await measureCurrent586Endpoints({ ctx, work, payloadRoot, source,
        conditions, manifest, pythonExecutable, oldWorkflow, registryFetchImpl: credentials.fetchImpl ?? fetch,
        cachedOriginalProof: includeCurrent586CachedOriginals, prepareCurrent586Originals, clients });
      if (!same(await oldProtected.describeCurrentProtectedPrivateProductionRuntime(clients), source)) fail('CURRENT_GENERATION_CHANGED');
      const output=prepareCurrent586Originals?{...baseReport('AUDIT_COMPLETED'),
        fixedScope:'CURRENT586_EXACT_ORIGINAL_RESTORE_39666991481_1',encryptedProgressRead:false,
        remoteSActuallyRead:true,derivedSUsedAsRemoteS:false,sourceAdmissionPerformed:false,
        originalRestorePreparation:await writeCurrent586ExactOriginalPlan({repositoryRoot:ctx.repository,plan:report.current586OriginalPlan})}:report;
      await fs.rm(work, { recursive: true, force: true }); work = null;
      await fs.writeFile(safeOutput, JSON.stringify(output) + '\n', { flag: 'wx', mode: 0o600 });
      return output;
    }
    const baselineIndex = await forecastIndex(path.join(payloadRoot, 'data/live/dmi-forecast-cache.json'));
    phase = 'BASELINE_COMPONENT_AUTHENTICATION';
    let baselineComponentFiles = [];
    try {
      const componentPackPresent = manifest.files.some(file => file.relativePath === PRIVATE_WEATHER_COMPONENT_PACK_FILE.relativePath);
      if (privateWeatherComponentMarker(conditions) && !componentPackPresent) fail('BASELINE_COMPONENT_PACK_REJECTED');
      if (componentPackPresent) baselineComponentFiles = await withoutSavedAuditSecrets(() => {
        baselinePackInvocation = unpackPrivateWeatherComponentPack({
          restoredRoot: payloadRoot, outputRoot: path.join(work, 'baseline-components'), conditions, pythonExecutable,
        });
        return baselinePackInvocation;
      });
    } catch { fail('BASELINE_COMPONENT_PACK_REJECTED'); }
    if (progressBaselineTargetHour !== null) phase = 'PROGRESS_BASELINE_RECONSTRUCTION';
    // The exact B inventory is installed BEFORE any cipher is added. Never
    // pass the audit's cipher-bearing working payload to the strict B installer.
    const progressBaseline = includeCurrentWindowDiagnostic
      ? await withoutSavedAuditSecrets(async () => {
        const { prepareSavedCurrentWindowScratch, prepareSavedCurrentReplayScratch } = await import('./saved-current-window-scratch.mjs');
        if (currentReplayDiagnostic) return prepareSavedCurrentReplayScratch({
          scratchRoot: await noSymlinks(ctx.root, path.join(ctx.root, 'current-window-source')),
          logRoot: await noSymlinks(ctx.root, path.join(ctx.root, 'current-window-logs')), payloadRoot, source });
        return prepareSavedCurrentWindowScratch({
          scratchRoot: await noSymlinks(ctx.root, path.join(ctx.root, 'current-window-source')),
          logRoot: await noSymlinks(ctx.root, path.join(ctx.root, 'current-window-logs')), payloadRoot, source });
      })
      : progressBaselineTargetHour === null
        ? { repositoryRoot: payloadRoot, normalProgressBaselineUsed: false }
        : await withoutSavedAuditSecrets(() => prepareSavedAuditProgressBaseline({ privateRoot: ctx.root, workRoot: work, bundlePath,
          descriptorPath, repositoryRoot: ctx.repository, progressBaselineTargetHour }));
    normalProgressBaselineUsed = progressBaseline.normalProgressBaselineUsed;
    const progressBaselineRoot = progressBaseline.repositoryRoot;
    const basePath = path.join(work, 'progress-base.json');
    const captured = await weatherComponentProgressCache({ mode: 'capture-base', repositoryRoot: progressBaselineRoot,
      basePath, repository, protectedBundleSha256: source.bundleContentSha256 });
    if (captured.captured !== true) fail('PROGRESS_BINDING_FAILED');
    await fs.mkdir(path.dirname(path.join(progressBaselineRoot, WEATHER_PROGRESS_CIPHER_PATH)), { recursive: true, mode: 0o700 });
    await fs.copyFile(cipher, path.join(progressBaselineRoot, WEATHER_PROGRESS_CIPHER_PATH), fs.constants.COPYFILE_EXCL);
    phase = 'PROGRESS_AUTHENTICATION';
    const measured = await withoutSavedAuditSecrets(() => withAuthenticatedWeatherProgress({ repositoryRoot: progressBaselineRoot, basePath,
      repository, encryptionKey, masterSecret, pythonExecutable }, async ({ files, capacity }) => {
      if (Object.values(capacity).some(value => !integer(value))) fail('AUDIT_COUNTER_INVALID');
      if (includeCurrentWindowDiagnostic) return {
        progress: { encryptedBytes: capacity.encryptedBytes, compressedBytes: capacity.compressedBytes,
          rawPackBytes: capacity.rawPackBytes, fileCount: capacity.fileCount, files: fileMetrics(files, progressFiles) },
        currentWindowAuthenticatedOnly: true };
      phase = 'SAVED_INPUT_INSPECTION';
      const progressIndex = await forecastIndex(files.find(file => file.relativePath === 'data/live/dmi-forecast-cache.json')?.sourcePath);
      const donorFiles = {
        baselineBulk: path.join(payloadRoot, 'data/live/dmi-bulk-cache.json'),
        baselineActive: baselineComponentFiles.find(file => file.relativePath === PRIVATE_WEATHER_COMPONENT_FILES.dmiActive)?.sourcePath,
        baselineCandidate: baselineComponentFiles.find(file => file.relativePath === PRIVATE_WEATHER_COMPONENT_FILES.dmiCandidate)?.sourcePath,
        progressActive: files.find(file => file.relativePath === PRIVATE_WEATHER_COMPONENT_FILES.dmiActive)?.sourcePath,
        progressCandidate: files.find(file => file.relativePath === PRIVATE_WEATHER_COMPONENT_FILES.dmiCandidate)?.sourcePath,
      };
      // Keep the old context-only metric distinct from native proof. Release
      // these two document references before the bounded one-donor scan below.
      const originalContext = await (async () => {
        const baselineBulk = await bulk(donorFiles.baselineBulk), progressBulk = await bulk(donorFiles.progressActive);
        return { geometryScope: 'AUTHENTICATED_BASELINE_PARTS_ONLY', registeredParts: parts.size,
          progressActiveContextPresent: progressBulk !== null,
          baseline: await measureSavedCurrentContexts(baselineIndex, parts, baselineBulk, progressBulk),
          progress: await measureSavedCurrentContexts(progressIndex, parts, baselineBulk, progressBulk) };
      })();
      const rawManifest = includeRawManifest ? await savedRawManifest(ctx.repository) : null;
      const rawFileInventory = includeRawFilePresence ? await inspectSavedRawFileInventory(ctx.repository) : null;
      const nativeProofAvailability = await measureSavedNativeProofAvailability({ baselineIndex, progressIndex, parts,
        donorFiles, rawManifest, rawFileInventory, bStateTimes });
      let selectedCurrentPreflight;
      if (includeSelectedCurrentPreflight) {
        if (!normalProgressBaselineUsed) fail('PROGRESS_BASELINE_RECONSTRUCTION_REJECTED');
        if (progressSource === '38768040429-1' && (!donorFiles.progressCandidate || donorFiles.progressActive)) fail('NATIVE_PROOF_INSPECTION_FAILED');
        const normalConditions = await readJson(path.join(progressBaselineRoot, 'data/live/conditions.json'), 535_822_312);
        const demands = savedDmiOriginalHistoryDemand({ conditions: normalConditions, parts,
          targetReferenceAt: progressBaselineTargetHour });
        const selectedIndex = await forecastIndex(path.join(progressBaselineRoot, 'data/live/dmi-forecast-cache.json'));
        selectedCurrentPreflight = await measureSelectedSavedDmiOriginalPreflight({ baselineIndex: selectedIndex, parts, demands,
          protectedBulk: await bulk(donorFiles.baselineBulk), progressCandidate: await bulk(donorFiles.progressCandidate),
          targetReferenceAt: progressBaselineTargetHour });
      }
      return { progress: { encryptedBytes: capacity.encryptedBytes, compressedBytes: capacity.compressedBytes,
        rawPackBytes: capacity.rawPackBytes, fileCount: capacity.fileCount, files: fileMetrics(files, progressFiles) },
      forecasts: { baseline: forecastMetrics(baselineIndex), progress: forecastMetrics(progressIndex) },
      originalContext, nativeProofAvailability, ...(selectedCurrentPreflight ? { selectedCurrentPreflight } : {}) };
    }));
    let currentWindowScratch;
    if (includeCurrentWindowDiagnostic) {
      phase = 'CURRENT_WINDOW_PRIVATE_SCRATCH';
      try {
        const { runSavedCurrentWindowScratch, runSavedCurrentReplayScratch } = await import('./saved-current-window-scratch.mjs');
        const scratchRoot = await noSymlinks(ctx.root, path.join(ctx.root, 'current-window-source'));
        const logRoot = await noSymlinks(ctx.root, path.join(ctx.root, 'current-window-logs'));
        currentWindowScratch = currentReplayDiagnostic
          ? await runSavedCurrentReplayScratch({ scratchRoot, logRoot, basePath, source, repository,
            masterSecret, encryptionKey, pythonExecutable, privateRoot: work, bundlePath,
            prepareOriginals: prepareCurrentForwardOriginals })
          : await withoutSavedAuditSecrets(() => runSavedCurrentWindowScratch({
            scratchRoot, logRoot, basePath, source, repository, masterSecret, encryptionKey, pythonExecutable }));
      } catch (error) {
        const known = new Set(['SAVED_CURRENT_WINDOW_INPUT_CHANGED', 'SAVED_CURRENT_WINDOW_BASELINE_PAIR_REQUIRED',
          'SAVED_CURRENT_WINDOW_PROGRESS_REJECTED', 'SAVED_CURRENT_WINDOW_PROCESS_TIMEOUT',
          'SAVED_CURRENT_WINDOW_PROCESS_UNAVAILABLE', 'SAVED_CURRENT_WINDOW_LOG_BOUND', 'SAVED_CURRENT_WINDOW_SCRATCH_INVALID']);
        known.add('SAVED_CURRENT_REPLAY_ORIGIN_INPUTS_REQUIRED');
        currentWindowScratch = { status: 'UNAVAILABLE', firstErrorCode: known.has(error?.scratchCode) ? error.scratchCode : 'UNCLASSIFIED',
          providerRequestsPerformed: false, remoteWrites: false, publicationInvoked: false, productionAuthority: false, privatePayloadIncluded: false };
      }
    }
    phase = 'FINAL_READBACK';
    if (!same(await oldProtected.describeCurrentProtectedPrivateProductionRuntime(clients), source)) fail('CURRENT_GENERATION_CHANGED');
    let originalRestorePreparation;
    if (prepareCurrentForwardOriginals) {
      phase = 'FORWARD_ORIGINAL_PREPARATION';
      if (currentWindowScratch?.status !== 'FORWARD_ORIGINAL_DEPENDENCIES_PREPARED'
        || currentWindowScratch.collection?.allPartsReached !== true
        || currentWindowScratch.collection?.anotherGuardStoppedCollection !== false
        || currentWindowScratch.collection?.diagnosticUnavailableParts !== 0) fail('NATIVE_PROOF_INSPECTION_FAILED');
      const forward = await import('./lib/saved-current-forward-original-plan.mjs');
      const file = await noSymlinks(ctx.root, path.join(ctx.root, 'current-window-source', forward.SAVED_CURRENT_FORWARD_PLAN_PATH));
      const stat = await fs.lstat(file, { bigint: true });
      if (!stat.isFile() || stat.nlink !== 1n || stat.size < 2n || stat.size > 16n * 1024n * 1024n) fail('LOCAL_METADATA_INVALID');
      const bytes = await fs.readFile(file), after = await fs.lstat(file, { bigint: true });
      if (['dev', 'ino', 'size', 'mtimeNs'].some(key => stat[key] !== after[key])) fail('LOCAL_METADATA_INVALID');
      const document = forward.validateSavedCurrentForwardOriginalDocument(bytes, { parts, conditions });
      if (document.gridUnknownParts !== currentWindowScratch.collection.gridUnknownParts) fail('LOCAL_METADATA_INVALID');
      // This module and the pure preparer share a static import cycle. Never
      // dynamically await that cycle while this CLI's evaluation is pending.
      const plan = buildSavedDmiOriginalRestorePlan({ captures: document.captures, source,
        demands: document.demands, executionHead: process.env.GITHUB_SHA,
        progressSource, progressCacheKey, targetReferenceAt: progressBaselineTargetHour });
      originalRestorePreparation = await writeSavedDmiOriginalRestorePlan({ repositoryRoot: ctx.repository, plan });
    }
    const report = { ...baseReport('AUDIT_COMPLETED'), protectedGenerationReadbackVerified: true,
      exactArchivedSourceContractsVerified: true, exactProgressAuthenticated: true,
      normalProgressBaselineUsed,
      capacity: { protected: { ...archive, files: protectedFiles,
        rawPayloadBytes: protectedFiles.bytes + (await fs.stat(path.join(bundlePath, 'manifest.json'))).size }, progress: measured.progress,
      limits: { archiveBytes: policy.maximumArchiveAggregateBytes, envelopeBytes: policy.maximumEnvelopeBytes,
        fileBytes: policy.maximumFilePayloadBytes, rawPayloadBytes: policy.maximumRawPayloadBytes,
        progressCipherBytes: WEATHER_PROGRESS_MAX_CIPHER_BYTES, progressPackBytes: 768 * 1024 * 1024 } },
      forecasts: measured.forecasts, originalContext: measured.originalContext,
      nativeProofAvailability: measured.nativeProofAvailability,
      ...(measured.selectedCurrentPreflight ? { selectedCurrentPreflight: measured.selectedCurrentPreflight } : {}),
      ...(currentWindowScratch ? { currentWindowScratch } : {}),
      ...(originalRestorePreparation ? { originalRestorePreparation } : {}),
      ...(includeCurrentWindowDiagnostic ? {
        localWorkScope: 'OWNED_PRIVATE_SCRATCH_ONLY', productionAuthority: false,
        semanticUnionPerformed: currentWindowScratch?.semanticUnionPerformedInPrivateScratch === true ? true : null,
        replayPerformed: null, cacheBuilt: null,
      } : {}),
      // This summary belongs to the protected, previously built baseline.
      // Acquisition progress does not contain a newly built conditions file.
      protectedBaselineComponentFallback: safeWeatherComponentSummary(conditions.weatherEngine?.componentFallback),
      resources: { maxRssBytes: process.resourceUsage().maxRSS * 1024, currentHeapBytes: process.memoryUsage().heapUsed } };
    phase = 'PRIVATE_CLEANUP';
    if (baselinePackInvocation !== null && !privateWeatherPackJsonReadsClosed(baselinePackInvocation)) fail('BASELINE_COMPONENT_PACK_REJECTED');
    try { await fs.rm(work, { recursive: true, force: true }); work = null; }
    catch { fail('PRIVATE_TEMP_CLEANUP_FAILED'); }
    await fs.writeFile(safeOutput, `${JSON.stringify(report)}\n`, { flag: 'wx', mode: 0o600 });
    return report;
  } catch (error) {
    const code = safeCode.has(error?.auditCode) ? error.auditCode
      : phase === 'PROGRESS_AUTHENTICATION' ? 'PROGRESS_AUTHENTICATION_REJECTED'
      : phase === 'PROGRESS_BASELINE_RECONSTRUCTION' ? 'PROGRESS_BASELINE_RECONSTRUCTION_REJECTED' : 'AUDIT_FAILED_CLOSED';
    const report = { ...baseReport('AUDIT_FAILED_CLOSED'), normalProgressBaselineUsed, phase, code,
      ...(includeCurrent586CachedOriginals ? { fixedScope: CURRENT586_CACHED_ORIGINAL_AUDIT.scope,
        cachedOriginalProofCode: /^COHERENT_CURRENT_(?:ORIGINAL|CACHED_PROOF|REPROJECTION)_[A-Z_]{1,80}$/.test(error?.cachedOriginalCode ?? '')
          ? error.cachedOriginalCode : 'COHERENT_CURRENT_CACHED_PROOF_UNCLASSIFIED',
        localWorkScope: 'OWNED_PRIVATE_SCRATCH_ONLY', productionAuthority: false,
        rawCacheRead: null, decoderExecuted: null, nativeAdmissionPerformed: false } : {}),
      ...(includeCurrentWindowDiagnostic ? { localWorkScope: 'OWNED_PRIVATE_SCRATCH_ONLY', productionAuthority: false,
        semanticUnionPerformed: null, replayPerformed: null, cacheBuilt: null } : {}),
      ...(phase === 'PROGRESS_AUTHENTICATION' ? { progressAuthenticationCode:
        savedAuditProgressAuthenticationCode(error) } : {}) };
    if (safeOutput) await fs.writeFile(safeOutput, `${JSON.stringify(report)}\n`, { flag: 'wx', mode: 0o600 }).catch(() => {});
    return report;
  } finally {
    if (work && !includeCurrent586Endpoints && (baselinePackInvocation === null || privateWeatherPackJsonReadsClosed(baselinePackInvocation))
      && !includeCurrent586CachedOriginals && !prepareCurrent586Originals
      && path.dirname(work) === await fs.realpath(privateRoot).catch(() => null)
      && path.basename(work).startsWith('saved-input-audit-')) await fs.rm(work, { recursive: true, force: true }).catch(() => {});
  }
}

// Explicit preparation operation, separate from the read-only audit modes.
// It reuses the exact archived-reader / normal baseline / GCM boundaries, but
// only a fixed private capture plan may leave the authenticated reader scope.
// No caller-supplied executor, transport, report hook or alternate output path.
export async function prepareAuthenticatedSavedDmiOriginalRestore({ privateRoot, descriptorPath, predecessorRoot,
  progressFile, progressSource, progressCacheKey, progressBaselineTargetHour, executionHead = process.env.GITHUB_SHA,
  repositoryRoot = REPOSITORY, repository = process.env.GITHUB_REPOSITORY,
  pythonExecutable = process.env.PYTHON ?? 'python', encryptionKey = process.env.WEATHER_PROGRESS_ENCRYPTION_KEY,
  masterSecret = process.env.WEATHER_PROGRESS_MASTER_SECRET, ...credentials } = {}) {
  const prepare = await import('./prepare-saved-dmi-original-restore.mjs');
  prepare.assertSavedDmiOriginalRestoreScope({ progressSource, progressCacheKey, progressBaselineTargetHour, executionHead });
  const ctx = await context(privateRoot, repositoryRoot);
  let work = null, componentInvocation = null;
  try {
    const resolvePrivate = value => typeof value === 'string' && inside(path.resolve(privateRoot), path.resolve(value))
      ? path.join(ctx.root, path.relative(path.resolve(privateRoot), path.resolve(value))) : value;
    descriptorPath = resolvePrivate(descriptorPath);
    progressFile = resolvePrivate(progressFile);
    const source = identity(await readJson(await noSymlinks(ctx.root, descriptorPath)));
    validateProgressBaselineTargetHour(progressBaselineTargetHour, source);
    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository ?? '')) fail('PROGRESS_IDENTITY_INVALID');
    const cipher = await noSymlinks(ctx.root, progressFile), cipherStat = await fs.lstat(cipher);
    if (!cipherStat.isFile() || cipherStat.size < 1 || cipherStat.size > WEATHER_PROGRESS_MAX_CIPHER_BYTES) fail('PROGRESS_IDENTITY_INVALID');
    const requested = path.resolve(predecessorRoot), stat = await fs.lstat(requested), predecessor = await fs.realpath(requested);
    if (!stat.isDirectory() || stat.isSymbolicLink() || inside(ctx.root, predecessor) || inside(predecessor, ctx.root)
      || inside(ctx.repository, predecessor) || inside(predecessor, ctx.repository)) fail('PREDECESSOR_ROOT_INVALID');
    const temp = [path.resolve(os.tmpdir()), ...(process.env.RUNNER_TEMP ? [path.resolve(process.env.RUNNER_TEMP)] : [])]
      .find(value => inside(value, requested));
    if (!temp) fail('PREDECESSOR_ROOT_INVALID');
    await noSymlinks(temp, requested);
    const oldImport = async relative => import(`${pathToFileURL(await noSymlinks(predecessor, path.join(predecessor, relative))).href}?savedInput=${source.sourceHead}`);
    const [oldProtected, oldWorkflow, oldBinding] = await Promise.all([
      oldImport('scripts/protected-private-production-runtime.mjs'), oldImport('scripts/private-production-runtime-workflow.mjs'),
      oldImport('js/core/ravscore-model-contract.js')]);
    if (!same(oldBinding.ravScoreModelBinding(), source.modelBinding)
      || !same(await oldWorkflow.privateRuntimeContractHashes({ repositoryRoot: predecessor }), source.contractHashes)) fail('PREDECESSOR_CONTRACT_MISMATCH');
    // Exactly the audit's closed GET/HEAD facade, never provider credentials.
    const clients = createReadOnlySavedWeatherClients(credentials);
    if (!same(await oldProtected.describeCurrentProtectedPrivateProductionRuntime(clients), source)) fail('CURRENT_GENERATION_CHANGED');
    work = await fs.mkdtemp(path.join(ctx.root, 'saved-input-original-plan-'));
    const bundlePath = path.join(work, 'bundle');
    const restored = await withoutSavedAuditSecrets(() => oldProtected.restoreProtectedPrivateProductionRuntime({ ...clients,
      privateRoot: work, bundlePath, repositoryRoot: predecessor,
      expected: { modelBinding: source.modelBinding, contractHashes: source.contractHashes,
        datasetId: source.datasetId, productionReferenceAt: source.productionReferenceAt, generatedAt: source.generatedAt,
        targetReferenceAt: source.productionReferenceAt, minimumReferenceAt: source.productionReferenceAt, minimumGeneratedAt: source.generatedAt },
    }));
    if (restored.restored !== true || restored.rollbackSelected !== false
      || restored.bundleContentSha256 !== source.bundleContentSha256) fail('EXACT_CURRENT_NOT_RESTORED');
    if (!same(await oldProtected.describeCurrentProtectedPrivateProductionRuntime(clients), source)) fail('CURRENT_GENERATION_CHANGED');
    const manifest = await readJson(path.join(bundlePath, 'manifest.json'));
    if (manifest.bundleContentSha256 !== source.bundleContentSha256) fail('BUNDLE_IDENTITY_MISMATCH');
    const payloadRoot = path.join(bundlePath, 'payload');
    // Same bounded archive measurement also releases the facade's retained
    // compressed buffers before any national donor document is opened.
    await clients.archiveMetrics();
    const originalConditions = await readJson(path.join(payloadRoot, 'data/live/conditions.json'), 535_822_312);
    const parts = originalParts(originalConditions);
    let componentFiles = [];
    const packed = manifest.files.some(file => file.relativePath === PRIVATE_WEATHER_COMPONENT_PACK_FILE.relativePath);
    if (privateWeatherComponentMarker(originalConditions) && !packed) fail('BASELINE_COMPONENT_PACK_REJECTED');
    if (packed) componentFiles = await withoutSavedAuditSecrets(() => {
      componentInvocation = unpackPrivateWeatherComponentPack({ restoredRoot: payloadRoot,
        outputRoot: path.join(work, 'baseline-components'), conditions: originalConditions, pythonExecutable });
      return componentInvocation;
    });
    const baseline = await withoutSavedAuditSecrets(() => prepareSavedAuditProgressBaseline({ privateRoot: ctx.root, workRoot: work,
      bundlePath, descriptorPath, repositoryRoot: ctx.repository, progressBaselineTargetHour }));
    if (baseline.normalProgressBaselineUsed !== true) fail('PROGRESS_BASELINE_RECONSTRUCTION_REJECTED');
    const conditions = await readJson(path.join(baseline.repositoryRoot, 'data/live/conditions.json'), 535_822_312);
    const demands = prepare.savedDmiOriginalHistoryDemand({ conditions, parts, targetReferenceAt: progressBaselineTargetHour });
    const protectedBulk = await bulk(path.join(payloadRoot, 'data/live/dmi-bulk-cache.json'));
    const savedForecastIndex = await forecastIndex(await noSymlinks(ctx.root,
      path.join(baseline.repositoryRoot, 'data/live/dmi-forecast-cache.json')));
    const basePath = path.join(work, 'progress-base.json');
    const captured = await weatherComponentProgressCache({ mode: 'capture-base', repositoryRoot: baseline.repositoryRoot,
      basePath, repository, protectedBundleSha256: source.bundleContentSha256 });
    if (captured.captured !== true) fail('PROGRESS_BINDING_FAILED');
    await fs.mkdir(path.dirname(path.join(baseline.repositoryRoot, WEATHER_PROGRESS_CIPHER_PATH)), { recursive: true, mode: 0o700 });
    await fs.copyFile(cipher, path.join(baseline.repositoryRoot, WEATHER_PROGRESS_CIPHER_PATH), fs.constants.COPYFILE_EXCL);
    const captures = await withoutSavedAuditSecrets(() => withAuthenticatedWeatherProgress({
      repositoryRoot: baseline.repositoryRoot, basePath, repository, encryptionKey, masterSecret, pythonExecutable,
    }, async ({ files }) => {
      const candidateFile = files.find(file => file.relativePath === PRIVATE_WEATHER_COMPONENT_FILES.dmiCandidate)?.sourcePath;
      if (progressSource === '38768040429-1' && (!candidateFile
        || files.some(file => file.relativePath === PRIVATE_WEATHER_COMPONENT_FILES.dmiActive))) {
        const error = new Error('SAVED_DMI_ORIGINAL_INPUTS_UNAVAILABLE');
        error.originalPlanCode = error.message; throw error;
      }
      const progressCandidate = await bulk(candidateFile), originals = new Map();
      const demandByPart = new Map(demands.map(value => [value.partId, value]));
      const dependencyDiscovery = prepare.createSavedDmiOriginalDependencyDiscovery({ protectedBulk, progressCandidate });
      const collectPart = (record, part) => {
        for (const capture of prepare.collectSelectedSavedDmiOriginalCaptures({ protectedBulk, progressCandidate,
          persistedHourlyByPart: new Map([[part.partId, record]]), parts: new Map([[part.partId, part]]),
          demands: [demandByPart.get(part.partId)], targetReferenceAt: progressBaselineTargetHour, dependencyDiscovery })) {
          originals.set(prepare.savedOriginalCanonicalJson(capture), capture);
          if (originals.size > 4096) {
            const error = new Error('SAVED_DMI_ORIGINAL_PLAN_BOUND'); error.originalPlanCode = error.message; throw error;
          }
        }
      };
      const visited = await visitSavedPartCurrents(savedForecastIndex, parts, () => {}, collectPart);
      if (visited.status !== 'MEASURED' || visited.counts.entries !== parts.size
        || visited.counts.geometryMismatchEntries !== 0) fail('CONTINUITY_INSPECTION_FAILED');
      return [...originals].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([, capture]) => capture);
    }));
    if (componentInvocation !== null && !privateWeatherPackJsonReadsClosed(componentInvocation)) fail('BASELINE_COMPONENT_PACK_REJECTED');
    if (!same(await oldProtected.describeCurrentProtectedPrivateProductionRuntime(clients), source)) fail('CURRENT_GENERATION_CHANGED');
    const plan = prepare.buildSavedDmiOriginalRestorePlan({ captures, source, demands, executionHead,
      progressSource, progressCacheKey, targetReferenceAt: progressBaselineTargetHour });
    // All authenticated local readers have closed before the only durable
    // output is created. No restored payload or successor is installed.
    await fs.rm(work, { recursive: true, force: true }); work = null;
    return await prepare.writeSavedDmiOriginalRestorePlan({ repositoryRoot: ctx.repository, plan });
  } finally {
    if (work && (componentInvocation === null || privateWeatherPackJsonReadsClosed(componentInvocation))
      && path.dirname(work) === ctx.root && path.basename(work).startsWith('saved-input-original-plan-')) {
      await fs.rm(work, { recursive: true, force: true }).catch(() => {});
    }
  }
}

// Fixed fresh B pointer + actual S readback; never a B/S write or a derived-S claim.
export async function verifyCurrent586OriginalPlanRemoteSources({privateRoot,descriptorPath,outputPath,
  repositoryRoot=REPOSITORY,completedTransport=false,...credentials}={}){
  requireCurrent586ExactOriginalExecution();
  if(typeof completedTransport!=='boolean')fail('MODE_INVALID');
  const ctx=await context(privateRoot,repositoryRoot);
  const source=identity(await readJson(await noSymlinks(ctx.root,descriptorPath)));
  assertCurrent586Source(source);
  const relative=completedTransport?'.cache/current586-exact-original-restore/plan.json':'.cache/dmi-grib/.original-recovery-plan.json';
  const file=await noSymlinks(ctx.repository,path.join(ctx.repository,relative));
  const stat=await fs.lstat(file,{bigint:true});
  if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1n||stat.size<2n||stat.size>16n*1024n*1024n)fail('CURRENT586_SOURCE_MISMATCH');
  const bytes=await fs.readFile(file),after=await fs.lstat(file,{bigint:true});
  if(bytes.length!==Number(stat.size)||['dev','ino','size','mtimeNs','ctimeNs','nlink'].some(key=>stat[key]!==after[key]))fail('CURRENT586_SOURCE_MISMATCH');
  const plan=validateCurrent586ExactOriginalPlan(JSON.parse(bytes),process.env.GITHUB_SHA);
  if(completedTransport){
    const receipt=await readJson(await noSymlinks(ctx.repository,path.join(ctx.repository,
      '.cache/current586-exact-original-restore/receipt.json')),64*1024);
    assertCurrent586ClosedOriginalTransport(receipt,plan,crypto.createHash('sha256').update(bytes).digest('hex'));
  }
  if(crypto.createHash('sha256').update(current586OriginalCanonical(source)).digest('hex')
    !==plan.binding.sourceDescriptorSha256)fail('CURRENT586_SOURCE_MISMATCH');
  const clients=createReadOnlySavedWeatherClients({...credentials,describeOnly:true,includeCurrent586Checkpoint:true});
  if(!same(await protectedApi.describeCurrentProtectedPrivateProductionRuntime(clients),source))fail('CURRENT_GENERATION_CHANGED');
  const temporary=await fs.mkdtemp(path.join(ctx.root,'current586-remote-readback-'));
  let passed=false;
  try{
    const checkpointPath=path.join(temporary,'.cache/ravscore-continuation-checkpoint/checkpoint.json');
    const api=await import('./protected-ravscore-continuation-checkpoint.mjs');
    let rows=null;
    const request=async(suffix,options={})=>{const value=await clients.request(suffix,options);
      if(rows!==null&&!same(rows,value))fail('CURRENT_GENERATION_CHANGED');rows=value;return value;};
    const restored=await api.restoreProtectedRavScoreContinuationCheckpoint({
      checkpointPath,targetReference:CURRENT586_ENDPOINT_AUDIT.targetReferenceAt,request});
    const checkpoint=await readJson(checkpointPath,256*1024*1024);
    if(restored.restored!==true||!Array.isArray(rows)||rows.length!==1
      ||rows[0].version!==plan.binding.remoteCheckpointVersion
      ||checkpoint.generationSha256!==plan.binding.checkpointGenerationSha256
      ||crypto.createHash('sha256').update(current586OriginalCanonical(checkpoint)).digest('hex')
        !==plan.binding.remoteCheckpointSha256)fail('CURRENT586_SOURCE_MISMATCH');
    const query='?document_key=eq.'+encodeURIComponent(PROTECTED_RAVSCORE_CHECKPOINT_DOCUMENT_KEY)
      +'&select=document_key,payload,version&limit=2';
    if(!same(rows,await clients.request(query))
      ||!same(await protectedApi.describeCurrentProtectedPrivateProductionRuntime(clients),source))fail('CURRENT_GENERATION_CHANGED');
    passed=true;
    const report={...baseReport('CURRENT586_SOURCES_RECONFIRMED'),remoteSActuallyRead:true,
      derivedSUsedAsRemoteS:false,remoteWrites:false,sourceAdmissionPerformed:false};
    const output=await newOutput(ctx.root,outputPath);await fs.writeFile(output,JSON.stringify(report)+'\n',{flag:'wx',mode:0o600});
    return report;
  }finally{
    // Unknown restore/read ownership or a failed readback retains private work.
    if(passed)await fs.rm(temporary,{recursive:true,force:true});
  }
}

// Fixed B272 observation only. No CURRENT, provider, scorer or remote writer.
export const B272_WATER_LEVEL_AUDIT = Object.freeze({
  runId:'42318718471',runAttempt:'1',sourceHead:'52d10aa7494597c3f9c5b4885f26abb4c00953c7',
  repository:'jakobjorgensen82-commits/RavRadar',datasetId:'rr-20261107014849-210',
  productionReferenceAt:'2026-11-07T00:00:00.000Z',artifactId:13557835271,artifactBytes:243844063,
  artifactDigest:'sha256:33412b37120a89a306a96420b1b167c9ffb5ea02fc216c2810363a8d3e53cbc8',
});
const b272Fail=code=>{throw Object.assign(new Error(code),{b272Code:code});};
const b272Need=(value,code)=>{if(!value)b272Fail(code);};
// Fixed DATA pins supplement the normal downloader's unchanged run/job/expiry checks.
export function assertB272WaterLevelArtifactPins(document){
  b272Need(object(document)&&Number.isSafeInteger(document.total_count)&&document.total_count>=0&&document.total_count<=100
    &&Array.isArray(document.artifacts)&&document.artifacts.length===document.total_count,'ARTIFACT_PIN');
  const rows=document.artifacts.filter(a=>a?.name==='ravradar-private-build-stage-42318718471-1');
  b272Need(rows.length===1&&rows[0].id===B272_WATER_LEVEL_AUDIT.artifactId
    &&rows[0].size_in_bytes===B272_WATER_LEVEL_AUDIT.artifactBytes&&rows[0].digest===B272_WATER_LEVEL_AUDIT.artifactDigest,'ARTIFACT_PIN');
}
const b272Finite=value=>typeof value==='number'&&Number.isFinite(value);
const b272Instant=value=>typeof value==='string'&&value.length<=30
  &&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value)&&Number.isFinite(Date.parse(value));
const b272At=h=>new Date(Date.parse(B272_WATER_LEVEL_AUDIT.productionReferenceAt)+h*3600000).toISOString();
function b272Meta(row){
  const s=row?.sources?.waterLevel;
  if(!object(s)||s.provider!=='dmi')return null;
  const collections=Array.isArray(s.collections)?s.collections:[s.collection];
  const runs=Array.isArray(s.modelRuns)?s.modelRuns:[s.modelRun];
  const times=s.nativeValidTimes;
  if(!collections.length||collections.length>2||collections.some(x=>!['dkss_lf','dkss_nsbs'].includes(x))
    ||new Set(collections).size!==collections.length||!runs.length||runs.length>16||runs.some(x=>!b272Instant(x))
    ||new Set(runs).size!==runs.length||!Array.isArray(times)||!times.length||times.length>64||times.some(x=>!b272Instant(x)))return null;
  return {collection:[...collections].sort().join('+'),runs:[...runs].sort(),times:[...new Set(times)].sort()};
}
function b272SameSeries(a,b){
  const l=a?.sources?.waterLevel,r=b?.sources?.waterLevel;
  if(!b272Meta(a)||!b272Meta(b))return null;
  if(Object.hasOwn(l,'__b272SeriesSha256')||Object.hasOwn(r,'__b272SeriesSha256'))return (
    /^[a-f0-9]{64}$/.test(l.__b272SeriesSha256??'')&&/^[a-f0-9]{64}$/.test(r.__b272SeriesSha256??'')
      ?l.__b272SeriesSha256===r.__b272SeriesSha256:null);
  if(l.routing==='dmi-water-source-interpolation'||r.routing==='dmi-water-source-interpolation'){
    if(l.routing!==r.routing||!Array.isArray(l.sourceKeys)||!Array.isArray(r.sourceKeys)
      ||!l.sourceKeys.length||l.sourceKeys.length>16||l.sourceKeys.some(x=>typeof x!=='string'||!x||x.length>256)
      ||r.sourceKeys.some(x=>typeof x!=='string'||!x||x.length>256))return null;
    return same(l.sourceKeys,r.sourceKeys)&&same(l.collections,r.collections)&&same(l.modelRuns,r.modelRuns)
      &&l.routingMethod===r.routingMethod;
  }
  if(typeof l.entityId!=='string'||typeof r.entityId!=='string'
    ||!/^[a-f0-9]{64}$/.test(l.gridDefinitionSha256??'')||!/^[a-f0-9]{64}$/.test(r.gridDefinitionSha256??'')
    ||![l.gridPoint,r.gridPoint].every(x=>Array.isArray(x)&&x.length===2&&x.every(b272Finite)))return null;
  return l.entityId===r.entityId&&l.collection===r.collection&&l.modelRun===r.modelRun
    &&l.gridDefinitionSha256===r.gridDefinitionSha256&&same(l.gridPoint,r.gridPoint);
}
function b272ProjectionRecord(record){
  b272Need(object(record)&&Array.isArray(record.hourly)&&record.hourly.length<=121,'PROJECTION_RECORD');
  return {hourly:record.hourly.filter(row=>{
    b272Need(typeof row?.time==='string'&&Number.isFinite(Date.parse(row.time))
      &&new Date(row.time).toISOString()===row.time&&Date.parse(row.time)%3600000===0,'PROJECTION_HOUR');
    return Date.parse(row.time)>=Date.parse(b272At(0))&&Date.parse(row.time)<=Date.parse(b272At(120));
  }).map(row=>{
    const s=row?.sources?.waterLevel,meta=b272Meta(row);let series=null;
    if(meta&&b272SameSeries(row,row)===true){
      series=s.routing==='dmi-water-source-interpolation'
        ?[s.routing,s.sourceKeys,s.collections,s.modelRuns,s.routingMethod]
        :[s.entityId,s.collection,s.modelRun,s.gridDefinitionSha256,s.gridPoint];
    }
    return {time:row?.time,waterLevelCm:b272Finite(row?.waterLevelCm)?1:null,
      waterLevelTrendCm3h:b272Finite(row?.waterLevelTrendCm3h)?1:null,
      sources:{waterLevel:meta?{provider:'dmi',collection:meta.collection,collections:meta.collection.split('+'),
        modelRun:meta.runs[0],modelRuns:meta.runs,nativeValidTimes:meta.times,
        __b272SeriesSha256:series===null?null:rawSha(stable(series))}:null}};
  })};
}
// Pure bounded projection: inputs are DATA, never an admission or provenance repair.
export function projectB272WaterLevelSeries(records,scope,storedReferenceAt=null){
  b272Need(Array.isArray(records)&&records.length<=673&&typeof scope==='string'
    &&/^(PART_DIRECT_STORED|SOURCE_CONTINUITY_NORMAL_QUALIFIED|ZONE_CACHE_AFTER_ROUTING):(NATIONAL|FUR|BLAVAND)$/.test(scope),'PROJECTION_INPUT');
  b272Need(storedReferenceAt===null||b272Instant(storedReferenceAt)&&new Date(storedReferenceAt).toISOString()===storedReferenceAt
    &&Date.parse(storedReferenceAt)%3600000===0&&Date.parse(storedReferenceAt)<=Date.parse(b272At(0)),'PROJECTION_REFERENCE');
  const hours=Array.from({length:121},(_,h)=>({time:b272At(h),expectedRecordCount:records.length,basisPresent:0,basisMissing:0,
    storedTrendPresent:0,storedTrendMissing:0,futureBasisPresent:0,futureBasisMissing:0,
    sameStoredSeriesEndpointCount:0,seriesMismatchCount:0,metadataUnknownCount:0}));
  const runs=new Map();let metadataMissingCount=0;
  for(const rec of records){
    b272Need(object(rec)&&Array.isArray(rec.hourly)&&rec.hourly.length<=121,'PROJECTION_RECORD');
    const rows=new Map();
    for(const row of rec.hourly){const h=(Date.parse(row?.time)-Date.parse(b272At(0)))/3600000;
      b272Need(Number.isInteger(h)&&h>=0&&h<121&&row.time===b272At(h)&&!rows.has(h),'PROJECTION_HOUR');rows.set(h,row);}
    for(let h=0;h<121;h++){
      const out=hours[h],row=rows.get(h),future=rows.get(h+3),basis=b272Finite(row?.waterLevelCm),trend=b272Finite(row?.waterLevelTrendCm3h);
      out[basis?'basisPresent':'basisMissing']++;out[trend?'storedTrendPresent':'storedTrendMissing']++;
      out[b272Finite(future?.waterLevelCm)?'futureBasisPresent':'futureBasisMissing']++;
      if(basis&&b272Finite(future?.waterLevelCm)){const matched=b272SameSeries(row,future);
        out[matched===null?'metadataUnknownCount':matched?'sameStoredSeriesEndpointCount':'seriesMismatchCount']++;}
      if(!basis)continue;
      const meta=b272Meta(row);if(!meta){metadataMissingCount++;continue;}
      if(meta.runs.length>1)metadataMissingCount++; // Joined endpoints cannot be assigned to an individual run.
      for(const modelRun of meta.runs){const key=meta.collection+'|'+modelRun;
        if(!runs.has(key))runs.set(key,{collection:meta.collection,modelRun,selectedRowCount:0,selectedValidTimeStart:null,
          selectedValidTimeEnd:null,nativeValidTimeStart:null,nativeValidTimeEnd:null,nativeEndpointCount:0,basisCount:0,storedTrendCount:0});
        const run=runs.get(key);run.selectedRowCount++;run.basisCount++;if(trend)run.storedTrendCount++;
        if(meta.runs.length>1){run.nativeEndpointCount=null;run.nativeValidTimeStart=null;run.nativeValidTimeEnd=null;}
        for(const [value,lo,hi]of [[row.time,'selectedValidTimeStart','selectedValidTimeEnd'],
          ...(run.nativeEndpointCount===null?[]:meta.times.map(time=>[time,'nativeValidTimeStart','nativeValidTimeEnd']))]){
          if(run[lo]===null||Date.parse(value)<Date.parse(run[lo]))run[lo]=value;
          if(run[hi]===null||Date.parse(value)>Date.parse(run[hi]))run[hi]=value;}
        if(run.nativeEndpointCount!==null)run.nativeEndpointCount+=meta.times.length;
      }
    }
  }
  const complete=hours.filter(h=>records.length>0&&h.basisPresent===records.length),partial=hours.filter(h=>h.basisPresent>0&&h.basisMissing>0);
  return {scope,storedReferenceAt,recordCount:records.length,horizonStart:b272At(0),horizonEnd:b272At(120),publicHours:118,privateSupportHours:3,
    completeBasisFirst:complete[0]?.time??null,completeBasisLast:complete.at(-1)?.time??null,partialBasisLast:partial.at(-1)?.time??null,
    missingBasisFirst:hours.find(h=>h.basisMissing>0)?.time??null,modelRuns:[...runs].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([,v])=>v),
    tailHours:hours.slice(106),metadataMissingCount};
}
export async function auditB272WaterLevelBasis(options={}){
  let phase='SETUP',safeOutput=null,ctx;const owned=[];
  const report={kind:'PRIVATE_B272_WATERLEVEL_PROVENANCE_ONLY',sourceRun:B272_WATER_LEVEL_AUDIT.runId,sourceAttempt:'1',
    sourceHead:B272_WATER_LEVEL_AUDIT.sourceHead,datasetId:B272_WATER_LEVEL_AUDIT.datasetId,
    productionReferenceAt:b272At(0),privatePayloadLogged:false,reportComplete:false,scopes:[],unknowns:[]};
  async function own(directory,artifact=false){const real=await fs.realpath(directory),stat=await fs.lstat(directory,{bigint:true});
    b272Need(real===path.resolve(directory)&&stat.isDirectory()&&!stat.isSymbolicLink()
      &&(artifact?path.dirname(real)===await fs.realpath(os.tmpdir())&&path.basename(real).startsWith('rr-ordinary-completed-stage-')
        :inside(ctx.root,real)&&real!==ctx.root),'SCRATCH_OWNER');owned.push({real,dev:stat.dev,ino:stat.ino,birthtimeNs:stat.birthtimeNs});return real;}
  async function cleanup(){while(owned.length){const row=owned.at(-1),st=await fs.lstat(row.real,{bigint:true});
    b272Need(st.isDirectory()&&!st.isSymbolicLink()&&await fs.realpath(row.real)===row.real
      &&st.dev===row.dev&&st.ino===row.ino&&st.birthtimeNs===row.birthtimeNs,'CLEANUP_OWNER');
    await fs.rm(row.real,{recursive:true,force:false});owned.pop();}}
  try{
    b272Need(object(options)&&Object.keys(options).every(k=>['privateRoot','predecessorRoot','outputPath','repositoryRoot','fetchImpl','githubToken','masterSecret'].includes(k)),'MODE_INVALID');
    const {privateRoot,predecessorRoot,outputPath,repositoryRoot=REPOSITORY,fetchImpl=globalThis.fetch,
      githubToken=process.env.GITHUB_TOKEN,masterSecret=process.env.STAGED_PRIVATE_BUILD_MASTER_SECRET}=options;
    b272Need(typeof masterSecret==='string'&&masterSecret.length>=32&&typeof githubToken==='string'&&githubToken.length>0,'CREDENTIALS_REQUIRED');
    ctx=await context(privateRoot,repositoryRoot);safeOutput=await newOutput(ctx.root,outputPath);
    const requested=path.resolve(predecessorRoot),predecessor=await fs.realpath(requested),stat=await fs.lstat(requested);
    const temp=await fs.realpath(process.env.RUNNER_TEMP??os.tmpdir());
    b272Need(stat.isDirectory()&&!stat.isSymbolicLink()&&inside(temp,predecessor)&&predecessor!==temp
      &&!inside(ctx.root,predecessor)&&!inside(predecessor,ctx.root)&&!inside(ctx.repository,predecessor),'ARCHIVED_SOURCE_ROOT');
    await noSymlinks(temp,predecessor);
    phase='GENUINE_52D_READER';
    const fixedReaders=[['scripts/staged-private-production-runtime.mjs','d2dc355951de8eeafe717da55e9ac73bd5dc1388abada20d34a50401e6628436'],
      ['scripts/private-production-runtime-workflow.mjs','f2dbd4219c61b4f936acdf0baa3f553cf9dd699c221af250df9cbed64a7138fa'],
      ['scripts/private-production-runtime-bundle.mjs','2eeff25c6d6e769c7a5d9b414bfed574e0105e7cb24d0bd1578e7700781d5529']];
    for(const [file,hash]of fixedReaders){const p=await noSymlinks(predecessor,path.join(predecessor,file));
      b272Need(rawSha(await fs.readFile(p))===hash,'ARCHIVED_SOURCE_IDENTITY');}
    const load=async rel=>import(pathToFileURL(await noSymlinks(predecessor,path.join(predecessor,rel))).href);
    const [workflow,stage,bundle,forecast,water]=await Promise.all([load(fixedReaders[1][0]),load(fixedReaders[0][0]),load(fixedReaders[2][0]),
      load('scripts/lib/dmi-forecast-file.mjs'),load('scripts/lib/water-source-forecast-routing.mjs')]);
    const expected={...await workflow.buildPrivateRuntimeExpectation({repositoryRoot:predecessor,targetReferenceAt:b272At(0)}),
      datasetId:report.datasetId,productionReferenceAt:b272At(0),minimumReferenceAt:b272At(0)};
    const work=await own(await fs.mkdtemp(path.join(ctx.root,'b272-water-'))),bundlePath=path.join(work,'bundle');
    phase='FIXED_ARTIFACT';
    const base='https://api.github.com/repos/'+B272_WATER_LEVEL_AUDIT.repository,seen=new Set();let signed=null,metadataPinned=false;
    const exactMeta=new Set([base+'/actions/runs/42318718471/attempts/1',base+'/actions/runs/42318718471/attempts/1/jobs?per_page=100',
      base+'/actions/runs/42318718471/artifacts?per_page=100']);
    const fixedFetch=async(url,init)=>{
      const href=String(url);b272Need(!seen.has(href)&&init?.redirect==='manual','TRANSPORT_SCOPE');seen.add(href);
      const zip=href===base+'/actions/artifacts/13557835271/zip';
      b272Need(exactMeta.has(href)||(zip&&metadataPinned)||(signed!==null&&href===signed&&Object.keys(init.headers??{}).length===0),'TRANSPORT_SCOPE');
      const response=await fetchImpl(url,init);
      if(zip&&response.status===302)signed=response.headers.get('location');
      if(href.endsWith('/artifacts?per_page=100')&&response.status===200){
        const reader=response.body.getReader(),chunks=[];let count=0;
        try{for(;;){const p=await reader.read();if(p.done)break;count+=p.value.byteLength;b272Need(count<=4*1024*1024,'METADATA_BOUND');chunks.push(Buffer.from(p.value));}}
        finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
        const bytes=Buffer.concat(chunks);assertB272WaterLevelArtifactPins(JSON.parse(bytes));
        metadataPinned=true;const headers=new Headers(response.headers);headers.delete('content-encoding');
        headers.set('content-length',String(bytes.length));return new Response(bytes,{status:response.status,headers});
      }return response;
    };
    const {downloadOrdinaryCompletedStageArtifact}=await import('./ordinary-completed-stage-artifact.mjs');
    const artifact=await downloadOrdinaryCompletedStageArtifact({repository:B272_WATER_LEVEL_AUDIT.repository,
      runId:B272_WATER_LEVEL_AUDIT.runId,runAttempt:'1',sourceHead:B272_WATER_LEVEL_AUDIT.sourceHead,token:githubToken,fetchImpl:fixedFetch});
    await own(artifact.privateDirectory,true);
    b272Need(artifact.producer.conclusion==='success'&&artifact.artifact.id===B272_WATER_LEVEL_AUDIT.artifactId&&artifact.artifact.bytes===B272_WATER_LEVEL_AUDIT.artifactBytes
      &&artifact.artifact.digest===B272_WATER_LEVEL_AUDIT.artifactDigest,'ARTIFACT_PIN');
    phase='AUTHENTICATED_52D_OPEN';
    const restored=await withoutSavedAuditSecrets(()=>stage.openStagedPrivateProductionRuntime({inputPath:artifact.sealedPath,
      privateRoot:work,bundlePath,repositoryRoot:predecessor,expected,repository:B272_WATER_LEVEL_AUDIT.repository,
      runId:B272_WATER_LEVEL_AUDIT.runId,runAttempt:'1',sourceHead:B272_WATER_LEVEL_AUDIT.sourceHead,masterSecret}));
    b272Need(restored.restored===true&&restored.productionPointerUnchanged===true,'NORMAL_OPEN_REQUIRED');
    const verify=()=>bundle.verifyPrivateProductionRuntimeBundle({privateRoot:work,bundlePath,repositoryRoot:predecessor,expected});
    const verified=await verify(),file=verified.files.filter(x=>x.relativePath==='data/live/dmi-forecast-cache.json');
    b272Need(verified.verified===true&&verified.zoneCount===210&&verified.partCount===673&&file.length===1,'BUNDLE_IDENTITY');
    const forecastPath=await noSymlinks(bundlePath,path.join(bundlePath,'payload',file[0].relativePath));
    const index=await forecast.inspectDmiForecastFile(forecastPath);
    phase='WATER_METADATA';
    const zones=[],parts=[],localKeys={FUR:new Set(),BLAVAND:new Set()},partGroups={FUR:[],BLAVAND:[]},zoneGroups={FUR:[],BLAVAND:[]};
    b272Need(index.zones.size===210&&index.continuity?.metadata?.partCount===673&&index.continuity.entries.length===673,'FORECAST_INVENTORY');
    for(const [id,descriptor]of index.zones){const rec=await forecast.readDmiForecastRecord(index,descriptor),projection=b272ProjectionRecord(rec);zones.push(projection);
      const group=['DK-B05-16','DK-B05-17'].includes(id)?'FUR':id==='DK-B03-13'?'BLAVAND':null;
      if(group){zoneGroups[group].push(projection);for(const row of rec.hourly??[])for(const key of row?.sources?.waterLevel?.sourceKeys??[])
        if(typeof key==='string'&&key.length<=256)localKeys[group].add(key);}}
    let rawTotal=0,compressedTotal=0,lastId=null;const pack=index.continuity.metadata;
    b272Need(same(Object.keys(pack).sort(),['schemaVersion','kind','productionReferenceAt','partCount','rawBytes','compressedBytes'].sort())
      &&[1,2].includes(pack.schemaVersion)&&pack.kind==='PRIVATE_DMI_PART_HOURLY_CONTINUITY'
      &&b272Instant(pack.productionReferenceAt)&&new Date(pack.productionReferenceAt).toISOString()===pack.productionReferenceAt
      &&Date.parse(pack.productionReferenceAt)%3600000===0&&Date.parse(pack.productionReferenceAt)<=Date.parse(b272At(0)),'PART_MARKER');
    const {gunzip}=await import('node:zlib'),unzip=promisify(gunzip);
    for(const descriptor of index.continuity.entries){const entry=await forecast.readDmiForecastRecord(index,descriptor);
      b272Need(object(entry)&&same(Object.keys(entry).sort(),['partId','point','rawBytes','rawSha256','compressedBytes','compressedSha256','gzipBase64'].sort())
        &&Array.isArray(entry.point)&&entry.point.length===2&&entry.point.every(b272Finite)
        &&typeof entry.partId==='string'&&(lastId===null||entry.partId.localeCompare(lastId)>0)
        &&Number.isSafeInteger(entry.rawBytes)&&entry.rawBytes>=2&&entry.rawBytes<=8388608
        &&Number.isSafeInteger(entry.compressedBytes)&&entry.compressedBytes>=2&&entry.compressedBytes<=2097152
        &&/^[a-f0-9]{64}$/.test(entry.rawSha256??'')&&/^[a-f0-9]{64}$/.test(entry.compressedSha256??'')
        &&typeof entry.gzipBase64==='string'&&entry.gzipBase64.length<=Math.ceil(2097152/3)*4,'PART_ENTRY');
      lastId=entry.partId;rawTotal+=entry.rawBytes;compressedTotal+=entry.compressedBytes;assertDmiPartContinuityTotalSize(rawTotal,compressedTotal);
      const compressed=Buffer.from(entry.gzipBase64,'base64');b272Need(compressed.toString('base64')===entry.gzipBase64
        &&compressed.length===entry.compressedBytes&&rawSha(compressed)===entry.compressedSha256,'PART_COMPRESSED');
      const raw=await unzip(compressed,{maxOutputLength:8388608});b272Need(raw.length===entry.rawBytes&&rawSha(raw)===entry.rawSha256,'PART_RAW');
      const rec=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
      b272Need(same(Object.keys(rec).sort(),['schemaVersion','partId','point','hourly',...(pack.schemaVersion===2?['nativeCurrentOriginals']:[])].sort())
        &&rec.schemaVersion===pack.schemaVersion&&rec.partId===entry.partId&&same(rec.point,entry.point)
        &&Array.isArray(rec.hourly)&&rec.hourly.length===121&&rec.hourly.every((r,h)=>r?.time===new Date(Date.parse(pack.productionReferenceAt)+h*3600000).toISOString()),'PART_DOCUMENT');
      const projection=b272ProjectionRecord(rec);parts.push(projection);
      if(/^dk-b05-(16|17)-national-part-\d{2}$/.test(entry.partId))partGroups.FUR.push(projection);
      if(/^dk-b03-13-national-part-\d{2}$/.test(entry.partId))partGroups.BLAVAND.push(projection);
    }
    b272Need(rawTotal===pack.rawBytes&&compressedTotal===pack.compressedBytes,'PART_TOTAL');
    const sourcePack=await forecast.readDmiWaterSourceContinuity(index);
    const sourceMap=await water.unpackWaterSourceForecastContinuity(sourcePack,sourcePack?.productionReferenceAt??b272At(0));
    const sourceRows=[...sourceMap.values()],sources=sourceRows.map(b272ProjectionRecord);
    const sourceGroups=Object.fromEntries(Object.entries(localKeys).map(([k,keys])=>[k,sourceRows.flatMap((r,i)=>keys.has(r.sourceKey)?[sources[i]]:[])]));
    sourceMap.clear();
    for(const [scope,national,groups,storedReferenceAt]of [['PART_DIRECT_STORED',parts,partGroups,pack.productionReferenceAt],
      ['SOURCE_CONTINUITY_NORMAL_QUALIFIED',sources,sourceGroups,sourcePack?.productionReferenceAt??null],['ZONE_CACHE_AFTER_ROUTING',zones,zoneGroups,null]]){
      report.scopes.push(projectB272WaterLevelSeries(national,scope+':NATIONAL',storedReferenceAt));
      for(const target of ['FUR','BLAVAND'])report.scopes.push(projectB272WaterLevelSeries(groups[target],scope+':'+target,storedReferenceAt));
    }
    report.unknowns=['LOCAL_SOURCE scopes count the union of stored routed sourceKeys over121hours, not a newly routed zone.',
      'Missing or composite-unpairable metadata stays unknown; direct stored presence is not native-original admission.',
      'Joined multi-run native endpoints are not assigned across runs: native range and count stay null for that run group.',
      'Continuity is validated at its original stored H0; only unchanged timestamps on the fixed B272 axis are counted.',
      'Native endpoint count counts stored row endpoint occurrences, not unique downloaded assets.',
      'H118-H120 are private T+3 support; only H0-H117 are public forecast hours.'];
    if(sourcePack===null)report.unknowns.push('SOURCE_CONTINUITY_ABSENT');
    for(const target of ['FUR','BLAVAND'])if(localKeys[target].size===0)report.unknowns.push(target+'_STORED_SOURCE_SELECTION_UNAVAILABLE');
    phase='FINAL_BUNDLE_READBACK';const after=await verify();
    b272Need(after.bundleContentSha256===verified.bundleContentSha256&&same(after.files,verified.files),'BUNDLE_CHANGED');
    report.bundleContentSha256=verified.bundleContentSha256;report.fileSha256=file[0].sha256;report.fileBytes=file[0].bytes;
    report.limits={maximumHours:121,publicHours:118,privateSupportHours:3,reportMaximumBytes:131072};
    phase='OWNED_CLEANUP';await cleanup();report.reportComplete=true;
    b272Need(Buffer.byteLength(JSON.stringify(report))<=131072,'REPORT_BOUND');
    await fs.writeFile(safeOutput,JSON.stringify(report)+'\n',{flag:'wx',mode:0o600});return report;
  }catch(error){
    try{await cleanup();}catch{phase='OWNED_CLEANUP';}
    const refused={kind:'PRIVATE_B272_WATERLEVEL_PROVENANCE_REFUSED',reportComplete:false,privatePayloadLogged:false,
      scopes:[],unknowns:[phase,/^[A-Z0-9_]+$/.test(error?.b272Code??'')?error.b272Code:'READ_REFUSED']};
    if(safeOutput!==null)await fs.writeFile(safeOutput,JSON.stringify(refused)+'\n',{flag:'wx',mode:0o600});return refused;
  }
}


export const COMPACT_429_ARCHIVE_428 = Object.freeze({
  confirmation: 'READ-COMPACT-429-ARCHIVE-428-OVERLAP',
  ...COMPACT_429_SOURCE,
});
const COMPACT_OVERLAP_DISABLED_INPUTS = new Map([
  ...['include_raw_manifest', 'include_raw_file_presence', 'include_selected_current_preflight',
    'include_current_window_diagnostic', 'include_current586_endpoints', 'include_current586_cached_originals',
    'wam_raw_manifest_245_only', 'component_summary_only', 'water_level_voersaa_trace_20261101',
    'water_level_basis_272_only'].map(name => [name, false]),
  ...['raw_manifest_cache_key', 'progress_baseline_target_hour', 'raw_manifest_source',
    'component_summary_dataset_id', 'component_summary_reference_at'].map(name => [name, '']),
]);

async function verifySharedWeatherParts(candidates, fetchImpl, options) {
  const maximumReadBytesPerCopy = 150_000_000;
  const maximumPairs = 6;
  const policy = protectedApi.PROTECTED_PRIVATE_RUNTIME_POLICY;
  const deadline = AbortSignal.timeout(90_000);
  let attemptedBytes = 0;
  let pairs = 0;
  let verifiedBytes = 0;
  let unverifiedPairs = 0;
  for (const { bytes, sha256, paths } of candidates) {
    if (pairs >= maximumPairs || deadline.aborted) break;
    if (attemptedBytes + bytes > maximumReadBytesPerCopy) continue;
    pairs += 1;
    attemptedBytes += bytes;
    const reader = createR2PrivateRuntimeStorage({ ...options, bucketId: policy.bucketId,
      maximumObjectBytes: bytes, bucketCeilingBytes: PRIVATE_WEATHER_PUBLICATION_POLICY.bucketCeilingBytes,
      fetchImpl: (url, request) => {
        if (request?.method !== 'GET' || request.body !== undefined) fail('COMPACT_OVERLAP_READ_ONLY');
        return fetchImpl(url, { ...request, signal: deadline });
      },
    });
    const verify = async objectPath => {
      const actual = await reader.download(objectPath);
      return actual.length === bytes && crypto.createHash('sha256').update(actual).digest('hex') === sha256;
    };
    const results = await Promise.allSettled(paths.map(verify));
    if (results.every(result => result.status === 'fulfilled' && result.value === true)) verifiedBytes += bytes;
    else unverifiedPairs += 1;
  }
  return { pairs, verifiedBytes, unverifiedPairs };
}

async function readCompactArchiveBucketListing(fetchImpl, options) {
  const maximumListingBytes = 2_000_000;
  const pages = [];
  let listingBytes = 0;
  const storage = createLegacyCompactProgressR2({ ...options, async fetchImpl(url, request) {
    const target = new URL(url);
    if (request?.method !== 'GET' || request.body !== undefined
      || target.pathname !== `/${protectedApi.PROTECTED_PRIVATE_RUNTIME_POLICY.bucketId}`
      || target.searchParams.get('list-type') !== '2') fail('COMPACT_OVERLAP_READ_ONLY');
    const response = await fetchImpl(url, request);
    if (!response.ok) return response;
    const chunks = [];
    let pageBytes = 0;
    for await (const chunk of response.body) {
      pageBytes += chunk.byteLength;
      if (listingBytes + pageBytes > maximumListingBytes) fail('COMPACT_BUCKET_LISTING_BOUND');
      chunks.push(chunk);
    }
    const body = Buffer.concat(chunks, pageBytes);
    listingBytes += pageBytes;
    pages.push(body);
    return new Response(body, { status: response.status, headers: response.headers });
  } });
  const { usedBytes, objectCount } = await storage.bucketUsage();

  const objectSizes = new Map();
  let listedBytes = 0;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  for (const page of pages) {
    const xml = decoder.decode(page);
    if (/<!DOCTYPE|<!ENTITY/i.test(xml)) fail('COMPACT_BUCKET_LISTING_INVALID');
    for (const [, block] of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
      const keyFields = [...block.matchAll(/<Key>([\s\S]*?)<\/Key>/g)];
      const sizeFields = [...block.matchAll(/<Size>(0|[1-9][0-9]*)<\/Size>/g)];
      const key = keyFields[0]?.[1];
      const bytes = Number(sizeFields[0]?.[1]);
      if (keyFields.length !== 1 || sizeFields.length !== 1 || !key || objectSizes.has(key)
        || !Number.isSafeInteger(bytes)) fail('COMPACT_BUCKET_LISTING_INVALID');
      objectSizes.set(key, bytes);
      listedBytes += bytes;
    }
  }
  if (usedBytes !== listedBytes || objectCount !== objectSizes.size) fail('COMPACT_BUCKET_LISTING_INVALID');
  return { usedBytes, objectCount, objectSizes };
}

export async function inspectCompactArchiveBucket({ fetchImpl = globalThis.fetch, ...options } = {}) {
  const { usedBytes, objectCount, objectSizes } = await readCompactArchiveBucketListing(fetchImpl, options);
  const groups = new Map();
  const partCopies = new Map();
  const maximumPartBytes = protectedApi.PROTECTED_PRIVATE_RUNTIME_POLICY.maximumArchivePartBytes;
  const categories = Object.fromEntries(['weatherArchives', 'compactArchive', 'operationalEvidence', 'other']
    .map(name => [name, { objects: 0, bytes: 0 }]));
  for (const [key, bytes] of objectSizes) {
    const group = privateWeatherArchivePartGroup(key);
    let category = categories.other;
    if (group) {
      groups.set(group, (groups.get(group) ?? 0) + bytes);
      category = categories.weatherArchives;
      // A catalog can use a group hash as its name. Only a part's final
      // digest describes its stored bytes. Repeated parts in one group do
      // not show that the bytes exist in a separate archive.
      if (key.endsWith('.json.gz.part') && bytes > 0 && bytes <= maximumPartBytes) {
        const sha256 = privateWeatherArchivePartSha(key);
        const identity = `${sha256}:${bytes}`;
        const entry = partCopies.get(identity) ?? { bytes, sha256, copies: new Map() };
        entry.copies.set(group, key);
        partCopies.set(identity, entry);
      }
    } else if (key.startsWith('operational-evidence/compact-progress-preservation/v1/')) {
      category = categories.compactArchive;
    } else if (key.startsWith('operational-evidence/')) {
      category = categories.operationalEvidence;
    }
    category.objects += 1;
    category.bytes += bytes;
  }
  const sharedParts = [...partCopies.values()].filter(entry => entry.copies.size > 1);
  const additionalListedCopyBytes = sharedParts.reduce((total, entry) => total + (entry.copies.size - 1) * entry.bytes, 0);
  const sample = sharedParts.map(({ bytes, sha256, copies }) => ({ bytes, sha256, paths: [...copies.values()].slice(0, 2) }))
    .sort((left, right) => right.bytes - left.bytes || left.sha256.localeCompare(right.sha256));
  const verifiedParts = await verifySharedWeatherParts(sample, fetchImpl, options);
  return { usedBytes, objectCount, categories, weatherArchiveGroups: groups.size,
    largestWeatherArchiveGroupBytes: Math.max(0, ...groups.values()),
    sharedParts: { listedPartIdentities: sharedParts.length, additionalListedCopyBytes, ...verifiedParts } };
}

const HISTORICAL_PAIRED_EPOCHS = [
  { number: 159, run: 38877518847, job: 116899764278, target: '2026-10-16T09:00:00.000Z' },
  { number: 160, run: 38885455059, job: 116925602179, target: '2026-10-16T10:00:00.000Z' },
];
const EPOCH_CATALOG_BYTES = 1024 * 1024;
const epochCatalogSha = value => crypto.createHash('sha256').update(value).digest('hex');
const epochCatalogCanonical = value => Array.isArray(value) ? '[' + value.map(epochCatalogCanonical).join(',') + ']'
  : value !== null && typeof value === 'object' ? '{' + Object.keys(value).sort()
    .map(key => JSON.stringify(key) + ':' + epochCatalogCanonical(value[key])).join(',') + '}' : JSON.stringify(value);

function historicalEpochCatalogPins(pins) {
  if (!Array.isArray(pins) || pins.length !== HISTORICAL_PAIRED_EPOCHS.length) fail('HISTORICAL_EPOCH_SCOPE');
  return HISTORICAL_PAIRED_EPOCHS.map(({ target, ...expected }) => {
    const pin = pins.find(item => item?.number === expected.number);
    if (pin?.kind !== 'AUTHENTICATED_GH_HISTORICAL_WEATHER_EPOCH_LOCATOR_V1' || pin.attempt !== 1
      || Object.entries(expected).some(([key, value]) => pin[key] !== value)
      || ![target, target.replace('.000Z', 'Z')].includes(pin.target)
      || !/^[a-f0-9]{64}$/.test(pin.archiveId ?? '') || !/^[a-f0-9]{64}$/.test(pin.catalogSha256 ?? '')) {
      fail('HISTORICAL_EPOCH_SCOPE');
    }
    return { archiveId: pin.archiveId, catalogSha256: pin.catalogSha256, target, observedAt: pin.observedAt };
  });
}

function historicalEpochInventory(pin, compressed) {
  if (!Buffer.isBuffer(compressed) || compressed.length > EPOCH_CATALOG_BYTES
    || epochCatalogSha(compressed) !== pin.catalogSha256) fail('HISTORICAL_EPOCH_CATALOG_DIGEST');
  let catalog;
  try { catalog = JSON.parse(gunzipSync(compressed, { maxOutputLength: EPOCH_CATALOG_BYTES }).toString('utf8')); }
  catch { fail('HISTORICAL_EPOCH_CATALOG_INVALID'); }
  if (catalog?.schemaVersion !== 1 || catalog.kind !== 'RAVRADAR_WEATHER_STATE_EPOCH_ARCHIVE'
    || catalog.admission !== 'NO_ADMISSION' || catalog.archiveId !== pin.archiveId
    || catalog.targetReferenceAt !== pin.target || !catalog.source?.originalPointerRow
    || !Array.isArray(catalog.source.originalFileDigests) || !Array.isArray(catalog.originalBObjects)
    || !Array.isArray(catalog.bObjects) || catalog.bObjects.length !== catalog.originalBObjects.length
    || catalog.bObjects.length < 1 || catalog.bObjects.length > 8 || !Array.isArray(catalog.originalFiles)
    || !Array.isArray(catalog.files) || catalog.files.length !== WEATHER_STATE_EPOCH_PUBLIC_FILES.length + 1
    || catalog.originalFiles.length !== catalog.files.length) {
    fail('HISTORICAL_EPOCH_CATALOG_INVALID');
  }
  const { schemaVersion, kind, admission, targetReferenceAt, source, originalBObjects, originalFiles } = catalog;
  if (epochCatalogSha(epochCatalogCanonical({ schemaVersion, kind, admission, targetReferenceAt,
    source, originalBObjects, originalFiles })) !== pin.archiveId) fail('HISTORICAL_EPOCH_CATALOG_IDENTITY');

  const catalogKey = 'bundles/sha256/' + pin.archiveId + '.json.gz';
  const parts = [];
  const selectPart = (path, sha256, bytes) => {
    const index = String(parts.length).padStart(3, '0');
    if (!/^[a-f0-9]{64}$/.test(sha256 ?? '') || !Number.isSafeInteger(bytes) || bytes < 1
      || bytes > protectedApi.PROTECTED_PRIVATE_RUNTIME_POLICY.maximumArchivePartBytes
      || path !== 'bundles/sha256/' + pin.archiveId + '/part-' + index + '-' + sha256 + '.json.gz.part') {
      fail('HISTORICAL_EPOCH_PART_INVALID');
    }
    parts.push({ path, sha256, bytes });
  };
  for (const [index, row] of catalog.bObjects.entries()) {
    const { archivedObjectPath, localFile, ...original } = row ?? {};
    if (!isDeepStrictEqual(original, originalBObjects[index]) || original.index !== index
      || localFile !== 'original-b-' + String(index).padStart(3, '0') + '.part') fail('HISTORICAL_EPOCH_PART_INVALID');
    selectPart(archivedObjectPath, original.objectSha256, original.objectBytes);
  }
  const roleFiles = { checkpoint: [], publicSnapshot: [] };
  for (const [index, file] of catalog.files.entries()) {
    const { localFile, encoding, chunks, ...original } = file ?? {};
    const role = original.role === 'checkpoint' ? 'checkpoint' : 'publicSnapshot';
    if (!isDeepStrictEqual(original, originalFiles[index]) || !['checkpoint', 'public-snapshot'].includes(original.role)
      || localFile !== 'original-file-' + String(index).padStart(3, '0') + '.bin'
      || encoding !== 'GZIP_CHUNKS_OF_EXACT_ORIGINAL_BYTES' || !Array.isArray(chunks)
      || chunks.length < 1 || chunks.length > 24) fail('HISTORICAL_EPOCH_PART_INVALID');
    roleFiles[role].push(original);
    let bytes = 0;
    for (const chunk of chunks) {
      if (!Number.isSafeInteger(chunk?.rawBytes) || chunk.rawBytes < 1 || chunk.rawBytes > 24 * 1024 * 1024
        || !/^[a-f0-9]{64}$/.test(chunk.rawSha256 ?? '')) fail('HISTORICAL_EPOCH_PART_INVALID');
      bytes += chunk.rawBytes;
      selectPart(chunk.objectPath, chunk.sha256, chunk.bytes);
    }
    if (original.bytes !== bytes || !/^[a-f0-9]{64}$/.test(original.sha256 ?? '')) fail('HISTORICAL_EPOCH_PART_INVALID');
  }
  if (roleFiles.checkpoint.length !== 1 || roleFiles.checkpoint[0].relativePath !== 'original-S.json'
    || !isDeepStrictEqual(roleFiles.publicSnapshot.map(row => row.relativePath).sort(), [...WEATHER_STATE_EPOCH_PUBLIC_FILES].sort())) fail('HISTORICAL_EPOCH_PART_INVALID');
  return { source, originalBObjects, roleFiles, parts, catalogKey, catalogBytes: compressed.length };
}

function matchingHistoricalEpochPartSizes(first, second) {
  const matches = new Map(second.map(part => [part.sha256 + ':' + part.bytes, part.bytes]));
  const distinct = new Set(first.map(part => part.sha256 + ':' + part.bytes));
  return [...distinct].flatMap(identity => matches.has(identity) ? [matches.get(identity)] : []);
}

function summarizeHistoricalEpochParts(archives, objectSizes) {
  const sizeMatches = part => objectSizes.get(part.path) === part.bytes;
  const summarize = archive => ({ catalogSizeMatches: objectSizes.get(archive.catalogKey) === archive.catalogBytes,
    parts: archive.parts.length, sizeMatches: archive.parts.filter(sizeMatches).length,
    missing: archive.parts.filter(part => !objectSizes.has(part.path)).length,
    sizeMismatches: archive.parts.filter(part => objectSizes.has(part.path) && !sizeMatches(part)).length });
  const totals = (first, second) => {
    const sizes = matchingHistoricalEpochPartSizes(first, second);
    return { parts: sizes.length, bytes: sizes.reduce((sum, bytes) => sum + bytes, 0) };
  };
  const [first, second] = archives;
  const firstSource = first.source, secondSource = second.source;
  return { status: 'HISTORICAL_PAIRED_EPOCH_CATALOGS_CHECKED',
    originals: { sourceMatches: isDeepStrictEqual(firstSource, secondSource),
      bundleMatches: isDeepStrictEqual(first.originalBObjects, second.originalBObjects)
        && isDeepStrictEqual(firstSource.originalFileDigests, secondSource.originalFileDigests),
      checkpointMatches: firstSource.checkpointVersion === secondSource.checkpointVersion
        && firstSource.checkpointDocumentKey === secondSource.checkpointDocumentKey
        && isDeepStrictEqual(first.roleFiles.checkpoint, second.roleFiles.checkpoint),
      publicSnapshotMatches: isDeepStrictEqual(first.roleFiles.publicSnapshot, second.roleFiles.publicSnapshot)
        && isDeepStrictEqual(firstSource.publicPackReference, secondSource.publicPackReference) },
    archive159: summarize(first), archive160: summarize(second),
    sharedCatalogParts: totals(first.parts, second.parts),
    sharedListedParts: totals(first.parts.filter(sizeMatches), second.parts.filter(sizeMatches)) };
}

async function loadHistoricalPairedEpochCatalogs(pins, fetchImpl, options, allowAbsent = false) {
  const exact = historicalEpochCatalogPins(pins);
  if (exact[0].archiveId === exact[1].archiveId) fail('HISTORICAL_EPOCH_SCOPE');
  const bucketId = protectedApi.PROTECTED_PRIVATE_RUNTIME_POLICY.bucketId;
  const keys = new Map(exact.map(pin => ['bundles/sha256/' + pin.archiveId + '.json.gz', pin]));
  const { hasR2MissingObjectCode } = await import('./lib/operational-evidence-r2-slots.mjs');
  const absent = new Set();
  const reader = createR2PrivateReadDenialStorage({ ...options, bucketId, maximumObjectBytes: EPOCH_CATALOG_BYTES,
    bucketCeilingBytes: PRIVATE_WEATHER_PUBLICATION_POLICY.bucketCeilingBytes,
    async fetchImpl(url, request) {
      const target = new URL(url);
      const objectKey = target.pathname.slice(bucketId.length + 2);
      if (request?.method !== 'GET' || request.body !== undefined || target.search
        || !target.pathname.startsWith('/' + bucketId + '/') || !keys.has(objectKey)) fail('HISTORICAL_EPOCH_READ_ONLY');
      const response = await fetchImpl(url, request);
      if (allowAbsent && await hasR2MissingObjectCode(response)) absent.add(objectKey);
      return response;
    },
  });
  const archives = [];
  for (const [key, pin] of keys) {
    let bytes;
    try { bytes = await reader.download(key); }
    catch (error) {
      if (!absent.has(key)) throw error;
      archives.push(null);
      continue;
    }
    const archive = historicalEpochInventory(pin, bytes);
    if (!(await reader.anonymousReadDenial(key)).denied) fail('HISTORICAL_EPOCH_CATALOG_PRIVACY');
    archives.push({ ...archive, pin });
  }
  return archives;
}

async function retirePinnedHistoricalEpochs(pins, env, readOnly, signal) {
  const { createPrivateWeatherUploadReservationR2, decodePrivateWeatherArchiveReservation } =
    await import('./lib/operational-evidence-r2-slots.mjs');
  const { decodePrivateWeatherPointerRow } = await import('./lib/private-weather-runtime-retirement.mjs');
  const { retireHistoricalEpochPair } = await import('./lib/historical-paired-weather-epoch-keeper.mjs');
  const { documentRequest } = protectedApi.createProtectedPrivateRuntimeClients({ storageBackend: 'r2', fetchImpl: readOnly });
  const reservation = createPrivateWeatherUploadReservationR2({ fetchImpl: readOnly });
  const policy = protectedApi.PROTECTED_PRIVATE_RUNTIME_POLICY;
  const query = `?document_key=eq.${encodeURIComponent(policy.documentKey)}&select=document_key,payload,version&limit=2`;
  async function github(suffix) {
    const response = await readOnly(`https://api.github.com/repos/${HISTORICAL_CATALOG_REPOSITORY}${suffix}`, {
      method: 'GET', redirect: 'error', headers: { Accept: 'application/vnd.github+json',
        Authorization: 'Bearer ' + env.GITHUB_TOKEN, 'Cache-Control': 'no-cache' },
    });
    if (!response.ok) fail('HISTORICAL_EPOCH_RETIREMENT_PROTECTION_UNVERIFIED');
    return historicalCatalogJson(response.body, 128 * 1024);
  }
  async function readProtectedPaths() {
    const [main, rows, journal] = await Promise.all([
      github('/git/ref/heads/main'), documentRequest(query, { method: 'GET', cache: 'no-store', redirect: 'error' }, 'read'),
      reservation.read(),
    ]);
    const pointer = decodePrivateWeatherPointerRow(rows);
    const previousReference = Date.parse(pointer?.payload.previous?.productionReferenceAt);
    if (main?.ref !== env.GITHUB_REF || main.object?.sha !== env.GITHUB_SHA || !Number.isFinite(previousReference)
      || pins.some(({ target }) => previousReference <= Date.parse(target))) {
      fail('HISTORICAL_EPOCH_RETIREMENT_PROTECTION_UNVERIFIED');
    }
    const live = [pointer.payload.current, pointer.payload.previous].flatMap(descriptor =>
      [descriptor.objectPath, ...(descriptor.objects ?? []).map(object => object.objectPath)].filter(Boolean));
    const pending = journal ? decodePrivateWeatherArchiveReservation(journal.bytes).objects : [];
    return [...live, ...pending.map(object => object.path)];
  }
  const readers = await github('/actions/workflows/read-paired-weather-epoch-catalogs.yml/runs?status=in_progress&per_page=1');
  if (readers.total_count !== 0 || !Array.isArray(readers.workflow_runs) || readers.workflow_runs.length !== 0) {
    fail('HISTORICAL_EPOCH_RETIREMENT_READER_ACTIVE');
  }
  const archives = await loadHistoricalPairedEpochCatalogs(pins, readOnly, {}, true);
  if (archives.every(Boolean)) {
    const summary = summarizeHistoricalEpochParts(archives, new Map());
    const { parts, bytes } = HISTORICAL_KEEPER_RESTORE_PROOF;
    if (!Object.values(summary.originals).every(Boolean) || summary.sharedCatalogParts.parts !== parts
      || summary.sharedCatalogParts.bytes !== bytes || archives.some(archive => archive.parts.length !== parts)) {
      fail('HISTORICAL_EPOCH_PRODUCER_UNVERIFIED');
    }
  }
  return retireHistoricalEpochPair({ pins: historicalEpochCatalogPins(pins), archives, readProtectedPaths,
    listObjects: async () => (await readCompactArchiveBucketListing(readOnly, {})).objectSizes,
    fetchImpl: (url, options) => fetch(url, { ...options, signal }),
  });
}

export async function auditHistoricalPairedEpochCatalogs({ pins, checkKeeper = false, keeperSlot = 'smallest',
  fetchImpl = globalThis.fetch, ...options } = {}) {
  const archives = await loadHistoricalPairedEpochCatalogs(pins, fetchImpl, options);
  const { objectSizes } = await readCompactArchiveBucketListing(fetchImpl, options);
  const summary = summarizeHistoricalEpochParts(archives, objectSizes);
  if (!checkKeeper) return summary;

  const { selectHistoricalEpochKeeperParts, historicalEpochKeeperSelectionSha256 } =
    await import('./lib/historical-paired-weather-epoch-keeper.mjs');
  const parts = selectHistoricalEpochKeeperParts(archives, keeperSlot);
  const bucketId = protectedApi.PROTECTED_PRIVATE_RUNTIME_POLICY.bucketId;
  let expires = false;
  for (const { key, primary } of parts) {
    let expirationHeaderPresent;
    const reader = createR2PrivateReadDenialStorage({ ...options, bucketId, maximumObjectBytes: primary.bytes,
      bucketCeilingBytes: PRIVATE_WEATHER_PUBLICATION_POLICY.bucketCeilingBytes,
      async fetchImpl(url, request) {
        const target = new URL(url);
        if (request?.method !== 'GET' || request.body !== undefined || target.search
          || target.pathname !== '/' + bucketId + '/' + key || !new Headers(request.headers).has('authorization')) {
          fail('HISTORICAL_EPOCH_READ_ONLY');
        }
        const response = await fetchImpl(url, request);
        expirationHeaderPresent = response.headers.has('x-amz-expiration');
        return response;
      },
    });
    const body = await reader.download(key);
    if (body.length !== primary.bytes || crypto.createHash('sha256').update(body).digest('hex') !== primary.sha256
      || typeof expirationHeaderPresent !== 'boolean') fail('HISTORICAL_EPOCH_KEEPER_READBACK');
    expires ||= expirationHeaderPresent;
  }

  const [first, second] = archives.map(archive => archive.parts.filter(part => objectSizes.get(part.path) === part.bytes));
  return { ...summary, keeper: { bytes: parts.reduce((bytes, { primary }) => bytes + primary.bytes, 0),
    parts: parts.length, keeperSlot, selectionSha256: historicalEpochKeeperSelectionSha256(parts),
    expirationHeaderPresent: expires },
    sharedListedPartSizesLargestFirst: matchingHistoricalEpochPartSizes(first, second).sort((a, b) => b - a) };
}

export function auditHistoricalKeeperLifecycle(options) {
  const prefix = sharedWeatherEpochPartPath('0'.repeat(64)).split('/part-')[0] + '/';
  return auditWeatherArchiveLifecycle(options, prefix);
}

export function auditCompactArchiveLifecycle({ snapshotKey, accountId, token, fetchImpl }) {
  const profile = COMPACT_PROGRESS_ARCHIVES.find(archive => archive.snapshotKey === snapshotKey);
  if (!profile || profile === LEGACY_COMPACT_PROGRESS_ARCHIVE) fail('COMPACT_ARCHIVE_LIFECYCLE_SCOPE');
  // The archive writer separately requires signed object responses without an expiry header.
  return auditWeatherArchiveLifecycle({ accountId, token, fetchImpl, expirationHeaderPresent: false },
    profile.prefix + '/', profile.diagnosticPrefix + '_STORAGE_CLASS_TRANSITION_PRESENT');
}


async function auditWeatherArchiveLifecycle({ accountId, token, expirationHeaderPresent,
  fetchImpl = globalThis.fetch }, groupPrefix, storageTransitionStatus = null) {
  const requireStandard = storageTransitionStatus !== null;
  if (typeof expirationHeaderPresent !== 'boolean') fail('HISTORICAL_EPOCH_KEEPER_READBACK');
  if (!/^[a-f0-9]{32}$/.test(accountId ?? '') || typeof token !== 'string' || !token || /[\r\n]/.test(token)) {
    fail('HISTORICAL_EPOCH_LIFECYCLE_ACCESS');
  }
  const bucket = protectedApi.PROTECTED_PRIVATE_RUNTIME_POLICY.bucketId;
  const url = 'https://api.cloudflare.com/client/v4/accounts/' + accountId + '/r2/buckets/' + bucket + '/lifecycle';
  const unverified = (reason, httpStatus = null) =>
    ({ status: 'HISTORICAL_EPOCH_LIFECYCLE_UNVERIFIED', httpStatus, reason });
  let response;
  try {
    response = await fetchImpl(url, {
      method: 'GET', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(15_000),
      headers: { Authorization: 'Bearer ' + token, 'cf-r2-jurisdiction': 'eu' },
    });
  } catch {
    return unverified('REQUEST_FAILED');
  }
  const { status: httpStatus } = response;
  if (httpStatus !== 200) {
    await response.body?.cancel().catch(() => {});
    return unverified('HTTP_STATUS', httpStatus);
  }

  let text;
  try { text = await historicalCatalogText(response.body, 1024 * 1024); }
  catch { return unverified('BODY_UNREADABLE', httpStatus); }
  let body;
  try { body = JSON.parse(text); }
  catch { return unverified('INVALID_JSON', httpStatus); }
  if (body?.success !== true || !Array.isArray(body.errors) || body.errors.length
    || !body.result || typeof body.result !== 'object' || Array.isArray(body.result)) {
    return unverified('INVALID_ENVELOPE', httpStatus);
  }
  const { rules } = body.result;
  if (!Array.isArray(rules)) return unverified('RULES_UNAVAILABLE', httpStatus);
  if (!rules.every(rule => {
    const conditions = rule?.conditions;
    return typeof rule?.enabled === 'boolean' && conditions && typeof conditions === 'object'
      && !Array.isArray(conditions)
      && Object.entries(conditions).every(([key, value]) => key === 'prefix' && typeof value === 'string')
      && (!Object.hasOwn(rule, 'deleteObjectsTransition') || typeof rule.deleteObjectsTransition?.condition === 'object'
        && rule.deleteObjectsTransition.condition !== null)
      && (!requireStandard || !Object.hasOwn(rule, 'storageClassTransitions')
        || Array.isArray(rule.storageClassTransitions) && rule.storageClassTransitions.every(transition =>
          ['Standard', 'InfrequentAccess'].includes(transition?.storageClass)
          && ['Age', 'Date'].includes(transition.condition?.type)));
  })) {
    return unverified('INVALID_RULE', httpStatus);
  }
  const applies = rule => {
    // Wrangler sends an empty conditions object for rules applying to every object.
    const prefix = rule.conditions.prefix ?? '';
    return rule.enabled && (groupPrefix.startsWith(prefix) || prefix.startsWith(groupPrefix));
  };
  if (requireStandard && rules.some(rule => applies(rule)
    && rule.storageClassTransitions?.some(transition => transition.storageClass === 'InfrequentAccess'))) {
    return { status: storageTransitionStatus };
  }
  const couldExpireKeeper = rules.some(rule => applies(rule) && Object.hasOwn(rule, 'deleteObjectsTransition'));
  const status = couldExpireKeeper || expirationHeaderPresent ? 'HISTORICAL_EPOCH_KEEPER_EXPIRATION_PRESENT'
    : 'HISTORICAL_EPOCH_KEEPER_EXPIRATION_CLEAR';
  return { status, couldExpireKeeper, expirationHeaderPresent, rules: rules.length };
}

const HISTORICAL_CATALOG_REPOSITORY = 'jakobjorgensen82-commits/RavRadar';
const HISTORICAL_CATALOG_WORKFLOW = '.github/workflows/read-paired-weather-epoch-catalogs.yml';
const HISTORICAL_KEEPER_WORKFLOW = '.github/workflows/store-one-paired-weather-epoch-part.yml';
const HISTORICAL_KEEPER_RESTORE_PROOF = Object.freeze({ run: 47858242784, job: 146764965550,
  head: 'f0f7ce3dc0bdb02045cbadd4c82ab5d64f897247', parts: 24, bytes: 223439637 });
const HISTORICAL_PRODUCER_HEADS = ['75a94010112e4a40996ba6d426c6e38e936d93ec', 'dd4efe3346d3569323b8b19902b5f6d86452eec6'];

async function historicalCatalogText(stream, maximum) {
  const chunks = [];
  let bytes = 0;
  if (!stream) fail('HISTORICAL_EPOCH_RECEIPT_INVALID');
  for await (const chunk of stream) {
    bytes += chunk.length;
    if (bytes > maximum) fail('HISTORICAL_EPOCH_RECEIPT_INVALID');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function historicalCatalogJson(stream, maximum) {
  const text = await historicalCatalogText(stream, maximum);
  try { return JSON.parse(text); }
  catch { fail('HISTORICAL_EPOCH_RECEIPT_INVALID'); }
}

async function readHistoricalProducerLocators(env) {
  const extract = (log, name) => {
    const values = new Set([...log.matchAll(new RegExp('\\s' + name + ':[ \\t]*([a-f0-9]{64})[ \\t\\r]*$', 'gm'))]
      .map(match => match[1]));
    if (values.size !== 1) fail('HISTORICAL_EPOCH_RECEIPT_INVALID');
    return values.values().next().value;
  };
  const rows = [];
  for (const { run, job, target } of HISTORICAL_PAIRED_EPOCHS) {
    const { stdout } = await runLocalReader('gh', ['run', 'view', String(run), '--repo', HISTORICAL_CATALOG_REPOSITORY,
      '--job', String(job), '--log'], {
      env: { PATH: env.PATH, GH_TOKEN: env.GITHUB_TOKEN, GH_PROMPT_DISABLED: '1', GH_PAGER: 'cat' },
      encoding: 'utf8', timeout: 20_000, maxBuffer: 8 * 1024 * 1024,
    });
    rows.push({ runId: String(run), jobId: job, targetReferenceAt: target,
      archiveId: extract(stdout, 'RAVRADAR_WEATHER_STATE_EPOCH_ARCHIVE_ID'),
      archiveCatalogSha256: extract(stdout, 'RAVRADAR_WEATHER_STATE_EPOCH_ARCHIVE_CATALOG_SHA256') });
  }
  return rows;
}

async function verifyHistoricalKeeperRestore(get) {
  const { run, job, head } = HISTORICAL_KEEPER_RESTORE_PROOF;
  const [proofRun, proofJob] = await Promise.all([get('/actions/runs/' + run + '/attempts/1'), get('/actions/jobs/' + job)]);
  const steps = proofJob?.steps?.filter(step => step.name === 'Verify both complete archives in isolated runner storage');
  if (proofRun?.id !== run || proofRun.repository?.full_name !== HISTORICAL_CATALOG_REPOSITORY
    || proofRun.path !== HISTORICAL_CATALOG_WORKFLOW || proofRun.head_sha !== head || proofRun.head_branch !== 'main'
    || proofRun.run_attempt !== 1 || proofRun.event !== 'workflow_dispatch' || proofRun.conclusion !== 'success'
    || proofRun.status !== 'completed' || proofJob?.id !== job || proofJob.run_id !== run || proofJob.head_sha !== head
    || proofJob.run_attempt !== 1 || proofJob.name !== 'Read or restore two pinned historical weather archives'
    || proofJob.status !== 'completed' || proofJob.conclusion !== 'success' || steps?.length !== 1
    || steps[0].conclusion !== 'success' || !Number.isFinite(Date.parse(steps[0].completed_at))) {
    fail('HISTORICAL_EPOCH_PRODUCER_UNVERIFIED');
  }
}

const PHYSICAL_KEEPER_RESTORE_STATUS = 'HISTORICAL_PAIRED_EPOCH_PHYSICAL_KEEPER_RESTORES_VERIFIED';

export function historicalPhysicalKeeperRestoreSelection(log, keeperSlot) {
  const match = /^largest-([1-3])$/.exec(keeperSlot);
  if (!match || typeof log !== 'string' || Buffer.byteLength(log) > 1024 * 1024) {
    fail('HISTORICAL_EPOCH_RETIREMENT_PROOF_INVALID');
  }
  const durableMarker = /\sHISTORICAL_PAIRED_EPOCH_DURABLE_LOCATORS_AUTHORIZED[ \t\r]*$/gm;
  if ([...log.matchAll(durableMarker)].length !== 1) fail('HISTORICAL_EPOCH_RETIREMENT_PROOF_INVALID');
  const prefix = '{"status":"' + PHYSICAL_KEEPER_RESTORE_STATUS + '",';
  const lines = log.split('\n').filter(line => line.includes(prefix));
  if (lines.length !== 1) fail('HISTORICAL_EPOCH_RETIREMENT_PROOF_INVALID');
  const body = lines[0].slice(lines[0].indexOf(prefix)).trimEnd();
  if (Buffer.byteLength(body) > 1024) fail('HISTORICAL_EPOCH_RETIREMENT_PROOF_INVALID');
  let result;
  try { result = JSON.parse(body); }
  catch { fail('HISTORICAL_EPOCH_RETIREMENT_PROOF_INVALID'); }
  const count = Number(match[1]);
  if (result?.status !== PHYSICAL_KEEPER_RESTORE_STATUS || result.keeperSlot !== keeperSlot
    || result.restoredArchives !== 2 || result.sharedParts !== count || result.simulatedPrimaryAbsences !== 2 * count
    || result.newSharedObjectVerified !== true || !/^[a-f0-9]{64}$/.test(result.selectionSha256 ?? '')) {
    fail('HISTORICAL_EPOCH_RETIREMENT_PROOF_INVALID');
  }
  return result.selectionSha256;
}

async function verifyHistoricalPhysicalKeeperRestore(get, env, runId, keeperSlot) {
  const run = await get('/actions/runs/' + runId + '/attempts/1');
  if (String(run?.id) !== runId || run.repository?.full_name !== HISTORICAL_CATALOG_REPOSITORY
    || run.head_repository?.full_name !== HISTORICAL_CATALOG_REPOSITORY
    || run.path !== HISTORICAL_CATALOG_WORKFLOW || run.head_sha !== env.GITHUB_SHA || run.head_branch !== 'main'
    || run.event !== 'workflow_dispatch' || run.run_attempt !== 1 || run.status !== 'completed' || run.conclusion !== 'success') {
    fail('HISTORICAL_EPOCH_RETIREMENT_PROOF_INVALID');
  }
  const jobs = await get('/actions/runs/' + runId + '/attempts/1/jobs?per_page=100');
  const job = jobs?.jobs?.[0];
  const steps = job?.steps?.filter(step => step.name === 'Verify both complete archives in isolated runner storage');
  if (jobs?.total_count !== 1 || jobs.jobs?.length !== 1 || !Number.isSafeInteger(job?.id) || job.id < 1
    || String(job.run_id) !== runId || job.head_sha !== env.GITHUB_SHA || job.run_attempt !== 1
    || job.name !== 'Read or restore two pinned historical weather archives'
    || job.status !== 'completed' || job.conclusion !== 'success' || steps?.length !== 1 || steps[0].conclusion !== 'success') {
    fail('HISTORICAL_EPOCH_RETIREMENT_PROOF_INVALID');
  }
  const { stdout } = await runLocalReader('gh', ['run', 'view', runId, '--repo', HISTORICAL_CATALOG_REPOSITORY,
    '--job', String(job.id), '--log'], {
    env: { PATH: env.PATH, GH_TOKEN: env.GITHUB_TOKEN, GH_PROMPT_DISABLED: '1', GH_PAGER: 'cat' },
    encoding: 'utf8', timeout: 20_000, maxBuffer: 1024 * 1024,
  });
  return historicalPhysicalKeeperRestoreSelection(stdout, keeperSlot);
}

// This digest pins the two producer receipts captured while GitHub still hosted them.
const HISTORICAL_CATALOG_LOCATORS_RECEIPT_SHA256 =
  'a45206f0a13011e2a9f113236c7f2af850ac239dbdd148515369476e30a22fca';

export function readHistoricalCatalogLocatorReceipt(encoded) {
  if (typeof encoded !== 'string' || encoded.length === 0 || encoded.length > 5_464) {
    fail('HISTORICAL_EPOCH_LOCATORS_INVALID');
  }
  const bytes = Buffer.from(encoded, 'base64');
  if (bytes.length > 4096 || bytes.toString('base64') !== encoded
    || epochCatalogSha(bytes) !== HISTORICAL_CATALOG_LOCATORS_RECEIPT_SHA256) {
    fail('HISTORICAL_EPOCH_LOCATORS_INVALID');
  }
  let receipt;
  try { receipt = JSON.parse(bytes.toString('utf8')); }
  catch { fail('HISTORICAL_EPOCH_LOCATORS_INVALID'); }
  const { retainedArchives, fullRestoreRun, fullRestoreJob } = receipt;
  if (receipt.schema !== 'ravradar-private-historical-epoch-locator-escrow-v1'
    || receipt.repository !== HISTORICAL_CATALOG_REPOSITORY
    || fullRestoreRun !== HISTORICAL_KEEPER_RESTORE_PROOF.run || fullRestoreJob !== HISTORICAL_KEEPER_RESTORE_PROOF.job
    || !Array.isArray(retainedArchives) || retainedArchives.length !== HISTORICAL_PAIRED_EPOCHS.length) {
    fail('HISTORICAL_EPOCH_LOCATORS_INVALID');
  }
  return HISTORICAL_PAIRED_EPOCHS.map(({ number, run, job, target }, index) => {
    const row = retainedArchives[index];
    const elapsed = Date.parse(row?.observedAt) - Date.parse(target);
    if (row?.number !== number || row.runId !== String(run) || row.jobId !== job || row.targetReferenceAt !== target
      || row.head !== HISTORICAL_PRODUCER_HEADS[index] || !Number.isFinite(elapsed) || elapsed < 0 || elapsed > 90 * 60 * 1000
      || new Date(row.observedAt).toISOString().replace('.000Z', 'Z') !== row.observedAt) {
      fail('HISTORICAL_EPOCH_LOCATORS_INVALID');
    }
    const { runId, jobId, targetReferenceAt, archiveId, archiveCatalogSha256 } = row;
    const observedAt = new Date(row.observedAt).toISOString();
    return { runId, jobId, targetReferenceAt, archiveId, archiveCatalogSha256, observedAt };
  });
}

async function authorizeHistoricalCatalogRead(env, markers, keeper, keeperSlot, useDurableLocators, retirementProofRun) {
  if (!env.GITHUB_TOKEN || ['RAVRADAR_R2_ACCOUNT_ID', 'RAVRADAR_R2_ACCESS_KEY_ID', 'RAVRADAR_R2_SECRET_ACCESS_KEY']
    .some(name => env[name])) fail('HISTORICAL_EPOCH_SCOPE');
  const extracted = useDurableLocators ? readHistoricalCatalogLocatorReceipt(env.RAVRADAR_HISTORICAL_WEATHER_ARCHIVE_LOCATORS)
    : await readHistoricalProducerLocators(env);
  if (!Array.isArray(extracted) || extracted.length !== HISTORICAL_PAIRED_EPOCHS.length) fail('HISTORICAL_EPOCH_SCOPE');
  const pins = HISTORICAL_PAIRED_EPOCHS.map(({ number, run, job, target }, index) => {
    const row = extracted[index];
    const expectedKeys = 'archiveCatalogSha256,archiveId,jobId,' + (useDurableLocators ? 'observedAt,' : '') + 'runId,targetReferenceAt';
    if (!row || Object.keys(row).sort().join(',') !== expectedKeys
      || row.runId !== String(run) || row.jobId !== job || row.targetReferenceAt !== target) fail('HISTORICAL_EPOCH_SCOPE');
    return { kind: 'AUTHENTICATED_GH_HISTORICAL_WEATHER_EPOCH_LOCATOR_V1', number, run, job, target, attempt: 1,
      archiveId: row.archiveId, catalogSha256: row.archiveCatalogSha256, observedAt: row.observedAt };
  });
  const exact = historicalEpochCatalogPins(pins);
  if (exact[0].archiveId === exact[1].archiveId) fail('HISTORICAL_EPOCH_SCOPE');
  const get = async suffix => {
    const response = await fetch('https://api.github.com/repos/' + HISTORICAL_CATALOG_REPOSITORY + suffix, {
      headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + env.GITHUB_TOKEN, 'Cache-Control': 'no-cache' },
      redirect: 'error', signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) fail('HISTORICAL_EPOCH_PRODUCER_UNVERIFIED');
    return historicalCatalogJson(response.body, 256 * 1024);
  };
  const main = await get('/git/ref/heads/main');
  if (main?.ref !== env.GITHUB_REF || main.object?.sha !== env.GITHUB_SHA) fail('HISTORICAL_EPOCH_SCOPE');
  const retirementSelectionSha256 = retirementProofRun
    ? await verifyHistoricalPhysicalKeeperRestore(get, env, retirementProofRun, keeperSlot) : undefined;
  if (keeper && !retirementProofRun) await verifyHistoricalKeeperRestore(get);
  if (!useDurableLocators) {
    for (const [index, pin] of pins.entries()) {
      const [run, job] = await Promise.all([get('/actions/runs/' + pin.run + '/attempts/1'), get('/actions/jobs/' + pin.job)]);
      const head = HISTORICAL_PRODUCER_HEADS[index];
      const step = job?.steps?.find(item => item.number === 26);
      const completion = Date.parse(step?.completed_at);
      const elapsed = completion - Date.parse(pin.target);
      if (run?.id !== pin.run || run.run_number !== pin.number || run.run_attempt !== 1 || run.head_sha !== head
        || run.repository?.full_name !== HISTORICAL_CATALOG_REPOSITORY || run.head_branch !== 'main' || run.event !== 'workflow_dispatch'
        || run.path !== '.github/workflows/run-current-weather-once.yml' || run.status !== 'completed' || run.conclusion !== 'failure'
        || job?.id !== pin.job || job.run_id !== pin.run || job.run_attempt !== 1 || job.head_sha !== head
        || job.name !== 'Build and prepare weather production through reusable workflow / build-and-prepare'
        || job.status !== 'completed' || step?.conclusion !== 'success'
        || step.name !== 'Authenticate the epoch archive and install only its verified NEW working baseline'
        || !Number.isFinite(elapsed) || elapsed < 0 || elapsed > 90 * 60 * 1000) {
        fail('HISTORICAL_EPOCH_PRODUCER_UNVERIFIED');
      }
      pin.observedAt = new Date(completion).toISOString();
    }
  }
  await fs.writeFile(markers, JSON.stringify({ head: env.GITHUB_SHA, runId: env.GITHUB_RUN_ID, keeperSlot, pins,
    retirementProofRun, retirementSelectionSha256 }),
    { flag: 'wx', mode: 0o600 });
  console.log(useDurableLocators ? 'HISTORICAL_PAIRED_EPOCH_DURABLE_LOCATORS_AUTHORIZED'
    : 'HISTORICAL_PAIRED_EPOCH_CATALOGS_AUTHORIZED');
}

async function runHistoricalCatalogAudit(mode, env) {
  let inputs;
  try { inputs = JSON.parse(env.EPOCH_CATALOG_INPUTS ?? ''); } catch { fail('HISTORICAL_EPOCH_SCOPE'); }
  const checkKeeper = inputs?.confirmation === 'READ-EXACT-159-160-EPOCH-RETENTION';
  const compare = checkKeeper || inputs?.confirmation === 'READ-EXACT-159-160-EPOCH-CATALOGS';
  const physicalKeeper = inputs?.confirmation === 'VERIFY-EXACT-159-160-EPOCH-KEEPER';
  const asStored = inputs?.confirmation === 'RESTORE-EXACT-159-160-EPOCH-AS-STORED';
  const restore = asStored || physicalKeeper || inputs?.confirmation === 'RESTORE-EXACT-159-160-EPOCH-ARCHIVES';
  const keeperAuthorize = mode === 'paired-epoch-keeper-authorize';
  const groupRetire = inputs?.confirmation === 'RETIRE-EXACT-159-160-EPOCH-ARCHIVES';
  const keeper = keeperAuthorize || mode === 'paired-epoch-keeper' || mode === 'paired-epoch-keeper-retire'
    || mode === 'paired-epoch-group-retire';
  const retire = inputs?.confirmation === 'RETIRE-ONE-PROVED-159-160-EPOCH-KEEPER';
  const keeperConfirmed = inputs?.confirmation === 'STORE-ONE-VERIFIED-159-160-EPOCH-KEEPER';
  const inputKeys = Object.keys(inputs ?? {}).sort().join(',');
  const keeperInputKeys = ['confirmation,expected_main_head', 'confirmation,expected_main_head,keeper_slot',
    'confirmation,expected_main_head,keeper_restore_run_id,keeper_slot'];
  const retirementProofRun = retire ? inputs.keeper_restore_run_id : undefined;
  const keeperSlot = Object.hasOwn(inputs ?? {}, 'keeper_slot') ? inputs.keeper_slot : 'smallest';
  const { HISTORICAL_EPOCH_KEEPER_SLOTS } = await import('./lib/historical-paired-weather-epoch-keeper.mjs');
  const authorizedWorkflow = keeper ? HISTORICAL_KEEPER_WORKFLOW : HISTORICAL_CATALOG_WORKFLOW;
  const authorizedJob = keeper ? 'store-paired-keeper' : 'read-paired-catalogs';
  if (env.GITHUB_ACTIONS !== 'true' || env.RUNNER_ENVIRONMENT !== 'github-hosted' || env.RUNNER_OS !== 'Linux'
    || env.GITHUB_REPOSITORY !== HISTORICAL_CATALOG_REPOSITORY || env.GITHUB_REF !== 'refs/heads/main'
    || env.GITHUB_WORKFLOW_REF !== HISTORICAL_CATALOG_REPOSITORY + '/' + authorizedWorkflow + '@refs/heads/main'
    || env.GITHUB_JOB !== authorizedJob || env.GITHUB_EVENT_NAME !== 'workflow_dispatch' || env.GITHUB_RUN_ATTEMPT !== '1'
    || !/^[1-9][0-9]*$/.test(env.GITHUB_RUN_ID ?? '') || !/^[a-f0-9]{40}$/.test(env.GITHUB_SHA ?? '')
    || !(keeper ? keeperInputKeys : keeperInputKeys.slice(0, 2)).includes(inputKeys)
    || !HISTORICAL_EPOCH_KEEPER_SLOTS.includes(keeperSlot)
    || (!keeper && !checkKeeper && !physicalKeeper && keeperSlot !== 'smallest')
    || (keeper ? !keeperConfirmed && !retire && !groupRetire : !compare && !restore)
    || (groupRetire && (keeperSlot !== 'smallest' || !keeper))
    || (!retire && ![undefined, ''].includes(inputs.keeper_restore_run_id))
    || (retire && (keeperSlot === 'smallest' || typeof retirementProofRun !== 'string'
      || !/^[1-9][0-9]{0,15}$/.test(retirementProofRun) || !Number.isSafeInteger(Number(retirementProofRun))
      || Number(retirementProofRun) >= Number(env.GITHUB_RUN_ID)))
    || inputs.expected_main_head !== env.GITHUB_SHA
    || !path.isAbsolute(env.RUNNER_TEMP ?? '') || await fs.realpath(env.RUNNER_TEMP) !== env.RUNNER_TEMP) {
    fail('HISTORICAL_EPOCH_SCOPE');
  }
  const markers = path.join(env.RUNNER_TEMP, keeper ? 'ravradar-historical-paired-epoch-keeper-locators.json'
    : 'ravradar-historical-paired-epoch-locators.json');
  if (mode === 'paired-epoch-catalogs-authorize' || mode === 'paired-epoch-keeper-authorize') {
    return authorizeHistoricalCatalogRead(env, markers, keeper, keeperSlot,
      asStored || physicalKeeper || retire || groupRetire, retirementProofRun);
  }
  const expectedMode = groupRetire ? 'paired-epoch-group-retire' : keeper ? (retire ? 'paired-epoch-keeper-retire' : 'paired-epoch-keeper')
    : (restore ? 'paired-epoch-catalogs-restore' : 'paired-epoch-catalogs');
  if (Boolean(env.GITHUB_TOKEN) !== groupRetire || mode !== expectedMode
    || (retire && (env.HISTORICAL_KEEPER_EXPIRATION_CLEAR !== 'true' || env.HISTORICAL_KEEPER_CURRENT_MAIN !== 'true'))) {
    fail('HISTORICAL_EPOCH_SCOPE');
  }
  try {
    const stat = await fs.lstat(markers);
    if (!stat.isFile() || await fs.realpath(markers) !== markers || stat.nlink !== 1 || (stat.mode & 0o077) !== 0) {
      fail('HISTORICAL_EPOCH_RECEIPT_INVALID');
    }
    const marker = await readJson(markers, 4096);
    if (marker?.head !== env.GITHUB_SHA || marker.runId !== env.GITHUB_RUN_ID
      || marker.keeperSlot !== keeperSlot || marker.retirementProofRun !== retirementProofRun
      || (retire && !/^[a-f0-9]{64}$/.test(marker.retirementSelectionSha256 ?? ''))) fail('HISTORICAL_EPOCH_RECEIPT_INVALID');
    const deadline = AbortSignal.timeout(restore ? 29 * 60 * 1000 : groupRetire ? 7 * 60 * 1000 : keeper ? 120_000 : 90_000);
    const readOnly = (url, request) => {
      if (!['GET', 'HEAD'].includes(request?.method) || request.body !== undefined) fail('HISTORICAL_EPOCH_READ_ONLY');
      return fetch(url, { ...request, signal: deadline });
    };
    if (groupRetire) {
      console.log(JSON.stringify(await retirePinnedHistoricalEpochs(marker.pins, env, readOnly, deadline)));
    } else if (keeper) {
      const archives = await loadHistoricalPairedEpochCatalogs(marker.pins, readOnly, {});
      const summary = summarizeHistoricalEpochParts(archives, new Map());
      const { parts, bytes } = HISTORICAL_KEEPER_RESTORE_PROOF;
      if (!Object.values(summary.originals).every(value => value === true)
        || summary.sharedCatalogParts.parts !== parts || summary.sharedCatalogParts.bytes !== bytes
        || archives.some(archive => archive.parts.length !== parts)) fail('HISTORICAL_EPOCH_PRODUCER_UNVERIFIED');
      const { retireOneHistoricalEpochKeeper, storeOneHistoricalEpochKeeper } =
        await import('./lib/historical-paired-weather-epoch-keeper.mjs');
      const options = { archives, keeperSlot, fetchImpl: (url, request) => fetch(url, { ...request, signal: deadline }) };
      const result = retire
        ? await retireOneHistoricalEpochKeeper({ ...options, selectionSha256: marker.retirementSelectionSha256 })
        : await storeOneHistoricalEpochKeeper(options);
      console.log(JSON.stringify(result));
    } else if (compare) {
      const result = await auditHistoricalPairedEpochCatalogs({ pins: marker.pins, checkKeeper, keeperSlot, fetchImpl: readOnly });
      if (checkKeeper) {
        if (!path.isAbsolute(env.GITHUB_OUTPUT ?? '')) fail('HISTORICAL_EPOCH_KEEPER_READBACK');
        await fs.appendFile(env.GITHUB_OUTPUT, 'keeper_expiration=' + result.keeper.expirationHeaderPresent
          + '\nkeeper_selection_sha256=' + result.keeper.selectionSha256 + '\n');
      }
      console.log(JSON.stringify(result));
    } else {
      const archives = await loadHistoricalPairedEpochCatalogs(marker.pins, readOnly, {});
      for (const { pin } of archives) {
        const observed = Date.parse(pin.observedAt);
        const elapsed = observed - Date.parse(pin.target);
        if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed > 90 * 60 * 1000
          || new Date(observed).toISOString() !== pin.observedAt) fail('HISTORICAL_EPOCH_RECEIPT_INVALID');
      }
      const root = await fs.mkdtemp(path.join(env.RUNNER_TEMP, 'ravradar-paired-epoch-restore-'));
      try {
        const { verifyHistoricalPairedEpochRestores } = await import('./lib/historical-paired-weather-epoch-restore.mjs');
        const result = await verifyHistoricalPairedEpochRestores({
          archives, scratchRoot: root, fetchImpl: readOnly, asStored, physicalKeeper, keeperSlot,
        });
        console.log(JSON.stringify(result));
      } finally {
        await fs.rm(root, { recursive: true, force: true });
      }
    }
  } finally {
    await fs.unlink(markers).catch(error => { if (error.code !== 'ENOENT') throw error; });
  }
}

export async function verifyCompact429ArchiveSource({ getJson }) {
  const pin = COMPACT_429_ARCHIVE_428;
  const root = '/repos/' + pin.repository;
  const source = root + '/actions/runs/' + pin.runId + '/attempts/' + pin.attempt;
  const stock = await getJson(root + '/actions/caches?ref=refs%2Fheads%2Fmain&per_page=100&key=' + pin.key);
  const [cache] = stock?.actions_caches ?? [];
  if (stock?.total_count !== 1 || stock.actions_caches?.length !== 1
    || cache?.id !== pin.cacheId || cache.key !== pin.key || cache.ref !== 'refs/heads/main'
    || cache.size_in_bytes !== pin.archiveBytes || cache.created_at !== pin.createdAt
    || !/^[a-f0-9]{64}$/.test(cache.version ?? '')) {
    fail('COMPACT_OVERLAP_CACHE_UNPROVED');
  }
  const identity = { key: cache.key, ref: cache.ref, archiveBytes: cache.size_in_bytes, createdAt: cache.created_at };
  if (!await proveCompactProgressProducer(identity, async route => {
    if (route === source) {
      const run = await getJson(route);
      if (run?.status !== 'completed' || run.conclusion !== 'success'
        || run.path !== '.github/workflows/run-current-weather-once.yml' || run.head_sha !== pin.producerHead) {
        fail('COMPACT_OVERLAP_PRODUCER_UNPROVED');
      }
      return run;
    }
    if (route !== source + '/jobs?per_page=100') fail('COMPACT_OVERLAP_PRODUCER_UNPROVED');
    const page = await getJson(route);
    if (!page?.jobs?.some(job => job?.id === pin.producerJobId && job.name === DMI_PRODUCER_JOB)) {
      fail('COMPACT_OVERLAP_PRODUCER_UNPROVED');
    }
    return page;
  })) fail('COMPACT_OVERLAP_PRODUCER_UNPROVED');
}

export function compactArchiveMemberCounts(members, archive) {
  const counts = { total: members.length, identical: 0, different: 0, absent: 0, unprovedPaths: [] };
  if (!counts.total) fail('COMPACT_OVERLAP_EMPTY_MEMBERS');
  for (const member of members) {
    const saved = archive.get(member.relativePath);
    if (saved && saved.bytes === member.bytes && saved.sha256 === member.sha256) {
      counts.identical += 1;
      continue;
    }
    counts.unprovedPaths.push(member.relativePath);
    if (saved) counts.different += 1;
    else counts.absent += 1;
  }
  return counts;
}

async function runCompact429ArchiveAudit(mode, env) {
  const pin = COMPACT_429_ARCHIVE_428;
  if (env.GITHUB_ACTIONS !== 'true' || env.RUNNER_ENVIRONMENT !== 'github-hosted' || env.RUNNER_OS !== 'Linux'
    || env.GITHUB_REPOSITORY !== pin.repository || env.GITHUB_REF !== 'refs/heads/main'
    || env.GITHUB_WORKFLOW_REF !== pin.repository + '/.github/workflows/audit-saved-weather-inputs.yml@refs/heads/main'
    || env.GITHUB_EVENT_NAME !== 'workflow_dispatch' || env.GITHUB_RUN_ATTEMPT !== '1'
    || env.GITHUB_JOB !== 'compact-archive-overlap' || env.GITHUB_WORKSPACE !== REPOSITORY
    || env.GITHUB_API_URL !== 'https://api.github.com' || !/^[a-f0-9]{40}$/.test(env.GITHUB_SHA ?? '')) {
    fail('COMPACT_OVERLAP_SCOPE_REFUSED');
  }
  const { confirmation, expected_main_head: expectedHead, progress_source_run_id: source,
    progress_source_attempt: attempt, ...remaining } = JSON.parse(env.COMPACT_OVERLAP_INPUTS);
  if (confirmation !== pin.confirmation || expectedHead !== env.GITHUB_SHA || source !== pin.runId
    || attempt !== pin.attempt
    || !Object.entries(remaining).every(([name, value]) => COMPACT_OVERLAP_DISABLED_INPUTS.get(name) === value)) {
    fail('COMPACT_OVERLAP_SCOPE_REFUSED');
  }

  if (mode === 'compact-archive-overlap-authorize') {
    if (!env.GITHUB_TOKEN) fail('COMPACT_OVERLAP_SCOPE_REFUSED');
    const getJson = async route => {
      const response = await fetch(env.GITHUB_API_URL + route, {
        method: 'GET', redirect: 'error', signal: AbortSignal.timeout(8_000),
        headers: { Authorization: 'Bearer ' + env.GITHUB_TOKEN, Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2026-03-10' },
      });
      if (!response.ok) fail('COMPACT_OVERLAP_GITHUB_READ_REFUSED');
      return response.json();
    };
    const actualMain = await getJson('/repos/' + pin.repository + '/git/ref/heads/main');
    if (actualMain?.object?.sha !== env.GITHUB_SHA) fail('COMPACT_OVERLAP_SCOPE_REFUSED');
    await verifyCompact429ArchiveSource({ getJson });
    console.log('::add-mask::' + pin.key);
    console.log('COMPACT_OVERLAP_SOURCE_VERIFIED');
    return;
  }

  if (env.COMPACT_CACHE_HIT !== 'true' || env.COMPACT_MATCHED_KEY !== pin.key || !env.WEATHER_PROGRESS_MASTER_SECRET
    || !path.isAbsolute(env.RUNNER_TEMP ?? '') || await fs.realpath(env.RUNNER_TEMP) !== env.RUNNER_TEMP) {
    fail('COMPACT_OVERLAP_SCOPE_REFUSED');
  }
  const scratch = await fs.mkdtemp(path.join(env.RUNNER_TEMP, 'ravradar-compact-overlap-'));
  const cipherPath = path.join(scratch, WEATHER_PROGRESS_CIPHER_PATH);
  const folder = path.dirname(cipherPath);
  const masterSecret = env.WEATHER_PROGRESS_MASTER_SECRET;
  const getOnly = (url, request) => {
    if (request?.method !== 'GET' || request.body !== undefined) fail('COMPACT_OVERLAP_READ_ONLY');
    return fetch(url, request);
  };
  let report;
  try {
    await fs.mkdir(folder, { mode: 0o700 });
    const cipher = await fs.open(cipherPath, 'wx', 0o600);
    let catalogue;
    try {
      const { readCatalog, readPart } = createLegacyCompactProgressR2({ fetchImpl: getOnly });
      catalogue = await readSealedLegacyCompactProgress({ readCatalog, readPart }, bytes => cipher.writeFile(bytes));
    } finally { await cipher.close(); }
    const archivedMembers = new Map();
    const archive = await withoutSavedAuditSecrets(() => compareAuthenticatedCompactProgress({
      archiveRoot: scratch, snapshotKey: LEGACY_COMPACT_PROGRESS_KEY, repository: pin.repository, masterSecret,
    }, members => {
      for (const member of members) archivedMembers.set(member.relativePath, member);
      return { total: members.length, identical: 0, different: 0, absent: members.length };
    }));
    if (archive.members !== catalogue.members || archive.members !== archivedMembers.size
      || archive.cipherBytes !== catalogue.cipherBytes || archive.cipherSha256 !== catalogue.cipherSha256
      || archive.originalBaselineBundle !== catalogue.originalBaselineBundle) fail('COMPACT_OVERLAP_ARCHIVE_UNPROVED');
    const comparison = await withoutSavedAuditSecrets(() => compareAuthenticatedCompactProgress({
      archiveRoot: REPOSITORY, snapshotKey: pin.key, repository: pin.repository, masterSecret, measureUnproved: true,
    }, members => compactArchiveMemberCounts(members, archivedMembers)));
    const { members, identical, different, absent, remainder } = comparison;
    report = { status: identical === members ? 'ALL_429_MEMBERS_MATCH' : 'PARTIAL_429_MATCH',
      members, identical, different, absent,
      unpreservedBytes: remainder?.originalBytes ?? 0,
      unpreservedGzipBytes: remainder?.gzipBytes ?? 0,
      currentBucket: await inspectCompactArchiveBucket({ fetchImpl: getOnly }) };
  } finally {
    await fs.unlink(cipherPath).catch(error => { if (error.code !== 'ENOENT') throw error; });
    await fs.rmdir(folder).catch(error => { if (error.code !== 'ENOENT') throw error; });
    await fs.rmdir(scratch);
  }
  console.log(JSON.stringify(report));
}

async function runSavedAuditCli(requestedMode, args) {
    if (['paired-epoch-catalogs-authorize', 'paired-epoch-catalogs', 'paired-epoch-catalogs-restore',
      'paired-epoch-keeper-authorize', 'paired-epoch-keeper', 'paired-epoch-keeper-retire',
      'paired-epoch-group-retire'].includes(requestedMode)) {
      if (args.length) fail('MODE_INVALID');
      return runHistoricalCatalogAudit(requestedMode, process.env);
    }
    if (['compact-archive-overlap-authorize', 'compact-archive-overlap'].includes(requestedMode)) {
      if (args.length) fail('MODE_INVALID');
      return runCompact429ArchiveAudit(requestedMode, process.env);
    }
    const options = { mode: requestedMode };
    const names = { '--private-root': 'privateRoot', '--descriptor': 'descriptorPath', '--predecessor-root': 'predecessorRoot',
      '--progress-file': 'progressFile', '--progress-source': 'progressSource', '--progress-cache-key': 'progressCacheKey',
      '--output': 'outputPath', '--python': 'pythonExecutable',
      '--include-raw-manifest': 'includeRawManifest', '--raw-cache-key': 'rawCacheKey',
      '--raw-manifest-source': 'rawManifestSource', '--include-raw-file-presence': 'includeRawFilePresence',
      '--include-selected-current-preflight': 'includeSelectedCurrentPreflight',
      '--include-current-window-diagnostic': 'includeCurrentWindowDiagnostic',
      '--include-current586-endpoints': 'includeCurrent586Endpoints',
      '--include-current586-cached-originals': 'includeCurrent586CachedOriginals',
      '--prepare-current-forward-originals': 'prepareCurrentForwardOriginals',
      '--prepare-current586-originals': 'prepareCurrent586Originals',
      '--progress-baseline-target-hour': 'progressBaselineTargetHour',
      '--expected-dataset': 'expectedDatasetId', '--expected-reference': 'expectedProductionReferenceAt',
      '--expected-source-head': 'expectedSourceHead', '--expected-pair-sha256': 'expectedPairSha256',
      '--source-run-id': 'sourceRunId', '--expected-current-part-id': 'expectedPartId', '--official-original': 'officialOriginal' };
    while (args.length) { const key = args.shift(), value = args.shift();
      if (!names[key] || !value || value.startsWith('--') || Object.hasOwn(options, names[key])) fail('MODE_INVALID'); options[names[key]] = value; }
    for (const key of ['includeRawManifest', 'includeRawFilePresence', 'includeSelectedCurrentPreflight', 'includeCurrentWindowDiagnostic', 'includeCurrent586Endpoints', 'includeCurrent586CachedOriginals', 'prepareCurrentForwardOriginals', 'prepareCurrent586Originals']) {
      if (!Object.hasOwn(options, key)) continue;
      if (!['true', 'false'].includes(options[key])) fail('MODE_INVALID');
      options[key] = options[key] === 'true';
    }
    const {mode,...readbackOptions}=options;
    const fixedWamMetadata = mode === 'wam-raw-manifest-245';
    if(fixedWamMetadata&&!same(Object.keys(readbackOptions).sort(),['privateRoot','outputPath','rawCacheKey'].sort()))fail('MODE_INVALID');
    const fixedB272 = mode === 'water-level-basis-272';
    if(fixedB272&&!same(Object.keys(readbackOptions).sort(),['privateRoot','predecessorRoot','outputPath'].sort()))fail('MODE_INVALID');
    const fixedWaterTrace = mode === 'water-level-voersaa-20261101';
    if(fixedWaterTrace&&!same(Object.keys(readbackOptions).sort(),['privateRoot','predecessorRoot','outputPath'].sort()))fail('MODE_INVALID');
    const componentSummaryOnly = mode === 'component-summary';
    if (componentSummaryOnly && !same(Object.keys(readbackOptions).sort(),
      ['privateRoot','descriptorPath','predecessorRoot','outputPath','expectedDatasetId','expectedProductionReferenceAt'].sort())) fail('MODE_INVALID');
    const currentOriginalOnly = mode === 'accepted-current-original';
    const originalKeys = ['expectedSourceHead', 'expectedPairSha256', 'sourceRunId'];
    const { expectedPartId, officialOriginal, ...requiredReadbackOptions } = readbackOptions;
    if (currentOriginalOnly && !same(Object.keys(requiredReadbackOptions).sort(),
      ['privateRoot', 'descriptorPath', 'predecessorRoot', 'outputPath', 'expectedDatasetId',
        'expectedProductionReferenceAt', ...originalKeys].sort())) fail('MODE_INVALID');
    if (!currentOriginalOnly && (expectedPartId !== undefined || officialOriginal !== undefined
      || originalKeys.some(key => Object.hasOwn(readbackOptions, key)))) fail('MODE_INVALID');
    if (!componentSummaryOnly && !currentOriginalOnly && (Object.hasOwn(readbackOptions, 'expectedDatasetId')
      || Object.hasOwn(readbackOptions, 'expectedProductionReferenceAt'))) fail('MODE_INVALID');
    if(['verify-current586-plan','verify-current586-closed'].includes(mode)
      &&!same(Object.keys(readbackOptions).sort(),['descriptorPath','outputPath','privateRoot']))fail('MODE_INVALID');
    const report = fixedB272 ? await auditB272WaterLevelBasis(readbackOptions)
      : fixedWamMetadata ? await auditFixedWam245RawManifest(readbackOptions)
      : fixedWaterTrace ? await auditVoersaaWaterLevelTrace(readbackOptions)
      : componentSummaryOnly ? await auditProtectedBaselineComponentFallback(readbackOptions)
      : currentOriginalOnly ? await auditProtectedAcceptedDmiCurrentOriginal(readbackOptions)
      : ['verify-current586-plan','verify-current586-closed'].includes(mode)
      ? await verifyCurrent586OriginalPlanRemoteSources({...readbackOptions,completedTransport:mode==='verify-current586-closed'}) : await auditSavedWeatherInputs(options);
    if ((options.prepareCurrentForwardOriginals || options.prepareCurrent586Originals) && report.status === 'AUDIT_COMPLETED' && report.originalRestorePreparation && process.env.GITHUB_OUTPUT) {
      const plan = report.originalRestorePreparation;
      await fs.appendFile(process.env.GITHUB_OUTPUT,
        `preparation_status=${plan.status}\nplan_sha256=${plan.planSha256}\noriginal_count=${plan.originalCount}\nplan_bytes=${plan.planBytes}\n`);
    }
    console.log(JSON.stringify(fixedB272?{kind:report.kind,reportComplete:report.reportComplete,privatePayloadLogged:false}:fixedWamMetadata?{scope:report.scope,status:report.status,reasonCode:report.reasonCode,entries:report.entries.length,rawBytesVerified:false,decoderExecuted:false}:report));
    if(fixedB272&&report.reportComplete!==true)process.exitCode=1;
    if (report.status === 'AUDIT_FAILED_CLOSED'||report.status==='WAM_RAW_METADATA_REFUSED') process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await runSavedAuditCli(process.argv[2], process.argv.slice(3)); }
  catch { console.error('SAVED_WEATHER_INPUT_AUDIT_FAILED_CLOSED'); process.exitCode = 1; }
}
