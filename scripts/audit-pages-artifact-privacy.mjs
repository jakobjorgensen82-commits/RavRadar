#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { readForecastShareProjectionFiles, auditForecastShareProjectionFiles } from './build-forecast-share-projection.mjs';
import { FORECAST_SHARE_ZONE_BUNDLE_DIRECTORY, FORECAST_SHARE_ZONE_BUNDLE_MODULE } from '../js/services/forecast-share-zone-bundle.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { PROFILE_BINDING } from '../js/jordrav/profile-examples.js';
import { assertPublicDeliveryDocument } from '../js/core/public-delivery-contract.js';
import { publicDeliveryTransportEntries } from '../js/services/public-delivery-transport-binding.js';
import { readPublicDeliveryJsonFile } from './lib/public-delivery-json-transport.mjs';
import { assertPublicDeliveryNestedBinding } from './lib/public-delivery-nested-binding.mjs';
import {
  assertRavScoreModelBinding,
  ravScoreModelBinding,
} from '../js/core/ravscore-model-contract.js';
import { assertReleaseContractMetadata } from './lib/release-contract-metadata.mjs';
import {
  assertRavScoreModelBinding as assertCandidateGRollbackModelBinding,
  ravScoreModelBinding as candidateGRollbackModelBinding,
} from './rollback-assets/ravscore-model-contract.js';
import {
  RAVSCORE_PUBLIC_DETAILS_KIND,
  RAVSCORE_PUBLIC_STARTUP_KIND,
  assertPublicRuntimeEnvelope,
  canonicalPublicRuntimeJson,
  publicRuntimeDocumentBody,
} from '../js/core/ravscore-public-runtime-contract.js';

const EXPECTED_LIVE_FILES = new Set([
  'data/live/manifest.json',
  'data/live/public-conditions.json',
  'data/live/public-condition-details.json',
  'data/live/coastal-parts-v2.json',
]);

const EXPECTED_PUBLIC_PATHS = Object.freeze({
  conditionsPath: './public-conditions.json',
  conditionDetailsPath: './public-condition-details.json',
});
const ZONE_REGISTRY_FILE = 'data/zones.geojson';
const CURRENT_ARROW_LAND_MASK_FILE = 'data/map/current-arrow-land-mask.json';
const PUBLIC_VERSION_FILE = 'version.json';
const PAGES_PUBLISHED_SITE_LIMIT_BYTES = 1_000_000_000;
const PAGES_MINIMUM_HEADROOM_BYTES = 150_000_000;
const PUBLIC_JORDRAV_PROFILE_FILE = 'data/jordrav/context-20261006/profiles.json';
const PUBLIC_CLIENT_MODULES = new Set([
  'js/services/private-trip-study.js',
  'js/ui/admin-private-trip-study.js',
]);

const SHA256_PATTERN = /^[a-f0-9]{64}$/;
const SEMVER_PATTERN = /^\d+\.\d+\.\d+$/;
const PRIVATE_RUNTIME_MANIFEST_KIND = 'RAVRADAR_PRIVATE_PRODUCTION_RUNTIME_BUNDLE';
const PRIVATE_RUNTIME_PRIVACY_CLASS = 'PRIVATE_PRODUCTION_RUNTIME';
const PRIVATE_FIELD = /^(candidateG|ravScoreModel|ravScoreState|state|stateHistory|modelState|derivedState|currentState|continuationState|stateKey|samplingContext|samplingContextKey|transportEvidence|currentEvidence|waveEvidence|rawPayload|privatePayload|diagnostic|diagnostics|privateDiagnostic|runtimeDiagnostic|runtimeDiagnostics|continuationCheckpoint|privateEstablishedNativeCurrentOrigin)$/i;
const PRIVATE_PATH_FIELD = /^(fullConditionsPath|currentPilotHistoryPath|checkpointPath|diagnosticsPath|privatePath|cachePath)$/i;
const RAW_VECTOR_FIELD = /^(currentUMps|currentVMps|uMps|vMps|rawU|rawV|uo|vo|eastwardCurrent|northwardCurrent|eastwardSeaWaterVelocity|northwardSeaWaterVelocity)$/i;
const PRIVATE_SAMPLING_FIELD = /^(gridPoint|gridIndex|gridCell|gridCoordinates|nativeGrid|samplingPoint|samplePoint|samplingCoordinates|privatePoint|privateCoordinates)$/i;
const COORDINATE_FIELD = /^(coordinates?|coords?|latitude|longitude|lat|lon|lng)$/i;
const MODEL_BINDING_FIELD = /^(modelBinding|ravScoreModelBinding)$/i;
const FORBIDDEN_RELEASE_CONTRACT_FIELD = /^(activeModel|activeModelId|activeDeploymentId|deploymentId|runId|runAttempt|sourceHead|generatedAt|releasedAt|updatedAt|privatePayload|rawPayload|privateData|credentials|secrets|coordinates|waterPoint|landPoint|currentUMps|currentVMps)$/i;
const INTEGRATED_MODEL_BINDING = ravScoreModelBinding();
const CANDIDATE_G_ROLLBACK_MODEL_BINDING = candidateGRollbackModelBinding();

