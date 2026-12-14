#!/usr/bin/env node

import crypto from 'node:crypto';
import {assertForecastShareTrustParity} from '../js/services/forecast-share-trust-index.js';
import {buildForecastShareZoneBundle, forecastShareZoneBundlePath, FORECAST_SHARE_ZONE_BUNDLE_MODULE,
  FORECAST_SHARE_ZONE_BUNDLE_MAX_BYTES} from '../js/services/forecast-share-zone-bundle.js';
import { assertForecastShareDescriptor, assembleForecastShareProjection, assertForecastShareProjectionParity, FORECAST_SHARE_INDEX_MAX_BYTES }
  from '../js/services/forecast-share-projection.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ravScoreModelBinding as integratedBinding,
  RAVSCORE_CURRENT_SUPPLY_POLICY,
} from '../js/core/ravscore-model-contract.js';
import {
  ravScoreModelBinding as candidateBinding,
} from './rollback-assets/ravscore-model-contract.js';
import {
  assertExactPublicRavScoreModelBindingShape,
  assertExactPublicRavScoreProfile,
  assertSameExactPublicRavScoreProfile,
} from '../js/core/ravscore-public-profile-contract.js';
import {
  RAVSCORE_PUBLIC_DETAILS_KIND,
  RAVSCORE_PUBLIC_STARTUP_KIND,
  assertIntegratedPublicScoreAvailability,
  assertPublicRuntimeEnvelope,
  assertPublicRuntimeManifest,
} from '../js/core/ravscore-public-runtime-contract.js';
import {
  assertRavScorePublicBrowserClosure,
  computeRavScorePublicBrowserClosure,
  ravScorePublicEntrypointDescriptor,
} from './lib/ravscore-public-browser-closure.mjs';
import { RAVSCORE_KNOWN_PUBLIC_SOURCE_REPAIR_POLICY as SOURCE_REPAIR } from
  './lib/ravscore-known-public-source-repair.mjs';
import {
  assertPublicDeliveryDocument,
} from '../js/core/public-delivery-contract.js';

import { publicDeliveryTransportEntries } from '../js/services/public-delivery-transport-binding.js';
import { readPublicDeliveryJsonBytes } from './lib/public-delivery-json-transport.mjs';

export const RAVSCORE_OPERATIONAL_PAGES_VERIFICATION_SCHEMA =
  'ravscore-operational-pages-verification-v1';
export const RAVSCORE_OPERATIONAL_SOURCE_REPAIR_VERIFICATION_SCHEMA =
  'ravscore-operational-source-repair-verification-v1';
export const RAVSCORE_SEALED_PUBLIC_IMPLEMENTATION_SCHEMA =
  'ravscore-sealed-public-implementation-v1';

const MODEL_MODES = Object.freeze({
  integrated: Object.freeze({
    binding: integratedBinding,
    contractPath: 'js/core/ravscore-model-contract.js',
    bundlePath: 'js/core/ravscore-model-bundle.generated.js',
    profile: Object.freeze({
      schemaVersion: '3.0.0',
      switchVersion: 'RAVSCORE-PROFILE-SWITCH-INTEGRATED-1.0.0',
      rollbackModelId: 'RRS-CANDIDATE-G-CURRENT-LED-WAVE-MOBILISATION-RESEARCH-3',
      activationState: 'integrated-model-only-local-fail-closed',
      publicAvailabilityPolicy: 'integrated-model-local-fail-closed',
    }),
  }),
  'candidate-g': Object.freeze({
    binding: candidateBinding,
    contractPath: 'scripts/rollback-assets/ravscore-model-contract.js',
    bundlePath: 'scripts/rollback-assets/ravscore-model-bundle.generated.js',
    profile: Object.freeze({
      schemaVersion: '2.0.0',
      switchVersion: 'RAVSCORE-OPERATIONAL-ROLLBACK-DEC-0110-V2',
      rollbackModelId: null,
      activationState: 'manual-candidate-g-only-local-fail-closed',
      publicAvailabilityPolicy: 'candidate-g-local-fail-closed',
    }),
  }),
});
const PUBLIC_FILES = Object.freeze([
  'data/live/public-conditions.json',
  'data/live/public-condition-details.json',
  'data/live/coastal-parts-v2.json',
  'data/zones.geojson',
]);
const SHA256_PATTERN = /^[a-f0-9]{64}$/;
const EXACT_PUBLIC_ZONE_COUNT = 210;
// The model manifest covers scoring. assertRavScorePublicBrowserClosure separately
// requires the assistant and binds its actual public source.
const REQUIRED_PUBLIC_MODEL_FILES = Object.freeze([
  'js/core/best-time-selector.js',
  'js/core/local-zone-score.js',
  'js/services/trip-evidence-public-adapter.js',
]);

const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');
const canonical = value => Array.isArray(value)
  ? value.map(canonical)
  : value && typeof value === 'object'
    ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]))
    : value;
const same = (left, right) => JSON.stringify(canonical(left)) === JSON.stringify(canonical(right));

function assertExactBinding(value, expected, label) {
  assertExactPublicRavScoreModelBindingShape(value, label);
  if (!same(value, expected)) throw new Error(`${label} is not exact`);
}

function bodySha256(document) {
  const { ravScoreRuntime: _envelope, ...body } = document;
  return sha256(JSON.stringify(canonical(body)));
}

function assertIntegratedOperationalAvailability(availability, label) {
  assertIntegratedPublicScoreAvailability(availability, { label });
  if (availability.totalZoneCount !== EXACT_PUBLIC_ZONE_COUNT) {
    throw new Error(`${label} does not cover the exact public zone count`);
  }
}