function normalizedPath(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .replaceAll('\\', '/')
    .replace(/^\.\//, '')
    .replace(/\/+/g, '/')
    .toLowerCase();
}

function relativePath(root, target) {
  return path.relative(root, target).split(path.sep).join('/');
}

function safePath(value) {
  return String(value ?? '')
    .replace(/[^A-Za-z0-9_./\-[\]]/g, '_')
    .slice(0, 240);
}

function sha256(bufferOrText) {
  return crypto.createHash('sha256').update(bufferOrText).digest('hex');
}

function privatePathReason(value) {
  let candidate = normalizedPath(value).split(/[?#]/, 1)[0];
  try {
    candidate = decodeURIComponent(candidate);
  } catch {
    // Invalid percent encoding stays subject to the literal checks below.
  }
  candidate = normalizedPath(candidate);
  const segments = candidate.split('/').filter(Boolean);
  for (const segment of segments) {
    if (segment === 'conditions.json'
      || (/conditions/.test(segment)
        && segment !== 'public-conditions.json'
        && segment !== 'public-condition-details.json')) return 'full conditions';
    if (/(?:^|[-_.])dmi(?:[-_.].*)?cache|cache(?:[-_.].*)?dmi/.test(segment)) return 'DMI cache';
    if (/pilot(?:[-_.].*)?history|history(?:[-_.].*)?pilot/.test(segment)) return 'pilot history';
    if (/checkpoint/.test(segment)) return 'checkpoint';
    if (/diagnostics?/.test(segment)) return 'diagnostics';
    if (/(?:^|[-_.])private(?:[-_.]|$)/.test(segment)) return 'private artifact';
    if (/candidate[-_.]?g.*recovery|continuation.*recovery/.test(segment)) return 'private recovery';
  }
  return null;
}

async function isExactPublicClientModule(entry) {
  if (entry.kind !== 'file' || !PUBLIC_CLIENT_MODULES.has(entry.relative)) return false;
  // Only the two reviewed browser files may have a private-looking entry name.
  // Neither JSON references nor private payload fingerprints use this exception.
  const source = new URL(`../${entry.relative}`, import.meta.url);
  try {
    const [sourceStat, artifactStat] = await Promise.all([
      fs.lstat(source), fs.lstat(entry.absolute),
    ]);
    if (!sourceStat.isFile() || sourceStat.isSymbolicLink()
      || !artifactStat.isFile() || artifactStat.isSymbolicLink()) return false;
    const [sourceBytes, artifactBytes] = await Promise.all([
      fs.readFile(source), fs.readFile(entry.absolute),
    ]);
    return sourceBytes.equals(artifactBytes);
  } catch {
    return false;
  }
}

function isPathLikeString(value) {
  return typeof value === 'string' && (/[/\\]/.test(value) || /\.json(?:[?#]|$)/i.test(value));
}

function isApprovedCoordinatePath(file, tokens, boundPublicProfile = false, boundMapHour = false) {
  const normalizedFile = normalizedPath(file);
  const last = String(tokens.at(-1) ?? '');
  const previous = String(tokens.at(-2) ?? '');

  // These are the original public Jupiter point coordinates. Approval is
  // restricted to the exact client SHA/byte-bound snapshot and its two leaves;
  // the rest of the recursive private-field/fingerprint audit still runs.
  if (boundPublicProfile && normalizedFile === PUBLIC_JORDRAV_PROFILE_FILE
    && tokens.length === 3 && tokens[0] === 'profiles'
    && Number.isSafeInteger(tokens[1]) && tokens[1] >= 0 && tokens[1] < 16
    && (last === 'latitude' || last === 'longitude')) return true;

  if (boundMapHour && /^data\/live\/forecast\/[a-f0-9]{64}\.json$/.test(normalizedFile)
    && tokens.length === 4 && tokens[0] === 'parts'
    && (previous === 'current' || previous === 'wind') && last === 'point') return true;

  if (normalizedFile.endsWith('.geojson') && tokens.includes('coordinates')) return true;

  if (normalizedFile === 'data/live/coastal-parts-v2.json') {
    if (last === 'landPoint' || last === 'waterPoint') return true;
    if (tokens.includes('geometry') && tokens.includes('coordinates')) return true;
  }

  if (normalizedFile === 'data/live/public-conditions.json'
    || normalizedFile === 'data/live/public-condition-details.json'
    || /^data\/live\/forecast\/[a-f0-9]{64}\.json$/.test(normalizedFile)) {
    if (last === 'landPoint' || last === 'waterPoint') return true;
    if (previous === 'flowPoints' && (last === 'current' || last === 'wind')) return true;
  }

  return false;
}

function displayJsonPath(file, tokens) {
  const leaf = tokens.at(-1);
  const field = typeof leaf === 'string' && /^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(leaf)
    ? leaf
    : '[redacted-field]';
  return `${safePath(file)}#${field}@depth-${tokens.length}`;
}

function isCoordinatePair(value) {
  return Array.isArray(value)
    && value.length === 2
    && value.every(item => typeof item === 'number' && Number.isFinite(item));
}

function hasCoordinateShape(value) {
  if (typeof value === 'number') return Number.isFinite(value);
  if (!Array.isArray(value)) return false;
  if (isCoordinatePair(value)) return true;
  return value.some(item => Array.isArray(item) && hasCoordinateShape(item));
}

function scanJsonPrivacy(value, { file, tokens = [], issues, boundPublicProfile = false, boundMapHour = false }) {
  if (Array.isArray(value)) {
    if (normalizedPath(file).startsWith('data/live/')
      && isCoordinatePair(value)
      && !isApprovedCoordinatePath(file, tokens, boundPublicProfile, boundMapHour)) {
      issues.push(`unapproved coordinate-like pair at ${displayJsonPath(file, tokens)}`);
    }
    value.forEach((item, index) => scanJsonPrivacy(item, { file, tokens: [...tokens, index], issues, boundPublicProfile, boundMapHour }));
    return;
  }

  if (!value || typeof value !== 'object') {
    if (isPathLikeString(value)) {
      const reason = privatePathReason(value);
      if (reason) issues.push(`${reason} reference at ${displayJsonPath(file, tokens)}`);
    }
    return;
  }

  const normalizedKeys = new Set(Object.keys(value).map(key => key.toLowerCase()));
  if ((normalizedKeys.has('u') && normalizedKeys.has('v'))
    || (normalizedKeys.has('uo') && normalizedKeys.has('vo'))) {
    issues.push(`raw vector component pair at ${displayJsonPath(file, tokens)}`);
  }

  for (const [key, nested] of Object.entries(value)) {
    const nestedTokens = [...tokens, key];
    const fieldPath = displayJsonPath(file, nestedTokens);
    if (PRIVATE_FIELD.test(key)) issues.push(`private state field at ${fieldPath}`);
    if (PRIVATE_PATH_FIELD.test(key)) issues.push(`private path field at ${fieldPath}`);
    if (RAW_VECTOR_FIELD.test(key)) issues.push(`raw vector field at ${fieldPath}`);
    if (PRIVATE_SAMPLING_FIELD.test(key)) issues.push(`private sampling/grid field at ${fieldPath}`);
    if (COORDINATE_FIELD.test(key)
      && hasCoordinateShape(nested)
      && !isApprovedCoordinatePath(file, nestedTokens, boundPublicProfile, boundMapHour)) {
      issues.push(`unapproved coordinate field at ${fieldPath}`);
    }
    scanJsonPrivacy(nested, { file, tokens: nestedTokens, issues, boundPublicProfile, boundMapHour });
  }
}

async function collectEntries(root, directory = root, entries = [], issues = []) {
  const children = await fs.readdir(directory, { withFileTypes: true });
  children.sort((left, right) => left.name.localeCompare(right.name, 'en'));
  for (const child of children) {
    const absolute = path.join(directory, child.name);
    const relative = relativePath(root, absolute);
    const stat = await fs.lstat(absolute);
    if (child.isSymbolicLink() || stat.isSymbolicLink()) {
      issues.push(`symbolic link at ${safePath(relative)}`);
      continue;
    }
    if (child.isDirectory()) {
      entries.push({ absolute, relative, kind: 'directory' });
      await collectEntries(root, absolute, entries, issues);
      continue;
    }
    if (!child.isFile()) {
      issues.push(`non-regular artifact entry at ${safePath(relative)}`);
      continue;
    }
    entries.push({ absolute, relative, kind: 'file', size: stat.size });
  }
  return { entries, issues };
}

async function loadPrivateRuntimeFingerprints(privateManifestPath, { required }) {
  if (!privateManifestPath) {
    if (required) throw new PagesArtifactPrivacyError([
      'validated private runtime fingerprint manifest is required',
    ]);
    return new Set();
  }
  let manifest;
  try {
    const stat = await fs.lstat(privateManifestPath);
    if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('not a regular file');
    manifest = JSON.parse(await fs.readFile(privateManifestPath, 'utf8'));
  } catch {
    throw new PagesArtifactPrivacyError([
      'validated private runtime fingerprint manifest is unavailable',
    ]);
  }
  if (manifest?.schemaVersion !== '1.0.0'
    || manifest?.kind !== PRIVATE_RUNTIME_MANIFEST_KIND
    || manifest?.privacyClass !== PRIVATE_RUNTIME_PRIVACY_CLASS
    || !Array.isArray(manifest?.files)
    || manifest.files.length < 1
    || manifest.fileCount !== manifest.files.length) {
    throw new PagesArtifactPrivacyError([
      'private runtime fingerprint manifest has an incompatible contract',
    ]);
  }
  const fingerprints = new Set();
  for (const file of manifest.files) {
    if (file?.privacyClass !== PRIVATE_RUNTIME_PRIVACY_CLASS
      || !Number.isSafeInteger(file?.bytes)
      || file.bytes < 1
      || !SHA256_PATTERN.test(String(file?.sha256 ?? ''))) {
      throw new PagesArtifactPrivacyError([
        'private runtime fingerprint manifest contains an invalid file descriptor',
      ]);
    }
    const fingerprint = `${file.bytes}:${file.sha256}`;
    if (fingerprints.has(fingerprint)) {
      throw new PagesArtifactPrivacyError([
        'private runtime fingerprint manifest contains a duplicate payload descriptor',
      ]);
    }
    fingerprints.add(fingerprint);
  }
  return fingerprints;
}

function scanReleaseContractFields(value, { issues, tokens = [] }) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => scanReleaseContractFields(item, {
      issues,
      tokens: [...tokens, index],
    }));
    return;
  }
  if (!value || typeof value !== 'object') return;
  for (const [key, nested] of Object.entries(value)) {
    const nestedTokens = [...tokens, key];
    if (FORBIDDEN_RELEASE_CONTRACT_FIELD.test(key)) {
      issues.push(`version.json releaseContract contains forbidden field ${safePath(key)}`);
    }
    scanReleaseContractFields(nested, { issues, tokens: nestedTokens });
  }
}

function validatePublicVersion(document, issues) {
  const expectedKeys = ['minimumSupportedVersion', 'releaseContract', 'releasedAt', 'version'];
  const actualKeys = document && typeof document === 'object' && !Array.isArray(document)
    ? Object.keys(document).sort()
    : [];
  if (JSON.stringify(actualKeys) !== JSON.stringify(expectedKeys)) {
    issues.push('version.json has an unexpected public field set');
    return;
  }
  if (!SEMVER_PATTERN.test(String(document.version ?? ''))
    || document.minimumSupportedVersion !== document.version
    || typeof document.releasedAt !== 'string'
    || !Number.isFinite(Date.parse(document.releasedAt))) {
    issues.push('version.json has an invalid public release identity');
  }
  scanReleaseContractFields(document.releaseContract, { issues });
  try {
    assertReleaseContractMetadata(document.releaseContract, {
      releaseVersion: document.version,
    });
  } catch {
    issues.push('version.json releaseContract is missing, stale or incompatible');
  }
}

function resolveSealedModelBinding(binding, issues) {
  try {
    assertRavScoreModelBinding(binding, 'public manifest integrated model binding');
    return INTEGRATED_MODEL_BINDING;
  } catch {
    // Candidate G is the only other sealed public model accepted for rollback.
  }
  try {
    assertCandidateGRollbackModelBinding(binding, 'public manifest Candidate G rollback binding');
    return CANDIDATE_G_ROLLBACK_MODEL_BINDING;
  } catch {
    issues.push('manifest.ravScoreModelBinding is not an exact sealed integrated or Candidate G rollback binding');
    return null;
  }
}

function exactBindingMatches(binding, expectedBinding) {
  if (!binding || typeof binding !== 'object' || Array.isArray(binding)
    || !expectedBinding || typeof expectedBinding !== 'object') return false;
  const prototype = Object.getPrototypeOf(binding);
  if (prototype !== Object.prototype && prototype !== null) return false;
  const expectedKeys = Object.keys(expectedBinding).sort();
  const actualKeys = Object.keys(binding).sort();
  return actualKeys.length === expectedKeys.length
    && actualKeys.every((key, index) => key === expectedKeys[index]
      && binding[key] === expectedBinding[key]);
}

function addBindingIssue(binding, label, issues, expectedBinding) {
  if (!exactBindingMatches(binding, expectedBinding)) {
    issues.push(`${safePath(label)} is not bound to the selected sealed RavScore model`);
  }
}

function scanAtomicFields(value, {
  label,
  datasetId,
  productionReferenceAt,
  expectedBinding,
  issues,
  tokens = [],
}) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => scanAtomicFields(item, {
      label, datasetId, productionReferenceAt, expectedBinding, issues, tokens: [...tokens, index],
    }));
    return;
  }
  if (!value || typeof value !== 'object') return;

  for (const [key, nested] of Object.entries(value)) {
    const nestedTokens = [...tokens, key];
    const fieldPath = displayJsonPath(label, nestedTokens);
    if (MODEL_BINDING_FIELD.test(key)) addBindingIssue(nested, fieldPath, issues, expectedBinding);
    if (key === 'scoreProfileId' || key === 'activeProfileId') {
      if (nested !== expectedBinding.modelId) issues.push(`${safePath(fieldPath)} has a cross-model profile id`);
    }
    if (key === 'stateSchemaVersion' && nested !== expectedBinding.stateSchemaVersion) {
      issues.push(`${safePath(fieldPath)} has a cross-model state schema`);
    }
    if (key === 'modelContractSha256' && nested !== expectedBinding.modelContractSha256) {
      issues.push(`${safePath(fieldPath)} has a cross-model contract digest`);
    }
    if (key === 'modelBundleSha256' && nested !== expectedBinding.modelBundleSha256) {
      issues.push(`${safePath(fieldPath)} has a cross-model bundle digest`);
    }
    if (key === 'datasetId' && nested !== datasetId) {
      issues.push(`${safePath(fieldPath)} has a cross-dataset binding`);
    }
    if (key === 'productionReferenceAt' && nested !== productionReferenceAt) {
      issues.push(`${safePath(fieldPath)} has a cross-reference-time binding`);
    }
    scanAtomicFields(nested, { label, datasetId, productionReferenceAt, expectedBinding, issues, tokens: nestedTokens });
  }
}

function validatePublicRuntime({ manifest, startup, details, coastalParts, zoneRegistry, texts, issues }) {
  const datasetId = typeof manifest?.datasetId === 'string' ? manifest.datasetId.trim() : '';
  const productionReferenceAt = manifest?.productionReferenceAt;
  const expectedBinding = resolveSealedModelBinding(manifest?.ravScoreModelBinding, issues)
    ?? INTEGRATED_MODEL_BINDING;

  if (manifest?.schemaVersion !== 4 || manifest?.complete !== true) {
    issues.push('data/live/manifest.json is not a complete schema-4 manifest');
  }
  if (!datasetId) issues.push('data/live/manifest.json lacks a dataset id');
  if (typeof productionReferenceAt !== 'string' || !Number.isFinite(Date.parse(productionReferenceAt))) {
    issues.push('data/live/manifest.json lacks a valid production reference');
  }
  if (typeof manifest?.generatedAt !== 'string' || !Number.isFinite(Date.parse(manifest.generatedAt))) {
    issues.push('data/live/manifest.json lacks a valid generation time');
  }

  for (const [field, expected] of Object.entries(EXPECTED_PUBLIC_PATHS)) {
    if (manifest?.[field] !== expected) issues.push(`data/live/manifest.json has an invalid ${field}`);
  }
  if (manifest?.coastalPartsPath !== './coastal-parts-v2.json') {
    issues.push('data/live/manifest.json has an invalid coastalPartsPath');
  }
  if (manifest?.zoneRegistryPath !== './data/zones.geojson') {
    issues.push('data/live/manifest.json has an invalid zoneRegistryPath');
  }

  addBindingIssue(manifest?.ravScoreModelBinding, 'manifest.ravScoreModelBinding', issues, expectedBinding);
  addBindingIssue(manifest?.ravScoreRuntime?.modelBinding, 'manifest.ravScoreRuntime.modelBinding', issues, expectedBinding);

  const publicHash = sha256(texts.startup);
  const detailsHash = sha256(texts.details);
  const publicBytes = Buffer.byteLength(texts.startup);
  const detailsBytes = Buffer.byteLength(texts.details);
  const publicBodyHash = sha256(canonicalPublicRuntimeJson(publicRuntimeDocumentBody(startup)));
  const detailsBodyHash = sha256(canonicalPublicRuntimeJson(publicRuntimeDocumentBody(details)));

  const digestChecks = [
    [manifest?.publicConditionsSha256, publicHash, 'manifest public-conditions file digest'],
    [manifest?.publicConditionDetailsSha256, detailsHash, 'manifest detail file digest'],
    [manifest?.ravScoreRuntime?.startup?.fileSha256, publicHash, 'runtime startup file digest'],
    [manifest?.ravScoreRuntime?.details?.fileSha256, detailsHash, 'runtime detail file digest'],
    [startup?.ravScoreRuntime?.payloadBodySha256, publicBodyHash, 'startup body digest'],
    [details?.ravScoreRuntime?.payloadBodySha256, detailsBodyHash, 'detail body digest'],
    [manifest?.ravScoreRuntime?.startup?.payloadBodySha256, publicBodyHash, 'manifest startup body digest'],
    [manifest?.ravScoreRuntime?.details?.payloadBodySha256, detailsBodyHash, 'manifest detail body digest'],
  ];
  for (const [actual, expected, label] of digestChecks) {
    if (!SHA256_PATTERN.test(String(actual ?? '')) || actual !== expected) issues.push(`${label} mismatch`);
  }
  if (manifest?.publicConditionsBytes !== publicBytes
    || manifest?.ravScoreRuntime?.startup?.bytes !== publicBytes) {
    issues.push('public-conditions byte count mismatch');
  }
  if (manifest?.publicConditionDetailsBytes !== detailsBytes
    || manifest?.ravScoreRuntime?.details?.bytes !== detailsBytes) {
    issues.push('public-condition-details byte count mismatch');
  }

  try {
    assertPublicRuntimeEnvelope(startup, {
      kind: RAVSCORE_PUBLIC_STARTUP_KIND,
      datasetId,
      productionReferenceAt,
      payloadBodySha256: publicBodyHash,
      modelBinding: expectedBinding,
      label: 'startup payload',
    });
  } catch {
    issues.push('public-conditions runtime envelope mismatch');
  }
  try {
    assertPublicRuntimeEnvelope(details, {
      kind: RAVSCORE_PUBLIC_DETAILS_KIND,
      datasetId,
      productionReferenceAt,
      payloadBodySha256: detailsBodyHash,
      modelBinding: expectedBinding,
      label: 'detail payload',
    });
  } catch {
    issues.push('public-condition-details runtime envelope mismatch');
  }

  if (manifest?.ravScoreRuntime?.startup?.kind !== RAVSCORE_PUBLIC_STARTUP_KIND) {
    issues.push('manifest startup runtime kind mismatch');
  }
  if (manifest?.ravScoreRuntime?.details?.kind !== RAVSCORE_PUBLIC_DETAILS_KIND) {
    issues.push('manifest detail runtime kind mismatch');
  }

  if (startup?.generatedAt !== manifest?.generatedAt || details?.generatedAt !== manifest?.generatedAt) {
    issues.push('public runtime generation-time mismatch');
  }
  const manifestZoneCount = manifest?.zoneCount;
  if (!Number.isInteger(manifestZoneCount) || manifestZoneCount < 1
    || Object.keys(startup?.zones ?? {}).length !== manifestZoneCount
    || Object.keys(details?.zones ?? {}).length !== manifestZoneCount) {
    issues.push('manifest and public runtime zone count mismatch');
  }
  scanAtomicFields(startup, {
    label: 'public-conditions', datasetId, productionReferenceAt, expectedBinding, issues,
  });
  scanAtomicFields(details, {
    label: 'public-condition-details', datasetId, productionReferenceAt, expectedBinding, issues,
  });
  scanAtomicFields(manifest, {
    label: 'manifest', datasetId, productionReferenceAt, expectedBinding, issues,
  });

  if (coastalParts?.schemaVersion !== 2 || coastalParts?.enabled !== true
    || !coastalParts?.zones || typeof coastalParts.zones !== 'object' || Array.isArray(coastalParts.zones)) {
    issues.push('coastal-parts-v2 has an invalid public contract');
  } else {
    const rows = Object.values(coastalParts.zones).flatMap(value => Array.isArray(value) ? value : []);
    const ids = rows.map(row => row?.partId).filter(value => typeof value === 'string' && value.length > 0);
    if (rows.length !== coastalParts.partCount || new Set(ids).size !== rows.length) {
      issues.push('coastal-parts-v2 part count or identity mismatch');
    }
    if (Object.keys(coastalParts.zones).length !== coastalParts.zoneCount) {
      issues.push('coastal-parts-v2 zone count mismatch');
    }
    if (manifest?.coastalPartCount !== coastalParts.partCount) {
      issues.push('manifest and coastal-parts-v2 count mismatch');
    }
    for (const document of [startup, details]) {
      if (document?.coastalParts?.expectedPartCount !== coastalParts.partCount) {
        issues.push('public runtime and coastal-parts-v2 count mismatch');
      }
    }
  }

  if (manifest?.coastalPartsPath !== './coastal-parts-v2.json'
    || manifest?.coastalPartsSha256 !== sha256(texts.coastalParts)
    || manifest?.coastalPartsBytes !== Buffer.byteLength(texts.coastalParts)) {
    issues.push('coastal-parts-v2 manifest binding mismatch');
  }
  if (manifest?.zoneRegistryPath !== './data/zones.geojson'
    || manifest?.zoneRegistrySha256 !== sha256(texts.zoneRegistry)
    || manifest?.zoneRegistryBytes !== Buffer.byteLength(texts.zoneRegistry)) {
    issues.push('zones.geojson manifest binding mismatch');
  }
  const registered = Array.isArray(zoneRegistry?.features) ? zoneRegistry.features : [];
  const activeZoneIds = registered
    .filter(feature => feature?.properties?.zoneStatus === 'active')
    .map(feature => feature?.properties?.id);
  const startupZoneIds = Object.keys(startup?.zones ?? {});
  const coastalZoneIds = Object.keys(coastalParts?.zones ?? {});
  if (zoneRegistry?.type !== 'FeatureCollection'
    || registered.some(feature => typeof feature?.properties?.id !== 'string'
      || !feature.properties.id)
    || new Set(registered.map(feature => feature.properties.id)).size !== registered.length
    || registered.length !== manifest?.zoneRegistryFeatureCount
    || activeZoneIds.length !== manifest?.zoneRegistryActiveCount
    || manifest?.zoneRegistryActiveCount < manifestZoneCount
    || startupZoneIds.length !== manifestZoneCount
    || coastalZoneIds.length !== manifestZoneCount
    || startupZoneIds.some(zoneId => !activeZoneIds.includes(zoneId)
      || !coastalZoneIds.includes(zoneId))) {
    issues.push('zones.geojson identity or active-zone coverage mismatch');
  }
}