function assertOperationalProfileControls(profile, mode, availability, label) {
  const expected = MODEL_MODES[mode].profile;
  if (profile.schemaVersion !== expected.schemaVersion
    || profile.switchVersion !== expected.switchVersion
    || profile.rollbackModelId !== expected.rollbackModelId
    || profile.memoryReferenceScope !== 'CURRENT_COMMON_ZONE_REFERENCE'
    || profile.activationState !== expected.activationState
    || profile.publicAvailabilityPolicy !== expected.publicAvailabilityPolicy) {
    throw new Error(`${label} has incompatible operational controls`);
  }
  if (mode === 'candidate-g') {
    if (profile.modelMigrationReady !== true
      || profile.modelMemoryReady !== true
      || profile.advisories.length !== 0) {
      throw new Error(`${label} has incompatible Candidate G operational controls`);
    }
    return;
  }
  assertIntegratedOperationalAvailability(availability, `${label} availability`);
  // A ready state window does not erase uncertainty retained in the causal
  // wave/last-mile bounds. The producer and private audit distinguish these
  // facts; only a genuinely short current-history window contradicts readiness.
  const currentHistoryWindowIncomplete = availability.historyIncompleteZones
    .some(zone => zone.historyCoverageHours
      < RAVSCORE_CURRENT_SUPPLY_POLICY.windowHours - 1e-12);
  const localUnavailable = availability.unavailableZoneCount > 0;
  const migrationUnavailable = profile.modelMigrationReady === false;
  const expectedAdvisories = [
    ...(profile.modelCoverageReady === false ? ['LOCAL_MODEL_COVERAGE_INCOMPLETE'] : []),
    ...(profile.modelMemoryReady === false ? ['LOCAL_MODEL_MEMORY_INCOMPLETE'] : []),
    ...(migrationUnavailable ? ['MODEL_STATE_NOT_CONTINUED_OR_MIGRATED'] : []),
  ];
  if (![true, false].includes(profile.modelMigrationReady)
    || ![true, false].includes(profile.modelCoverageReady)
    || ![true, false].includes(profile.modelMemoryReady)
    // Coverage is an ALL-PARTS statement, availability an ANY-USABLE-PART
    // statement per zone. Partial zones can be usable without complete coverage.
    || (profile.modelCoverageReady === true && localUnavailable)
    || (currentHistoryWindowIncomplete && profile.modelMemoryReady !== false)
    || JSON.stringify(profile.advisories) !== JSON.stringify(expectedAdvisories)) {
    throw new Error(`${label} has incompatible integrated history controls`);
  }
}

function scanBindings(value, expected, label, pathPrefix = label) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => scanBindings(item, expected, label, `${pathPrefix}[${index}]`));
    return;
  }
  if (!value || typeof value !== 'object') return;
  if (value.modelBinding !== undefined) {
    assertExactBinding(value.modelBinding, expected, `${pathPrefix}.modelBinding`);
  }
  if (value.ravScoreModelBinding !== undefined) {
    assertExactBinding(value.ravScoreModelBinding, expected, `${pathPrefix}.ravScoreModelBinding`);
  }
  if (Object.keys(expected).every(key => Object.hasOwn(value, key))) {
    assertExactBinding(Object.fromEntries(Object.keys(expected).map(key => [key, value[key]])),
      expected, `${pathPrefix} embedded binding`);
  }
  for (const [key, child] of Object.entries(value)) {
    if (['modelId', 'modelVersion', 'scoreProfileId'].includes(key)
      && typeof child === 'string' && child !== expected.modelId) {
      throw new Error(`${label} contains another model at ${pathPrefix}.${key}`);
    }
    scanBindings(child, expected, label, `${pathPrefix}.${key}`);
  }
}

const TRANSIENT_FETCH_CAUSES = new Set([
  'UND_ERR_SOCKET', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT',
  'ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', 'EAI_AGAIN', 'ENETUNREACH',
]);

function transientFetchCause(error) {
  if (error?.name !== 'TypeError') return null;
  const cause = error.cause;
  if (TRANSIENT_FETCH_CAUSES.has(cause?.code)) return cause.code;
  // Node can group the failed IPv4 and IPv6 connection attempts.
  if (cause instanceof AggregateError && cause.errors.length > 0
    && cause.errors.every(item => TRANSIENT_FETCH_CAUSES.has(item?.code))) return 'CONNECT_AGGREGATE';
  return null;
}

async function fetchBytes(fetchImpl, url, label, httpRetryBudget, readBody = null, expectedBytes = null, packedDelivery = false) {
  let request = {
    cache: 'no-store',
    headers: { accept: label.endsWith('.json') || label.endsWith('.geojson')
      ? 'application/json' : label.endsWith('.gz') ? 'application/gzip' : 'text/javascript' },
  };
  let requestUrl = url;
  let emptyReads = 0;
  // Both kinds of transient error share one short retry budget across all reads.
  for (let attempt = 1; ; attempt += 1) {
    let failure;
    let retryable = false;
    let response;
    try {
      response = await fetchImpl(requestUrl, request);
    } catch (error) {
      if (error?.name === 'AbortError' || error?.name === 'TimeoutError') throw error;
      const category = transientFetchCause(error);
      failure = new Error(`${label} public fetch failed (${category ?? 'UNCLASSIFIED'})`);
      retryable = category !== null;
    }
    if (!failure) {
      if (response?.ok) {
        let bytes;
        let emptyReadError;
        try {
          bytes = readBody ? await readBody(response) : Buffer.from(await response.arrayBuffer());
        } catch (error) {
          if (response.status !== 200 || error?.message !== 'MAP_HOUR_PAGES_BODY_SIZE'
            || response.headers?.get('content-length') !== '0') throw error;
          emptyReadError = error;
        }
        if (!emptyReadError && (response.status !== 200 || bytes.length > 0)) return bytes;

        // Pages can cache an empty 200 even across observation queries.
        // Try equivalent paths for the same asset. Callers still check the
        // expected size and content.
        const encoding = response.headers?.get('content-encoding') ?? 'unreported';
        const diagnostic = readBody
          ? `MAP_HOUR_PAGES_BODY_SIZE ${label}: expected ${expectedBytes}, read 0, encoding ${encoding}`
          : `Empty HTTP 200 response for ${label}`;
        if (emptyReads === 3) {
          const error = new Error(diagnostic, { cause: emptyReadError });
          if (response.status === 200 && response.redirected === false && response.headers.get('content-length') === '0'
            && Number.isSafeInteger(expectedBytes) && expectedBytes > 0) {
            if (/^data\/live\/forecast\/[0-9a-f]{64}\.json$/.test(label)) historicForecastEmpty.add(error);
            if (packedDelivery) historicPackedDeliveryEmpty.add(error);
          }
          throw error;
        }
        if (emptyReads === 0) {
          console.warn(`${diagnostic}. Retrying with Accept-Encoding: identity and Connection: close.`);
          request = { ...request, headers: { ...request.headers, 'accept-encoding': 'identity', connection: 'close' } };
        } else {
          const refreshed = new URL(requestUrl);
          const canonicalPath = new URL(url).pathname;
          const extension = canonicalPath.match(/\.(json|geojson|gz|html|js)$/)?.[1];
          if (!extension && emptyReads === 2) throw new Error(diagnostic, { cause: emptyReadError });
          if (extension) {
            const alternateExtension = emptyReads === 1 ? '%2e' + extension
              : '.' + Array.from(extension, letter => '%' + letter.charCodeAt(0).toString(16)).join('');
            refreshed.pathname = canonicalPath.slice(0, -extension.length - 1) + alternateExtension;
          }
          const nonce = refreshed.searchParams.get('ravscore-observation');
          refreshed.searchParams.set('ravscore-observation', `${nonce}-empty`);
          requestUrl = refreshed.toString();
          console.warn(`${diagnostic}. Retrying identity with a fresh Pages cache key.`);
        }
        emptyReads += 1;
        continue;
      }
      const alternatePath = emptyReads >= 2 && new URL(requestUrl).pathname !== new URL(url).pathname;
      const cacheKeySuffix = alternatePath ? ' for its alternate Pages cache key' : '';
      failure = new Error(`${label} returned HTTP ${response?.status ?? 'unknown'}${cacheKeySuffix}`);
      // Finish cleanup before a retry. Cleanup and body-read errors still fail immediately.
      if (typeof response?.body?.cancel === 'function') await response.body.cancel();
      retryable = [502, 503, 504].includes(response?.status);
    }
    if (emptyReads) throw failure;
    if (requestUrl === url && retryable && attempt < 3 && httpRetryBudget.remaining > 0) {
      httpRetryBudget.remaining -= 1;
      await new Promise(resolve => setTimeout(resolve, httpRetryBudget.delayMs));
      continue;
    }
    if (!response || !retryable || !httpRetryBudget.delayedHttpRetry) throw failure;

    // A Pages edge can keep answering 503 for the same observation. Read just
    // that asset again after a longer pause, under a fresh observation nonce.
    httpRetryBudget.delayedHttpRetry = false;
    const refreshed = new URL(url);
    const nonce = refreshed.searchParams.get('ravscore-observation');
    refreshed.searchParams.set('ravscore-observation', `${nonce}-retry`);
    requestUrl = refreshed.toString();
    console.warn(`Retrying public Pages read ${label} after HTTP ${response.status}.`);
    await new Promise(resolve => setTimeout(resolve, httpRetryBudget.delayMs * 6));
  }
}