export class PagesArtifactPrivacyError extends Error {
  constructor(issues) {
    const unique = [...new Set(issues)];
    super(`Pages artifact rejected with ${unique.length} privacy/atomicity issue(s): ${unique.slice(0, 30).join('; ')}`);
    this.name = 'PagesArtifactPrivacyError';
    this.issues = unique;
  }
}

export async function auditPagesArtifactPrivacy(siteRoot, {
  privateManifestPath = null,
  requirePrivateManifest = false,
} = {}) {
  if (!siteRoot) throw new Error('A Pages artifact directory must be provided');
  const root = path.resolve(siteRoot);
  let rootStat;
  try {
    rootStat = await fs.lstat(root);
  } catch {
    throw new Error('The Pages artifact directory does not exist');
  }
  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) {
    throw new PagesArtifactPrivacyError(['artifact root is not a real directory']);
  }

  const privateFingerprints = await loadPrivateRuntimeFingerprints(
    privateManifestPath,
    { required: requirePrivateManifest },
  );
  const { entries, issues } = await collectEntries(root);
  const files = entries.filter(entry => entry.kind === 'file');
  const uncompressedFileBytes = files.reduce((total, file) => total + file.size, 0);
  if (uncompressedFileBytes > PAGES_PUBLISHED_SITE_LIMIT_BYTES) {
    throw new Error(`Pages artifact exceeds the published site limit: ${uncompressedFileBytes} > ${PAGES_PUBLISHED_SITE_LIMIT_BYTES} bytes.`);
  }
  let deliveryManifest = null;
  let deliveryEntries = [];
  let mapEntries = [];
  let bulkArchive = null;
  let bulkReader = null;
  try {
    deliveryManifest = JSON.parse(await fs.readFile(path.join(root, 'data/live/manifest.json'), 'utf8'));
    deliveryEntries = publicDeliveryTransportEntries(deliveryManifest);
    if (deliveryManifest.publicConditionDetailsArchive !== undefined) {
      const { publicBulkArchiveEntry, readVerifiedPublicBulkArchive } = await import('./lib/public-bulk-details-archive.mjs');
      bulkArchive = publicBulkArchiveEntry(deliveryManifest);
      bulkReader = readVerifiedPublicBulkArchive;
    }
    if (deliveryManifest.detailDelivery?.mapHours !== undefined) {
      const { mapHourPagesInventory } = await import('./lib/public-map-hour-pages.mjs');
      mapEntries = await mapHourPagesInventory({ liveDirectory: path.join(root, 'data/live'),
        manifest: deliveryManifest, fullEntries: deliveryEntries });
    }
  } catch { issues.push('invalid public delivery manifest'); }
  const deliveryFiles = new Map(deliveryEntries.map(entry => [`data/live/${entry.path.slice(2)}`, entry]));
  const mapFiles = new Map(mapEntries.map(entry => [`data/live/${entry.path.slice(2)}`, entry]));
  // The deployed, closure-bound compact reader requires the index and all210 zone files.
  const shareRequired = files.some(file => file.relative === 'js/services/forecast-share-projection.js');
  const bundlesRequired = files.some(file => file.relative === FORECAST_SHARE_ZONE_BUNDLE_MODULE);
  let shareFiles = null;
  try {
    shareFiles = await readForecastShareProjectionFiles({ liveDirectory: path.join(root, 'data/live'),
      manifestText: await fs.readFile(path.join(root, 'data/live/manifest.json'), 'utf8'), required: shareRequired, bundlesRequired });
  } catch { issues.push('invalid or missing public forecast sharing projection'); }
  const sharePaths = shareFiles ? ['data/live/forecast-share.json', 'data/live/forecast-share-trust.json',
    ...shareFiles.descriptor.zones.map(file => 'data/live/' + file.path.slice(2)),
    ...shareFiles.bundleFiles.map(file => 'data/live/' + file.relative)] : [];
  const expectedFiles = new Set([...EXPECTED_LIVE_FILES, ...deliveryFiles.keys(), ...mapFiles.keys(), ...sharePaths]);
  const bulkLogicalPath = 'data/live/public-condition-details.json';
  const bulkPhysicalPath = bulkArchive ? 'data/live/' + bulkArchive.path.slice(2) : null;
  if (bulkPhysicalPath) {
    expectedFiles.delete(bulkLogicalPath);
    expectedFiles.add(bulkPhysicalPath);
  }
  const pathKeys = new Map();
  for (const entry of entries) {
    const key = normalizedPath(entry.relative);
    if (pathKeys.has(key)) issues.push(`case-normalized path collision at ${safePath(entry.relative)}`);
    pathKeys.set(key, entry.relative);
    const reason = privatePathReason(entry.relative);
    if (reason && !(reason === 'private artifact' && await isExactPublicClientModule(entry))) {
      issues.push(`${reason} path at ${safePath(entry.relative)}`);
    }
    if (key === 'data/live' && entry.relative !== 'data/live') {
      issues.push(`non-canonical live directory at ${safePath(entry.relative)}`);
    }
    if (key.startsWith('data/live/') && !expectedFiles.has(entry.relative)
      && !(entry.relative === 'data/live/forecast' && entry.kind === 'directory' && deliveryFiles.size > 0)
      && !(entry.relative === 'data/live/share' && entry.kind === 'directory' && shareFiles !== null)
      && !(entry.relative === 'data/live/' + FORECAST_SHARE_ZONE_BUNDLE_DIRECTORY
        && entry.kind === 'directory' && shareFiles?.bundleFiles.length > 0)) {
      issues.push(`unexpected live artifact at ${safePath(entry.relative)}`);
    }
  }

  const fileByRelative = new Map(files.map(file => [file.relative, file]));
  for (const expected of expectedFiles) {
    if (!fileByRelative.has(expected)) issues.push(`missing required live artifact at ${expected}`);
  }
  if (!fileByRelative.has(ZONE_REGISTRY_FILE)) {
    issues.push(`missing required public zone registry at ${ZONE_REGISTRY_FILE}`);
  }
  if (!fileByRelative.has(PUBLIC_VERSION_FILE)) {
    issues.push(`missing required public release contract at ${PUBLIC_VERSION_FILE}`);
  }

  const parsed = new Map();
  const texts = new Map();
  const currentArrowCoast = deliveryManifest?.detailDelivery?.currentArrowCoast;
  const createCoastProjection = currentArrowCoast === undefined ? null
    : (await import('./lib/public-map-hour-projection.mjs')).createCurrentArrowCoastProjection;
  const coastInputs = new Set(['data/live/public-conditions.json', ZONE_REGISTRY_FILE]);
  // Parse the existing startup inputs before streaming the already-verified map hours.
  const auditFiles = createCoastProjection
    ? [...files.filter(file => coastInputs.has(file.relative)), ...files.filter(file => !coastInputs.has(file.relative))]
    : files;
  let coastProjection;
  for (const file of auditFiles) {
    if (privateFingerprints.size > 0) {
      const bytes = await fs.readFile(file.absolute);
      if (privateFingerprints.has(`${bytes.length}:${sha256(bytes)}`)) {
        issues.push(`exact private runtime payload fingerprint at ${safePath(file.relative)}`);
      }
    }
    if (file.relative === bulkPhysicalPath) {
      try {
        if (file.size !== bulkArchive.bytes) throw new Error('size');
        const bytes = await bulkReader({ manifest: deliveryManifest, archiveBytes: await fs.readFile(file.absolute) });
        if (privateFingerprints.has(`${bytes.length}:${sha256(bytes)}`)) {
          issues.push(`exact private runtime payload fingerprint at ${safePath(file.relative)}`);
        }
        const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        const document = JSON.parse(text);
        scanJsonPrivacy(document, { file: bulkLogicalPath, issues });
        parsed.set(bulkLogicalPath, document);
        texts.set(bulkLogicalPath, text);
      } catch { issues.push(`invalid public bulk archive at ${safePath(file.relative)}`); }
      continue;
    }
    const mapHour = mapFiles.get(file.relative);
    if (mapHour) {
      try {
        if (file.size !== mapHour.bytes) throw new Error('size');
        const document = await mapHour.read(await fs.readFile(file.absolute));
        scanJsonPrivacy(document, { file: file.relative, issues, boundMapHour: true });
        if (createCoastProjection && document.landing) {
          coastProjection ??= createCoastProjection({
            publicDocument: parsed.get('data/live/public-conditions.json'),
            zoneRegistry: parsed.get(ZONE_REGISTRY_FILE),
            productionReferenceAt: deliveryManifest.productionReferenceAt,
          });
          coastProjection.includeFrame(document);
        }
      } catch { issues.push(`invalid compact map binding at ${safePath(file.relative)}`); }
      continue;
    }
    if (!/\.(?:json|geojson)$/i.test(file.relative)) continue;
    const delivery = deliveryFiles.get(file.relative);
    if (delivery) {
      try {
        const loaded = await readPublicDeliveryJsonFile(file.absolute, delivery, deliveryManifest.detailDelivery?.coldHoursSchema === 1);
        if (loaded.encoded && privateFingerprints.has(`${loaded.logicalBytes}:${loaded.logicalSha256}`)) {
          issues.push(`exact private runtime payload fingerprint at ${safePath(file.relative)}`);
        }
        scanJsonPrivacy(loaded.value, { file: file.relative, issues });
        assertPublicDeliveryDocument(loaded.value, deliveryManifest, delivery);
        assertPublicDeliveryNestedBinding(loaded.value, deliveryManifest.ravScoreModelBinding);
      } catch { issues.push(`invalid public delivery binding at ${safePath(file.relative)}`); }
      continue;
    }
    let text;
    let document;
    try {
      text = await fs.readFile(file.absolute, 'utf8');
      document = JSON.parse(text);
      if (document?.kind === 'ravradar-public-json-gzip-v1') issues.push(`unexpected public transport envelope at ${safePath(file.relative)}`);
    } catch {
      issues.push(`invalid JSON at ${safePath(file.relative)}`);
      continue;
    }
    const boundPublicProfile = file.relative === PUBLIC_JORDRAV_PROFILE_FILE
      && Buffer.byteLength(text) === PROFILE_BINDING.bytes
      && sha256(text) === PROFILE_BINDING.sha256;
    if (file.relative === PUBLIC_JORDRAV_PROFILE_FILE && !boundPublicProfile) {
      issues.push(`invalid public Jordrav profile binding at ${safePath(file.relative)}`);
    }
    scanJsonPrivacy(document, { file: file.relative, issues, boundPublicProfile });
    parsed.set(file.relative, document);
    texts.set(file.relative, text);
  }

  if (parsed.has(PUBLIC_VERSION_FILE)) {
    validatePublicVersion(parsed.get(PUBLIC_VERSION_FILE), issues);
  }

  const requiredParsed = [...EXPECTED_LIVE_FILES, ZONE_REGISTRY_FILE].every(file => parsed.has(file));
  if (requiredParsed) {
    validatePublicRuntime({
      manifest: parsed.get('data/live/manifest.json'),
      startup: parsed.get('data/live/public-conditions.json'),
      details: parsed.get('data/live/public-condition-details.json'),
      coastalParts: parsed.get('data/live/coastal-parts-v2.json'),
      zoneRegistry: parsed.get(ZONE_REGISTRY_FILE),
      texts: {
        startup: texts.get('data/live/public-conditions.json'),
        details: texts.get('data/live/public-condition-details.json'),
        coastalParts: texts.get('data/live/coastal-parts-v2.json'),
        zoneRegistry: texts.get(ZONE_REGISTRY_FILE),
      },
      issues,
    });
  }

  if (currentArrowCoast !== undefined) {
    try {
      const mask = fileByRelative.get(CURRENT_ARROW_LAND_MASK_FILE);
      if (!requiredParsed || !coastProjection?.hasPoints || !mask
          || mask.size < 1 || mask.size > 32 * 1024 * 1024) throw new Error('missing or oversized coast inputs');
      const expected = await coastProjection.classify(await fs.readFile(mask.absolute));
      if (!expected || !isDeepStrictEqual(currentArrowCoast, expected)) throw new Error('coast projection mismatch');
    } catch { issues.push('public current-arrow coast differs from packaged public points or mask'); }
  }

  if (shareFiles && requiredParsed) {
    try {
      await auditForecastShareProjectionFiles({ liveDirectory: path.join(root, 'data/live'),
        manifestText: texts.get('data/live/manifest.json'),
        details: parsed.get('data/live/public-condition-details.json'),
        registry: parsed.get(ZONE_REGISTRY_FILE), required: true, bundlesRequired });
    } catch { issues.push('public forecast sharing results differ from normal public results'); }
  }
  if (issues.length) throw new PagesArtifactPrivacyError(issues);
  return Object.freeze({
    root,
    fileCount: files.length,
    uncompressedFileBytes,
    jsonFileCount: parsed.size,
    liveFileCount: expectedFiles.size,
    privateFingerprintCount: privateFingerprints.size,
    datasetId: parsed.get('data/live/manifest.json').datasetId,
  });
}

function parseCliOptions(argv) {
  const index = argv.indexOf('--site');
  const privateIndex = argv.indexOf('--private-manifest');
  return {
    site: index >= 0
      ? argv[index + 1] || null
      : argv.find(value => !value.startsWith('-')) || null,
    privateManifestPath: privateIndex >= 0 ? argv[privateIndex + 1] || null : null,
    requirePrivateManifest: argv.includes('--require-private-manifest'),
  };
}

const isMain = process.argv[1]
  && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isMain) {
  const options = parseCliOptions(process.argv.slice(2));
  auditPagesArtifactPrivacy(options.site, options)
    .then(result => {
      console.log(`Pages artifact privacy gate: ${result.liveFileCount} allowlisted live files and ${result.fileCount} total files passed.`);
      console.log(`Pages artifact footprint: uncompressed_regular_file_bytes=${result.uncompressedFileBytes}; regular_files=${result.fileCount}.`);
      const headroomBytes = PAGES_PUBLISHED_SITE_LIMIT_BYTES - result.uncompressedFileBytes;
      if (headroomBytes <= PAGES_MINIMUM_HEADROOM_BYTES) {
        const message = `The Pages artifact has ${headroomBytes} bytes left before the published site limit.`;
        console.warn(process.env.GITHUB_ACTIONS === 'true' ? `::warning title=GitHub Pages capacity::${message}` : message);
      }
    })
    .catch(error => {
      console.error(error instanceof PagesArtifactPrivacyError
        ? error.message
        : `Pages artifact privacy gate failed: ${error.message}`);
      process.exitCode = 1;
    });
}