function withCacheBuster(baseUrl, relative, sourceHead, observationNonce) {
  const url = new URL(relative, `${String(baseUrl).replace(/\/$/, '')}/`);
  url.searchParams.set('ravscore-source', sourceHead);
  url.searchParams.set('ravscore-observation', observationNonce);
  return url.toString();
}

function normalizedBundleSource(value) {
  return String(value)
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .replace(/([?&]v=)\d+\.\d+\.\d+(?=["'])/g, '$1<release-version>');
}

function exactKeys(value, fields) {
  return value && typeof value === 'object' && !Array.isArray(value)
    && JSON.stringify(Object.keys(value).sort()) === JSON.stringify([...fields].sort());
}

export function assertKnownSourceRepairBrowserClosure({
  knownSourceRepair,
  expectedPublicFileCount,
  missingPublicFiles,
} = {}) {
  if (!knownSourceRepair || !Object.hasOwn(knownSourceRepair, 'knownMissingPublicFile')
    || !Number.isSafeInteger(knownSourceRepair.expectedPublicFileCount)
    || knownSourceRepair.expectedPublicFileCount < 1
    || !Number.isSafeInteger(expectedPublicFileCount)
    || !Array.isArray(missingPublicFiles)) {
    throw new Error('Known public source repair browser closure policy is incompatible');
  }
  const expectedMissing = knownSourceRepair.knownMissingPublicFile;
  if (expectedMissing !== null
    && (!exactKeys(expectedMissing, ['path', 'sha256', 'expectedHttpStatus'])
      || typeof expectedMissing.path !== 'string'
      || !SHA256_PATTERN.test(String(expectedMissing.sha256 ?? ''))
      || !Number.isSafeInteger(expectedMissing.expectedHttpStatus))) {
    throw new Error('Known public source repair missing-file policy is incompatible');
  }
  const exactMissing = expectedMissing === null
    ? missingPublicFiles.length === 0
    : missingPublicFiles.length === 1
      && exactKeys(missingPublicFiles[0], ['path', 'sha256', 'httpStatus'])
      && missingPublicFiles[0].path === expectedMissing.path
      && missingPublicFiles[0].sha256 === expectedMissing.sha256
      && missingPublicFiles[0].httpStatus === expectedMissing.expectedHttpStatus;
  if (expectedPublicFileCount !== knownSourceRepair.expectedPublicFileCount || !exactMissing) {
    throw new Error('Known public source repair does not have its exact pinned browser closure');
  }
  return true;
}

export function parseSealedRavScoreBundleModule(text, { model, binding } = {}) {
  assertExactPublicRavScoreModelBindingShape(binding, 'sealed bundle binding');
  if (!MODEL_MODES[model]) throw new Error('Sealed bundle model is unknown');
  const match = String(text).match(
    /^\/\/ Generated by [^\r\n]+\r?\nexport const GENERATED_RAVSCORE_MODEL_CONTRACT_SHA256 = '([a-f0-9]{64})';\r?\nexport const GENERATED_RAVSCORE_MODEL_BUNDLE_SHA256 = '([a-f0-9]{64})';\r?\nexport const GENERATED_RAVSCORE_MODEL_BUNDLE_MANIFEST = Object\.freeze\(([\s\S]+)\);\r?\n$/,
  );
  if (!match) {
    throw new Error('Sealed generated model bundle has non-deterministic or executable extra syntax');
  }
  let manifest;
  try { manifest = JSON.parse(match[3]); }
  catch { throw new Error('Sealed generated model bundle manifest is not JSON'); }
  const manifestFields = model === 'integrated'
    ? ['schemaVersion', 'normalizationId', 'contractSha256', 'entrypoints', 'files']
    : ['schemaVersion', 'normalizationId', 'entrypoints', 'excludedModules', 'files'];
  if (!exactKeys(manifest, manifestFields)
    || !Array.isArray(manifest.entrypoints)
    || !Array.isArray(manifest.files)
    || (model === 'candidate-g' && !Array.isArray(manifest.excludedModules))) {
    throw new Error('Sealed generated model bundle manifest has an incompatible exact field set');
  }
  const fileKey = model === 'integrated' ? 'path' : 'file';
  const seen = new Set();
  for (const item of manifest.files) {
    const relative = item?.[fileKey];
    if (!exactKeys(item, [fileKey, 'sha256'])
      || typeof relative !== 'string'
      || !/^(?:[A-Za-z0-9_.-]+\/)*[A-Za-z0-9_.-]+$/.test(relative)
      || relative.startsWith('../')
      || !SHA256_PATTERN.test(String(item.sha256 ?? ''))
      || seen.has(relative)) {
      throw new Error('Sealed generated model bundle contains an unsafe or duplicate file');
    }
    seen.add(relative);
  }
  const computedBundleSha256 = sha256(model === 'integrated'
    ? JSON.stringify(canonical(manifest)) : JSON.stringify(manifest));
  if (match[1] !== binding.modelContractSha256
    || match[2] !== binding.modelBundleSha256
    || computedBundleSha256 !== binding.modelBundleSha256
    || (model === 'integrated' && manifest.contractSha256 !== binding.modelContractSha256)) {
    throw new Error('Sealed generated model bundle differs from its exact 11-field binding');
  }
  const contractManifestPath = model === 'integrated'
    ? 'js/core/ravscore-model-contract.js'
    : 'scripts/rollback-assets/ravscore-model-contract.js';
  const contractFile = manifest.files.find(item => item[fileKey] === contractManifestPath);
  if (!contractFile) {
    throw new Error('Sealed generated model bundle omits its executable model contract source');
  }
  const publicFiles = manifest.files
    .map(item => Object.freeze({ path: item[fileKey], sha256: item.sha256 }))
    .filter(item => !item.path.startsWith('scripts/') && !item.path.startsWith('supabase/'));
  for (const required of REQUIRED_PUBLIC_MODEL_FILES) {
    if (!publicFiles.some(item => item.path === required)) {
      throw new Error(`Sealed generated model bundle omits public browser closure file ${required}`);
    }
  }
  return Object.freeze({
    manifest,
    publicFiles: Object.freeze(publicFiles),
    contractSourceSha256: contractFile.sha256,
  });
}

export function computeSealedPublicImplementationClosureIdentity({
  expectedModel,
  expectedBinding,
  expectedContractText,
  expectedBundleText,
  expectedPublicClosure,
} = {}) {
  if (typeof expectedContractText !== 'string' || typeof expectedBundleText !== 'string') {
    throw new Error('Sealed public implementation requires exact contract and bundle bytes');
  }
  const sealed = parseSealedRavScoreBundleModule(expectedBundleText, {
    model: expectedModel,
    binding: expectedBinding,
  });
  if (sha256(normalizedBundleSource(expectedContractText)) !== sealed.contractSourceSha256) {
    throw new Error('Sealed executable model contract source differs from the bundle closure');
  }
  assertRavScorePublicBrowserClosure(expectedPublicClosure);
  const expectedClosureFiles = new Map(expectedPublicClosure.files
    .map(item => [item.path, item.sha256]));
  for (const item of sealed.publicFiles) {
    if (expectedClosureFiles.get(item.path) !== item.sha256) {
      throw new Error(`Sealed model and public browser closures diverge at ${item.path}`);
    }
  }
  const identity = Object.freeze({
    schemaVersion: RAVSCORE_SEALED_PUBLIC_IMPLEMENTATION_SCHEMA,
    model: expectedModel,
    modelBinding: structuredClone(expectedBinding),
    contractFileSha256: sha256(Buffer.from(expectedContractText, 'utf8')),
    generatedBundleFileSha256: sha256(Buffer.from(expectedBundleText, 'utf8')),
    publicBrowserClosureSha256:
      sha256(JSON.stringify(canonical(expectedPublicClosure))),
    files: Object.freeze(expectedPublicClosure.files.map(item => Object.freeze({ ...item }))),
  });
  return Object.freeze({
    ...identity,
    implementationClosureSha256: sha256(JSON.stringify(canonical(identity))),
  });
}

async function verifyPublicImplementationClosure({
  baseUrl,
  sourceHead,
  expectedModel,
  expectedBinding,
  expectedContractText,
  expectedBundleText,
  expectedPublicClosure,
  observationNonce,
  fetchImpl,
  httpRetryBudget,
  knownSourceRepair = null,
}) {
  const expectedMissingPublicFile = knownSourceRepair?.knownMissingPublicFile ?? null;
  const sealedIdentity = computeSealedPublicImplementationClosureIdentity({
    expectedModel,
    expectedBinding,
    expectedContractText,
    expectedBundleText,
    expectedPublicClosure,
  });
  const [contractBytes, bundleBytes] = await Promise.all([
    fetchBytes(fetchImpl, withCacheBuster(baseUrl,
      'js/core/ravscore-model-contract.js', sourceHead, observationNonce),
    'ravscore-model-contract.js', httpRetryBudget),
    fetchBytes(fetchImpl, withCacheBuster(baseUrl,
      'js/core/ravscore-model-bundle.generated.js', sourceHead, observationNonce),
    'ravscore-model-bundle.generated.js', httpRetryBudget),
  ]);
  if (contractBytes.toString('utf8') !== expectedContractText
    || bundleBytes.toString('utf8') !== expectedBundleText) {
    throw new Error('Deployed operational model implementation overlay differs from the sealed source');
  }
  for (const expectedHtml of expectedPublicClosure.htmlEntrypoints) {
    const htmlBytes = await fetchBytes(fetchImpl,
      withCacheBuster(baseUrl, expectedHtml.path, sourceHead, observationNonce), expectedHtml.path, httpRetryBudget);
    const htmlSource = htmlBytes.toString('utf8');
    if (sha256(normalizedBundleSource(htmlSource)) !== expectedHtml.sourceSha256
      || !same(ravScorePublicEntrypointDescriptor(htmlSource, {
        expectedModuleScripts: expectedHtml.executableSurface.moduleScripts,
      }), expectedHtml.executableSurface)) {
      throw new Error(`Deployed public HTML entrypoint differs from the sealed browser closure: ${expectedHtml.path}`);
    }
  }
  const missingPublicFiles = [];
  for (const item of expectedPublicClosure.files) {
    let bytes;
    try {
      bytes = await fetchBytes(fetchImpl,
        withCacheBuster(baseUrl, item.path, sourceHead, observationNonce), item.path, httpRetryBudget);
    } catch (error) {
      const allowed = expectedMissingPublicFile;
      if (!allowed || item.path !== allowed.path || item.sha256 !== allowed.sha256
        || error?.message !== `${item.path} returned HTTP ${allowed.expectedHttpStatus}`) {
        throw error;
      }
      missingPublicFiles.push(Object.freeze({
        path: item.path,
        sha256: item.sha256,
        httpStatus: allowed.expectedHttpStatus,
      }));
      continue;
    }
    if (sha256(normalizedBundleSource(bytes.toString('utf8'))) !== item.sha256) {
      throw new Error(`Deployed public browser implementation closure drifted: ${item.path}`);
    }
  }
  if (knownSourceRepair !== null) {
    assertKnownSourceRepairBrowserClosure({
      knownSourceRepair,
      expectedPublicFileCount: expectedPublicClosure.files.length,
      missingPublicFiles,
    });
  }
  if (sha256(contractBytes) !== sealedIdentity.contractFileSha256
    || sha256(bundleBytes) !== sealedIdentity.generatedBundleFileSha256) {
    throw new Error('Deployed public implementation byte identity differs from the sealed target');
  }
  return Object.freeze({
    implementationClosureSha256: sealedIdentity.implementationClosureSha256,
    missingPublicFiles: Object.freeze(missingPublicFiles),
    verifiedPublicFileCount: expectedPublicClosure.files.length - missingPublicFiles.length,
    expectedPublicFileCount: expectedPublicClosure.files.length,
  });
}

function assertPublicDocuments({ manifest, startup, details, coastalParts, zoneRegistry }, mode,
  expected) {
  if (manifest.schemaVersion !== 4 || manifest.complete !== true
    || !manifest.datasetId
    || !Number.isFinite(Date.parse(manifest.productionReferenceAt))
    || manifest.zoneCount !== 210
    || manifest.coastalPartCount !== 673
    || Object.keys(startup?.zones ?? {}).length !== 210
    || Object.keys(details?.zones ?? {}).length !== 210
    || Object.keys(details?.coastalParts?.parts ?? {}).length !== 673
    || coastalParts?.zoneCount !== 210
    || coastalParts?.partCount !== 673
    || zoneRegistry?.type !== 'FeatureCollection') {
    throw new Error('Deployed operational RavScore package lacks exact schema-4 210/673 coverage');
  }
  for (const [label, document] of [['startup', startup], ['details', details]]) {
    if (document.datasetId !== manifest.datasetId
      || document.productionReferenceAt !== manifest.productionReferenceAt
      || document.ravScoreRuntime?.datasetId !== manifest.datasetId
      || document.ravScoreRuntime?.productionReferenceAt !== manifest.productionReferenceAt
      || document.ravScoreRuntime?.payloadBodySha256 !== bodySha256(document)) {
      throw new Error(`Deployed ${label} runtime envelope is incompatible`);
    }
    assertExactBinding(document.ravScoreRuntime.modelBinding, expected,
      `Deployed ${label} runtime binding`);
    assertPublicRuntimeEnvelope(document, {
      kind: label === 'startup' ? RAVSCORE_PUBLIC_STARTUP_KIND : RAVSCORE_PUBLIC_DETAILS_KIND,
      datasetId: manifest.datasetId,
      productionReferenceAt: manifest.productionReferenceAt,
      modelBinding: expected,
      label: `Deployed ${label}`,
    });
  }
  assertExactBinding(manifest.ravScoreModelBinding, expected, 'Deployed manifest binding');
  assertExactBinding(manifest.ravScoreRuntime?.modelBinding, expected,
    'Deployed manifest runtime binding');
  assertPublicRuntimeManifest(manifest.ravScoreRuntime, {
    modelBinding: expected,
    startup: {
      payloadBodySha256: startup.ravScoreRuntime.payloadBodySha256,
      fileSha256: manifest.publicConditionsSha256,
      bytes: manifest.publicConditionsBytes,
    },
    details: {
      payloadBodySha256: details.ravScoreRuntime.payloadBodySha256,
      fileSha256: manifest.publicConditionDetailsSha256,
      bytes: manifest.publicConditionDetailsBytes,
    },
    label: 'Deployed manifest RavScore runtime',
  });
  assertExactPublicRavScoreProfile(startup?.coastalParts?.scoreProfile, expected,
    'Deployed startup score profile');
  assertOperationalProfileControls(startup.coastalParts.scoreProfile, mode,
    manifest.ravScoreAvailability,
    'Deployed startup score profile');
  assertSameExactPublicRavScoreProfile(details?.coastalParts?.scoreProfile,
    startup?.coastalParts?.scoreProfile, expected, 'Deployed detail score profile');
  assertSameExactPublicRavScoreProfile(manifest.ravScoreProfile,
    startup?.coastalParts?.scoreProfile, expected, 'Deployed manifest score profile');
  if (mode === 'integrated') {
    const startupAvailability = startup?.coastalParts?.scoreAvailability;
    const detailsAvailability = details?.coastalParts?.scoreAvailability;
    const scoreZoneIds = Object.keys(details?.coastalParts?.zones ?? {});
    assertIntegratedPublicScoreAvailability(startupAvailability, {
      zoneIds: scoreZoneIds,
      label: 'Deployed startup availability',
    });
    assertIntegratedPublicScoreAvailability(detailsAvailability, {
      zoneIds: scoreZoneIds,
      zones: details.coastalParts.zones,
      label: 'Deployed detail availability',
    });
    if (!same(manifest.ravScoreAvailability, startupAvailability)
      || !same(manifest.ravScoreAvailability, detailsAvailability)) {
      throw new Error('Deployed operational availability differs across the sealed package');
    }
  }
  for (const [label, document] of [
    ['manifest', manifest], ['startup', startup], ['details', details],
  ]) scanBindings(document, expected, label);
}

async function verifyOnce({
  manifestFileSha256,
  sealedStartupBytes,
  baseUrl,
  sourceHead,
  manifest,
  expectedModel,
  expectedBinding,
  expectedContractText,
  expectedBundleText,
  expectedPublicClosure,
  observationNonce,
  fetchImpl,
  httpRetryBudget,
  knownSourceRepair = null,
} = {}) {
  // The startup was already observed with this exact matched manifest/nonce.
  // Reuse its whole bytes, then retain every original package/model check below.
  const fetched = { 'data/live/public-conditions.json': sealedStartupBytes };
  for (const relative of PUBLIC_FILES) {
    if (relative === 'data/live/public-conditions.json') continue;
    if (relative === 'data/live/public-condition-details.json' && manifest.publicConditionDetailsArchive !== undefined) {
      const { publicBulkArchiveEntry, readVerifiedPublicBulkArchive } = await import('./lib/public-bulk-details-archive.mjs');
      const { readExactMapResponse } = await import('./lib/public-map-hour-pages.mjs');
      const archive = publicBulkArchiveEntry(manifest);
      const physical = 'data/live/' + archive.path.slice(2);
      const archiveBytes = await fetchBytes(fetchImpl,
        withCacheBuster(baseUrl, physical, sourceHead, observationNonce), physical, httpRetryBudget,
        response => readExactMapResponse(response, archive.bytes), archive.bytes, true);
      fetched[relative] = await readVerifiedPublicBulkArchive({ manifest, archiveBytes });
    } else fetched[relative] = await fetchBytes(fetchImpl,
      withCacheBuster(baseUrl, relative, sourceHead, observationNonce), relative, httpRetryBudget);
  }
  const digestChecks = [
    ['data/live/public-conditions.json', manifest.publicConditionsSha256,
      manifest.publicConditionsBytes],
    ['data/live/public-condition-details.json', manifest.publicConditionDetailsSha256,
      manifest.publicConditionDetailsBytes],
    ['data/live/coastal-parts-v2.json', manifest.coastalPartsSha256,
      manifest.coastalPartsBytes],
    ['data/zones.geojson', manifest.zoneRegistrySha256, manifest.zoneRegistryBytes],
  ];
  for (const [relative, expectedSha, expectedBytes] of digestChecks) {
    if (!SHA256_PATTERN.test(String(expectedSha ?? ''))
      || sha256(fetched[relative]) !== expectedSha
      || fetched[relative].length !== expectedBytes) {
      throw new Error(`Deployed operational artifact digest mismatch for ${relative}`);
    }
  }
  const parsed = Object.fromEntries(PUBLIC_FILES.map(relative => {
    try { return [relative, JSON.parse(fetched[relative].toString('utf8'))]; }
    catch { throw new Error(`Deployed operational artifact is not JSON: ${relative}`); }
  }));
  assertPublicDocuments({
    manifest,
    startup: parsed['data/live/public-conditions.json'],
    details: parsed['data/live/public-condition-details.json'],
    coastalParts: parsed['data/live/coastal-parts-v2.json'],
    zoneRegistry: parsed['data/zones.geojson'],
  }, expectedModel, expectedBinding);

  // A manifest can promise bounded detail delivery while the four legacy
  // documents are all valid. Verify the promised files too, without retaining
  // the complete sharded payload in memory or serializing hundreds of requests.
  const deliveryEntries = publicDeliveryTransportEntries(manifest);
  const strictPlain = manifest.detailDelivery?.coldHoursSchema === 1;
  let mapHourEntries = [];
  if (manifest.detailDelivery?.mapHours !== undefined) {
    const { mapHourInventoryFromRegistry } = await import('./lib/public-map-hour-pages.mjs');
    mapHourEntries = mapHourInventoryFromRegistry({ registryBytes: fetched['data/live/coastal-parts-v2.json'],
      manifest, fullEntries: deliveryEntries });
  }
  const exactDeliveryRead = strictPlain ? (await import('./lib/public-map-hour-pages.mjs')).readExactMapResponse : null;
  const expectedDelivery = [...deliveryEntries, ...mapHourEntries];
  let deliveryIndex = 0;
  let deliveryFailed = false;
  const deliveryReads = await Promise.allSettled(Array.from({ length: Math.min(8, expectedDelivery.length) }, async () => {
    while (!deliveryFailed && deliveryIndex < expectedDelivery.length) {
      const position = deliveryIndex++;
      const entry = expectedDelivery[position];
      const isCompact = position >= deliveryEntries.length;
      const relative = `data/live/${entry.path.replace(/^\.\//, '')}`;
      const readBody = isCompact ? entry.readResponse : exactDeliveryRead ? response => exactDeliveryRead(response, entry.bytes) : null;
      try {
        const bytes = await fetchBytes(fetchImpl,
          withCacheBuster(baseUrl, relative, sourceHead, observationNonce), relative, httpRetryBudget, readBody,
          entry.bytes, !isCompact && entry.rawSha256 !== undefined);
        if (isCompact) await entry.read(bytes);
        else {
          const loaded = await readPublicDeliveryJsonBytes(bytes, entry, strictPlain);
          assertPublicDeliveryDocument(loaded.value, manifest, entry);
        }
      } catch (error) {
        deliveryFailed = true;
        throw error;
      }
    }
  }));
  const deliveryErrors = deliveryReads.filter(result => result.status === 'rejected').map(result => result.reason);
  if (deliveryErrors.length) {
    throw deliveryErrors.find(error => !historicForecastEmpty.has(error) && !historicPackedDeliveryEmpty.has(error))
      ?? deliveryErrors.find(error => historicPackedDeliveryEmpty.has(error)) ?? deliveryErrors[0];
  }

  if (expectedPublicClosure.files.some(item => item.path === 'js/services/forecast-share-projection.js')) {
    // Shape alone does not qualify a historical binding. Check the sealed
    // contract/bundle/browser-closure identity before using it for sharing.
    // The complete deployed-byte/readback verification below remains required.
    computeSealedPublicImplementationClosureIdentity({
      expectedModel,
      expectedBinding,
      expectedContractText,
      expectedBundleText,
      expectedPublicClosure,
    });
    const descriptorBytes = await fetchBytes(fetchImpl, withCacheBuster(baseUrl,
      'data/live/forecast-share.json', sourceHead, observationNonce), 'forecast-share.json', httpRetryBudget);
    if (descriptorBytes.length > FORECAST_SHARE_INDEX_MAX_BYTES) throw new Error('Deployed forecast sharing descriptor is too large');
    const descriptor = assertForecastShareDescriptor(JSON.parse(descriptorBytes.toString('utf8')), manifest, manifestFileSha256, expectedBinding);
    // The sealed browser closure selects its real imported data contract.
    // Historical594 has only the original projection module and keeps v1.
    // A new reader importing the actual trust helper must have its index;
    // absence is never treated as a legacy fallback for that implementation.
    const verifyBundles = expectedPublicClosure.files.some(item => item.path === FORECAST_SHARE_ZONE_BUNDLE_MODULE);
    let trustIndex;
    if (verifyBundles || expectedPublicClosure.files.some(item => item.path === 'js/services/forecast-share-trust-index.js')) {
      const trustBytes = await fetchBytes(fetchImpl, withCacheBuster(baseUrl,
        'data/live/forecast-share-trust.json', sourceHead, observationNonce), 'forecast-share-trust.json', httpRetryBudget);
      if (trustBytes.length > FORECAST_SHARE_INDEX_MAX_BYTES) throw new Error('Deployed forecast sharing trust index is too large');
      trustIndex = assertForecastShareTrustParity(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(trustBytes)),
        manifest, descriptor, expectedBinding);
    }
    const { readExactMapResponse } = await import('./lib/public-map-hour-pages.mjs');
    const readShareFile = (name, size) => fetchBytes(fetchImpl, withCacheBuster(baseUrl, name, sourceHead, observationNonce),
      name, httpRetryBudget, response => readExactMapResponse(response, size), size);
    const payloads = [];
    for (const entry of descriptor.zones) {
      const relative = 'data/live/' + entry.path.slice(2);
      const bytes = await readShareFile(relative, entry.bytes);
      if (bytes.length !== entry.bytes || sha256(bytes) !== entry.sha256) {
        throw new Error(`Deployed forecast sharing projection digest mismatch: ${relative}`);
      }
      const projectionText = new TextDecoder('utf-8', {fatal:true}).decode(bytes);
      payloads.push(JSON.parse(projectionText));
      if (verifyBundles) {
        const expected = Buffer.from(JSON.stringify(buildForecastShareZoneBundle(trustIndex, entry, projectionText)));
        if (expected.length > FORECAST_SHARE_ZONE_BUNDLE_MAX_BYTES) throw new Error('Deployed forecast sharing bundle is too large');
        const bundleBytes = await readShareFile('data/live/' + forecastShareZoneBundlePath(entry.id), expected.length);
        if (!bundleBytes.equals(expected)) throw new Error('Deployed forecast sharing bundle differs from sealed source');
      }
    }
    const projection = assembleForecastShareProjection(payloads, descriptor, manifest, expectedBinding);
    assertForecastShareProjectionParity({projection,descriptor,manifest,
      details: parsed['data/live/public-condition-details.json'], registry: parsed['data/zones.geojson']}, expectedBinding);
  }
  const closureVerification = await verifyPublicImplementationClosure({
    baseUrl,
    sourceHead,
    expectedModel,
    expectedBinding,
    expectedContractText,
    expectedBundleText,
    expectedPublicClosure,
    observationNonce,
    fetchImpl,
    httpRetryBudget,
    knownSourceRepair,
  });
  const implementationClosureSha256 = closureVerification.implementationClosureSha256;
  if (knownSourceRepair !== null) {
    if (implementationClosureSha256
      !== knownSourceRepair.sourceImplementationClosureSha256) {
      throw new Error('Known public source repair implementation closure is not exact');
    }
    return Object.freeze({
      schemaVersion: RAVSCORE_OPERATIONAL_SOURCE_REPAIR_VERIFICATION_SCHEMA,
      status: 'repairable-source',
      sourceHead,
      sourceDeploymentHead: knownSourceRepair.sourceHead,
      sourceDeploymentId: knownSourceRepair.sourceDeploymentId,
      repairId: knownSourceRepair.id,
      datasetId: manifest.datasetId,
      productionReferenceAt: manifest.productionReferenceAt,
      model: expectedModel,
      modelBinding: structuredClone(expectedBinding),
      implementationClosureSha256,
      publicManifestSha256: sha256(JSON.stringify(canonical(manifest))),
      missingPublicFiles: closureVerification.missingPublicFiles,
      verifiedPublicFileCount: closureVerification.verifiedPublicFileCount,
      expectedPublicFileCount: closureVerification.expectedPublicFileCount,
      zoneCount: manifest.zoneCount,
      coastalPartCount: manifest.coastalPartCount,
      privatePayloadRead: false,
    });
  }
  return Object.freeze({
    schemaVersion: RAVSCORE_OPERATIONAL_PAGES_VERIFICATION_SCHEMA,
    status: 'passed',
    sourceHead,
    datasetId: manifest.datasetId,
    productionReferenceAt: manifest.productionReferenceAt,
    model: expectedModel,
    modelBinding: structuredClone(expectedBinding),
    implementationClosureSha256,
    publicManifestSha256: sha256(JSON.stringify(canonical(manifest))),
    zoneCount: manifest.zoneCount,
    coastalPartCount: manifest.coastalPartCount,
    privatePayloadRead: false,
  });
}

// Other verification failures cannot admit a narrowly deferred historic read.
const historicForecastEmpty = new WeakSet();
export const isHistoricForecastEmpty = error => historicForecastEmpty.has(error);
const historicPackedDeliveryEmpty = new WeakSet();
export const isHistoricPackedDeliveryEmpty = error => historicPackedDeliveryEmpty.has(error);

export async function verifyRavScoreOperationalPagesDeployment({
  baseUrl,
  sourceHead,
  expectedManifest,
  expectedModel,
  expectedBinding = null,
  expectedContractText,
  expectedBundleText,
  expectedPublicClosure = null,
  observationNonce = null,
  fetchImpl = globalThis.fetch,
  // Pages may serve its previous manifest for up to ten minutes after deploy.
  // Poll only the exact manifest/startup pair; the large package is checked once.
  // A matching manifest can precede its startup bytes during Pages propagation.
  // Transient failures share three short retries and one delayed HTTP read.
  attempts = 121,
  retryDelayMs = 5_000,
  knownSourceRepairId = null,
} = {}) {
  const sealedBinding = expectedBinding ?? MODEL_MODES[expectedModel]?.binding();
  if (!MODEL_MODES[expectedModel]
    || !/^https:\/\//.test(String(baseUrl ?? ''))
    || !/^[a-f0-9]{40}$/.test(String(sourceHead ?? ''))
    || typeof expectedContractText !== 'string'
    || typeof expectedBundleText !== 'string'
    || !/^[A-Za-z0-9._-]{8,128}$/.test(String(observationNonce ?? ''))
    || typeof fetchImpl !== 'function'
    || !Number.isSafeInteger(attempts)
    || attempts < 1
    || attempts > 121
    || !Number.isSafeInteger(retryDelayMs)
    || retryDelayMs < 0
    || retryDelayMs > 5_000) {
    throw new Error('Operational Pages verification inputs are incompatible');
  }
  assertExactPublicRavScoreModelBindingShape(sealedBinding,
    'Operational Pages expected sealed model binding');
  const sealedPublicClosure = expectedPublicClosure
    ?? (await computeRavScorePublicBrowserClosure()).manifest;
  const knownSourceRepair = knownSourceRepairId === null
    ? null
    : knownSourceRepairId === SOURCE_REPAIR.id ? SOURCE_REPAIR : undefined;
  if (knownSourceRepairId !== null && (!knownSourceRepair
    || expectedModel !== 'integrated'
    || sha256(JSON.stringify(canonical(expectedManifest)))
      !== knownSourceRepair.sourcePublicManifestSha256
    || sha256(JSON.stringify(canonical(sealedBinding)))
      !== knownSourceRepair.sourceModelBindingSha256
    || sha256(JSON.stringify(canonical(sealedPublicClosure)))
      !== knownSourceRepair.sourcePublicClosureSha256)) {
    throw new Error('Operational Pages source repair does not match its exact pinned source');
  }
  const httpRetryBudget = { remaining: 3, delayMs: retryDelayMs, delayedHttpRetry: true };
  let manifest, matchedManifestBytes, matchedObservationNonce, sealedStartupBytes;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const manifestObservationNonce = `${observationNonce}-${attempt}`;
    const manifestBytes = await fetchBytes(fetchImpl,
      withCacheBuster(baseUrl, 'data/live/manifest.json', sourceHead, manifestObservationNonce),
      'manifest.json', httpRetryBudget);
    try { manifest = JSON.parse(manifestBytes.toString('utf8')); }
    catch { throw new Error('Deployed operational manifest is not JSON'); }
    if (same(manifest, expectedManifest)) {
      // Invalid sealed digest/size is a contract failure, never propagation.
      if (!SHA256_PATTERN.test(String(manifest.publicConditionsSha256 ?? ''))
        || !Number.isSafeInteger(manifest.publicConditionsBytes) || manifest.publicConditionsBytes <= 0) {
        throw new Error('Deployed operational artifact digest mismatch for data/live/public-conditions.json');
      }
      const startupBytes = await fetchBytes(fetchImpl,
        withCacheBuster(baseUrl, 'data/live/public-conditions.json', sourceHead, manifestObservationNonce),
        'data/live/public-conditions.json', httpRetryBudget);
      if (startupBytes.length === manifest.publicConditionsBytes
        && sha256(startupBytes) === manifest.publicConditionsSha256) {
        matchedManifestBytes = manifestBytes;
        matchedObservationNonce = manifestObservationNonce;
        sealedStartupBytes = startupBytes;
        break;
      }
      if (attempt === attempts) {
        throw new Error('Deployed operational artifact digest mismatch for data/live/public-conditions.json');
      }
    } else if (attempt === attempts) {
      throw new Error('Deployed operational manifest differs from the sealed artifact');
    }
    await new Promise(resolve => setTimeout(resolve, retryDelayMs));
  }
  return verifyOnce({
    manifestFileSha256: sha256(matchedManifestBytes),
    sealedStartupBytes,
    baseUrl,
    sourceHead,
    manifest,
    expectedModel,
    expectedBinding: sealedBinding,
    expectedContractText,
    expectedBundleText,
    expectedPublicClosure: sealedPublicClosure,
    observationNonce: matchedObservationNonce,
    fetchImpl,
    httpRetryBudget,
    knownSourceRepair,
  });
}

function argumentValue(argv, name) {
  const index = argv.indexOf(name);
  if (index < 0 || !argv[index + 1] || argv[index + 1].startsWith('--')) {
    throw new Error(`Operational Pages verification requires ${name}`);
  }
  return argv[index + 1];
}

async function atomicWriteJson(file, value) {
  const destination = path.resolve(file);
  await fs.mkdir(path.dirname(destination), { recursive: true });
  const temporary = `${destination}.tmp-${process.pid}-${crypto.randomBytes(5).toString('hex')}`;
  try {
    await fs.writeFile(temporary, `${JSON.stringify(value)}\n`, { flag: 'wx', mode: 0o600 });
    await fs.rename(temporary, destination);
  } catch (error) {
    await fs.rm(temporary, { force: true }).catch(() => {});
    throw error;
  }
}

async function main() {
  const argv = process.argv.slice(2);
  const expectedModel = argumentValue(argv, '--model');
  const mode = MODEL_MODES[expectedModel];
  if (!mode) throw new Error('Operational Pages model must be integrated or candidate-g');
  const bindingPath = argv.includes('--binding') ? argumentValue(argv, '--binding') : null;
  const contractPath = argv.includes('--contract')
    ? argumentValue(argv, '--contract') : mode.contractPath;
  const bundlePath = argv.includes('--bundle')
    ? argumentValue(argv, '--bundle') : mode.bundlePath;
  const publicClosurePath = argv.includes('--public-closure')
    ? argumentValue(argv, '--public-closure') : null;
  const [expectedManifest, expectedBinding, expectedContractText, expectedBundleText,
    expectedPublicClosure] = await Promise.all([
    fs.readFile(argumentValue(argv, '--manifest'), 'utf8').then(JSON.parse),
    bindingPath
      ? fs.readFile(bindingPath, 'utf8').then(JSON.parse)
      : Promise.resolve(mode.binding()),
    fs.readFile(contractPath, 'utf8'),
    fs.readFile(bundlePath, 'utf8'),
    publicClosurePath
      ? fs.readFile(publicClosurePath, 'utf8').then(JSON.parse)
      : computeRavScorePublicBrowserClosure().then(result => result.manifest),
  ]);
  const result = await verifyRavScoreOperationalPagesDeployment({
    baseUrl: argumentValue(argv, '--base-url'),
    sourceHead: argumentValue(argv, '--source-head'),
    expectedManifest,
    expectedModel,
    expectedBinding,
    expectedContractText,
    expectedBundleText,
    expectedPublicClosure,
    observationNonce: argumentValue(argv, '--observation-nonce'),
    knownSourceRepairId: argv.includes('--known-source-repair-id')
      ? argumentValue(argv, '--known-source-repair-id') : null,
  });
  await atomicWriteJson(argumentValue(argv, '--output'), result);
  console.log(`Operational Pages verified: ${result.model}, ${result.zoneCount}/${result.coastalPartCount}, private payload read: false.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(`Operational Pages verification failed closed: ${error.message}`);
    process.exitCode = 1;
  });
}
