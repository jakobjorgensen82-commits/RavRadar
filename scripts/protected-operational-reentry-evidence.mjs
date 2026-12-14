#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { PUBLIC_CONFIG } from '../config.js';
import { createSupabaseAdminRequester } from './lib/supabase-admin-rest.mjs';
import { fileURLToPath } from 'node:url';
import { gzip, gunzip } from 'node:zlib';
import { createOperationalEvidenceR2Slots, OPERATIONAL_EVIDENCE_SLOT_LIMIT } from './lib/operational-evidence-r2-slots.mjs';
import { readAuthenticPagesAttemptClosure, authenticPagesPublicCompletionObservation } from './github-pages-attempt-evidence.mjs';
import { assertRepackedPublicDelivery } from './lib/code-only-public-transport.mjs';

import { assertExactPublicRavScoreModelBindingShape } from '../js/core/ravscore-public-profile-contract.js';
import { sha256CanonicalJson, assertUploadedOperationalPagesTarget } from './ravscore-operational-pages-recovery.mjs';
import {
  PROTECTED_PRIVATE_RUNTIME_POLICY,
  createProtectedPrivateRuntimeClients,
} from './protected-private-production-runtime.mjs';

const execFileAsync = promisify(execFile);
const gzipAsync = promisify(gzip);
const gunzipAsync = promisify(gunzip);

export const PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY = Object.freeze({
  schemaVersion: '1.0.0',
  pointerKind: 'RAVRADAR_OPERATIONAL_REENTRY_EVIDENCE_POINTER',
  descriptorKind: 'RAVRADAR_OPERATIONAL_REENTRY_EVIDENCE_OBJECT',
  archiveKind: 'RAVRADAR_OPERATIONAL_REENTRY_EVIDENCE_ARCHIVE',
  documentKey: 'ravscore-operational-reentry-evidence-pointer',
  bucketId: PROTECTED_PRIVATE_RUNTIME_POLICY.bucketId,
  maximumArchiveBytes: 10 * 1024 * 1024,
  maximumEnvelopeBytes: 24 * 1024 * 1024,
  maximumFileBytes: 8 * 1024 * 1024,
  maximumFileCount: 16,
});

const REQUIRED_FILES = Object.freeze([
  'checkpoint-disposition.json',
  'checkpoint-runtime-audit.json',
  'handoff.json',
  'manifest.json',
  'pages-artifact-seal.json',
  'public-audit.json',
  'target-binding.json',
  'target-bundle.generated.js',
  'target-contract.js',
  'target-public-closure.json',
]);
const REPACKED_SOURCE_FILE = 'repacked-public-source.json';
const OPTIONAL_FILES = Object.freeze([
  REPACKED_SOURCE_FILE,
  'code-only-reuse.json',
  'integrated-readiness.json',
  'legacy-source-attestation.json',
  'legacy-source-manifest.json',
  'plan.json',
]);
const ALLOWED_FILES = new Set([...REQUIRED_FILES, ...OPTIONAL_FILES]);
const IGNORED_TRANSIENT_FILES = new Set([
  'source-deployment-id.txt',
  'source-manifest.json',
  'source-verification.json',
]);
const POINTER_KEYS = Object.freeze(['schemaVersion', 'kind', 'current', 'previous']);
const PRE_ACTIVATION_FILES = new Set([...REQUIRED_FILES.filter(name => name !== 'handoff.json'), 'pre-activation.json']);
const PRE_ACTIVATION_POLICY = Object.freeze({ ...PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY,
  descriptorKind: 'RAVRADAR_PRE_ACTIVATION_EDGE_TARGET_OBJECT',
  archiveKind: 'RAVRADAR_PRE_ACTIVATION_EDGE_TARGET_ARCHIVE' });
const DESCRIPTOR_KEYS = Object.freeze([
  'schemaVersion',
  'kind',
  'bucketId',
  'objectPath',
  'objectSha256',
  'objectBytes',
  'deploymentId',
  'repository',
  'runId',
  'runAttempt',
  'sourceHead',
  'datasetId',
  'productionReferenceAt',
  'publicManifestSha256',
  'implementationClosureSha256',
  'modelBindingSha256',
  'createdAt',
]);
const ARCHIVE_KEYS = Object.freeze(['schemaVersion', 'kind', 'descriptor', 'fileCount', 'files']);
const FILE_KEYS = Object.freeze(['path', 'bytes', 'sha256', 'contentBase64']);
const PUBLIC_MANIFEST_MAX_BYTES = 1024 * 1024;
const SHA256_PATTERN = /^[0-9a-f]{64}$/;
const HEAD_PATTERN = /^[0-9a-f]{40}$/;
const DEPLOYMENT_PATTERN = /^pages-(?:recovery-)?[1-9][0-9]*-[1-9][0-9]*$/;
const REPOSITORY_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,99}\/[A-Za-z0-9][A-Za-z0-9_.-]{0,99}$/;
const DATASET_PATTERN = /^rr-[A-Za-z0-9][A-Za-z0-9._-]{0,159}$/;
const FORBIDDEN_PAYLOAD_PATTERN = /"(?:waterPoint|landPoint|currentUMps|currentVMps|rawPayload|privatePayload)"/i;

const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');
const same = (left, right) => sha256CanonicalJson(left) === sha256CanonicalJson(right);
const isObject = value => value !== null
  && typeof value === 'object'
  && !Array.isArray(value)
  && Object.getPrototypeOf(value) === Object.prototype;

function exactKeys(value, keys, label) {
  if (!isObject(value)) throw new Error(`${label} is not an object`);
  const actual = Object.keys(value).sort();
  const expected = [...keys].sort();
  if (actual.length !== expected.length
    || actual.some((key, index) => key !== expected[index])) {
    throw new Error(`${label} has unknown or missing fields`);
  }
}

function canonicalTime(value, label) {
  if (typeof value !== 'string') throw new Error(`${label} is invalid`);
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString() !== value) {
    throw new Error(`${label} is not canonical UTC`);
  }
  return value;
}

function positiveInteger(value, label) {
  if (!Number.isSafeInteger(value) || value < 1) throw new Error(`${label} is invalid`);
  return value;
}

function parseDeploymentIdentity(deploymentId) {
  if (!DEPLOYMENT_PATTERN.test(String(deploymentId ?? ''))) {
    throw new Error('Operational evidence deployment id is invalid');
  }
  const match = String(deploymentId).match(/^pages-(?:recovery-)?([1-9][0-9]*)-([1-9][0-9]*)$/);
  return { runId: Number(match[1]), runAttempt: Number(match[2]) };
}

export function validateProtectedOperationalEvidenceDescriptor(value, {
  policy = PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY,
} = {}) {
  exactKeys(value, DESCRIPTOR_KEYS, 'Operational evidence descriptor');
  const identity = parseDeploymentIdentity(value.deploymentId);
  if (value.schemaVersion !== policy.schemaVersion
    || value.kind !== policy.descriptorKind
    || value.bucketId !== policy.bucketId
    || !SHA256_PATTERN.test(String(value.objectSha256 ?? ''))
    || value.objectPath !== `operational-evidence/sha256/${value.objectSha256}.json.gz`
    || !Number.isSafeInteger(value.objectBytes)
    || value.objectBytes < 1
    || value.objectBytes > policy.maximumArchiveBytes
    || !REPOSITORY_PATTERN.test(String(value.repository ?? ''))
    || value.runId !== identity.runId
    || value.runAttempt !== identity.runAttempt
    || !HEAD_PATTERN.test(String(value.sourceHead ?? ''))
    || !DATASET_PATTERN.test(String(value.datasetId ?? ''))
    || !SHA256_PATTERN.test(String(value.publicManifestSha256 ?? ''))
    || !SHA256_PATTERN.test(String(value.implementationClosureSha256 ?? ''))
    || !SHA256_PATTERN.test(String(value.modelBindingSha256 ?? ''))) {
    throw new Error('Operational evidence descriptor is invalid');
  }
  canonicalTime(value.productionReferenceAt, 'Operational evidence production reference');
  canonicalTime(value.createdAt, 'Operational evidence creation time');
  return structuredClone(value);
}

export function validateProtectedOperationalEvidencePointer(value, {
  policy = PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY,
} = {}) {
  const hasPhase = Object.hasOwn(value ?? {}, 'preActivation');
  const hasRecovery = Object.hasOwn(value ?? {}, 'pagesWrite');
  exactKeys(value, [...POINTER_KEYS, ...(hasPhase ? ['preActivation'] : []), ...(hasRecovery ? ['pagesWrite'] : [])], 'Operational evidence pointer');
  if (value.schemaVersion !== (hasRecovery ? '3.0.0' : hasPhase ? '2.0.0' : policy.schemaVersion) || value.kind !== policy.pointerKind) {
    throw new Error('Operational evidence pointer identity is invalid');
  }
  const current = validateProtectedOperationalEvidenceDescriptor(value.current, { policy });
  const previous = value.previous === null
    ? null
    : validateProtectedOperationalEvidenceDescriptor(value.previous, { policy });
  if (previous?.deploymentId === current.deploymentId) {
    throw new Error('Operational evidence pointer duplicates a deployment');
  }
  const preActivation = hasPhase && value.preActivation !== null
    ? validatePhaseSlot(value.preActivation) : null;
  return { schemaVersion: value.schemaVersion, kind: value.kind, current, previous,
    ...(hasPhase ? { preActivation } : {}),
    ...(hasRecovery ? { pagesWrite: validatePagesWrite(value.pagesWrite) } : {}) };
}

function validateManifest(manifest) {
  if (!isObject(manifest)
    || manifest.schemaVersion !== 4
    || manifest.complete !== true
    || manifest.zoneCount !== 210
    || manifest.coastalPartCount !== 673
    || !DATASET_PATTERN.test(String(manifest.datasetId ?? ''))) {
    throw new Error('Operational evidence manifest is not complete');
  }
  canonicalTime(manifest.productionReferenceAt, 'Operational evidence manifest reference');
  assertExactPublicRavScoreModelBindingShape(manifest.ravScoreModelBinding, {
    label: 'Operational evidence manifest binding',
  });
  return manifest;
}

function descriptorFromFiles(files, { deploymentId, repository, policy, objectSha256 = null, objectBytes = null }) {
  const byPath = new Map(files.map(file => [file.path, file]));
  const preActivation = policy.archiveKind === PRE_ACTIVATION_POLICY.archiveKind;
  for (const required of preActivation ? PRE_ACTIVATION_FILES : REQUIRED_FILES) {
    if (!byPath.has(required)) throw new Error(`Operational evidence lacks ${required}`);
  }
  const parseJson = file => {
    try { return JSON.parse(Buffer.from(byPath.get(file).contentBase64, 'base64').toString('utf8')); }
    catch { throw new Error(`Operational evidence ${file} is not JSON`); }
  };
  const manifest = validateManifest(parseJson('manifest.json'));
  const handoff = preActivation ? null : parseJson('handoff.json');
  const phase = preActivation ? parseJson('pre-activation.json') : null;
  const seal = parseJson('pages-artifact-seal.json');
  const binding = parseJson('target-binding.json');
  const closure = parseJson('target-public-closure.json');
  const contractText = Buffer.from(byPath.get('target-contract.js').contentBase64, 'base64')
    .toString('utf8');
  const bundleText = Buffer.from(byPath.get('target-bundle.generated.js').contentBase64, 'base64')
    .toString('utf8');
  const identity = parseDeploymentIdentity(deploymentId);
  if ((!preActivation && (handoff.schemaVersion !== 'ravscore-operational-deploy-handoff-v2'
    || handoff.privatePayloadIncluded !== false))
    || seal.schemaVersion !== 'ravscore-operational-pages-artifact-seal-v1'
    || seal.privatePayloadIncluded !== false
    || seal.attemptId !== deploymentId
    || seal.repository !== repository
    || seal.runId !== identity.runId
    || seal.runAttempt !== identity.runAttempt
    || !HEAD_PATTERN.test(String(seal.headSha ?? ''))
    || (!preActivation && handoff.sourceHead !== seal.headSha)
    || seal.targetPublicManifestSha256 !== sha256CanonicalJson(manifest)
    || seal.targetModelBinding === undefined
    || sha256CanonicalJson(seal.targetModelBinding) !== sha256CanonicalJson(binding)
    || !SHA256_PATTERN.test(String(seal.targetImplementationClosureSha256 ?? ''))) {
    throw new Error('Operational evidence identities do not bind exactly');
  }
  assertExactPublicRavScoreModelBindingShape(binding, {
    label: 'Operational evidence target binding',
  });
  if (preActivation) {
    exactKeys(phase, ['schemaVersion','sourceHead','sourceCurrent','sourceCurrentSha256','checkpointOutcomes','privatePayloadIncluded',
      ...(Object.hasOwn(phase, 'ordinaryMaintenance') ? ['ordinaryMaintenance'] : [])], 'Pre-activation phase');
    if (phase.schemaVersion !== 'ravradar-current-grid-pre-activation-v1'
      || phase.sourceHead !== seal.headSha || phase.privatePayloadIncluded !== false
      || phase.sourceCurrent?.pending !== false || phase.sourceCurrent?.model !== 'integrated'
      || phase.sourceCurrentSha256 !== sha256CanonicalJson(phase.sourceCurrent))
      throw new Error('Pre-activation source identity is invalid');
    if (Object.hasOwn(phase, 'ordinaryMaintenance')) assertOrdinaryMaintenanceOrigin(phase.ordinaryMaintenance, phase, seal);
    assertPhaseCheckpoint(files, phase);
    if (byPath.has('handoff.json') || byPath.has('plan.json') || byPath.has('integrated-readiness.json'))
      throw new Error('Pre-activation target must not claim completed handoff/readiness/plan');
    assertUploadedOperationalPagesTarget({ seal, targetManifest: manifest, targetModelBinding: binding,
      implementationClosureSha256: seal.targetImplementationClosureSha256, workflowIdentity: {
        repository, runId: identity.runId, runAttempt: identity.runAttempt, headSha: seal.headSha,
        ref: 'refs/heads/main', attemptId: deploymentId } });
  }
  const expectedModel = String(binding.modelId).startsWith('RRS-CANDIDATE-G-')
    ? 'candidate-g'
    : String(binding.modelId).startsWith('RRS-COASTAL-PROCESS-INTEGRATED-')
      ? 'integrated'
      : null;
  if (expectedModel === null) throw new Error('Operational evidence model is unsupported');
  if (closure?.schemaVersion !== 'ravscore-public-browser-closure-v1'
    || !Array.isArray(closure.files)
    || closure.files.length < 1
    || contractText.length < 1
    || bundleText.length < 1) {
    throw new Error('Operational evidence implementation closure is invalid');
  }
  return {
    schemaVersion: policy.schemaVersion,
    kind: policy.descriptorKind,
    bucketId: policy.bucketId,
    objectPath: objectSha256
      ? `operational-evidence/sha256/${objectSha256}.json.gz`
      : null,
    objectSha256,
    objectBytes,
    deploymentId,
    repository,
    runId: identity.runId,
    runAttempt: identity.runAttempt,
    sourceHead: seal.headSha,
    datasetId: manifest.datasetId,
    productionReferenceAt: manifest.productionReferenceAt,
    publicManifestSha256: seal.targetPublicManifestSha256,
    implementationClosureSha256: seal.targetImplementationClosureSha256,
    modelBindingSha256: sha256CanonicalJson(binding),
    createdAt: canonicalTime(seal.createdAt, 'Operational evidence artifact creation time'),
  };
}

async function collectFiles(directory, policy) {
  const allowed = policy.archiveKind === PRE_ACTIVATION_POLICY.archiveKind ? PRE_ACTIVATION_FILES : ALLOWED_FILES;
  const root = path.resolve(directory);
  const entries = await fs.readdir(root, { withFileTypes: true });
  const names = entries.map(entry => entry.name).sort();
  if (entries.some(entry => !entry.isFile()
      || (!allowed.has(entry.name) && !IGNORED_TRANSIENT_FILES.has(entry.name)))
    || names.filter(name => allowed.has(name)).length > policy.maximumFileCount) {
    throw new Error('Operational evidence directory contains an unknown entry');
  }
  const files = [];
  for (const name of names.filter(item => allowed.has(item))) {
    const bytes = await fs.readFile(path.join(root, name));
    if (bytes.length < 1 || bytes.length > policy.maximumFileBytes) {
      throw new Error(`Operational evidence file ${name} is outside its size bound`);
    }
    if (FORBIDDEN_PAYLOAD_PATTERN.test(bytes.toString('utf8'))) {
      throw new Error(`Operational evidence file ${name} contains a forbidden private field`);
    }
    files.push({
      path: name,
      bytes: bytes.length,
      sha256: sha256(bytes),
      contentBase64: bytes.toString('base64'),
    });
  }
  return files;
}

export async function buildProtectedOperationalEvidenceArchive({
  directory,
  deploymentId,
  repository,
  policy = PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY,
} = {}) {
  if (!REPOSITORY_PATTERN.test(String(repository ?? ''))) {
    throw new Error('Operational evidence repository is invalid');
  }
  const files = await collectFiles(directory, policy);
  const unboundDescriptor = descriptorFromFiles(files, {
    deploymentId,
    repository,
    policy,
  });
  const envelope = {
    schemaVersion: policy.schemaVersion,
    kind: policy.archiveKind,
    descriptor: {
      ...unboundDescriptor,
      objectPath: '<content-addressed>',
      objectSha256: '0'.repeat(64),
      objectBytes: 0,
    },
    fileCount: files.length,
    files,
  };
  const envelopeBytes = Buffer.from(JSON.stringify(envelope));
  if (envelopeBytes.length > policy.maximumEnvelopeBytes) {
    throw new Error('Operational evidence envelope exceeds its size bound');
  }
  const archive = await gzipAsync(envelopeBytes, { level: 9, mtime: 0 });
  if (archive.length < 1 || archive.length > policy.maximumArchiveBytes) {
    throw new Error('Operational evidence archive exceeds its size bound');
  }
  const objectSha256 = sha256(archive);
  const descriptor = validateProtectedOperationalEvidenceDescriptor({
    ...unboundDescriptor,
    objectPath: `operational-evidence/sha256/${objectSha256}.json.gz`,
    objectSha256,
    objectBytes: archive.length,
  }, { policy });
  return { archive, descriptor };
}

async function decodeArchive(archive, descriptor, policy) {
  const allowed = policy.archiveKind === PRE_ACTIVATION_POLICY.archiveKind ? PRE_ACTIVATION_FILES : ALLOWED_FILES;
  const minimumFiles = policy.archiveKind === PRE_ACTIVATION_POLICY.archiveKind ? PRE_ACTIVATION_FILES.size : REQUIRED_FILES.length;
  if (!Buffer.isBuffer(archive)
    || archive.length !== descriptor.objectBytes
    || sha256(archive) !== descriptor.objectSha256) {
    throw new Error('Operational evidence object integrity is invalid');
  }
  let envelope;
  try {
    const bytes = await gunzipAsync(archive, { maxOutputLength: policy.maximumEnvelopeBytes });
    envelope = JSON.parse(bytes.toString('utf8'));
  } catch {
    throw new Error('Operational evidence archive cannot be decoded');
  }
  exactKeys(envelope, ARCHIVE_KEYS, 'Operational evidence archive');
  if (envelope.schemaVersion !== policy.schemaVersion
    || envelope.kind !== policy.archiveKind
    || !Number.isSafeInteger(envelope.fileCount)
    || envelope.fileCount < minimumFiles
    || envelope.fileCount > policy.maximumFileCount
    || !Array.isArray(envelope.files)
    || envelope.files.length !== envelope.fileCount) {
    throw new Error('Operational evidence archive identity is invalid');
  }
  const files = envelope.files.map((file, index) => {
    exactKeys(file, FILE_KEYS, `Operational evidence file ${index}`);
    if (!allowed.has(file.path)
      || !Number.isSafeInteger(file.bytes)
      || file.bytes < 1
      || file.bytes > policy.maximumFileBytes
      || !SHA256_PATTERN.test(String(file.sha256 ?? ''))
      || typeof file.contentBase64 !== 'string') {
      throw new Error('Operational evidence file descriptor is invalid');
    }
    const bytes = Buffer.from(file.contentBase64, 'base64');
    if (bytes.length !== file.bytes
      || sha256(bytes) !== file.sha256
      || bytes.toString('base64') !== file.contentBase64
      || FORBIDDEN_PAYLOAD_PATTERN.test(bytes.toString('utf8'))) {
      throw new Error('Operational evidence file integrity is invalid');
    }
    return { ...file };
  });
  const paths = files.map(file => file.path);
  if (new Set(paths).size !== paths.length
    || paths.some((file, index) => file !== [...paths].sort()[index])) {
    throw new Error('Operational evidence file inventory is invalid');
  }
  const archivedDescriptor = descriptorFromFiles(files, {
    deploymentId: descriptor.deploymentId,
    repository: descriptor.repository,
    policy,
    objectSha256: descriptor.objectSha256,
    objectBytes: descriptor.objectBytes,
  });
  if (!same(archivedDescriptor, descriptor)
    || !same(envelope.descriptor, {
      ...descriptor,
      objectPath: '<content-addressed>',
      objectSha256: '0'.repeat(64),
      objectBytes: 0,
    })) {
    throw new Error('Operational evidence descriptor contradicts its archive');
  }
  return files;
}

// A request-local observation of the unchanged authenticated Storage reader.
// No message/status-shaped error supplied by a caller can mint this type.
class OperationalEvidenceStorageNotFound extends Error {}

async function isLegacyMissingOperationalBucket(response, { preserveBody = false } = {}) {
  const type = response.headers.get('content-type') ?? '';
  if (response.status !== 400 || !/^application\/json(?:\s*;|$)/i.test(type)) return false;
  const reader = (preserveBody ? response.clone() : response).body?.getReader();
  if (!reader) return false;
  const chunks = [];
  let bytes = 0;
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    void reader.cancel().catch(() => {});
  }, 3000);
  try {
    for (;;) {
      const {value, done} = await reader.read();
      if (timedOut) return false;
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 4096) {
        void reader.cancel().catch(() => {});
        return false;
      }
      chunks.push(value);
    }
    const body = JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(Buffer.concat(chunks, bytes)));
    return body?.statusCode === '404' && body.code === 'NoSuchBucket';
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
    reader.releaseLock();
  }
}
class OperationalEvidenceCasNotApplied extends Error {}
// Only normal exact-CAS readbacks mint this in-process admission; a fresh GET
// or caller's version/boolean cannot authorize replacement of another archive.
const operationalReplicaCasReadbacks=new WeakSet();
const operationalObjectPath = /^operational-evidence\/sha256\/([a-f0-9]{64})\.json\.gz$/;

async function eligibleOperationalReplica(objectPath, bytes) {
  const match = operationalObjectPath.exec(objectPath);
  if (!match || !Buffer.isBuffer(bytes) || bytes.length < 1
    || bytes.length > PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY.maximumArchiveBytes
    || sha256(bytes) !== match[1]) throw new Error('Operational replica bytes are invalid');
  let envelope;
  try { envelope = JSON.parse((await gunzipAsync(bytes, {
    maxOutputLength: PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY.maximumEnvelopeBytes,
  })).toString('utf8')); } catch { throw new Error('Operational replica envelope is invalid'); }
  const policy = envelope?.kind === PRE_ACTIVATION_POLICY.archiveKind ? PRE_ACTIVATION_POLICY
    : PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY;
  const descriptor = validateProtectedOperationalEvidenceDescriptor({ ...envelope?.descriptor,
    objectPath, objectSha256: match[1], objectBytes: bytes.length }, { policy });
  const files = await decodeArchive(bytes, descriptor, policy);
  return {descriptor, files};
}


// The original gzip is embedded unchanged after a bounded, self-describing header.
// A fresh nonce lives IN the body: reintroduction cannot recreate an old ETag/ABA.
const SLOT_KIND = 'RAVRADAR_OPERATIONAL_EVIDENCE_SLOT_V3';
const SLOT_MAGIC = Buffer.from(SLOT_KIND + '\n');
function encodeOperationalSlot(slot, descriptor, archive, admittedPointerVersion) {
  const header = Buffer.from(JSON.stringify({ kind:SLOT_KIND, slot,
    generation:crypto.randomBytes(32).toString('hex'), admittedPointerVersion, descriptor }));
  if (header.length > 16_000) throw new Error('OPERATIONAL_SLOT_HEADER_BOUND');
  return Buffer.concat([SLOT_MAGIC, header, Buffer.from('\n'), archive]);
}
async function decodeOperationalSlot(record, captureFiles) {
  if (!record) return null;
  const {bytes,slot} = record;
  if (!bytes.subarray(0,SLOT_MAGIC.length).equals(SLOT_MAGIC)) throw new Error('OPERATIONAL_SLOT_HEADER_INVALID');
  const end=bytes.indexOf(10,SLOT_MAGIC.length);
  if(end<0||end-SLOT_MAGIC.length>16_000)throw new Error('OPERATIONAL_SLOT_HEADER_BOUND');
  let header;try{header=JSON.parse(bytes.subarray(SLOT_MAGIC.length,end).toString('utf8'));}
  catch{throw new Error('OPERATIONAL_SLOT_HEADER_INVALID');}
  exactKeys(header,['kind','slot','generation','admittedPointerVersion','descriptor'],'Operational slot');
  if(header.kind!==SLOT_KIND||header.slot!==slot||!Number.isInteger(slot)||slot<1||slot>6
    ||!SHA256_PATTERN.test(header.generation??'')||!Number.isSafeInteger(header.admittedPointerVersion)
    ||header.admittedPointerVersion<0||JSON.stringify(header)!==bytes.subarray(SLOT_MAGIC.length,end).toString('utf8'))
    throw new Error('OPERATIONAL_SLOT_HEADER_INVALID');
  const archive=bytes.subarray(end+1);
  const {descriptor,files}=await eligibleOperationalReplica(header.descriptor?.objectPath,archive);
  if(!same(descriptor,header.descriptor))throw new Error('OPERATIONAL_SLOT_DESCRIPTOR_CHANGED');
  captureFiles?.(files);
  return {...record,header,archive};
}
export function createProtectedOperationalEvidenceClients({
  supabaseUrl=process.env.SUPABASE_URL, serviceRoleKey=process.env.SUPABASE_SERVICE_ROLE_KEY,
  fetchImpl=globalThis.fetch, operationMs=10_000, onReplicaStatus=()=>{}, isolatedRestoreTarget=null,
  slotsFactory=(fetchBound,delayImpl)=>createOperationalEvidenceR2Slots({
    bucketId:PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY.bucketId,fetchImpl:fetchBound,delayImpl}),
}={}) {
  if(!Number.isInteger(operationMs)||operationMs<1||operationMs>10_000)throw new Error('Operational replica budget is invalid');
  const client=(fetchBound,delayImpl)=>createProtectedPrivateRuntimeClients({supabaseUrl,serviceRoleKey,
    fetchImpl:fetchBound,delayImpl,storageBackend:'supabase'});
  const primary=client(fetchImpl);
  async function readPrimary(objectPath,fetchBound=fetchImpl,delayImpl) {
    if(!operationalObjectPath.test(objectPath))throw new Error('Operational replica path is invalid');
    let missing = false;
    const expected=supabaseUrl.replace(/\/$/,'')+'/storage/v1/object/authenticated/'
      +encodeURIComponent(PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY.bucketId)+'/'+objectPath;
    const reader=client(async(url,options)=>{
      missing = false;
      const response=await fetchBound(url,{...options,redirect:'error'});
      if(url===expected&&(options?.method??'GET')==='GET'&&!response.redirected){
        missing = response.status === 404 || await isLegacyMissingOperationalBucket(response);
      }
      return response;
    },delayImpl);
    try{return await reader.storage.download(objectPath);}catch(error){
      if (!missing) throw error;
      throw new OperationalEvidenceStorageNotFound('Exact operational Storage object is absent',{cause:error});
    }
  }
  async function withinBudget(action) {
    const controller=new AbortController(),deadline=Date.now()+operationMs;
    const timer=setTimeout(()=>controller.abort(),operationMs);
    const check=()=>{if(controller.signal.aborted||Date.now()>=deadline)throw new Error('OPERATIONAL_REPLICA_DEADLINE');};
    const boundedFetch=async(url,options)=>{
      check();const response=await fetchImpl(url,{...options,signal:controller.signal});
      if(controller.signal.aborted){await response.body?.cancel?.().catch(()=>{});check();}return response;
    };
    const delay=ms=>new Promise((resolve,reject)=>{
      check();const abort=()=>{clearTimeout(handle);reject(new Error('OPERATIONAL_REPLICA_DEADLINE'));};
      const handle=setTimeout(()=>{controller.signal.removeEventListener('abort',abort);resolve();},ms);
      controller.signal.addEventListener('abort',abort,{once:true});
    });
    const pointerRequest=createSupabaseAdminRequester({endpoint:supabaseUrl.replace(/\/$/,'')+'/rest/v1/admin_documents',
      key:serviceRoleKey,fetchImpl:boundedFetch,delayImpl:delay});
    try{return await action({remote:slotsFactory(boundedFetch,delay),check,fetchBound:boundedFetch,delay,
      pointerRequest,signal:controller.signal});}
    catch(error){if(controller.signal.aborted)throw new Error('OPERATIONAL_REPLICA_DEADLINE',{cause:error});throw error;}
    finally{clearTimeout(timer);controller.abort();}
  }
  async function inventory(remote,check) {
    const slots=[];
    for(let slot=1;slot<=OPERATIONAL_EVIDENCE_SLOT_LIMIT;slot++){
      slots.push(await decodeOperationalSlot(await remote.read(slot)));check();
    }
    // A previously unanswered replacement can settle after another slot copied
    // the same descriptor. Exact duplicates are bounded by the same six keys.
    return slots;
  }
  async function maintain({request,row,incoming=null,afterCommittedCas=false}) {
    try {
      const result=await withinBudget(async({remote,check,fetchBound,delay,pointerRequest,signal})=>{
        const fresh=async()=>{check();const observed=await readPointer(pointerRequest,{allowMissing:true,
          policy:PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY});check();
          if(!same(observed,row))throw new Error('OPERATIONAL_REPLICA_REFERENCE_CHANGED');return observed;};
        await fresh();const slots=await inventory(remote,check),version=row?.version??0;
        const references=retainedDescriptors(row?.payload);
        const unique=new Map(references.map(d=>[d.objectPath,d]));
        if(incoming)unique.set(incoming.descriptor.objectPath,incoming.descriptor);
        if(unique.size>6)throw new Error('OPERATIONAL_SLOT_REFERENCE_BOUND');
        const pinned=new Set(references.map(d=>d.objectPath));
        const restoreDescriptor=afterCommittedCas&&isolatedRestoreTarget
          &&incoming?.descriptor?.kind===PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY.descriptorKind
          &&incoming.descriptor.deploymentId===isolatedRestoreTarget.deploymentId
          &&incoming.descriptor.sourceHead===isolatedRestoreTarget.sourceHead
          &&same(row?.payload?.current,incoming.descriptor) ? incoming.descriptor : null;
        let restoreFiles=null;
        let usage=null,carriedArchiveBytes=0,written=0;const fencedSlots=new Set();
        const candidates=[...unique.values()];
        if(afterCommittedCas)candidates.sort((a,b)=>Number(!slots.some(entry=>entry?.header.descriptor.objectPath===a.objectPath))
          -Number(!slots.some(entry=>entry?.header.descriptor.objectPath===b.objectPath)));
        // Fence one existing match for EVERY live descriptor before allocating a
        // missing one. An old duplicate is expendable only after that exact fence.
        for(const d of candidates) {
          check();const matching=slots.find(entry=>entry?.header.descriptor.objectPath===d.objectPath);
          if(matching&&!same(matching.header.descriptor,d))throw new Error('OPERATIONAL_SLOT_DESCRIPTOR_CHANGED');
          // Incoming is always renewed, even when it matches a previously retired
          // descriptor. Existing continuously live copies need no mutation.
          if(matching&&!afterCommittedCas&&incoming?.descriptor.objectPath!==d.objectPath)continue;
          const empty=slots.findIndex(entry=>entry===null);
          const replacement=afterCommittedCas?slots.findIndex(entry=>entry
            &&(!pinned.has(entry.header.descriptor.objectPath)||slots.some(other=>other&&other.slot!==entry.slot&&fencedSlots.has(other.slot)
              &&same(other.header.descriptor,entry.header.descriptor)))
            &&entry.header.admittedPointerVersion<version):-1;
          const index=matching?matching.slot-1:empty>=0?empty:replacement;
          if(index<0)throw new Error('OPERATIONAL_SLOT_CAPACITY_HOLD');
          const old=slots[index],bytes=incoming?.descriptor.objectPath===d.objectPath
            ?incoming.archive:matching?.archive??await readPrimary(d.objectPath,fetchBound,delay);
          check();const {descriptor:actual}=await eligibleOperationalReplica(d.objectPath,bytes);
          if(!same(actual,d))throw new Error('OPERATIONAL_SLOT_DESCRIPTOR_CHANGED');
          const wire=encodeOperationalSlot(index+1,d,bytes,version);
          await fresh();
          if(usage===null){
            await remote.ensurePrivateBucket();
            carriedArchiveBytes=await remote.archiveUploadReservationBytes();
            usage=await remote.bucketUsage();check();
          }
          // Reserve the complete six-slot maximum ON TOP of observed stock.
          // Never subtract an earlier GET size: an unresolved old PUT may change
          // it before the listing. This conservative bound preserves the normal
          // next 350MB archive, retirement marker and 100MB reserve, even when
          // older archive PUTs can still finish after this stock listing.
          const reserve=OPERATIONAL_EVIDENCE_SLOT_LIMIT*(PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY.maximumArchiveBytes+16_384);
          if(usage.usedBytes+carriedArchiveBytes+reserve>remote.maximumBucketBytes)throw new Error('OPERATIONAL_SLOT_BUCKET_HOLD');
          check();let writeError=null;
          try{await remote.compareAndSwap(index+1,wire,old?.etag??null);}catch(error){writeError=error;}
          check();const observed=await remote.read(index+1);check();
          if(!observed?.bytes.equals(wire))throw writeError??new Error('OPERATIONAL_SLOT_WRITE_UNKNOWN');
          const captureFiles=restoreDescriptor===d ? files=>{restoreFiles=files;} : undefined;
          slots[index]=await decodeOperationalSlot(observed,captureFiles);fencedSlots.add(index+1);written++;
          await fresh();
        }
        const verified={status:'OPERATIONAL_REPLICA_VERIFIED',slotCount:slots.filter(Boolean).length,
          protectedDescriptorCount:unique.size,writtenSlotCount:written};
        if(restoreFiles){
          // All replica writes and their final pointer check are complete.
          // The local check uses only those R2 bytes and the remaining time.
          try{
            await verifyIsolatedOperationalRestore(restoreFiles,isolatedRestoreTarget.directory,{check,signal});
            verified.isolatedRestore={status:'OPERATIONAL_REPLICA_ISOLATED_RESTORE_VERIFIED',
              deploymentId:restoreDescriptor.deploymentId,sourceHead:restoreDescriptor.sourceHead,
              publicManifestSha256:restoreDescriptor.publicManifestSha256,fileCount:restoreFiles.length};
          }catch{
            verified.isolatedRestore={status:'OPERATIONAL_REPLICA_ISOLATED_RESTORE_NOT_VERIFIED'};
          }
        }
        return verified;
      });
      try{onReplicaStatus(result.status);}catch{}return result;
    }catch(error){
      const status=/^OPERATIONAL_(?:SLOT|REPLICA)_[A-Z_]+$/.test(error.message??'')?error.message:'OPERATIONAL_REPLICA_HOLD';
      try{onReplicaStatus(status);}catch{}return {status}; // Replica trouble never changes primary publication.
    }
  }
  async function restoreBucketExists() {
    const bucketUrl = supabaseUrl.replace(/\/$/, '') + '/storage/v1/bucket/'
      + encodeURIComponent(PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY.bucketId);
    let missing = false;
    const reader = client(async (url, options) => {
      missing = false;
      const response = await fetchImpl(url, { ...options, redirect: 'error' });
      missing = url === bucketUrl && (options?.method ?? 'GET') === 'GET'
        && !response.redirected
        && (response.status === 404 || await isLegacyMissingOperationalBucket(response, { preserveBody: true }));
      return response;
    });
    try {
      await reader.storage.ensurePrivateBucket({ allowCreate: false });
      return true;
    } catch (error) {
      if (!missing) throw error;
      return false;
    }
  }

  async function download(objectPath, { bucketExists = true } = {}) {
    let archive;
    try {
      archive = await readPrimary(objectPath);
    } catch (error) {
      if (!(error instanceof OperationalEvidenceStorageNotFound)) throw error;
      const replica = await withinBudget(async({remote,check,pointerRequest})=>{
        const row=await readPointer(pointerRequest,{allowMissing:false,policy:PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY});
        const descriptor=retainedDescriptors(row.payload).find(d=>d.objectPath===objectPath);
        if(!descriptor)throw new Error('OPERATIONAL_SLOT_NOT_REFERENCED');
        const slots=await inventory(remote,check),slot=slots.find(entry=>entry?.header.descriptor.objectPath===objectPath);
        if(!slot||!same(slot.header.descriptor,descriptor))throw new Error('OPERATIONAL_SLOT_RESTORE_MISSING');
        const fresh=await readPointer(pointerRequest,{allowMissing:false,policy:PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY});
        if(!same(row,fresh))throw new Error('OPERATIONAL_REPLICA_REFERENCE_CHANGED');
        check();return Buffer.from(slot.archive);
      });
      try {
        onReplicaStatus(bucketExists ? 'OPERATIONAL_REPLICA_OBJECT_RESTORE_VERIFIED'
          : 'OPERATIONAL_REPLICA_BUCKET_RESTORE_VERIFIED');
      } catch {}
      return replica;
    }
    if (!bucketExists) throw new Error('Operational evidence bucket changed during restore');
    return archive;
  }
  return {documentRequest:primary.documentRequest,storage:Object.freeze({...primary.storage,download,
    downloadForRestore: async objectPath => download(objectPath, { bucketExists: await restoreBucketExists() }),
    prepareReplica:({request,row,incoming})=>maintain({request,row,incoming}),
    // Only a newly verified normal pointer-CAS caller invokes this method. A GET
    // or no-op publication grants no authority to reuse another descriptor's slot.
    settleReplica:({request,row,incoming})=>{
      if(!row||!operationalReplicaCasReadbacks.delete(row))return {status:'OPERATIONAL_REPLICA_CAS_REQUIRED'};
      return maintain({request,row,incoming,afterCommittedCas:true});
    },
  })};
}

async function requestDocument(request, suffix, options, label) {
  try { return await request(suffix, options, label); }
  catch (error) {
    const wrapped = new Error(`Operational evidence ${label} failed closed`);
    wrapped.cause = error;
    throw wrapped;
  }
}

async function readPointer(request, { allowMissing, policy }) {
  const rows = await requestDocument(
    request,
    `?document_key=eq.${encodeURIComponent(policy.documentKey)}&select=document_key,payload,version&limit=2`,
    {},
    'pointer read',
  );
  if (!Array.isArray(rows) || rows.length > 1) {
    throw new Error('Operational evidence pointer readback is not unique');
  }
  if (rows.length === 0) {
    if (allowMissing) return null;
    throw new Error('Operational evidence pointer is missing');
  }
  const row = rows[0];
  if (!isObject(row)
    || row.document_key !== policy.documentKey
    || !Number.isSafeInteger(Number(row.version))
    || Number(row.version) < 1) {
    throw new Error('Operational evidence pointer row is invalid');
  }
  return {
    ...row,
    version: Number(row.version),
    payload: validateProtectedOperationalEvidencePointer(row.payload, { policy }),
  };
}

async function verifyObject(storage, descriptor, policy) {
  const archive = await storage.download(descriptor.objectPath);
  await decodeArchive(archive, descriptor, policy);
  return archive;
}

function descriptors(pointer) {
  return [pointer?.current, pointer?.previous].filter(Boolean);
}
function retainedDescriptors(pointer) {
  return [...descriptors(pointer), pointer?.preActivation?.originalTarget, pointer?.preActivation?.target,
    pointer?.pagesWrite?.target].filter(Boolean);
}

async function removeCreatedEvidenceIfUnreferenced({
  request,
  storage,
  objectPath,
  policy,
}) {
  let latest;
  try {
    latest = await readPointer(request, { allowMissing: true, policy });
  } catch {
    // If the pointer cannot be reread, its reference state is unknown. Keep
    // the immutable object rather than risk deleting a committed generation.
    return false;
  }
  const referencedPaths = new Set(retainedDescriptors(latest?.payload).map(item => item.objectPath));
  if (referencedPaths.has(objectPath)) return false;
  await storage.removeExact(objectPath);
  return true;
}

export async function publishProtectedOperationalEvidence({
  directory,
  deploymentId,
  retainDeploymentId = null,
  retainPublicManifestSha256 = null,
  activePublicDeploymentId = null,
  requireRetained = false,
  repository,
  request,
  storage,
  fetchImpl = fetch,
  policy = PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY,
} = {}) {
  if (retainDeploymentId !== null && retainPublicManifestSha256 !== null) {
    throw new Error('Select retained operational evidence by one identity');
  }
  if (retainPublicManifestSha256 !== null
    && !SHA256_PATTERN.test(String(retainPublicManifestSha256))) {
    throw new Error('Retained operational evidence manifest hash is invalid');
  }
  if (activePublicDeploymentId !== null && (!DEPLOYMENT_PATTERN.test(activePublicDeploymentId)
    || retainPublicManifestSha256 === null)) {
    throw new Error('Public source retention requires the exact deployment and observed manifest');
  }
  const existing = await readPointer(request, { allowMissing: true, policy });
  const existingDescriptors = descriptors(existing?.payload);
  const active = existingDescriptors.find(item => item.deploymentId === activePublicDeploymentId);
  if (active && active.publicManifestSha256 !== retainPublicManifestSha256) {
    const current = await phaseCurrent(request);
    if (current.deploymentId !== activePublicDeploymentId || !phaseTargetCompleted(current, active)) {
      throw new Error('Current weather source changed before protected retention');
    }
    const proof = await readRepackedPublicPredecessor({
      storage, row: existing, current, expectedSha256: retainPublicManifestSha256, fetchImpl,
    });
    await fs.writeFile(path.join(directory, REPACKED_SOURCE_FILE), JSON.stringify(proof), { flag: 'wx', mode: 0o600 });
    retainDeploymentId = activePublicDeploymentId;
    retainPublicManifestSha256 = null;
  }
  const built = await buildProtectedOperationalEvidenceArchive({
    directory,
    deploymentId,
    repository,
    policy,
  });
  const retained = retainDeploymentId !== null
    ? existingDescriptors.find(item => item.deploymentId === retainDeploymentId) ?? null
    : retainPublicManifestSha256 !== null
      ? existingDescriptors.find(
        item => item.publicManifestSha256 === retainPublicManifestSha256,
      ) ?? null
      : null;
  const retainingNew = retainDeploymentId === deploymentId
    || retainPublicManifestSha256 === built.descriptor.publicManifestSha256;
  if (requireRetained && !retainingNew && !retained) {
    throw new Error('Operational evidence cannot evict the exact active source');
  }
  const pinnedTarget=existing?.payload.pagesWrite?.target;
  const sameDeployment = [...existingDescriptors,...(pinnedTarget?.kind===policy.descriptorKind?[pinnedTarget]:[])].find(
    item => item.deploymentId === deploymentId,
  ) ?? null;
  if (sameDeployment && !same(sameDeployment, built.descriptor)) {
    throw new Error('Operational evidence conflicts for one deployment id');
  }
  const replicaBefore=await storage.prepareReplica?.({request,row:existing,incoming:built});
  await storage.ensurePrivateBucket();
  const upload = await storage.uploadImmutable(built.descriptor.objectPath, built.archive);
  await verifyObject(storage, built.descriptor, policy);

  const other = retained && retained.deploymentId !== deploymentId
    ? retained
    : existingDescriptors.find(item => item.deploymentId !== deploymentId) ?? null;
  const pointer = {
    schemaVersion: Object.hasOwn(existing?.payload ?? {}, 'pagesWrite') ? '3.0.0'
      : Object.hasOwn(existing?.payload ?? {}, 'preActivation') ? '2.0.0' : policy.schemaVersion,
    kind: policy.pointerKind,
    current: built.descriptor,
    previous: other,
    ...(Object.hasOwn(existing?.payload ?? {}, 'preActivation')
      ? { preActivation: existing.payload.preActivation } : {}),
    ...(Object.hasOwn(existing?.payload ?? {}, 'pagesWrite')
      ? { pagesWrite: existing.payload.pagesWrite } : {}),
  };
  if (existing && same(existing.payload, pointer)) {
    return {
      published: false,
      reason: 'protected-operational-evidence-already-current',
      centralVersion: existing.version,
      deploymentId,
      retainedDeploymentId: other?.deploymentId ?? null,
      objectSha256: built.descriptor.objectSha256,
      privatePayloadIncluded: false,
    };
  }

  const expectedVersion = existing ? existing.version + 1 : 1;
  let readback;
  try {
    let rows;
    if (!existing) {
      rows = await requestDocument(request, '?on_conflict=document_key&select=document_key,payload,version', {
        method: 'POST',
        headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
        body: JSON.stringify({ document_key: policy.documentKey, payload: pointer, updated_by: null }),
      }, 'pointer insert');
    } else {
      rows = await requestDocument(
        request,
        `?document_key=eq.${encodeURIComponent(policy.documentKey)}&version=eq.${existing.version}&select=document_key,payload,version`,
        {
          method: 'PATCH',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({ payload: pointer, updated_by: null }),
        },
        'pointer compare-and-swap',
      );
    }
    if (!Array.isArray(rows) || rows.length !== 1 || Number(rows[0].version) !== expectedVersion) {
      const ErrorType=Array.isArray(rows)&&rows.length===0?OperationalEvidenceCasNotApplied:Error;
      throw new ErrorType('Operational evidence pointer compare-and-swap lost a concurrent write');
    }
    readback = await readPointer(request, { allowMissing: false, policy });
    if (readback.version !== expectedVersion || !same(readback.payload, pointer)) {
      throw new Error('Operational evidence pointer readback does not match publication');
    }
  } catch (error) {
    let committedDespiteLostResponse = false;
    try {
      const recovered = await readPointer(request, { allowMissing: false, policy });
      if (recovered.version === expectedVersion && same(recovered.payload, pointer)) {
        readback = recovered;
        committedDespiteLostResponse = true;
      }
    } catch {
      // The original error remains authoritative unless exact version and
      // payload are proved by a fresh readback. Never retry an ambiguous write.
    }
    if (!committedDespiteLostResponse) {
      if (upload?.created === true && error instanceof OperationalEvidenceCasNotApplied) {
        try {
          await removeCreatedEvidenceIfUnreferenced({
            request,
            storage,
            objectPath: built.descriptor.objectPath,
            policy,
          });
        } catch {
          // Best-effort cleanup may only remove this attempt's new immutable
          // object. Preserve the authoritative publication error.
        }
      }
      throw error;
    }
  }

  operationalReplicaCasReadbacks.add(readback);
  const replicaAfter=await storage.settleReplica?.({request,row:readback,incoming:built});
  const retainedPaths = new Set(retainedDescriptors(readback.payload).map(item => item.objectPath));
  let cleanupFailureCount = 0;
  for (const retired of existingDescriptors) {
    if (!retainedPaths.has(retired.objectPath)) {
      try { await storage.removeExact(retired.objectPath); }
      catch { cleanupFailureCount += 1; }
    }
  }
  return {
    published: true,
    reason: existing
      ? 'protected-operational-evidence-updated'
      : 'protected-operational-evidence-inserted',
    centralVersion: expectedVersion,
    deploymentId,
    retainedDeploymentId: other?.deploymentId ?? null,
    objectSha256: built.descriptor.objectSha256,
    objectCreated: upload?.created === true,
    ...(replicaAfter?{replica:replicaAfter}:replicaBefore?{replica:replicaBefore}:{}),
    retentionCleanupComplete: cleanupFailureCount === 0,
    retentionCleanupFailureCount: cleanupFailureCount,
    privatePayloadIncluded: false,
  };
}

async function materializeDecodedOperationalFiles(files, directory, {check=()=>{},signal}={}) {
  const destination = path.resolve(directory);
  check();
  const existing = await fs.lstat(destination).catch(() => null);
  if (existing) throw new Error('Operational evidence restore destination already exists');
  const stage = `${destination}.stage-${process.pid}-${crypto.randomBytes(5).toString('hex')}`;
  try {
    check();
    await fs.mkdir(stage, { recursive: true, mode: 0o700 });
    for (const file of files) {
      check();
      await fs.writeFile(
        path.join(stage, file.path),
        Buffer.from(file.contentBase64, 'base64'),
        { mode: 0o600, flag: 'wx', signal },
      );
    }
    check();
    await fs.rename(stage, destination);
  } catch (error) {
    await fs.rm(stage, { recursive: true, force: true }).catch(() => {});
    throw error;
  }
}

async function verifyIsolatedOperationalRestore(files, runnerTemp, {check,signal}) {
  check();
  const tmp = await fs.realpath(runnerTemp);
  check();
  const scratch = await fs.mkdtemp(path.join(tmp, 'ravradar-operational-restore-'));
  try {
    const destination = path.join(scratch, 'restored');
    await materializeDecodedOperationalFiles(files,destination,{check,signal});
    check();
    const names = await fs.readdir(destination);
    if(!same(names.sort(),files.map(file=>file.path)))
      throw new Error('Operational isolated restore inventory differs');
    for(const file of files){
      check();
      const bytes=await fs.readFile(path.join(destination,file.path),{signal});
      if(bytes.length!==file.bytes||sha256(bytes)!==file.sha256)
        throw new Error('Operational isolated restore bytes differ');
    }
  } finally {
    await fs.rm(scratch,{recursive:true,force:true});
  }
  check();
}

async function archivedPublicationDescriptor(pointerRow, repository) {
  const row = await readPointer(async () => pointerRow === null ? [] : [pointerRow], {
    allowMissing: false, policy: PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY,
  });
  const descriptor = row.payload.current;
  if (descriptor.repository !== repository) throw new Error('Archived operational evidence belongs to another repository');
  return descriptor;
}

async function readArchivedPublicationSlot(expected, { env, fetchImpl, signal }) {
  const policy = PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY;
  const accountId = env.RAVRADAR_R2_ACCOUNT_ID;
  const r2Origin = `https://${accountId}.eu.r2.cloudflarestorage.com`;
  const slotPrefix = `/${policy.bucketId}/operational-evidence/slots/v3/slot-`;
  const check = () => signal.throwIfAborted();
  const remote = createOperationalEvidenceR2Slots({
    accountId,
    accessKeyId: env.RAVRADAR_R2_ACCESS_KEY_ID,
    secretAccessKey: env.RAVRADAR_R2_SECRET_ACCESS_KEY,
    bucketId: policy.bucketId,
    fetchImpl: (resource, options) => {
      check();
      const url = new URL(resource);
      const slot = url.pathname.slice(slotPrefix.length);
      if (options?.method !== 'GET' || url.origin !== r2Origin || url.search || url.hash
        || !url.pathname.startsWith(slotPrefix) || !/^[1-6]\.bin$/.test(slot)) {
        throw new Error('Archived operational evidence allows only reads of the fixed R2 slots');
      }
      const requestSignal = options.signal ? AbortSignal.any([signal, options.signal]) : signal;
      return fetchImpl(resource, { ...options, signal: requestSignal });
    },
  });
  for (let slot = 1; slot <= OPERATIONAL_EVIDENCE_SLOT_LIMIT; slot++) {
    check();
    let files;
    const replica = await decodeOperationalSlot(await remote.read(slot), decoded => { files = decoded; });
    if (replica === null || !same(replica.header.descriptor, expected)) continue;
    return { archive: replica.archive, files };
  }
  const unavailable = new Error('Archived publication files are no longer in the R2 slots');
  unavailable.code = 'ARCHIVED_OPERATIONAL_EVIDENCE_R2_COPY_UNAVAILABLE';
  throw unavailable;
}

export async function readArchivedPublicationBytesFromR2({
  pointerRow, repository, env = process.env, fetchImpl = globalThis.fetch,
} = {}) {
  const signal = AbortSignal.timeout(10_000);
  const expected = await archivedPublicationDescriptor(pointerRow, repository);
  const { archive } = await readArchivedPublicationSlot(expected, { env, fetchImpl, signal });
  return archive;
}

export async function readArchivedPublicationBytesForBackup({
  pointerRow, repository, env = process.env, fetchImpl = globalThis.fetch,
} = {}) {
  try {
    return await readArchivedPublicationBytesFromR2({ pointerRow, repository, env, fetchImpl });
  } catch (error) {
    if (error?.code !== 'ARCHIVED_OPERATIONAL_EVIDENCE_R2_COPY_UNAVAILABLE') throw error;
  }

  // Capture can seal the exact original when its optional live replica was held.
  // Restoring an existing database archive still reads only its authenticated R2 copies.
  const policy = PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY;
  const expected = await archivedPublicationDescriptor(pointerRow, repository);
  const objectUrl = env.SUPABASE_URL.replace(/\/$/, '')
    + '/storage/v1/object/authenticated/' + encodeURIComponent(policy.bucketId) + '/' + expected.objectPath;
  const signal = AbortSignal.timeout(10_000);
  const { storage } = createProtectedPrivateRuntimeClients({
    supabaseUrl: env.SUPABASE_URL,
    serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
    storageBackend: 'supabase',
    policy,
    fetchImpl: (resource, options) => {
      if (resource !== objectUrl || (options.method ?? 'GET') !== 'GET' || options.body != null) {
        throw new Error('Backup publication capture permits one exact primary object read');
      }
      return fetchImpl(resource, { ...options, redirect: 'error', signal });
    },
    delayImpl: () => { throw new Error('Backup publication primary read stopped after one attempt'); },
  });
  let archive;
  try {
    archive = await storage.download(expected.objectPath);
  } catch (cause) {
    const error = new Error('Exact primary publication read failed', { cause });
    error.code = 'ARCHIVED_OPERATIONAL_EVIDENCE_PRIMARY_READ_FAILED';
    throw error;
  }
  try {
    await decodeArchive(archive, expected, policy);
  } catch (cause) {
    const error = new Error('Exact primary publication does not match the protected locator', { cause });
    error.code = 'ARCHIVED_OPERATIONAL_EVIDENCE_PRIMARY_INTEGRITY_FAILED';
    throw error;
  }
  return archive;
}

export async function verifyArchivedOperationalEvidenceFromR2({
  pointerRow, repository, runnerTemp, backupBytes, env = process.env, fetchImpl = globalThis.fetch,
} = {}) {
  const signal = AbortSignal.timeout(10_000);
  const check = () => signal.throwIfAborted();
  const expected = await archivedPublicationDescriptor(pointerRow, repository);
  // A sealed backup copy is authoritative for its archived pointer. A corrupted
  // companion must not silently fall back to the independently rotated slots.
  const files = backupBytes === undefined
    ? (await readArchivedPublicationSlot(expected, { env, fetchImpl, signal })).files
    : await decodeArchive(backupBytes, expected, PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY);
  await verifyIsolatedOperationalRestore(files, runnerTemp, { check, signal });
  return { fileCount: files.length };
}

export async function restoreProtectedOperationalEvidence({
  directory,
  deploymentId = null,
  publicManifestSha256 = null,
  repository = null,
  request,
  storage,
  policy = PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY,
} = {}) {
  if ((deploymentId === null) === (publicManifestSha256 === null)) {
    throw new Error('Select operational evidence by exactly one identity');
  }
  if (deploymentId !== null) parseDeploymentIdentity(deploymentId);
  if (publicManifestSha256 !== null
    && !SHA256_PATTERN.test(String(publicManifestSha256))) {
    throw new Error('Operational evidence public manifest hash is invalid');
  }
  const row = await readPointer(request, { allowMissing: false, policy });
  const descriptor = descriptors(row.payload).find(
    item => deploymentId !== null
      ? item.deploymentId === deploymentId
      : item.publicManifestSha256 === publicManifestSha256,
  );
  if (!descriptor) throw new Error('Exact protected operational evidence is unavailable');
  if (repository !== null && descriptor.repository !== repository) {
    throw new Error('Protected operational evidence belongs to another repository');
  }
  let archive;
  if (typeof storage.downloadForRestore === 'function') {
    archive = await storage.downloadForRestore(descriptor.objectPath);
  } else {
    await storage.ensurePrivateBucket({ allowCreate: false });
    archive = await storage.download(descriptor.objectPath);
  }
  const files = await decodeArchive(archive, descriptor, policy);
  await materializeDecodedOperationalFiles(files, directory);
  return {
    restored: true,
    centralVersion: row.version,
    deploymentId: descriptor.deploymentId,
    publicManifestSha256: descriptor.publicManifestSha256,
    implementationClosureSha256: descriptor.implementationClosureSha256,
    sourceHead: descriptor.sourceHead,
    privatePayloadIncluded: false,
  };
}


function phasePolicy() { return PRE_ACTIVATION_POLICY; }
const phaseDocumentRows=new WeakMap();
const phasePendingSourceAdmissions=new WeakMap();
function phaseSourceMatches(current,phase,target) {
  if(same(current,phase.sourceCurrent))return true;
  // Only a real normal central read may establish this second branch. A JSON
  // caller flag or receipt cannot stand in for the existing source-reconcile CAS.
  const row=phaseDocumentRows.get(current)?.operational,source=phase.sourceCurrent;
  if(!row||!['PENDING_SOURCE_RECONCILED','FAILED_RUN_SOURCE_RECONCILED'].includes(row.payload.failureCode)
    ||current.centralVersion<=source.centralVersion||current.pending||current.model!=='integrated'
    ||sha256CanonicalJson(current.requestedModelBinding)!==target.modelBindingSha256)return false;
  const expected={...source,centralVersion:current.centralVersion,sourceHead:target.sourceHead,
    sourceModelBinding:source.modelBinding,requestedModelBinding:current.requestedModelBinding,
    sourcePublicManifestSha256:source.publicManifestSha256,requestedPublicManifestSha256:target.publicManifestSha256,
    sourceImplementationClosureSha256:source.activeImplementationClosureSha256,
    requestedImplementationClosureSha256:target.implementationClosureSha256,
    sourceDeploymentId:source.deploymentId,requestedAt:current.requestedAt,transitionKind:row.payload.transitionKind};
  return row.payload.transitionKind==='INTEGRATED_RETURN'&&same(current,expected);
}
function phaseOwner(value) {
  exactKeys(value, ['repository','runId','runAttempt','headSha','attemptId'], 'Pre-activation owner');
  const parsed = parseDeploymentIdentity(value.attemptId);
  if (!REPOSITORY_PATTERN.test(value.repository) || !HEAD_PATTERN.test(value.headSha)
    || value.runId !== parsed.runId || value.runAttempt !== parsed.runAttempt
    || ![`pages-${value.runId}-${value.runAttempt}`,`pages-recovery-${value.runId}-${value.runAttempt}`].includes(value.attemptId))
    throw new Error('Pre-activation owner identity is invalid');
  return structuredClone(value);
}
function ownerFromDescriptor(d) {
  return phaseOwner({repository:d.repository,runId:d.runId,runAttempt:d.runAttempt,
    headSha:d.sourceHead,attemptId:d.deploymentId});
}
function validatePagesWrite(value) {
  exactKeys(value, ['target', 'owner'], 'Pages recovery write');
  const targetPolicy = value.target?.kind === PRE_ACTIVATION_POLICY.descriptorKind ? phasePolicy()
    : PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY;
  const target = validateProtectedOperationalEvidenceDescriptor(value.target, { policy: targetPolicy });
  const owner = phaseOwner(value.owner);
  if (owner.repository !== target.repository)
    throw new Error('Pages recovery writer identity differs');
  return { target, owner };
}
const DEFAULT_WEATHER_INPUTS = Object.freeze({ current_family_cold_start: false, completed_private_runtime: false,
  completed_stage_source: '', quick_confirmation: false, quick_progress_source: '', checkpoint_target_hour: '',
  weather_state_epoch_bootstrap: false, weather_state_epoch_checkpoint_reentry: false,
  weather_state_epoch_archive_key: '', weather_state_epoch_archive_catalog_sha256: '', weather_state_epoch_raw_cache_key: '',
  native_sampling_identity_original_recovery: false });
const DEFAULT_WEATHER_PATH = '.github/workflows/run-current-weather-once.yml';
function normalizedDefaultWeatherInputs(value, completed = false) {
  if (!isObject(value) || Object.keys(value).some(key => !Object.hasOwn(DEFAULT_WEATHER_INPUTS, key))) return null;
  if (completed && ![true, 'true'].includes(value.completed_private_runtime)) return null;
  const result = {};
  for (const [key, defaultValue] of Object.entries(DEFAULT_WEATHER_INPUTS)) {
    const expected = completed && key === 'completed_private_runtime' ? true : defaultValue;
    const input = value[key] ?? expected;
    if (input !== expected && (typeof expected !== 'boolean' || input !== String(expected))) return null;
    result[key] = expected;
  }
  return result;
}
function assertOrdinaryMaintenanceOrigin(origin, phase, seal) {
  exactKeys(origin, ['schemaVersion', 'owner', 'workflowPath', 'eventName', 'inputs',
    'sourceModelBindingSha256', 'targetModelBindingSha256', 'transitionKind'], 'Ordinary phase origin');
  const owner = phaseOwner(origin.owner);
  const sourceHash = sha256CanonicalJson(phase.sourceCurrent.modelBinding);
  if (origin.schemaVersion !== 'ravradar-ordinary-unchanged-model-phase-v1' || origin.workflowPath !== DEFAULT_WEATHER_PATH
    || origin.eventName !== 'workflow_dispatch' || !same(origin.inputs, DEFAULT_WEATHER_INPUTS)
    || owner.repository !== seal.repository || owner.headSha !== seal.headSha
    || owner.attemptId !== `pages-${owner.runId}-${owner.runAttempt}`
    || phase.sourceCurrent.model !== 'integrated' || phase.sourceCurrent.bindingCurrent !== true
    || phase.sourceCurrent.pending !== false || sourceHash !== sha256CanonicalJson(seal.targetModelBinding)
    || origin.sourceModelBindingSha256 !== sourceHash || origin.targetModelBindingSha256 !== sourceHash
    || origin.transitionKind !== phase.sourceCurrent.transitionKind || typeof origin.transitionKind !== 'string')
    throw new Error('Ordinary phase origin is not the exact unchanged maintenance');
  return origin;
}
async function readDefaultWeatherContext({ owner, fetchImpl = fetch, env = process.env, completed = false } = {}) {
  if (env.GITHUB_REF !== 'refs/heads/main' || env.GITHUB_WORKFLOW_REF !== owner.repository + '/' + DEFAULT_WEATHER_PATH + '@refs/heads/main'
    || env.GITHUB_EVENT_NAME !== 'workflow_dispatch' || env.GITHUB_REPOSITORY !== owner.repository
    || Number(env.GITHUB_RUN_ID) !== owner.runId || Number(env.GITHUB_RUN_ATTEMPT) !== owner.runAttempt
    || env.GITHUB_SHA !== owner.headSha || !env.GITHUB_EVENT_PATH) return null;
  const event = JSON.parse(await fs.readFile(env.GITHUB_EVENT_PATH, 'utf8'));
  const inputs = normalizedDefaultWeatherInputs(event.inputs ?? {}, completed);
  if (!inputs) return null;
  const run = await repairGithubJson(owner.repository + '/actions/runs/' + owner.runId, fetchImpl);
  if (run.id !== owner.runId || run.run_attempt !== owner.runAttempt || run.head_sha !== owner.headSha
    || run.head_branch !== 'main' || run.path !== DEFAULT_WEATHER_PATH || run.event !== 'workflow_dispatch'
    || run.repository?.full_name !== owner.repository || !['queued', 'in_progress', 'waiting'].includes(run.status))
    throw new Error('Ordinary phase caller is not the actual active default run');
  if (completed) {
    const account = owner.repository.split('/')[0];
    if (owner.runAttempt !== 1 || run.actor?.login !== account || run.triggering_actor?.login !== account) return null;
  }
  return inputs;
}
const DEFAULT_CODE_ONLY_PATH = '.github/workflows/deploy-code-only-repair.yml';
const DEFAULT_CODE_ONLY_INPUTS = Object.freeze({
  confirmation: 'DEPLOY-CODE-ONLY-REPAIR',
  upgrade_existing_owner_export: false, upgrade_account_assistant: false, upgrade_statistics_preference_revision: false,
  upgrade_established_native_current_origin: false, upgrade_account_statistics_assistant: false,
  upgrade_native_original_continuity: false, restart_archived_weather: false, upgrade_last_mile_enclosure: false,
  publish_newest_saved_weather: false, recover_public_run_id: '', recover_public_run_attempt: '1',
});

async function isDefaultCodeOnlyOwner(run, repository, env) {
  const account = repository.split('/')[0];
  if (run.path !== DEFAULT_CODE_ONLY_PATH || run.event !== 'workflow_dispatch'
    || run.actor?.login !== account || run.triggering_actor?.login !== account || !env.GITHUB_EVENT_PATH) return false;
  const { inputs } = JSON.parse(await fs.readFile(env.GITHUB_EVENT_PATH, 'utf8'));
  if (!isObject(inputs) || inputs.confirmation !== DEFAULT_CODE_ONLY_INPUTS.confirmation
    || Object.keys(inputs).some(key => !Object.hasOwn(DEFAULT_CODE_ONLY_INPUTS, key))) return false;
  return Object.entries(DEFAULT_CODE_ONLY_INPUTS).every(([key, expected]) => {
    const input = inputs[key] ?? expected;
    return expected === false ? input === false || input === 'false' : input === expected;
  });
}
async function attachOrdinaryMaintenanceOrigin(directory, { repository, deploymentId, existing, storage, fetchImpl = fetch, env=process.env } = {}) {
  const file = path.join(directory, 'pre-activation.json');
  const phase = JSON.parse(await fs.readFile(file, 'utf8'));
  if (Object.hasOwn(phase, 'ordinaryMaintenance')) {
    const original = existing?.payload.preActivation?.originalTarget;
    if (!original || !same(phase, phaseJson(await phaseFiles(storage, original), 'pre-activation.json')))
      throw new Error('Phase origin must be derived by the publisher or retained from its immutable original');
    return;
  }
  if (existing?.payload.preActivation) return; // Never upgrade an old phase's original intention on reentry.
  const seal = JSON.parse(await fs.readFile(path.join(directory, 'pages-artifact-seal.json'), 'utf8'));
  const owner = { repository, runId: seal.runId, runAttempt: seal.runAttempt, headSha: seal.headSha, attemptId: deploymentId };
  // Failure to authenticate this optional disposition never creates retire authority.
  let inputs;
  try { inputs = await readDefaultWeatherContext({ owner, fetchImpl, env }); } catch { return; }
  if (!inputs || phase.sourceCurrent?.bindingCurrent !== true || phase.sourceCurrent?.pending !== false
    || phase.sourceCurrent?.model !== 'integrated'
    || !same(phase.sourceCurrent.modelBinding, seal.targetModelBinding)) return;
  const hash = sha256CanonicalJson(seal.targetModelBinding);
  const origin = { schemaVersion: 'ravradar-ordinary-unchanged-model-phase-v1', owner,
    workflowPath: DEFAULT_WEATHER_PATH, eventName: 'workflow_dispatch', inputs,
    sourceModelBindingSha256: hash, targetModelBindingSha256: hash, transitionKind: phase.sourceCurrent.transitionKind };
  assertOrdinaryMaintenanceOrigin(origin, phase, seal);
  await fs.writeFile(file, JSON.stringify({ ...phase, ordinaryMaintenance: origin }), { mode: 0o600 });
}
function validatePhaseSlot(value) {
  exactKeys(value,['originalTarget','target','owner'],'Pre-activation slot');
  const originalTarget=validateProtectedOperationalEvidenceDescriptor(value.originalTarget,{policy:phasePolicy()});
  const target=validateProtectedOperationalEvidenceDescriptor(value.target,{policy:phasePolicy()});
  const owner=phaseOwner(value.owner);
  for(const key of ['repository','sourceHead','datasetId','productionReferenceAt','publicManifestSha256',
    'implementationClosureSha256','modelBindingSha256'])
    if(originalTarget[key]!==target[key]) throw new Error('Pre-activation target generation changed');
  if(owner.repository!==target.repository || owner.headSha!==target.sourceHead)
    throw new Error('Pre-activation owner source changed');
  return {originalTarget,target,owner};
}
function requireTerminalOwner(attempt,owner) {
  phaseOwner(owner);
  if(!isObject(attempt) || attempt.id!==owner.runId || attempt.run_attempt!==owner.runAttempt
    || attempt.head_sha!==owner.headSha || attempt.head_branch!=='main'
    || attempt.repository?.full_name!==owner.repository || attempt.status!=='completed'
    || !['success','failure','cancelled','timed_out','action_required','neutral','skipped','stale'].includes(attempt.conclusion))
    throw new Error('Pre-activation writer is active, unknown or not the exact terminal owner');
}
async function phaseFiles(storage,descriptor) {
  return decodeArchive(await storage.download(descriptor.objectPath),descriptor,phasePolicy());
}
const phaseJson=(files,name)=>JSON.parse(Buffer.from(files.find(f=>f.path===name).contentBase64,'base64'));
function assertPhaseCheckpoint(files,phase) {
  const d=phaseJson(files,'checkpoint-disposition.json'),audit=phaseJson(files,'checkpoint-runtime-audit.json');
  exactKeys(d,['bindingSha256','checkpointRequired','datasetId','disposition','privatePayloadIncluded',
    'rollbackActivationReady','rollbackStatus','runtimeAuditSha256','schemaVersion','sourceHead'],'Phase checkpoint disposition');
  const manifest=phaseJson(files,'manifest.json'),{bindingSha256,...bound}=d;
  if(d.schemaVersion!=='ravscore-continuation-checkpoint-disposition-v1'
    ||d.sourceHead!==phase.sourceHead||d.datasetId!==manifest.datasetId||d.datasetId!==audit.datasetId
    ||d.privatePayloadIncluded!==false||bindingSha256!==sha256CanonicalJson(bound)
    ||d.runtimeAuditSha256!==sha256CanonicalJson(audit))throw new Error('Pre-activation checkpoint binding differs');
  exactKeys(phase.checkpointOutcomes,['build','save','publish'],'Pre-activation checkpoint outcomes');
  const measured=d.disposition==='NOT_APPLICABLE_DURING_MEASURED_WARMUP';
  if(!['READY_PUBLISHED','MEASURED_WARMUP_PUBLISHED','NOT_APPLICABLE_DURING_MEASURED_WARMUP'].includes(d.disposition)
    ||d.rollbackActivationReady!==(d.disposition==='READY_PUBLISHED')
    ||d.rollbackStatus!==(d.disposition==='READY_PUBLISHED'?'READY':'BUILDING_MEASURED_ONLY')
    ||d.checkpointRequired!==!measured
    ||Object.values(phase.checkpointOutcomes).some(v=>v!==(measured?'skipped':'success')))
    throw new Error('Pre-activation checkpoint outcome differs');
  return d;
}
function phaseTargetCompleted(current,d) {
  return current.pending===false && current.model==='integrated'
    && current.sourceHead===d.sourceHead && current.datasetId===d.datasetId
    && current.productionReferenceAt===d.productionReferenceAt
    && current.publicManifestSha256===d.publicManifestSha256
    && current.activeImplementationClosureSha256===d.implementationClosureSha256
    && sha256CanonicalJson(current.modelBinding)===d.modelBindingSha256;
}
async function phaseCurrent(request) {
  const {resolveOperationalRavScoreModel,operationalResolvedBindingCurrent,
    RAVSCORE_OPERATIONAL_ACTIVATION_DOCUMENT_KEY:operationalKey,
    RAVSCORE_PROFILE_SELECTION_DOCUMENT_KEY:profileKey}=await import('./ravscore-operational-activation.mjs');
  const rows=await requestDocument(request,
    '?select=document_key,payload,version&document_key=in.('+operationalKey+','+profileKey+')',{},'pre-activation current/profile read');
  if(!Array.isArray(rows)||rows.length!==2) throw new Error('Pre-activation central rows missing');
  const byKey=new Map();
  for(const row of rows){
    if(![operationalKey,profileKey].includes(row?.document_key)||byKey.has(row.document_key)
      ||!Number.isSafeInteger(Number(row.version))||Number(row.version)<1) throw new Error('Pre-activation central rows ambiguous');
    byKey.set(row.document_key,row);
  }
  const current=resolveOperationalRavScoreModel(byKey.get(operationalKey),{profileRow:byKey.get(profileKey),allowPending:true});
  const value={...current,bindingCurrent:operationalResolvedBindingCurrent(current)};
  phaseDocumentRows.set(value,{operational:byKey.get(operationalKey),profile:byKey.get(profileKey)});
  return value;
}
const pagesClosureAdmissions = new WeakMap();
export function hasProtectedPagesWriterClosure(value, pending) {
  const admission = pagesClosureAdmissions.get(value);
  return admission?.pendingSha256 === sha256CanonicalJson(pending) && value.closed === true;
}
async function verifyPublishedPagesWriterTarget({storage,target,fetchImpl}) {
  const targetPolicy=target.kind===PRE_ACTIVATION_POLICY.descriptorKind?phasePolicy():PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY;
  const files=await decodeArchive(await storage.download(target.objectPath),target,targetPolicy);
  const {verifyRavScoreOperationalPagesDeployment}=await import('./verify-ravscore-operational-pages-deployment.mjs');
  const verification=await verifyRavScoreOperationalPagesDeployment({baseUrl:'https://ravradar.dk/',
    sourceHead:target.sourceHead,expectedModel:'integrated',expectedManifest:phaseJson(files,'manifest.json'),
    expectedBinding:phaseJson(files,'target-binding.json'),
    expectedContractText:Buffer.from(files.find(f=>f.path==='target-contract.js').contentBase64,'base64').toString('utf8'),
    expectedBundleText:Buffer.from(files.find(f=>f.path==='target-bundle.generated.js').contentBase64,'base64').toString('utf8'),
    expectedPublicClosure:phaseJson(files,'target-public-closure.json'),fetchImpl,attempts:1,retryDelayMs:0,
    observationNonce:'pages-owner-complete-'+crypto.randomBytes(12).toString('hex')});
  if(verification.status!=='passed'||verification.sourceHead!==target.sourceHead
    ||verification.publicManifestSha256!==target.publicManifestSha256
    ||verification.implementationClosureSha256!==target.implementationClosureSha256
    ||verification.datasetId!==target.datasetId||verification.productionReferenceAt!==target.productionReferenceAt
    ||verification.zoneCount!==210||verification.coastalPartCount!==673||verification.privatePayloadRead!==false
    ||sha256CanonicalJson(verification.modelBinding)!==target.modelBindingSha256)
    throw new Error('Protected Pages completion target differs');
  await observeUnchangedSource({baseUrl:'https://ravradar.dk',expectedSha256:target.publicManifestSha256,fetchImpl});
  return verification;
}
async function readWriterOwners(owners, fetchImpl, completion=null) {
  const unique = owners.filter((owner, index) => owners.findIndex(other => same(owner, other)) === index);
  const proofs = [], unresolved=[];
  for (const owner of unique) {
    try { proofs.push(await readAuthenticPagesAttemptClosure({owner,fetchImpl})); }
    catch(error) {
      const observation=authenticPagesPublicCompletionObservation(error,owner);
      if(!observation||!completion?.storage||typeof completion.request!=='function')throw error;
      unresolved.push({owner,error,observation,index:proofs.length});proofs.push(null);
    }
  }
  if(!unresolved.length)return proofs;
  const original=unresolved[0].error;
  try {
    if(unresolved.length!==1)throw original;
    const {owner,observation,index}=unresolved[0],{row,storage,request}=completion;
    const record=validatePagesWrite(row.payload.pagesWrite),target=record.target;
    if(!same(record.owner,owner)||!same(ownerFromDescriptor(target),owner))throw original;
    const verification=await verifyPublishedPagesWriterTarget({storage,target,fetchImpl});
    // Re-read every authenticated owner after public reads; a new attempt,
    // changed writer/job or changed durable pointer keeps the original refusal.
    for(let at=0;at<unique.length;at++) {
      let freshProof=null,freshObservation=null;
      try { freshProof=await readAuthenticPagesAttemptClosure({owner:unique[at],fetchImpl}); }
      catch(error) { freshObservation=authenticPagesPublicCompletionObservation(error,unique[at]); }
      if(at===index ? !freshObservation||freshObservation.metadataSha256!==observation.metadataSha256
        : !freshProof||!same(freshProof,proofs[at]))throw original;
    }
    const fresh=await readPointer(request,{allowMissing:false,policy:PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY});
    if(fresh.version!==row.version||!same(fresh.payload,row.payload))throw original;
    completion.publicVerification=verification;
    proofs[index]=Object.freeze({owner:observation.owner,
      roles:Object.freeze(observation.roles.map(role=>Object.freeze({...role,
        state:role.state==='PUBLIC_TARGET_UNRESOLVED'?'PUBLIC_TARGET_REQUIRED':role.state}))),
      state:'PUBLIC_TARGET_REQUIRED'});
    return proofs;
  } catch { throw original; }
}
function allWriterProofsClosed(proofs) {
  return proofs.length > 0 && proofs.every(proof => ['NO_POST', 'CLOSED_UNPUBLISHED'].includes(proof.state));
}
async function phaseWriterClosure(evidence, { request, storage, repository, fetchImpl = fetch, allowPublicTarget = false } = {}) {
  const row = await readPointer(request, { allowMissing: false, policy: PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY });
  if (row.version !== evidence.centralVersion || !same(row.payload.preActivation, evidence.slot))
    throw new Error('Pre-activation writers changed during closure read');
  const owners = [ownerFromDescriptor(evidence.slot.originalTarget), evidence.slot.owner, ownerFromDescriptor(evidence.slot.target)];
  if (row.payload.pagesWrite) owners.push(row.payload.pagesWrite.owner);
  if (owners.some(owner => owner.repository !== repository)) throw new Error('Pre-activation writer repository differs');
  const proofs = await readWriterOwners(owners, fetchImpl, allowPublicTarget?{request,storage,row}:null);
  if (!allWriterProofsClosed(proofs) && !(allowPublicTarget && proofs.every(proof =>
    ['NO_POST', 'CLOSED_UNPUBLISHED', 'PUBLIC_TARGET_REQUIRED'].includes(proof.state))))
    throw new Error('Pre-activation Pages writes need exact public completion');
  return proofs;
}
export async function assertProtectedPagesWritesClosed({ request, storage, repository, fetchImpl = fetch,
  incomingDescriptor=null,allowCurrentOwner=false,env=process.env } = {}) {
  const row = await readPointer(request, { allowMissing: true, policy: PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY });
  const owners=row?.payload.pagesWrite?[validatePagesWrite(row.payload.pagesWrite).owner]
    :[...retainedDescriptors(row?.payload),incomingDescriptor].filter(Boolean).map(ownerFromDescriptor);
  const otherOwners=owners.filter(owner=>!(allowCurrentOwner&&owner.repository===env.GITHUB_REPOSITORY
    &&owner.repository===repository&&owner.headSha===env.GITHUB_SHA&&env.GITHUB_REF==='refs/heads/main'
    &&owner.runId===Number(env.GITHUB_RUN_ID)&&owner.runAttempt===Number(env.GITHUB_RUN_ATTEMPT)));
  if(!row?.payload.pagesWrite&&otherOwners.length===0)throw new Error('Pages bootstrap predecessor is not proved closed');
  if(otherOwners.some(owner=>owner.repository!==repository))throw new Error('Registered Pages writer repository differs');
  const proofs=await readWriterOwners(otherOwners,fetchImpl,{request,storage,row});
  if(proofs.some(proof=>!['NO_POST','CLOSED_UNPUBLISHED','PUBLIC_TARGET_REQUIRED'].includes(proof.state)))
    throw new Error('Registered Pages write is not proved closed');
  return {closed:true,pagesWriterPresent:Boolean(row?.payload.pagesWrite),privatePayloadIncluded:false};
}
export async function assertProtectedPagesRecoveryWriter({request,repository,owner}={}){
  const row=await readPointer(request,{allowMissing:false,policy:PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY});
  const record=validatePagesWrite(row.payload.pagesWrite);
  if(record.owner.repository!==repository||!same(record.owner,phaseOwner(owner)))throw new Error('Actual recovery writer reservation missing');
  const current=await phaseCurrent(request),target=record.target;
  if(!current.pending||current.deploymentId!==target.deploymentId||current.sourceHead!==target.sourceHead
    ||current.requestedPublicManifestSha256!==target.publicManifestSha256
    ||current.requestedImplementationClosureSha256!==target.implementationClosureSha256
    ||sha256CanonicalJson(current.requestedModelBinding)!==target.modelBindingSha256)
    throw new Error('Actual recovery writer target changed');
  return {reserved:true,privatePayloadIncluded:false};
}
export async function readProtectedPagesWriterSnapshot({request,storage,repository,owner,seal,sourceManifest,expectedSnapshot,fetchImpl=fetch}={}){
  phaseOwner(owner);
  const policy=PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY;
  const row=await readPointer(request,{allowMissing:false,policy}),record=validatePagesWrite(row.payload.pagesWrite),target=record.target;
  if(owner.repository!==repository||!same(record.owner,owner)||seal?.repository!==repository
    ||seal.runId!==owner.runId||seal.runAttempt!==owner.runAttempt||seal.headSha!==owner.headSha||seal.attemptId!==owner.attemptId
    ||target.deploymentId!==owner.attemptId||target.repository!==repository||target.sourceHead!==owner.headSha
    ||target.publicManifestSha256!==seal.targetPublicManifestSha256
    ||target.implementationClosureSha256!==seal.targetImplementationClosureSha256
    ||target.modelBindingSha256!==sha256CanonicalJson(seal.targetModelBinding))throw new Error('Pages writer reservation or exact target changed');
  const targetPolicy=target.kind===PRE_ACTIVATION_POLICY.descriptorKind?phasePolicy():policy;
  const files=await decodeArchive(await storage.download(target.objectPath),target,targetPolicy);
  if(!same(phaseJson(files,'pages-artifact-seal.json'),seal))throw new Error('Pages writer original artifact seal changed');
  validateManifest(sourceManifest);
  const sourceHash=sha256CanonicalJson(sourceManifest),current=await phaseCurrent(request);
  const repacked = readSealedRepackedPredecessor(files, current, row, repository);
  if(current.pending?(current.deploymentId!==target.deploymentId||current.sourceHead!==target.sourceHead
      ||current.sourcePublicManifestSha256!==sourceHash||!same(current.sourceModelBinding,sourceManifest.ravScoreModelBinding)
      ||current.requestedPublicManifestSha256!==target.publicManifestSha256
      ||current.requestedImplementationClosureSha256!==target.implementationClosureSha256
      ||!same(current.requestedModelBinding,seal.targetModelBinding))
    :((repacked?.expectedSha256 ?? current.publicManifestSha256)!==sourceHash||!same(current.modelBinding,sourceManifest.ravScoreModelBinding)
      ||!same(current.modelBinding,seal.targetModelBinding)))throw new Error('Pages writer central source or pending target changed');
  if (repacked) {
    await observeUnchangedSource({
      baseUrl: 'https://ravradar.dk', expectedSha256: repacked.expectedSha256, expectedBytes: repacked.expectedBytes,
      expectedRawSha256: repacked.expectedRawSha256, fetchImpl,
    });
  }
  const fresh=await readPointer(request,{allowMissing:false,policy});
  if(fresh.version!==row.version||!same(fresh.payload,row.payload)||!same(current,await phaseCurrent(request)))
    throw new Error('Pages writer reservation changed during readback');
  const snapshotSha256=sha256CanonicalJson({pointerVersion:row.version,pagesWrite:record,current,rows:phaseDocumentRows.get(current)});
  if(expectedSnapshot!==undefined&&expectedSnapshot!==snapshotSha256)throw new Error('Pages writer admission snapshot changed');
  return {snapshotSha256,privatePayloadIncluded:false};
}
export async function readProtectedPagesWriterClosure({ request, storage, repository, pending, fetchImpl = fetch } = {}) {
  const row = await readPointer(request, { allowMissing: false, policy: PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY });
  const target = retainedDescriptors(row.payload).find(d => d.deploymentId === pending.attemptId
    && d.repository === repository && d.sourceHead === pending.headSha
    && d.publicManifestSha256 === pending.requestedPublicManifestSha256
    && d.implementationClosureSha256 === pending.requestedImplementationClosureSha256
    && d.modelBindingSha256 === sha256CanonicalJson(pending.requestedModelBinding));
  if (!target) throw new Error('Exact protected Pages writer target missing');
  const targetPolicy = target.kind === PRE_ACTIVATION_POLICY.descriptorKind ? phasePolicy() : PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY;
  await verifyObject(storage, target, targetPolicy);
  const owners = [ownerFromDescriptor(target)];
  if (row.payload.pagesWrite) owners.push(row.payload.pagesWrite.owner);
  const proofs = await readWriterOwners(owners, fetchImpl);
  const value = Object.freeze({ closed: allWriterProofsClosed(proofs), centralVersion: row.version,
    states: Object.freeze(proofs.map(proof => proof.state)), privatePayloadIncluded: false });
  pagesClosureAdmissions.set(value, { pendingSha256: sha256CanonicalJson(pending), target, pointer: row.payload });
  return value;
}
export async function registerProtectedPagesWriter({ request, storage, repository, pending, owner,
  writerClosure, baseUrl = process.env.RAVRADAR_PUBLIC_BASE_URL, fetchImpl = fetch, env = process.env } = {}) {
  phaseOwner(owner);
  const recovery=pending!==undefined;
  if (recovery&&!hasProtectedPagesWriterClosure(writerClosure, pending)) throw new Error('Recovery writer closure is not authentic');
  if (owner.repository !== repository || (recovery&&owner.attemptId !== `pages-recovery-${owner.runId}-${owner.runAttempt}`)
    || env.GITHUB_REF !== 'refs/heads/main' || env.GITHUB_REPOSITORY !== repository || env.GITHUB_SHA !== owner.headSha
    || Number(env.GITHUB_RUN_ID) !== owner.runId || Number(env.GITHUB_RUN_ATTEMPT) !== owner.runAttempt
    || env.GITHUB_JOB !== (recovery?'recover-operational-pages-target':'deploy-pages')) throw new Error('Pages writer is not the actual executor');
  const route = repository + '/actions/runs/' + owner.runId;
  const readFresh = (url, options) => fetchImpl(url, {
    ...options,
    cache: 'no-store',
    redirect: 'error',
    headers: { ...options.headers, 'Cache-Control': 'no-cache' },
  });
  // A transient GitHub queue status cannot authorize a Pages write. Give it
  // two short fresh reads before failing. The remaining writer checks still apply.
  for (const delay of [0, 1000, 2000]) {
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    const run = await repairGithubJson(route, readFresh);
    const workflowMatches = [
      DEFAULT_WEATHER_PATH,
      '.github/workflows/update-and-deploy.yml',
      '.github/workflows/deploy-code-only-repair.yml',
      '.github/workflows/resume-operational-checkpoint.yml',
    ].includes(run?.path);
    const differentFields = Object.entries({
      id: run?.id !== owner.runId,
      attempt: run?.run_attempt !== owner.runAttempt,
      head: run?.head_sha !== owner.headSha,
      branch: run?.head_branch !== 'main',
      repository: run?.repository?.full_name !== repository,
      workflow: !workflowMatches,
    }).filter(([, differs]) => differs).map(([field]) => field);
    if (differentFields.length) {
      throw new Error('Pages writer GitHub run identity differs: ' + differentFields.join(', '));
    }
    if (run.status === 'in_progress') break;
    if (run.status === 'completed') throw new Error('Pages writer GitHub run already completed');
    if (!['requested', 'queued', 'pending', 'waiting'].includes(run.status)) {
      throw new Error('Pages writer GitHub run status is unrecognized');
    }
    if (delay === 2000) throw new Error('Pages writer GitHub run remained ' + run.status);
  }
  const admission = pagesClosureAdmissions.get(writerClosure), policy = PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY;
  const row = await readPointer(request, { allowMissing: false, policy });
  if ((recovery&&(row.version !== writerClosure.centralVersion || !same(row.payload, admission.pointer)))
    || (row.payload.pagesWrite && same(row.payload.pagesWrite.owner, owner))) throw new Error('Recovery writer reservation changed or already consumed');
  if(!recovery)await assertProtectedPagesWritesClosed({request,storage,repository,fetchImpl,allowCurrentOwner:true,env});
  const target=recovery?admission.target:retainedDescriptors(row.payload).find(d=>d.deploymentId===owner.attemptId
    &&d.repository===repository&&d.sourceHead===owner.headSha&&d.runId===owner.runId&&d.runAttempt===owner.runAttempt);
  if(!target)throw new Error('Pages writer lacks its exact protected sealed target');
  const current = await phaseCurrent(request);
  if (recovery&&(!current.pending || current.deploymentId !== pending.attemptId || current.sourceHead !== pending.headSha
    || current.sourcePublicManifestSha256 !== pending.sourcePublicManifestSha256
    || current.requestedPublicManifestSha256 !== pending.requestedPublicManifestSha256
    || current.requestedImplementationClosureSha256 !== pending.requestedImplementationClosureSha256
    || !same(current.requestedModelBinding, pending.requestedModelBinding))) throw new Error('Recovery target changed before reservation');
  if(!recovery&&(current.pending?(current.deploymentId!==target.deploymentId
      ||current.requestedPublicManifestSha256!==target.publicManifestSha256
      ||current.requestedImplementationClosureSha256!==target.implementationClosureSha256
      ||sha256CanonicalJson(current.requestedModelBinding)!==target.modelBindingSha256)
    :sha256CanonicalJson(current.modelBinding)!==target.modelBindingSha256))throw new Error('Ordinary Pages source or pending target changed');
  const targetPolicy = target.kind === PRE_ACTIVATION_POLICY.descriptorKind ? phasePolicy() : policy;
  const targetFiles = await decodeArchive(await storage.download(target.objectPath), target, targetPolicy);
  const repacked = readSealedRepackedPredecessor(targetFiles, current, row, repository);
  if (repacked) {
    if (recovery || current.pending) throw new Error('Public repack does not authorize model recovery');
    const proved = await readRepackedPublicPredecessor({
      storage, row, current, expectedSha256: repacked.expectedSha256, fetchImpl,
    });
    if (!same(proved, repacked.proof)) throw new Error('Protected Pages predecessor evidence changed');
  } else {
    await observeUnchangedSource({ baseUrl, expectedSha256: recovery?pending.sourcePublicManifestSha256
      :current.pending?current.sourcePublicManifestSha256:current.publicManifestSha256, fetchImpl });
  }
  if (!same(current, await phaseCurrent(request))) throw new Error('Recovery source changed during reservation');
  const fresh=await readPointer(request,{allowMissing:false,policy});
  if(fresh.version!==row.version||!same(fresh.payload,row.payload))throw new Error('Pages writer pointer changed before reservation');
  const record = validatePagesWrite({ target, owner });
  const written = await phaseCas(request, row, { ...row.payload, schemaVersion: '3.0.0', pagesWrite: record });
  return { reserved: true, centralVersion: written.version, owner, targetDeploymentId: record.target.deploymentId, privatePayloadIncluded: false };
}
async function observeUnchangedSource({ baseUrl, expectedSha256, expectedBytes, expectedRawSha256, fetchImpl = fetch } = {}) {
  const base = String(baseUrl ?? '').replace(/\/$/, '');
  if (!['https://ravradar.dk', 'https://jakobjorgensen82-commits.github.io/RavRadar'].includes(base))
    throw new Error('Public source observation base differs');
  // Both permitted entry points publish the same canonical site. Its Pages
  // alias redirects, so observe the fixed canonical origin without following
  // any response redirect or weakening the expected manifest hash.
  const canonicalBase = 'https://ravradar.dk';
  const { fetchBoundedPublicManifestBytes } = await import('./lib/pages-generation-order.mjs');
  const observations=[];
  for (let index = 0; index < 2; index++) {
    if(index>0)await new Promise(resolve=>setTimeout(resolve,1000));
    if (expectedRawSha256 !== undefined
      && (!Number.isSafeInteger(expectedBytes) || expectedBytes < 1 || expectedBytes > PUBLIC_MANIFEST_MAX_BYTES)) {
      throw new Error('Public repacked source manifest has an invalid byte bound');
    }
    const raw = await fetchBoundedPublicManifestBytes(
      canonicalBase + '/data/live/manifest.json?pages-closure=' + crypto.randomBytes(12).toString('hex'),
      { fetchImpl, signal: AbortSignal.timeout(15_000), maxBytes: expectedBytes ?? PUBLIC_MANIFEST_MAX_BYTES,
        observationKey: 'pages-closure' },
    );
    if (expectedRawSha256 !== undefined && (raw.length !== expectedBytes || sha256(raw) !== expectedRawSha256))
      throw new Error('Public repacked source manifest bytes changed');
    const manifest = validateManifest(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw)));
    if (sha256CanonicalJson(manifest) !== expectedSha256) throw new Error('Public source changed before Pages disposition');
    observations.push({manifest,observationNonce:'closed-source-'+crypto.randomBytes(12).toString('hex'),observedAt:new Date().toISOString()});
  }
  return observations;
}
async function phaseCas(request,existing,pointer) {
  const policy=PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY,expected=existing.version+1;
  try {
    const rows=await requestDocument(request,'?document_key=eq.'+encodeURIComponent(policy.documentKey)
      +'&version=eq.'+existing.version+'&select=document_key,payload,version',
      {method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({payload:pointer,updated_by:null})},'pre-activation compare-and-swap');
    if(!Array.isArray(rows)||rows.length!==1||Number(rows[0].version)!==expected) {
      const ErrorType=Array.isArray(rows)&&rows.length===0?OperationalEvidenceCasNotApplied:Error;
      throw new ErrorType('Pre-activation CAS lost');
    }
    const row=await readPointer(request,{allowMissing:false,policy});
    if(row.version!==expected||!same(row.payload,pointer)) throw new Error('Pre-activation readback differs');
    operationalReplicaCasReadbacks.add(row);return row;
  } catch(first) {
    try { const row=await readPointer(request,{allowMissing:false,policy});
      if(row.version===expected&&same(row.payload,pointer)){operationalReplicaCasReadbacks.add(row);return row;} } catch {}
    throw first; // never retry an ambiguous write, including falsy first causes
  }
}
export async function inspectProtectedPreActivationTarget({request,storage,repository}={}) {
  if(!REPOSITORY_PATTERN.test(repository??'')) throw new Error('Pre-activation repository invalid');
  const row=await readPointer(request,{allowMissing:true,policy:PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY});
  if(!row?.payload.preActivation) return {action:'NONE',privatePayloadIncluded:false};
  const slot=validatePhaseSlot(row.payload.preActivation);
  if(slot.target.repository!==repository) throw new Error('Pre-activation repository differs');
  const files=await phaseFiles(storage,slot.target);
  return {action:'PRE_ACTIVATION_PRESENT',centralVersion:row.version,slot,
    phase:phaseJson(files,'pre-activation.json'),privatePayloadIncluded:false};
}
export function classifyProtectedPreActivationReentry({evidence,current,attempt,repository,sourceHead}={}) {
  if(evidence?.action==='NONE') return 'NONE';
  if(evidence?.action!=='PRE_ACTIVATION_PRESENT') throw new Error('Unknown pre-activation evidence');
  const slot=validatePhaseSlot(evidence.slot),d=slot.target,phase=evidence.phase;
  if(d.repository!==repository||!HEAD_PATTERN.test(String(sourceHead??''))
    ||phase.sourceCurrentSha256!==sha256CanonicalJson(phase.sourceCurrent)) throw new Error('Pre-activation source identity changed');
  // Pending recovery keeps its original full handoff and normal terminal checks.
  if(current.pending===true) {
    if(current.sourceHead!==d.sourceHead || current.requestedPublicManifestSha256!==d.publicManifestSha256
      || current.requestedImplementationClosureSha256!==d.implementationClosureSha256
      || sha256CanonicalJson(current.requestedModelBinding)!==d.modelBindingSha256
      || (current.sourcePublicManifestSha256!==phase.sourceCurrent.publicManifestSha256
        && phasePendingSourceAdmissions.get(current)!==phase.sourceCurrentSha256+':'+d.publicManifestSha256)
      || !same(current.sourceModelBinding,phase.sourceCurrent.modelBinding))
      throw new Error('Pre-activation pending transition differs');
    return 'PENDING_PRE_ACTIVATION';
  }
  requireTerminalOwner(attempt,slot.owner);
  if(phaseTargetCompleted(current,d)) return 'COMPLETED_PRE_ACTIVATION';
  if(d.sourceHead!==sourceHead||!phaseSourceMatches(current,phase,d)||current.pending!==false) throw new Error('Pre-activation source state changed');
  return 'PRE_ACTIVATION_RESUME';
}
export async function classifyProtectedPreActivationCurrent({request,storage,repository,sourceHead,attempt,baseUrl,
  fetchImpl=fetch,env=process.env}={}) {
  const evidence=await inspectProtectedPreActivationTarget({request,storage,repository});
  if(evidence.action==='NONE')return {action:'NONE'};
  const current=await phaseCurrent(request);
  if (!current.pending && !phaseTargetCompleted(current,evidence.slot.target)) {
    const retired=await retireClosedUnpublishedOrdinaryPreActivationTarget({request,storage,repository,sourceHead,baseUrl,fetchImpl,env});
    if(retired.retired)return {action:'NONE',retiredOrdinaryPhase:true};
    await phaseWriterClosure(evidence,{request,repository,fetchImpl});
  }
  if(current.pending&&current.sourcePublicManifestSha256!==evidence.phase.sourceCurrent.publicManifestSha256) {
    const ordinary=await protectedFilesBy({request,storage,repository,deploymentId:evidence.slot.target.deploymentId});
    await admitAuthenticPreparedPendingSource({current,evidence,ordinary});
  }
  return {action:classifyProtectedPreActivationReentry({evidence,current,attempt,repository,sourceHead})};
}
export async function publishProtectedPreActivationTarget({directory,deploymentId,repository,request,storage,fetchImpl=fetch,env=process.env}={}) {
  const policy=PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY;
  const existing=await readPointer(request,{allowMissing:false,policy});
  await attachOrdinaryMaintenanceOrigin(directory,{repository,deploymentId,existing,storage,fetchImpl,env});
  const built=await buildProtectedOperationalEvidenceArchive({directory,deploymentId,repository,policy:phasePolicy()});
  const files=await decodeArchive(built.archive,built.descriptor,phasePolicy());
  const phase=phaseJson(files,'pre-activation.json'),current=await phaseCurrent(request);
  if(!phaseSourceMatches(current,phase,built.descriptor)||current.pending) throw new Error('Pre-activation source changed before publication');
  const active=descriptors(existing.payload).find(d=>d.deploymentId===current.deploymentId);
  if(!active||active.repository!==repository||active.publicManifestSha256!==current.publicManifestSha256
    ||active.implementationClosureSha256!==current.activeImplementationClosureSha256
    ||active.modelBindingSha256!==sha256CanonicalJson(current.modelBinding)) throw new Error('Exact active source evidence missing');
  await verifyObject(storage,active,policy);
  const owner=ownerFromDescriptor(built.descriptor),old=existing.payload.preActivation;
  if(old) {
    validatePhaseSlot(old);
    if(!same(old.owner,owner)) throw new Error('Pre-activation caller does not own the slot');
    if(old.target.deploymentId===deploymentId) {
      if(!same(old.target,built.descriptor)) throw new Error('One deploymentId has changed target bytes');
      await verifyObject(storage,built.descriptor,phasePolicy());
      return {published:false,centralVersion:existing.version,slot:old};
    }
    const original=await phaseFiles(storage,old.originalTarget);
    // A new attempt may have a new genuine seal, never different target content.
    if(!same(original.filter(f=>f.path!=='pages-artifact-seal.json'),files.filter(f=>f.path!=='pages-artifact-seal.json')))
      throw new Error('Recovery attempted to substitute target bytes');
  }
  const slot=validatePhaseSlot({originalTarget:old?.originalTarget??built.descriptor,target:built.descriptor,owner});
  await storage.prepareReplica?.({request,row:existing,incoming:built});
  await storage.ensurePrivateBucket();
  const upload=await storage.uploadImmutable(built.descriptor.objectPath,built.archive);
  await verifyObject(storage,built.descriptor,phasePolicy());
  let row;
  try {row=await phaseCas(request,existing,{...existing.payload,schemaVersion:Object.hasOwn(existing.payload,'pagesWrite')?'3.0.0':'2.0.0',preActivation:slot});}
  catch(first){if(upload?.created===true&&first instanceof OperationalEvidenceCasNotApplied){try{await removeCreatedEvidenceIfUnreferenced({request,storage,objectPath:built.descriptor.objectPath,policy});}catch{}}throw first;}
  const replica=await storage.settleReplica?.({request,row,incoming:built});
  return {published:true,centralVersion:row.version,slot,...(replica?{replica}:{})};
}
export async function claimProtectedPreActivationTarget({request,storage,repository,sourceHead,owner,attempt,fetchImpl=fetch}={}) {
  phaseOwner(owner);
  if(owner.attemptId!==`pages-recovery-${owner.runId}-${owner.runAttempt}`)throw new Error('Recovery requires its fixed distinct attempt identity');
  if(owner.repository!==repository||owner.headSha!==sourceHead) throw new Error('Recovery owner source differs');
  const policy=PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY;
  const existing=await readPointer(request,{allowMissing:false,policy});
  const evidence=await inspectProtectedPreActivationTarget({request,storage,repository});
  if(evidence.centralVersion!==existing.version||!same(evidence.slot,existing.payload.preActivation)) throw new Error('Recovery phase raced');
  if(same(owner,evidence.slot.owner)) throw new Error('A live owner is not a terminal takeover');
  await phaseWriterClosure(evidence,{request,repository,fetchImpl});
  const current=await phaseCurrent(request);
  if(classifyProtectedPreActivationReentry({evidence,current,attempt,repository,sourceHead})!=='PRE_ACTIVATION_RESUME')
    throw new Error('Recovery requires a terminal pre-activation source');
  const {classifyProductionTargetFreshness}=await import('./check-production-target-freshness.mjs');
  classifyProductionTargetFreshness({target:evidence.slot.target.productionReferenceAt,maximumAgeMinutes:150});
  const slot={...evidence.slot,owner};
  const written=await phaseCas(request,existing,{...existing.payload,preActivation:slot});
  return {claimed:true,centralVersion:written.version,slot};
}
export async function restoreProtectedPreActivationTarget({directory,request,storage,repository,owner}={}) {
  const evidence=await inspectProtectedPreActivationTarget({request,storage,repository});
  if(evidence.action==='NONE'||!same(evidence.slot.owner,phaseOwner(owner))) throw new Error('Recovery restore requires actual owner');
  const files=await phaseFiles(storage,evidence.slot.target),destination=path.resolve(directory);
  try {await fs.lstat(destination);throw new Error('Pre-activation restore destination exists');}
  catch(error){if(error?.code!=='ENOENT')throw error;}
  const stage=destination+'.stage-'+process.pid+'-'+crypto.randomBytes(5).toString('hex');
  try {await fs.mkdir(stage,{recursive:true,mode:0o700});
    for(const file of files)await fs.writeFile(path.join(stage,file.path),Buffer.from(file.contentBase64,'base64'),{flag:'wx',mode:0o600});
    const fresh=await inspectProtectedPreActivationTarget({request,storage,repository});
    if(!same(fresh.slot,evidence.slot))throw new Error('Pre-activation owner changed before restore');
    await fs.rename(stage,destination);
  }catch(first){await fs.rm(stage,{recursive:true,force:true}).catch(()=>{});throw first;}
  return {restored:true,slot:evidence.slot,privatePayloadIncluded:false};
}
export async function prepareProtectedPreActivationHandoff({directory,request,storage,repository,owner,readiness,plan}={}) {
  const evidence=await inspectProtectedPreActivationTarget({request,storage,repository});
  if(evidence.action==='NONE'||!same(evidence.slot.owner,phaseOwner(owner)))throw new Error('Handoff requires current recovery owner');
  const files=await collectFiles(directory,phasePolicy());
  const descriptor=descriptorFromFiles(files,{deploymentId:owner.attemptId,repository,policy:phasePolicy()});
  const sealed=await phaseFiles(storage,evidence.slot.target);
  if(!same(files,sealed)||descriptor.deploymentId!==evidence.slot.target.deploymentId)
    throw new Error('Recovery handoff does not use the newly sealed exact target');
  const phase=phaseJson(files,'pre-activation.json'),manifest=phaseJson(files,'manifest.json');
  const current=await phaseCurrent(request);
  if(!phaseSourceMatches(current,phase,evidence.slot.target)||current.pending)throw new Error('Recovery source changed before handoff');
  const {assertIntegratedHistoricalMaintenancePlan}=await import('./ravscore-operational-activation.mjs');
  assertIntegratedHistoricalMaintenancePlan(plan,{expectedSourceHead:owner.headSha,
    currentRow:phaseDocumentRows.get(current).operational,currentProfileRow:phaseDocumentRows.get(current).profile,
    expectedCentralVersion:current.centralVersion,publicManifest:manifest,
    publicAudit:phaseJson(files,'public-audit.json'),readiness});
  if(!same(plan.sourceModelBinding,current.modelBinding)
    ||plan.sourceImplementationClosureSha256!==current.activeImplementationClosureSha256
    ||plan.requestedImplementationClosureSha256!==evidence.slot.target.implementationClosureSha256
    ||plan.integratedManifestSha256!==evidence.slot.target.publicManifestSha256
    ||sha256CanonicalJson(plan.activeModelBinding)!==evidence.slot.target.modelBindingSha256)
    throw new Error('Recovery plan endpoint differs');
  const d=assertPhaseCheckpoint(files,phase),o=phase.checkpointOutcomes;
  const handoff={schemaVersion:'ravscore-operational-deploy-handoff-v2',action:'integrated-historical-maintenance',
    sourceHead:owner.headSha,centralVersion:current.centralVersion,legacySourceRequired:false,
    checkpointDisposition:d.disposition,checkpointDispositionSha256:d.bindingSha256,checkpointDatasetId:d.datasetId,
    checkpointRuntimeAuditSha256:d.runtimeAuditSha256,checkpointBuildOutcome:o.build,checkpointSaveOutcome:o.save,
    checkpointPublishOutcome:o.publish,privatePayloadIncluded:false};
  for(const [name,value] of [['integrated-readiness.json',readiness],['plan.json',plan],['handoff.json',handoff]])
    await fs.writeFile(path.join(directory,name),JSON.stringify(value),{flag:'wx',mode:0o600});
  await fs.unlink(path.join(directory,'pre-activation.json'));
  // Validate the resulting ordinary archive, rather than marking a target-only
  // package complete. A late error retains the remote phase for the next owner.
  await buildProtectedOperationalEvidenceArchive({directory,deploymentId:owner.attemptId,repository});
  return {prepared:true,handoff,activeDeploymentId:current.deploymentId,
    implementationClosureSha256:evidence.slot.target.implementationClosureSha256};
}
export async function clearProtectedPreActivationTarget({request,storage,repository,sourceHead,baseUrl,fetchImpl=fetch}={}) {
  const policy=PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY;
  const row=await readPointer(request,{allowMissing:true,policy});
  if(!row?.payload.preActivation)return {cleared:false,reason:'no-pre-activation'};
  const slot=validatePhaseSlot(row.payload.preActivation),d=slot.target;
  if(d.repository!==repository||!HEAD_PATTERN.test(String(sourceHead??'')))throw new Error('Pre-activation completion source differs');
  const current=await phaseCurrent(request);
  if(!phaseTargetCompleted(current,d))throw new Error('Pre-activation target is not actually active');
  const files=await phaseFiles(storage,d);
  const {verifyRavScoreOperationalPagesDeployment}=await import('./verify-ravscore-operational-pages-deployment.mjs');
  const verification=await verifyRavScoreOperationalPagesDeployment({baseUrl,sourceHead:d.sourceHead,expectedModel:'integrated',fetchImpl,
      expectedManifest:phaseJson(files,'manifest.json'),expectedBinding:phaseJson(files,'target-binding.json'),
      expectedContractText:Buffer.from(files.find(f=>f.path==='target-contract.js').contentBase64,'base64').toString('utf8'),
      expectedBundleText:Buffer.from(files.find(f=>f.path==='target-bundle.generated.js').contentBase64,'base64').toString('utf8'),
      expectedPublicClosure:phaseJson(files,'target-public-closure.json'),observationNonce:'pre-activation-complete-'+crypto.randomBytes(12).toString('hex')});
  if(verification?.schemaVersion!=='ravscore-operational-pages-verification-v1'||verification.status!=='passed'
    ||verification.sourceHead!==d.sourceHead||verification.publicManifestSha256!==d.publicManifestSha256
    ||verification.implementationClosureSha256!==d.implementationClosureSha256||verification.datasetId!==d.datasetId
    ||verification.productionReferenceAt!==d.productionReferenceAt||verification.zoneCount!==210||verification.coastalPartCount!==673
    ||verification.privatePayloadRead!==false||sha256CanonicalJson(verification.modelBinding)!==d.modelBindingSha256)
    throw new Error('Pre-activation full public verification differs');
  await phaseWriterClosure({centralVersion:row.version,slot},{request,storage,repository,fetchImpl,allowPublicTarget:true});
  if(!same(current,await phaseCurrent(request)))throw new Error('Pre-activation central completion changed during verification');
  const fresh=await readPointer(request,{allowMissing:false,policy});
  if(fresh.version!==row.version||!same(fresh.payload,row.payload))throw new Error('Pre-activation slot changed before clear');
  // The verified phase is finished. Restore the exact original four-field
  // pointer schema so existing rollback/source readers remain admissible.
  // No descriptor, archive, original pin or completed target is rewritten.
  const clearedPointer = validateProtectedOperationalEvidencePointer({
    schemaVersion: Object.hasOwn(row.payload,'pagesWrite')?'3.0.0':policy.schemaVersion, kind: row.payload.kind,
    current: row.payload.current, previous: row.payload.previous,
    ...(Object.hasOwn(row.payload,'pagesWrite')?{pagesWrite:row.payload.pagesWrite}:{}),
  }, {policy});
  await phaseCas(request,row,clearedPointer);
  // Preserve all immutable phase archives for lineage; no cleanup is proof.
  return {cleared:true,privatePayloadIncluded:false};
}

// Use the existing normal source admission only when this helper can write.
// No missing/expired proof is required for a read-only no-op before normal build fallback.
export async function checkPublishedOrdinarySource({env=process.env,execute=execFileAsync}={}) {
  const file=path.join(tmpdir(),'ravradar-completion-source-'+crypto.randomBytes(16).toString('hex')+'.txt');
  await fs.writeFile(file,'',{flag:'wx',mode:0o600});
  try {
    await execute(process.execPath,[path.join(repairRoot,'scripts/weather-source-gate.mjs'),'check'],{
      cwd:repairRoot,env:{...env,GITHUB_TOKEN:env.GH_TOKEN||env.GITHUB_TOKEN,GITHUB_OUTPUT:file},
      timeout:180_000,maxBuffer:64*1024,windowsHide:true});
    const stat=await fs.lstat(file);
    if(!stat.isFile()||stat.isSymbolicLink()||stat.size>64*1024)
      throw new Error('Published ordinary completion source is not qualified');
    const required=(await fs.readFile(file,'utf8')).split(/\r?\n/).filter(line=>line.startsWith('required='));
    if(required.length!==1||required[0]!=='required=false')
      throw new Error('Published ordinary completion source is not qualified');
  } finally { await fs.unlink(file); }
}

// Ordinary completion has two authentic roles: the immutable public producer
// and the currently installed backend readiness. Never retag either contract.
const ordinaryReadinessRows=new WeakMap();
async function readPublishedOrdinaryLiveReadiness(request) {
  const key='ravscore-integrated-cutover-readiness';
  const rows=await requestDocument(request,'?document_key=eq.'+encodeURIComponent(key)
    +'&select=document_key,payload,version&limit=2',{},'ordinary readiness read');
  if(!Array.isArray(rows)||rows.length!==1||rows[0].document_key!==key
    ||!Number.isSafeInteger(rows[0].version)||rows[0].version<1
    ||!rows[0].payload||typeof rows[0].payload!=='object'||Array.isArray(rows[0].payload))
    throw new Error('Published ordinary completion readiness row is not unique');
  return structuredClone(rows[0]);
}
export async function assertPublishedOrdinaryReadinessSourceParity({producerHead,liveHead,executorHead}={}) {
  if(![producerHead,liveHead,executorHead].every(value=>HEAD_PATTERN.test(String(value??''))))
    throw new Error('Published ordinary completion readiness source identity is invalid');
  if((await repairGit(['rev-parse','HEAD'])).trim()!==executorHead
    ||(await repairGit(['status','--porcelain','--untracked-files=no'])).trim())
    throw new Error('Published ordinary completion readiness executor source differs');
  await repairGit(['merge-base','--is-ancestor',producerHead,liveHead]);
  const {analyzeSourceDomainInputs}=await import('./source-impact-domain-inputs.mjs');
  // This existing reader is input analysis, not PG execution/reuse authority.
  // Current runtime authority is the separate full sealed DB/Trip/Assistant check.
  for(const baselineCommit of new Set([producerHead,liveHead])) {
    const facts=analyzeSourceDomainInputs({baselineCommit,candidateCommit:executorHead,expectedHead:executorHead});
    if(facts.analysis!=='COMPLETE'||facts.identity.ancestorVerified!==true
      ||!facts.actualPostgresInput.unchanged||!facts.actualPostgresInput.before.completeReviewedInputs
      ||!facts.actualPostgresInput.after.completeReviewedInputs
      ||!['C','I','T'].every(key=>facts.models[key].unchanged)
      ||!['native','setup','plannerTrustChain'].every(key=>facts.evidenceControls[key].unchanged)
      ||facts.frozenGitAnchors.verified!==true)
      throw new Error('Published ordinary completion readiness backend inputs differ');
    // These are the normal builder's profile and K operands, not a head cohort.
    const resources=['scripts/lib/source-impact-domain-inputs-598.json',
      'data/admin/ravscore-profile-selection.json','knowledge/rav-assistant-public-v1.json'];
    for(const file of resources)await repairGit(['cat-file','-e',baselineCommit+':'+file]);
    await repairGit(['diff','--exit-code',baselineCommit,executorHead,'--',...resources]);
  }
}
async function readIntegratedImplementationClosureAtHead(head, modelBinding) {
  const tree = await repairGit(['ls-tree', '-r', '-z', head]);
  const blobs = new Map();
  for (const entry of tree.split('\0')) {
    const file = /^100(?:644|755) blob ([a-f0-9]{40})\t(.*)$/.exec(entry);
    if (file) blobs.set(file[2], file[1]);
  }
  const readSource = async relative => {
    const blob = blobs.get(relative);
    if (!blob) throw new Error('Missing sealed public browser source: ' + relative);
    return repairGit(['cat-file', 'blob', blob]);
  };
  const [{computeRavScorePublicBrowserClosure}, {computeSealedPublicImplementationClosureIdentity}] =
    await Promise.all([
      import('./lib/ravscore-public-browser-closure.mjs'),
      import('./verify-ravscore-operational-pages-deployment.mjs'),
    ]);
  const [closure, expectedContractText, expectedBundleText] = await Promise.all([
    computeRavScorePublicBrowserClosure({readSource,hasSourceFile:relative=>blobs.has(relative)}),
    readSource('js/core/ravscore-model-contract.js'),
    readSource('js/core/ravscore-model-bundle.generated.js'),
  ]);
  return computeSealedPublicImplementationClosureIdentity({
    expectedModel:'integrated',expectedBinding:modelBinding,expectedContractText,expectedBundleText,
    expectedPublicClosure:closure.manifest,
  }).implementationClosureSha256;
}
export async function checkPublishedOrdinaryReadiness({request,files,sourceHead,executorHead,
  publicImplementationClosureSha256,fetchImpl=fetch,env=process.env}={}) {
  // phaseJson refuses an absent original; a rebuilt substitute is never proof.
  const target=phaseJson(files,'integrated-readiness.json');
  const liveRow=await readPublishedOrdinaryLiveReadiness(request);
  const live=liveRow.payload;
  await assertPublishedOrdinaryReadinessSourceParity({producerHead:sourceHead,liveHead:live.sourceHead,executorHead});
  const {buildIntegratedCutoverReadiness,checkSealedIntegratedCutoverReadiness}=
    await import('./integrated-cutover-readiness.mjs');
  const expectedTarget=await buildIntegratedCutoverReadiness(sourceHead,{publicImplementationClosureSha256});
  if(!same(target,expectedTarget))
    throw new Error('Published ordinary completion authentic readiness differs from its normal builder');
  // A later builder can publish backend readiness before Pages. Seal the
  // later browser source from its own Git tree, independently of both rows.
  const liveClosure=live.sourceHead===sourceHead ? publicImplementationClosureSha256
    : await readIntegratedImplementationClosureAtHead(live.sourceHead,expectedTarget.modelBinding);
  const expectedLive=await buildIntegratedCutoverReadiness(live.sourceHead,{publicImplementationClosureSha256:liveClosure});
  if(!same(live,expectedLive))
    throw new Error('Published ordinary completion authentic readiness differs from its normal builder');
  // The byte-equivalent builder output retains the in-memory migration ID types.
  // Storage serializes the one unassigned migration ID to null.
  const checked=await checkSealedIntegratedCutoverReadiness({expected:expectedLive,
    url:env.SUPABASE_URL,serviceRoleKey:env.SUPABASE_SERVICE_ROLE_KEY,
    publishableKey:env.SUPABASE_PUBLISHABLE_KEY||PUBLIC_CONFIG.supabasePublishableKey,fetchImpl});
  if(!same(checked,live)||!same(liveRow,await readPublishedOrdinaryLiveReadiness(request)))
    throw new Error('Published ordinary completion live readiness changed');
  ordinaryReadinessRows.set(target,liveRow);
  return target;
}

async function assertUnchangedCodeOnlyHandoff({ files, handoff, target, current, row, storage, publisherCreatedAt }) {
  const reportFile = files.find(file => file.path === 'code-only-reuse.json');
  const manifestFile = files.find(file => file.path === 'manifest.json');
  const seal = phaseJson(files, 'pages-artifact-seal.json');
  const manifest = phaseJson(files, 'manifest.json');
  if (!reportFile || handoff.codeOnlyReuseReportSha256 !== reportFile.sha256
    || handoff.codeOnlyRepair !== true || handoff.savedWeatherContinuation !== false || handoff.sourceRepairId !== null
    || seal.targetPublicManifestSha256 !== target.publicManifestSha256
    || sha256CanonicalJson(manifest) !== target.publicManifestSha256
    || current.datasetId !== target.datasetId
    || Date.parse(current.productionReferenceAt) !== Date.parse(target.productionReferenceAt)
    || !same(manifest.ravScoreModelBinding, current.modelBinding)) {
    throw new Error('Deferred historic Pages observation does not have the same code-only source');
  }
  const report = phaseJson(files, 'code-only-reuse.json');
  if (report.mode !== 'code-only-reuse' || report.sourcePublicManifestCanonicalSha256 !== current.publicManifestSha256
    || report.generatedPublicManifestSha256 !== manifestFile.sha256 || report.savedProtectedRuntimeReused !== false
    || report.sourceDatasetId !== target.datasetId || report.datasetId !== target.datasetId
    || Date.parse(report.productionReferenceAt) !== Date.parse(target.productionReferenceAt)
    || report.zoneCount !== 210 || report.coastalPartCount !== 673
    || ['providerRequestsPerformed','weatherValuesChanged','scoresChanged','geometryChanged','publicRuntimeAdvanced','privatePayloadIncluded']
      .some(key => report[key] !== false)) {
    throw new Error('Deferred historic Pages observation has changed forecast data');
  }
  const transport = report.publicationTransportRecovery;
  if (current.publicManifestSha256 === target.publicManifestSha256) {
    if (transport !== undefined) throw new Error('Code-only repack did not change the public transport');
  } else {
    exactKeys(transport, ['gzipMtime', 'sourceArtifactId', 'sourceArtifactSha256', 'sourceArtifactBytes'],
      'Code-only transport receipt');
    if (!Number.isSafeInteger(transport.gzipMtime) || transport.gzipMtime < 1 || transport.gzipMtime > 0xffffffff
      || transport.gzipMtime !== Date.parse(publisherCreatedAt) / 1000) {
      throw new Error('Code-only repack has an invalid publication time');
    }
    const source = descriptors(row.payload).find(item => item.deploymentId === current.deploymentId);
    if (!source || source.repository !== target.repository || source.sourceHead !== current.sourceHead
      || source.publicManifestSha256 !== current.publicManifestSha256
      || source.implementationClosureSha256 !== current.activeImplementationClosureSha256
      || source.modelBindingSha256 !== target.modelBindingSha256
      || source.datasetId !== target.datasetId || source.productionReferenceAt !== target.productionReferenceAt) {
      throw new Error('Code-only repack lacks the exact retained active source');
    }

    const sourceFiles = await decodeArchive(await storage.download(source.objectPath), source,
      PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY);
    const sourceManifestFile = sourceFiles.find(file => file.path === 'manifest.json');
    const sourceSeal = phaseJson(sourceFiles, 'pages-artifact-seal.json');
    if (report.sourcePublicManifestSha256 !== sourceManifestFile.sha256
      || transport.sourceArtifactId !== sourceSeal.artifactId
      || transport.sourceArtifactSha256 !== sourceSeal.artifactDigestSha256
      || transport.sourceArtifactBytes !== sourceSeal.artifactSizeBytes) {
      throw new Error('Code-only repack source does not match the retained artifact');
    }
    assertRepackedPublicDelivery(phaseJson(sourceFiles, 'manifest.json'), manifest);
  }
  const disposition = assertPhaseCheckpoint(files, {
    sourceHead: target.sourceHead,
    checkpointOutcomes: {build: handoff.checkpointBuildOutcome, save: handoff.checkpointSaveOutcome, publish: handoff.checkpointPublishOutcome},
  });
  if (!['MEASURED_WARMUP_PUBLISHED', 'READY_PUBLISHED'].includes(disposition.disposition) || disposition.checkpointRequired !== true
    || handoff.checkpointDisposition !== disposition.disposition
    || handoff.checkpointDispositionSha256 !== disposition.bindingSha256 || handoff.checkpointDatasetId !== disposition.datasetId
    || handoff.checkpointRuntimeAuditSha256 !== disposition.runtimeAuditSha256) {
    throw new Error('Deferred historic Pages observation lacks the sealed published checkpoint');
  }
  return transport === undefined ? {} : { expectedBytes: manifestFile.bytes, expectedRawSha256: manifestFile.sha256 };
}

async function readExactPublishedCodeOnlyAttempt(owner, fetchImpl) {
  const closure = await readAuthenticPagesAttemptClosure({ owner, fetchImpl });
  if (closure.state !== 'PUBLIC_TARGET_REQUIRED'
    || closure.roles.find(role => role.role === 'ordinary')?.state !== 'PUBLIC_TARGET_REQUIRED'
    || closure.roles.some(role => role.role !== 'ordinary' && !['NO_POST', 'CLOSED_UNPUBLISHED'].includes(role.state))) {
    throw new Error('Public repack predecessor does not have a proved successful Pages request');
  }
  const run = await repairGithubJson(owner.repository + '/actions/runs/' + owner.runId + '/attempts/' + owner.runAttempt, fetchImpl);
  if (run.path !== DEFAULT_CODE_ONLY_PATH || run.event !== 'workflow_dispatch'
    || run.id !== owner.runId || run.run_attempt !== owner.runAttempt || run.head_sha !== owner.headSha
    || run.head_branch !== 'main' || run.repository?.full_name !== owner.repository || run.status !== 'completed') {
    throw new Error('Public repack predecessor is not an exact terminal code-only run');
  }
  return { closure, run };
}

async function readRepackedPublicPredecessor({ storage, row, current, expectedSha256, fetchImpl }) {
  if (!row.payload.pagesWrite || row.payload.preActivation || current.pending || current.model !== 'integrated') {
    throw new Error('Public repack predecessor requires the unchanged active weather state');
  }
  const { target, owner } = validatePagesWrite(row.payload.pagesWrite);
  const policy = PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY;
  if (target.kind !== policy.descriptorKind || !same(owner, ownerFromDescriptor(target))
    || expectedSha256 === current.publicManifestSha256) {
    throw new Error('Public repack predecessor is not the registered writer');
  }
  const files = await decodeArchive(await storage.download(target.objectPath), target, policy);
  if (target.publicManifestSha256 !== expectedSha256) {
    // A later writer may have reserved its own target and then stopped before
    // publishing. Its sealed source is still usable only after proven closure.
    const closedWriter = await readAuthenticPagesAttemptClosure({ owner, fetchImpl });
    if (!allWriterProofsClosed([closedWriter])) throw new Error('Subsequent Pages writer is not proved unpublished');
    const repacked = readSealedRepackedPredecessor(files, current, row, target.repository);
    if (!repacked || repacked.expectedSha256 !== expectedSha256) {
      throw new Error('Closed Pages writer lacks the exact repacked predecessor');
    }
    const original = await readExactPublishedCodeOnlyAttempt(repacked.proof.owner, fetchImpl);
    const source = descriptors(row.payload).find(item => item.deploymentId === current.deploymentId);
    const sourceFiles = await decodeArchive(await storage.download(source.objectPath), source, policy);
    assertRepackedPublicDelivery(phaseJson(sourceFiles, 'manifest.json'), repacked.manifest);
    await observeUnchangedSource({
      baseUrl: 'https://ravradar.dk', expectedSha256, expectedBytes: repacked.expectedBytes,
      expectedRawSha256: repacked.expectedRawSha256, fetchImpl,
    });
    if (!same(closedWriter, await readAuthenticPagesAttemptClosure({owner,fetchImpl}))
      || !same(original.closure, await readAuthenticPagesAttemptClosure({owner:repacked.proof.owner,fetchImpl}))) {
      throw new Error('Public repack predecessor changed during observation');
    }
    return repacked.proof;
  }
  const { closure, run } = await readExactPublishedCodeOnlyAttempt(owner, fetchImpl);
  const handoff = phaseJson(files, 'handoff.json');
  if (handoff.action !== 'integrated' || handoff.legacySourceRequired !== false || handoff.centralVersion !== current.centralVersion) {
    throw new Error('Public repack predecessor is not unchanged integrated maintenance');
  }
  const publicIdentity = await assertUnchangedCodeOnlyHandoff({
    files, handoff, target, current, row, storage, publisherCreatedAt: run.created_at,
  });
  // The new builder can already have saved a forward checkpoint. This proof
  // authorizes only the previous public transport. The normal target checks
  // authenticate the new checkpoint before Pages and before activation.
  await observeUnchangedSource({
    baseUrl: 'https://ravradar.dk', expectedSha256, ...publicIdentity, fetchImpl,
  });
  if (!same(closure, await readAuthenticPagesAttemptClosure({ owner, fetchImpl }))) {
    throw new Error('Public repack predecessor changed during observation');
  }
  return {
    activeDeploymentId: current.deploymentId,
    activeManifestSha256: current.publicManifestSha256,
    owner,
    manifestBase64: files.find(file => file.path === 'manifest.json').contentBase64,
  };
}
function readSealedRepackedPredecessor(files, current, row, repository) {
  if (!files.some(file => file.path === REPACKED_SOURCE_FILE)) return null;
  const proof = phaseJson(files, REPACKED_SOURCE_FILE);
  exactKeys(proof, ['activeDeploymentId', 'activeManifestSha256', 'owner', 'manifestBase64'], 'Sealed public repack predecessor');
  const owner = phaseOwner(proof.owner);
  const source = descriptors(row.payload).find(item => item.deploymentId === proof.activeDeploymentId);
  if (!source || owner.repository !== repository || source.repository !== repository
    || current.deploymentId !== proof.activeDeploymentId || current.publicManifestSha256 !== proof.activeManifestSha256
    || !phaseTargetCompleted(current, source)) {
    throw new Error('Sealed repack predecessor lost its exact active source');
  }
  if (typeof proof.manifestBase64 !== 'string' || proof.manifestBase64.length > 4 * Math.ceil(PUBLIC_MANIFEST_MAX_BYTES / 3)) {
    throw new Error('Sealed repack predecessor manifest is oversized');
  }
  const manifestBytes = Buffer.from(proof.manifestBase64, 'base64');
  if (manifestBytes.length === 0 || manifestBytes.length > PUBLIC_MANIFEST_MAX_BYTES
    || manifestBytes.toString('base64') !== proof.manifestBase64) {
    throw new Error('Sealed repack predecessor manifest bytes are invalid');
  }
  const manifest = validateManifest(JSON.parse(manifestBytes.toString('utf8')));
  if (manifest.datasetId !== current.datasetId || Date.parse(manifest.productionReferenceAt) !== Date.parse(current.productionReferenceAt)
    || !same(manifest.ravScoreModelBinding, current.modelBinding)) {
    throw new Error('Sealed repack predecessor changes the active forecast');
  }
  return {
    proof, manifest, expectedSha256: sha256CanonicalJson(manifest),
    expectedBytes: manifestBytes.length, expectedRawSha256: sha256(manifestBytes),
  };
}
async function readCodeOnlyCheckpointIdentity(request, target, current) {
  const key = 'ravscore-continuation-checkpoint';
  const select = 'document_key,version,datasetId:payload->>datasetId,reference:payload->>productionReferenceAt,modelBinding:payload->modelBinding,partCount:payload->partCount,generation:payload->>generationSha256';
  const rows = await requestDocument(request, '?document_key=eq.' + key + '&select=' + encodeURIComponent(select) + '&limit=2',
    {}, 'deferred code-only checkpoint identity read');
  const row = rows?.[0];
  if (!Array.isArray(rows) || rows.length !== 1 || row.document_key !== key || !Number.isSafeInteger(row.version)
    || row.version < 1 || row.datasetId !== target.datasetId || Date.parse(row.reference) !== Date.parse(target.productionReferenceAt)
    || row.partCount !== 673 || !SHA256_PATTERN.test(row.generation ?? '') || !same(row.modelBinding, current.modelBinding)) {
    throw new Error('Deferred historic Pages observation checkpoint metadata differs from the saved dataset');
  }
  return row;
}

// Finish only an unchanged-model ordinary target which is already public.
// The executor stays on today's qualified main. Its immutable producer head
// comes from the protected target, never from an environment override.
export async function completePublishedOrdinaryPreActivationTarget({request,atomicRequest,storage,repository,
  sourceHead,fetchImpl=fetch,checkReadiness,checkSource=checkPublishedOrdinarySource,env=process.env}={}) {
  const policy=PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY;
  if(env.GITHUB_REF!=='refs/heads/main'||env.GITHUB_SHA!==sourceHead||env.GITHUB_REPOSITORY!==repository
    ||!HEAD_PATTERN.test(String(sourceHead??''))||!Number.isSafeInteger(Number(env.GITHUB_RUN_ID))
    ||Number(env.GITHUB_RUN_ID)<1||!Number.isSafeInteger(Number(env.GITHUB_RUN_ATTEMPT))||Number(env.GITHUB_RUN_ATTEMPT)<1)
    throw new Error('Published ordinary completion requires the actual main executor');
  const latest=async()=>{
    const ref=await repairGithubJson(repository+'/git/ref/heads/main',fetchImpl);
    if(ref.object?.sha!==sourceHead)throw new Error('Published ordinary completion main changed');
    const run=await repairGithubJson(repository+'/actions/runs/'+env.GITHUB_RUN_ID+'/attempts/'+env.GITHUB_RUN_ATTEMPT,fetchImpl);
    if(run.id!==Number(env.GITHUB_RUN_ID)||run.run_attempt!==Number(env.GITHUB_RUN_ATTEMPT)
      ||run.head_sha!==sourceHead||run.head_branch!=='main'||run.repository?.full_name!==repository
      ||run.status!=='in_progress'||run.event!==env.GITHUB_EVENT_NAME
      ||!TERMINAL_REPAIR_OWNERS.has(run.path)||!run.path.startsWith('.github/workflows/')
      ||env.GITHUB_WORKFLOW_REF!==repository+'/'+run.path+'@refs/heads/main')
      throw new Error('Published ordinary completion executor is not the actual active workflow');
    return run;
  };
  const executorRun = await latest();
  const row=await readPointer(request,{allowMissing:true,policy});
  if(!row)return {completed:false,reason:'NO_PHASE',privatePayloadIncluded:false};
  const evidence=await inspectProtectedPreActivationTarget({request,storage,repository});
  const current=await phaseCurrent(request);
  let d,files,owners,handoff;
  if(evidence.action==='NONE') {
    // Ordinary Pages has no Edge/model phase. Its immutable handoff binds the
    // exact unchanged central source version; never select a newer pointer.current.
    if(row.payload.preActivation)throw new Error('Published ordinary completion phase changed');
    if(!row.payload.pagesWrite)return {completed:false,reason:'NO_PHASE',privatePayloadIncluded:false};
    const writer=validatePagesWrite(row.payload.pagesWrite);d=writer.target;
    if(d.repository!==repository||writer.owner.repository!==repository)
      throw new Error('Published ordinary completion source or writer differs');
    if(d.kind!==policy.descriptorKind||d.deploymentId!==`pages-${d.runId}-${d.runAttempt}`
      ||writer.owner.attemptId===`pages-recovery-${writer.owner.runId}-${writer.owner.runAttempt}`)
      return {completed:false,reason:'NOT_ORDINARY',privatePayloadIncluded:false};
    if(!same(writer.owner,ownerFromDescriptor(d)))
      throw new Error('Published ordinary completion source or writer differs');
    files=await decodeArchive(await storage.download(d.objectPath),d,policy);
    handoff=phaseJson(files,'handoff.json');
    if(handoff.action!=='integrated'){
      if(['candidate-execute','candidate-maintenance','candidate-historical-maintenance','candidate-legacy-maintenance',
        'integrated-return','integrated-cutover','integrated-historical-maintenance'].includes(handoff.action))
        return {completed:false,reason:'NOT_ORDINARY',privatePayloadIncluded:false};
      throw new Error('Published ordinary completion is not the exact ordinary handoff');
    }
    if(handoff.legacySourceRequired!==false||!Number.isSafeInteger(handoff.centralVersion)||handoff.centralVersion<1)
      throw new Error('Published ordinary completion is not the exact ordinary handoff');
    if(current.pending)return {completed:false,reason:'PENDING_TRANSITION',privatePayloadIncluded:false};
    // A completed immutable target needs no new checkout/backend binding.
    // The normal caller still proves every actual Pages writer closed next.
    if(current.deploymentId===d.deploymentId&&phaseTargetCompleted(current,d))
      return {completed:false,reason:'ALREADY_ACTIVE',privatePayloadIncluded:false};
    if(current.model!=='integrated'||current.bindingCurrent!==true
      ||sha256CanonicalJson(current.modelBinding)!==d.modelBindingSha256)
      throw new Error('Published ordinary completion central source version or binding differs');
    if(handoff.centralVersion!==current.centralVersion)
      throw new Error('Published ordinary completion central source version or binding differs');
    owners=[ownerFromDescriptor(d),writer.owner];
  } else {
    if(row.version!==evidence.centralVersion||!same(row.payload.preActivation,evidence.slot))
      throw new Error('Published ordinary completion phase changed');
    const {slot,phase}=evidence;d=slot.target;
    if(phaseTargetCompleted(current,d))return {completed:false,reason:'ALREADY_ACTIVE',privatePayloadIncluded:false};
    if(current.pending)return {completed:false,reason:'PENDING_TRANSITION',privatePayloadIncluded:false};
    if(!phase.ordinaryMaintenance)return {completed:false,reason:'NOT_ORDINARY',privatePayloadIncluded:false};
    if(!row.payload.pagesWrite)return {completed:false,reason:'NO_REGISTERED_WRITER',privatePayloadIncluded:false};
    const writer=validatePagesWrite(row.payload.pagesWrite);
    if(!same(slot.originalTarget,d)||!same(slot.owner,ownerFromDescriptor(d))||!same(writer.owner,slot.owner)
      ||['repository','runId','runAttempt','sourceHead','deploymentId','publicManifestSha256',
        'implementationClosureSha256','datasetId','productionReferenceAt','modelBindingSha256']
        .some(key=>writer.target[key]!==d[key])||current.model!=='integrated'||current.bindingCurrent!==true
      ||!same(current,phase.sourceCurrent)||sha256CanonicalJson(current.modelBinding)!==d.modelBindingSha256)
      throw new Error('Published ordinary completion source or writer differs');
    owners=[ownerFromDescriptor(slot.originalTarget),slot.owner,ownerFromDescriptor(d),writer.owner];
    files=await phaseFiles(storage,d);
    const ordinary=await protectedFilesBy({request,storage,repository,deploymentId:d.deploymentId});
    if(!same(ordinary.descriptor,writer.target)||files.filter(f=>f.path!=='pre-activation.json')
      .some(file=>!same(file,ordinary.files.find(other=>other.path===file.path))))
      throw new Error('Published ordinary completion protected archives differ');
  }
  let publicCompletionNeeded=false;
  for(const owner of owners.filter((owner,index)=>owners.findIndex(other=>same(other,owner))===index)) {
    try {if((await readAuthenticPagesAttemptClosure({owner,fetchImpl})).state==='PUBLIC_TARGET_REQUIRED')publicCompletionNeeded=true;}
    catch(error){if(!authenticPagesPublicCompletionObservation(error,owner))throw error;publicCompletionNeeded=true;}
  }
  if (!publicCompletionNeeded) {
    const repacked = evidence.action === 'NONE' ? readSealedRepackedPredecessor(files, current, row, repository) : null;
    if (!repacked) return {completed:false,reason:'NOT_PUBLIC_COMPLETION',privatePayloadIncluded:false};

    const executor = phaseOwner({
      repository, runId: Number(env.GITHUB_RUN_ID), runAttempt: Number(env.GITHUB_RUN_ATTEMPT), headSha: sourceHead,
      attemptId: 'pages-' + env.GITHUB_RUN_ID + '-' + env.GITHUB_RUN_ATTEMPT,
    });
    if (executor.runAttempt !== 1 || (!await readDefaultWeatherContext({ owner: executor, fetchImpl, env })
      && !await readDefaultWeatherContext({ owner: executor, fetchImpl, env, completed: true }))) {
      throw new Error('A closed repack predecessor requires the normal weather caller');
    }
    const proof = await readRepackedPublicPredecessor({
      storage, row, current, expectedSha256: repacked.expectedSha256, fetchImpl,
    });
    if (!same(proof, repacked.proof)) throw new Error('The previous public repack changed during reentry');
    await checkSource({env});
    const unchanged = await phaseCurrent(request), fresh = await readPointer(request, {allowMissing:false,policy});
    if (!same(current, unchanged) || !same(phaseDocumentRows.get(current), phaseDocumentRows.get(unchanged))
      || fresh.version !== row.version || !same(fresh.payload, row.payload)) {
      throw new Error('The active weather or previous Pages owner changed during reentry');
    }
    await latest();
    return {completed:false,reason:'HISTORIC_CODE_ONLY_PUBLIC_READ_DEFERRED',privatePayloadIncluded:false};
  }
  const context={request,storage,row};
  // Real readiness remains a fresh DB/Edge read, on the protected producer's
  // exact model and public implementation. No SQL or Edge deployment occurs.
  const readiness=await (checkReadiness??(evidence.action==='NONE'?checkPublishedOrdinaryReadiness:repairLiveReadiness))({
    request,files,sourceHead:d.sourceHead,executorHead:sourceHead,
    publicImplementationClosureSha256:d.implementationClosureSha256,fetchImpl,env});
  const proofs=await readWriterOwners(owners,fetchImpl,context);
  if(allWriterProofsClosed(proofs))return {completed:false,reason:'NOT_PUBLIC_COMPLETION',privatePayloadIncluded:false};
  if(!proofs.every(p=>['NO_POST','CLOSED_UNPUBLISHED','PUBLIC_TARGET_REQUIRED'].includes(p.state)))
    throw new Error('Published ordinary completion writer is not terminal');
  let verification;
  try { verification=context.publicVerification??await verifyPublishedPagesWriterTarget({storage,target:d,fetchImpl}); }
  catch (error) {
    const { isHistoricForecastEmpty, isHistoricPackedDeliveryEmpty } = await import('./verify-ravscore-operational-pages-deployment.mjs');
    const packedDeliveryWasEmpty = isHistoricPackedDeliveryEmpty(error);
    const sameManifest = current.publicManifestSha256 === d.publicManifestSha256;
    const liveReadiness=ordinaryReadinessRows.get(readiness);
    if (evidence.action!=='NONE' || handoff?.codeOnlyRepair!==true
      || !(packedDeliveryWasEmpty || (sameManifest && isHistoricForecastEmpty(error)))
      || !liveReadiness || env.GITHUB_RUN_ATTEMPT!=='1' || proofs.length!==1
      || proofs[0].roles.find(role=>role.role==='ordinary')?.state!=='PUBLIC_TARGET_REQUIRED'
      || proofs[0].roles.some(role=>role.role!=='ordinary'&&!['NO_POST','CLOSED_UNPUBLISHED'].includes(role.state))) throw error;
    const executor=phaseOwner({repository,runId:Number(env.GITHUB_RUN_ID),runAttempt:Number(env.GITHUB_RUN_ATTEMPT),
      headSha:sourceHead,attemptId:'pages-'+env.GITHUB_RUN_ID+'-'+env.GITHUB_RUN_ATTEMPT});
    const freshWeather = await readDefaultWeatherContext({ owner: executor, fetchImpl, env });
    const completedWeather = !freshWeather
      && await readDefaultWeatherContext({ owner: executor, fetchImpl, env, completed: true });
    const publicManifest = phaseJson(files, 'manifest.json');
    const exactCodeOnly = sameManifest && packedDeliveryWasEmpty && publicManifest.detailDelivery?.coldHoursSchema === 1
      && publicManifest.publicConditionDetailsArchive !== undefined
      && await isDefaultCodeOnlyOwner(executorRun, repository, env);
    if (!freshWeather && !completedWeather && !exactCodeOnly) throw error;
    const prior=await repairGithubJson(repository+'/actions/runs/'+d.runId+'/attempts/'+d.runAttempt,fetchImpl);
    if (prior.path!=='.github/workflows/deploy-code-only-repair.yml' || prior.event!=='workflow_dispatch'
      || prior.id!==d.runId || prior.run_attempt!==d.runAttempt || prior.head_sha!==d.sourceHead
      || prior.head_branch!=='main' || prior.repository?.full_name!==repository || prior.status!=='completed') throw error;
    const publicIdentity = await assertUnchangedCodeOnlyHandoff({
      files, handoff, target: d, current, row, storage, publisherCreatedAt: prior.created_at,
    });
    // The owner reuses the already active forecast. In a normal weather run,
    // a previous builder may have saved a newer checkpoint before Pages.
    // The normal private-runtime reconciliation must authenticate that pair.
    const checkpoint = exactCodeOnly ? await readCodeOnlyCheckpointIdentity(request, d, current) : null;
    const readManifest = async (url, options) => {
      const response = await fetchImpl(url, {
        ...options,
        headers: { ...options.headers, 'Accept-Encoding': 'identity' },
      });
      if (response.status !== 200) throw error;
      return response;
    };
    await observeUnchangedSource({
      baseUrl: 'https://ravradar.dk', expectedSha256: d.publicManifestSha256, ...publicIdentity, fetchImpl: readManifest,
    });
    await checkSource({env});
    if (!same(proofs,await readWriterOwners(owners,fetchImpl))
      || !same(liveReadiness,await readPublishedOrdinaryLiveReadiness(request))
      || (checkpoint && !same(checkpoint, await readCodeOnlyCheckpointIdentity(request, d, current)))) throw error;
    const unchanged=await phaseCurrent(request),fresh=await readPointer(request,{allowMissing:false,policy});
    if (!same(current,unchanged) || !same(phaseDocumentRows.get(current),phaseDocumentRows.get(unchanged))
      || fresh.version!==row.version || !same(fresh.payload,row.payload)) throw error;
    await latest();
    // This attempt has not changed the checkpoint or certified the old site.
    // The normal fresh build verifies checkpoint content and its new artifact,
    // then reserves a new writer through the unchanged CAS.
    return {completed:false,reason:'HISTORIC_CODE_ONLY_PUBLIC_READ_DEFERRED',privatePayloadIncluded:false};
  }
  if(!context.publicVerification&&!same(proofs,await readWriterOwners(owners,fetchImpl)))
    throw new Error('Published ordinary completion writers changed');
  const rows=phaseDocumentRows.get(current);
  const activation=await import('./ravscore-operational-activation.mjs');
  const transition=activation.operationalIntegratedMaintenanceTransition({currentRow:rows.operational,
    currentProfileRow:rows.profile,expectedVersion:current.centralVersion,sourceHead:d.sourceHead,
    publicManifest:phaseJson(files,'manifest.json'),publicAudit:phaseJson(files,'public-audit.json'),
    publicVerification:verification,readiness,deploymentId:d.deploymentId});
  await checkSource({env});
  const liveReadinessRow=ordinaryReadinessRows.get(readiness);
  if(liveReadinessRow&&!same(liveReadinessRow,await readPublishedOrdinaryLiveReadiness(request)))
    throw new Error('Published ordinary completion live readiness changed before CAS');
  const freshCurrent=await phaseCurrent(request);
  if(!same(current,freshCurrent)||!same(rows,phaseDocumentRows.get(freshCurrent)))
    throw new Error('Published ordinary completion central state changed');
  const fresh=await readPointer(request,{allowMissing:false,policy});
  if(fresh.version!==row.version||!same(fresh.payload,row.payload))throw new Error('Published ordinary completion pointer changed');
  await latest();
  const written=await activation.writeCentralCas(atomicRequest,request,
    {operationalRow:rows.operational,profileRow:rows.profile},transition,readiness.centralProfile);
  if(!phaseTargetCompleted(await phaseCurrent(request),d))throw new Error('Published ordinary completion readback differs');
  // Keep the phase and durable Pages owner. The existing normal completion job
  // performs its own fresh public verification and compare-and-swap clear.
  return {completed:true,centralVersion:written.operational.version,deploymentId:d.deploymentId,
    sourceHead:d.sourceHead,
    ...(liveReadinessRow?{readinessSourceHead:liveReadinessRow.payload.sourceHead}:{}),privatePayloadIncluded:false};
}

export async function retireClosedUnpublishedOrdinaryPreActivationTarget({request,storage,repository,sourceHead,
  baseUrl,fetchImpl=fetch,env=process.env,verifyPublic}={}) {
  const policy=PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY;
  const row=await readPointer(request,{allowMissing:true,policy});
  if(!row?.payload.preActivation)return {retired:false,reason:'NO_PHASE'};
  const evidence=await inspectProtectedPreActivationTarget({request,storage,repository});
  if(evidence.centralVersion!==row.version||!same(evidence.slot,row.payload.preActivation))throw new Error('Ordinary retire phase raced');
  const {slot,phase}=evidence,d=slot.target;
  if(!phase.ordinaryMaintenance)return {retired:false,reason:'ORIGINAL_INTENTION_NOT_PROVED'};
  const owner=phaseOwner({repository,runId:Number(env.GITHUB_RUN_ID),runAttempt:Number(env.GITHUB_RUN_ATTEMPT),
    headSha:env.GITHUB_SHA,attemptId:`pages-${env.GITHUB_RUN_ID}-${env.GITHUB_RUN_ATTEMPT}`});
  if(owner.headSha!==sourceHead||!await readDefaultWeatherContext({owner,fetchImpl,env}))
    return {retired:false,reason:'EXPLICIT_RECOVERY_OR_NONDEFAULT_CALLER'};
  const current=await phaseCurrent(request);
  if(current.pending||current.model!=='integrated'||current.bindingCurrent!==true||!same(current,phase.sourceCurrent)
    ||sha256CanonicalJson(current.modelBinding)!==d.modelBindingSha256
    ||phase.ordinaryMaintenance.transitionKind!==current.transitionKind)
    return {retired:false,reason:'MODEL_SOURCE_OR_INSTALLATION_TRANSITION'};
  await phaseWriterClosure(evidence,{request,repository,fetchImpl});
  const sourceHash=current.publicManifestSha256;
  await observeUnchangedSource({baseUrl,expectedSha256:sourceHash,fetchImpl});
  const source=await protectedFilesBy({request,storage,repository,deploymentId:current.deploymentId});
  const files=source.files,descriptor=source.descriptor;
  const {verifyRavScoreOperationalPagesDeployment}=await import('./verify-ravscore-operational-pages-deployment.mjs');
  const verification=await (verifyPublic??verifyRavScoreOperationalPagesDeployment)({baseUrl,sourceHead:descriptor.sourceHead,expectedModel:'integrated',fetchImpl,
    expectedManifest:phaseJson(files,'manifest.json'),expectedBinding:phaseJson(files,'target-binding.json'),
    expectedContractText:Buffer.from(files.find(f=>f.path==='target-contract.js').contentBase64,'base64').toString('utf8'),
    expectedBundleText:Buffer.from(files.find(f=>f.path==='target-bundle.generated.js').contentBase64,'base64').toString('utf8'),
    expectedPublicClosure:phaseJson(files,'target-public-closure.json'),observationNonce:'ordinary-retire-'+crypto.randomBytes(12).toString('hex')});
  const sourceManifest=phaseJson(files,'manifest.json');
  if(verification?.schemaVersion!=='ravscore-operational-pages-verification-v1'||verification.status!=='passed'
    ||verification.sourceHead!==descriptor.sourceHead||verification.publicManifestSha256!==sourceHash
    ||verification.implementationClosureSha256!==descriptor.implementationClosureSha256
    ||verification.datasetId!==sourceManifest.datasetId||verification.productionReferenceAt!==sourceManifest.productionReferenceAt
    ||verification.zoneCount!==210||verification.coastalPartCount!==673||verification.privatePayloadRead!==false
    ||!same(verification.modelBinding,current.modelBinding))throw new Error('Ordinary retire source is not fully public');
  if(!same(current,await phaseCurrent(request)))throw new Error('Ordinary retire source changed');
  const fresh=await readPointer(request,{allowMissing:false,policy});
  if(fresh.version!==row.version||!same(fresh.payload,row.payload))throw new Error('Ordinary retire owner changed');
  const {preActivation,...kept}=row.payload;
  const pointer=validateProtectedOperationalEvidencePointer({...kept,
    schemaVersion:Object.hasOwn(kept,'pagesWrite')?'3.0.0':policy.schemaVersion},{policy});
  await phaseCas(request,row,pointer); // One CAS; lost reply only permits its exact positive readback.
  if((await inspectProtectedPreActivationTarget({request,storage,repository})).action!=='NONE'
    ||!same(current,await phaseCurrent(request)))throw new Error('Ordinary retire final NONE not observed');
  // B/S, all descriptors, other evidence and every immutable archive remain intact.
  return {retired:true,action:'NONE',privatePayloadIncluded:false};
}


// A repaired delivery caller may finish an already prepared historical target.
// The producer, immutable phase owner, plan and artifact identities never change.
const TERMINAL_REPAIR_OWNERS = new Set([
  '.github/workflows/reusable-pages-deploy.yml',
  '.github/workflows/reusable-operational-reentry.yml',
  '.github/workflows/resume-operational-checkpoint.yml',
  '.github/workflows/update-and-deploy.yml',
  '.github/workflows/run-current-weather-once.yml',
  '.github/workflows/deploy-code-only-repair.yml',
  'scripts/protected-operational-reentry-evidence.mjs',
  'scripts/ravscore-operational-pages-recovery.mjs',
  'scripts/test-protected-operational-reentry-evidence.mjs',
  'scripts/test-ravscore-operational-pages-recovery.mjs',
  'scripts/test-pages-generation-and-reentry.mjs',
  'scripts/test-source-impact-domain-plan.mjs',
  'scripts/lib/completed-private-runtime-workflow-review.mjs',
  'scripts/test-completed-private-runtime-workflow-inverse.mjs',
  'scripts/test-workflow-validation-order-4.0.108.mjs',
  'scripts/lib/source-impact-domain-owners-594.json',
  'scripts/source-impact-domain-plan.mjs',
  'docs/ai/CODEX_START_HERE.md',
  'docs/rdks/90_INDEX/CURRENT_TRUTH.md',
  'docs/rdks/90_INDEX/IMPLEMENTATION_STATUS.md',
  'docs/rdks/40_KNOWN_ISSUES/KNOWN-ISSUES.md',
  'docs/rdks/10_DECISIONS/DEC-0303-INSTALLED593-ORIGINAL591-STRICT-LATER-SUCCESSOR.md',
  'HANDBOOK-RAVRADAR.md', 'docs/handbook/content.json', 'CHANGELOG.md',
  'supabase/INSTALL-RAVRADAR-4.0.56-SECURITY.sql',
]);
const repairRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
async function repairGit(args,{root=repairRoot,encoding='utf8'}={}) {
  return (await execFileAsync('git',args,{cwd:root,encoding,maxBuffer:16*1024*1024,timeout:10000,
    env:{...process.env,GIT_NO_LAZY_FETCH:'1',GIT_NO_REPLACE_OBJECTS:'1',GIT_TERMINAL_PROMPT:'0',
      GIT_CONFIG_COUNT:'1',GIT_CONFIG_KEY_0:'protocol.allow',GIT_CONFIG_VALUE_0:'never'}})).stdout;
}
export async function assertTerminalRepairExecutor({producerHead,executor,directory,root=repairRoot}={}) {
  phaseOwner(executor);
  if(executor.repository!==process.env.GITHUB_REPOSITORY||executor.headSha!==process.env.GITHUB_SHA
    ||process.env.GITHUB_REF!=='refs/heads/main'||executor.runId!==Number(process.env.GITHUB_RUN_ID)
    ||executor.runAttempt!==Number(process.env.GITHUB_RUN_ATTEMPT))throw new Error('Repair executor is not actual main runner');
  for(const rev of ['HEAD','refs/remotes/origin/main'])
    if((await repairGit(['rev-parse',rev],{root})).trim()!==executor.headSha)throw new Error('Repair executor main changed');
  if((await repairGit(['status','--porcelain','--untracked-files=no'],{root})).trim())throw new Error('Repair executor source checkout is not clean');
  await repairGit(['merge-base','--is-ancestor',producerHead,executor.headSha],{root});
  const changed=(await repairGit(['diff','--name-only','-z',producerHead,executor.headSha],{root})).split('\0').filter(Boolean);
  if(!changed.length||changed.some(name=>!TERMINAL_REPAIR_OWNERS.has(name)))throw new Error('Repair executor contains an unrelated owner');
  // These three caller owners are admitted solely for the delegated read
  // grant. Their provider/build inputs and all other bytes must remain exact.
  for(const caller of ['.github/workflows/update-and-deploy.yml',
    '.github/workflows/run-current-weather-once.yml','.github/workflows/deploy-code-only-repair.yml']) {
    if(!changed.includes(caller))continue;
    const before=await repairGit(['show',producerHead+':'+caller],{root});
    const after=await repairGit(['show','HEAD:'+caller],{root});
    const start=after.indexOf('  operational-recovery-gate:\n');
    const end=after.indexOf('    uses: ./.github/workflows/reusable-operational-reentry.yml',start);
    const job=after.slice(start,end),grant='      pull-requests: read\n';
    if(start<0||end<start||job.split(grant).length!==2
      ||after.slice(0,start)+job.replace(grant,'')+after.slice(end)!==before)
      throw new Error('Repair caller changed beyond its precise source-proof read grant');
  }
  // This installer is generated documentation, not permission for a SQL change.
  const installer='supabase/INSTALL-RAVRADAR-4.0.56-SECURITY.sql';
  if(changed.includes(installer)) {
    const strip=text=>text.replace(/^insert into public\.admin_documents\(document_key,payload,updated_by\) values\('handbook','(.*)'::jsonb,null\)$/m,
      (_,payload)=>{JSON.parse(payload.replaceAll("''","'"));return 'HANDBOOK_PAYLOAD_ONLY';});
    const before=await repairGit(['show',producerHead+':'+installer],{root});
    const after=await repairGit(['show','HEAD:'+installer],{root});
    if(strip(before)===before||strip(after)===after||strip(before)!==strip(after))throw new Error('Repair changed executable installer SQL');
  }
  const {computeRavScorePublicBrowserClosure}=await import('./lib/ravscore-public-browser-closure.mjs');
  const closure=await computeRavScorePublicBrowserClosure({root});
  const output=path.join(directory,'..','repair-source-qualification-'+executor.runId+'-'+executor.runAttempt+'-'+crypto.randomBytes(6).toString('hex')+'.txt');
  await fs.writeFile(output,'',{flag:'wx',mode:0o600});
  await execFileAsync(process.execPath,['scripts/weather-source-gate.mjs','check'],{cwd:root,maxBuffer:1024*1024,timeout:180000,
    env:{...process.env,GITHUB_TOKEN:process.env.GH_TOKEN||process.env.GITHUB_TOKEN,GITHUB_OUTPUT:output,GIT_NO_LAZY_FETCH:'1'}});
  if(!(await fs.readFile(output,'utf8')).split(/\r?\n/).includes('required=false'))throw new Error('Repair executor lacks live exact source qualification');
  return {publicClosure:closure.manifest,changedOwners:changed};
}
async function protectedFilesBy({request,storage,repository,deploymentId=null,manifestSha256=null}={}) {
  const row=await readPointer(request,{allowMissing:false,policy:PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY});
  const descriptor=descriptors(row.payload).find(d=>deploymentId!==null?d.deploymentId===deploymentId:d.publicManifestSha256===manifestSha256);
  if(!descriptor||descriptor.repository!==repository)throw new Error('Exact protected prepared evidence is unavailable');
  const files=await decodeArchive(await storage.download(descriptor.objectPath),descriptor,PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY);
  return {descriptor,files};
}
const repairGithubHeaders = token => ({ Authorization: 'Bearer ' + token,
  Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' });

async function repairGithubJson(route,fetchImpl=fetch) {
  const response=await fetchImpl('https://api.github.com/repos/'+route,{
    headers:repairGithubHeaders(process.env.GH_TOKEN||process.env.GITHUB_TOKEN),signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw new Error('Prepared recovery GitHub evidence unavailable (HTTP '+
    (Number.isInteger(response.status)?response.status:'unknown')+').');
  return response.json();
}

const retryableMainRefStatus = new Set([502, 503, 504]);
const retryableMainRefConnection = new Set(['UND_ERR_CONNECT_TIMEOUT', 'ECONNRESET', 'ETIMEDOUT', 'EAI_AGAIN']);

export async function readReentryMainHead({ repository, token, fetchImpl = fetch,
  wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds)) } = {}) {
  if (typeof repository !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.-]*\/[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(repository)
    || typeof token !== 'string' || !token) {
    throw new Error('REENTRY_MAIN_REF_IDENTITY_REQUIRED');
  }
  const url = `https://api.github.com/repos/${repository}/git/ref/heads/main`;
  for (let attempt = 0; attempt < 3; attempt++) {
    const signal = AbortSignal.timeout(10_000);
    let response;
    try {
      response = await fetchImpl(url, { method: 'GET', cache: 'no-store', redirect: 'error',
        headers: repairGithubHeaders(token), signal });
    } catch (error) {
      const ownTimeout = signal.aborted && signal.reason?.name === 'TimeoutError' && error === signal.reason;
      const temporaryConnection = error instanceof TypeError && retryableMainRefConnection.has(error.cause?.code);
      if (!ownTimeout && !temporaryConnection) throw new Error('REENTRY_MAIN_REF_UNAVAILABLE');
    }
    if (response?.status === 200) {
      const ref = await response.json().catch(() => null);
      if (ref?.ref !== 'refs/heads/main' || ref.object?.type !== 'commit'
        || typeof ref.object.sha !== 'string' || !/^[0-9a-f]{40}$/.test(ref.object.sha)) {
        throw new Error('REENTRY_MAIN_REF_INVALID');
      }
      return ref.object.sha;
    }
    if (response && !retryableMainRefStatus.has(response.status)) throw new Error('REENTRY_MAIN_REF_HTTP_REFUSED');
    await response?.body?.cancel().catch(() => {});
    if (attempt < 2) await wait((attempt + 1) * 1000);
  }
  throw new Error('REENTRY_MAIN_REF_RETRY_EXHAUSTED');
}
async function repairLiveReadiness({sourceHead,publicImplementationClosureSha256,fetchImpl=fetch}={}) {
  const {checkIntegratedCutoverReadiness}=await import('./integrated-cutover-readiness.mjs');
  return checkIntegratedCutoverReadiness({sourceHead,publicImplementationClosureSha256,
    url:process.env.SUPABASE_URL,serviceRoleKey:process.env.SUPABASE_SERVICE_ROLE_KEY,
    publishableKey:process.env.SUPABASE_PUBLISHABLE_KEY||PUBLIC_CONFIG.supabasePublishableKey,fetchImpl});
}
async function preparedPhaseTarget({request,storage,repository,executor,attempt,directory,
  verifyExecutor=assertTerminalRepairExecutor,checkReadiness=repairLiveReadiness,fetchImpl=fetch}={}) {
  const evidence=await inspectProtectedPreActivationTarget({request,storage,repository});
  if(evidence.action!=='PRE_ACTIVATION_PRESENT')throw new Error('Prepared recovery requires its authentic phase');
  const slot=validatePhaseSlot(evidence.slot),d=slot.target;
  requireTerminalOwner(attempt,slot.owner);
  await phaseWriterClosure(evidence,{request,repository,fetchImpl});
  if(attempt.conclusion==='success')throw new Error('Prepared repair requires the actual unsuccessful original attempt');
  const jobs=await repairGithubJson(repository+'/actions/runs/'+d.runId+'/attempts/'+d.runAttempt+'/jobs?per_page=100',fetchImpl);
  const {exactPagesAttemptStep}=await import('./github-pages-attempt-evidence.mjs');
  if(!Array.isArray(jobs.jobs)||!Number.isSafeInteger(jobs.total_count)||jobs.total_count!==jobs.jobs.length
    ||exactPagesAttemptStep(jobs.jobs,{runId:d.runId,runAttempt:d.runAttempt,headSha:d.sourceHead,attemptId:d.deploymentId})!=='skipped')
    throw new Error('Prepared repair original Pages step was not actually NOT_STARTED');
  if(!same(slot.originalTarget,d)||!same(slot.owner,ownerFromDescriptor(d))||executor.headSha===d.sourceHead
    ||executor.repository!==repository)throw new Error('Prepared recovery producer/owner differs');
  const phase=await phaseFiles(storage,d),ordinary=await protectedFilesBy({request,storage,repository,deploymentId:d.deploymentId});
  for(const file of phase.filter(f=>f.path!=='pre-activation.json')) {
    const other=ordinary.files.find(f=>f.path===file.path);
    if(!other||!same(file,other))throw new Error('Prepared ordinary and phase target bytes differ');
  }
  const plan=phaseJson(ordinary.files,'plan.json'),readiness=phaseJson(ordinary.files,'integrated-readiness.json');
  const manifest=phaseJson(ordinary.files,'manifest.json'),audit=phaseJson(ordinary.files,'public-audit.json');
  const handoff=phaseJson(ordinary.files,'handoff.json'),seal=phaseJson(ordinary.files,'pages-artifact-seal.json');
  if(ordinary.descriptor.sourceHead!==d.sourceHead||ordinary.descriptor.publicManifestSha256!==d.publicManifestSha256
    ||handoff.action!=='integrated-historical-maintenance'||handoff.sourceHead!==d.sourceHead
    ||handoff.centralVersion!==plan.centralExpectedVersion||plan.sourceHead!==d.sourceHead
    ||seal.attemptId!==d.deploymentId)throw new Error('Prepared ordinary identity differs');
  assertPhaseCheckpoint(phase,evidence.phase);
  const {classifyProductionTargetFreshness}=await import('./check-production-target-freshness.mjs');
  classifyProductionTargetFreshness({target:d.productionReferenceAt,maximumAgeMinutes:150});
  const driver=await verifyExecutor({producerHead:d.sourceHead,executor,directory});
  if(!same(driver.publicClosure,phaseJson(phase,'target-public-closure.json')))
    throw new Error('Prepared repair public implementation changed');
  const freshReadiness=await checkReadiness({sourceHead:d.sourceHead,
    publicImplementationClosureSha256:d.implementationClosureSha256,fetchImpl});
  if(!same(freshReadiness,readiness))throw new Error('Prepared repair readiness or installed Edge binding changed');
  const activation=await import('./ravscore-operational-activation.mjs');
  activation.assertIntegratedHistoricalMaintenancePlan(plan,{expectedSourceHead:d.sourceHead,
    expectedCentralVersion:handoff.centralVersion,readiness: freshReadiness,publicManifest:manifest,publicAudit:audit});
  const artifact=await repairGithubJson(repository+'/actions/artifacts/'+seal.artifactId,fetchImpl);
  const {normalizeArtifactDigestSha256}=await import('./ravscore-operational-pages-recovery.mjs');
  if(artifact.id!==seal.artifactId||artifact.name!==seal.artifactName||artifact.expired!==false
    ||artifact.workflow_run?.id!==d.runId||artifact.workflow_run?.head_sha!==d.sourceHead
    ||artifact.size_in_bytes!==seal.artifactSizeBytes||normalizeArtifactDigestSha256(artifact.digest)!==seal.artifactDigestSha256)
    throw new Error('Prepared repair original artifact metadata differs');
  return {evidence,slot,d,phase,ordinary,plan,readiness,manifest,audit,seal,driver};
}

async function admitAuthenticPreparedPendingSource({current,evidence,ordinary}={}) {
  // A real historical BEGIN can legitimately observe a newer public source
  // generation under the same old binding. Keep the captured CENTRAL source
  // immutable; only the actual central rows plus the authenticated issued plan
  // can authorize that distinct observed source in the pending phase.
  const rows=phaseDocumentRows.get(current),d=validatePhaseSlot(evidence.slot).target;
  const plan=phaseJson(ordinary.files,'plan.json'),readiness=phaseJson(ordinary.files,'integrated-readiness.json');
  const activation=await import('./ravscore-operational-activation.mjs');
  activation.assertIntegratedHistoricalMaintenancePlan(plan,{expectedSourceHead:d.sourceHead,
    expectedCentralVersion:current.centralVersion-1,readiness,
    publicManifest:phaseJson(ordinary.files,'manifest.json'),publicAudit:phaseJson(ordinary.files,'public-audit.json')});
  const row=rows?.operational?.payload;
  if(!rows||!current.pending||ordinary.descriptor.sourceHead!==d.sourceHead
    ||ordinary.descriptor.publicManifestSha256!==d.publicManifestSha256
    ||current.sourceHead!==d.sourceHead||current.centralVersion!==plan.centralExpectedVersion+1
    ||row.returnPlanSha256!==plan.planSha256||row.integratedReadinessSha256!==plan.integratedReadinessSha256
    ||row.integratedPublicAuditSha256!==plan.integratedPublicAuditSha256||row.integratedManifestSha256!==plan.integratedManifestSha256
    ||sha256CanonicalJson(rows.profile.payload)!==plan.sourceProfileSha256
    ||!same(plan.sourceModelBinding,evidence.phase.sourceCurrent.modelBinding)
    ||!same(current.sourceModelBinding,plan.sourceModelBinding)||!same(current.modelBinding,plan.sourceModelBinding)
    ||!same(current.requestedModelBinding,plan.activeModelBinding)
    ||current.sourceImplementationClosureSha256!==plan.sourceImplementationClosureSha256
    ||plan.sourceImplementationClosureSha256!==evidence.phase.sourceCurrent.activeImplementationClosureSha256
    ||current.requestedImplementationClosureSha256!==plan.requestedImplementationClosureSha256
    ||current.requestedPublicManifestSha256!==plan.integratedManifestSha256
    ||current.datasetId!==plan.datasetId||current.productionReferenceAt!==plan.productionReferenceAt
    ||current.deploymentId!==d.deploymentId)
    throw new Error('Observed prepared source lacks the authentic issued-plan PENDING');
  phasePendingSourceAdmissions.set(current,evidence.phase.sourceCurrentSha256+':'+d.publicManifestSha256);
}

export async function verifyPreparedSource({request,storage,repository,sourceManifest,producerHead,baseUrl,
  fetchImpl=fetch,verifyPublic=null}={}) {
  // The ordinary target publisher required retention of this exact observed
  // public source. Its authenticated archive may differ from the older CENTRAL
  // phase baseline, which must remain unchanged.
  const source=await protectedFilesBy({request,storage,repository,manifestSha256:sha256CanonicalJson(sourceManifest)});
  if(!same(sourceManifest,phaseJson(source.files,'manifest.json')))throw new Error('Prepared public source archive differs');
  const text=name=>Buffer.from(source.files.find(f=>f.path===name).contentBase64,'base64').toString('utf8');
  const {verifyRavScoreOperationalPagesDeployment}=await import('./verify-ravscore-operational-pages-deployment.mjs');
  return (verifyPublic??verifyRavScoreOperationalPagesDeployment)({baseUrl,sourceHead:producerHead,expectedModel:'integrated',
    expectedManifest:sourceManifest,expectedBinding:phaseJson(source.files,'target-binding.json'),
    expectedContractText:text('target-contract.js'),expectedBundleText:text('target-bundle.generated.js'),
    expectedPublicClosure:phaseJson(source.files,'target-public-closure.json'),
    observationNonce:'prepared-source-'+crypto.randomBytes(12).toString('hex'),attempts:1,fetchImpl});
}
export async function beginTerminalPreparedPreActivation({request,atomicRequest,storage,repository,executor,attempt,
  directory,baseUrl,fetchImpl=fetch,verifyExecutor,checkReadiness,verifySource=verifyPreparedSource}={}) {
  const p=await preparedPhaseTarget({request,storage,repository,executor,attempt,directory,fetchImpl,verifyExecutor,checkReadiness});
  const {evidence,d,ordinary,plan,readiness,manifest,audit}=p;
  // The GitHub handoff contributes the originally observed public source only;
  // every durable target byte must independently match authenticated storage.
  for(const file of ordinary.files)
    if(!(await fs.readFile(path.join(directory,file.path))).equals(Buffer.from(file.contentBase64,'base64')))
      throw new Error('Prepared GitHub handoff differs from durable ordinary target');
  const sourceManifest=JSON.parse(await fs.readFile(path.join(directory,'source-manifest.json'),'utf8'));
  const sourceId=(await fs.readFile(path.join(directory,'source-deployment-id.txt'),'utf8')).trim();
  if(sourceId!=='public-source-'+sha256(await fs.readFile(path.join(directory,'source-manifest.json'))).slice(0,24))throw new Error('Prepared observed source deployment is absent');
  const sourceVerification=await verifySource({request,storage,repository,sourceManifest,producerHead:d.sourceHead,baseUrl,fetchImpl});
  const current=await phaseCurrent(request);
  if(current.pending||!phaseSourceMatches(current,evidence.phase,d))throw new Error('Prepared source changed before real BEGIN');
  const rows=phaseDocumentRows.get(current),activation=await import('./ravscore-operational-activation.mjs');
  const transition=activation.operationalIntegratedHistoricalMaintenanceTransition({action:'integrated-historical-maintenance-begin',
    currentRow:rows.operational,currentProfileRow:rows.profile,expectedVersion:current.centralVersion,plan,readiness,
    publicManifest:manifest,publicAudit:audit,sourceManifest,sourceVerification,observedSourceDeploymentId:sourceId,
    deploymentId:d.deploymentId});
  const fresh=await inspectProtectedPreActivationTarget({request,storage,repository});
  if(fresh.centralVersion!==evidence.centralVersion||!same(fresh.slot,evidence.slot))throw new Error('Prepared slot raced before BEGIN');
  const written=await activation.writeCentralCas(atomicRequest,request,
    {operationalRow:rows.operational,profileRow:rows.profile},transition,readiness.centralProfile);
  return {action:'PENDING_PRE_ACTIVATION',producerHead:d.sourceHead,originalAttemptId:d.deploymentId,
    actualExecutor:phaseOwner(executor),centralVersion:written.operational.version,
    publicManifestSha256:d.publicManifestSha256,privatePayloadIncluded:false};
}
export async function readProtectedPreparedTargetAdmission({request,storage,repository,pending,artifactSeal,
  terminalEvidence,executor,directory,baseUrl,fetchImpl=fetch,verifyExecutor,checkReadiness,verifySource=verifyPreparedSource}={}) {
  const state=await inspectProtectedPreActivationTarget({request,storage,repository});
  if(state.action==='NONE'||state.slot.target.sourceHead===executor.headSha)return null;
  const attempt=await repairGithubJson(repository+'/actions/runs/'+state.slot.owner.runId+'/attempts/'+state.slot.owner.runAttempt,fetchImpl);
  const p=await preparedPhaseTarget({request,storage,repository,executor,attempt,directory,fetchImpl,verifyExecutor,checkReadiness});
  const current=await phaseCurrent(request),rows=phaseDocumentRows.get(current),{d,plan}=p;
  await admitAuthenticPreparedPendingSource({current,evidence:p.evidence,ordinary:p.ordinary});
  if(classifyProtectedPreActivationReentry({evidence:p.evidence,current,attempt,repository,sourceHead:d.sourceHead})!=='PENDING_PRE_ACTIVATION'
    ||current.centralVersion!==plan.centralExpectedVersion+1||rows.operational.payload.returnPlanSha256!==plan.planSha256
    ||sha256CanonicalJson(rows.profile.payload)!==plan.sourceProfileSha256
    ||rows.operational.payload.integratedReadinessSha256!==plan.integratedReadinessSha256
    ||rows.operational.payload.integratedPublicAuditSha256!==plan.integratedPublicAuditSha256
    ||current.deploymentId!==d.deploymentId||pending.attemptId!==d.deploymentId
    ||pending.headSha!==d.sourceHead||pending.requestedAt!==current.requestedAt
    ||pending.sourcePublicManifestSha256!==current.sourcePublicManifestSha256
    ||pending.requestedPublicManifestSha256!==current.requestedPublicManifestSha256
    ||pending.requestedImplementationClosureSha256!==current.requestedImplementationClosureSha256
    ||pending.datasetId!==current.datasetId||pending.productionReferenceAt!==current.productionReferenceAt
    ||!same(pending.requestedModelBinding,current.requestedModelBinding)
    ||!same(artifactSeal,p.seal)||terminalEvidence.status!=='NOT_STARTED'
    ||terminalEvidence.pagesRequestAccepted!==false||terminalEvidence.deployStepConclusion!=='skipped')
    throw new Error('Prepared recovery lacks the exact genuine PENDING/NOT_STARTED source');
  const sourceManifestResponse=await fetchImpl(new URL('data/live/manifest.json?prepared-source='+crypto.randomBytes(12).toString('hex'),baseUrl.endsWith('/')?baseUrl:baseUrl+'/'),
    {cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(!sourceManifestResponse.ok)throw new Error('Prepared recovery public source unavailable');
  const sourceManifest=await sourceManifestResponse.json();
  if(sha256CanonicalJson(sourceManifest)!==current.sourcePublicManifestSha256)throw new Error('Prepared recovery source advanced');
  const verifiedSource=await verifySource({request,storage,repository,sourceManifest,producerHead:d.sourceHead,baseUrl,fetchImpl});
  if(verifiedSource?.schemaVersion!=='ravscore-operational-pages-verification-v1'||verifiedSource.status!=='passed'
    ||verifiedSource.sourceHead!==d.sourceHead||verifiedSource.model!=='integrated'
    ||!same(verifiedSource.modelBinding,plan.sourceModelBinding)
    ||verifiedSource.implementationClosureSha256!==plan.sourceImplementationClosureSha256
    ||verifiedSource.publicManifestSha256!==current.sourcePublicManifestSha256
    ||verifiedSource.datasetId!==sourceManifest.datasetId||verifiedSource.productionReferenceAt!==sourceManifest.productionReferenceAt
    ||verifiedSource.zoneCount!==210||verifiedSource.coastalPartCount!==673||verifiedSource.privatePayloadRead!==false)
    throw new Error('Prepared recovery fresh public source verification differs');
  const again=await phaseCurrent(request),fresh=await inspectProtectedPreActivationTarget({request,storage,repository});
  if(!same(current,again)||fresh.centralVersion!==p.evidence.centralVersion||!same(fresh.slot,p.evidence.slot))
    throw new Error('Prepared recovery source or slot raced');
  return Object.freeze({schemaVersion:'ravscore-protected-prepared-target-admission-v1',
    pendingSha256:sha256CanonicalJson(pending),artifactSealSha256:sha256CanonicalJson(artifactSeal),
    originalAttemptId:d.deploymentId,producerHead:d.sourceHead,targetManifestSha256:d.publicManifestSha256,
    planSha256:plan.planSha256,phaseObjectSha256:d.objectSha256,centralVersion:current.centralVersion,
    actualExecutor:phaseOwner(executor),privatePayloadIncluded:false});
}

function parseArgs(argv) {
  const result = { mode: null, requireRetained: false };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (['--publish', '--restore', '--publish-pre-activation', '--inspect-pre-activation', '--classify-pre-activation', '--claim-pre-activation', '--restore-pre-activation', '--prepare-pre-activation-handoff', '--clear-pre-activation', '--complete-published-ordinary', '--assert-pre-activation-owner', '--begin-terminal-pre-activation', '--assert-pages-writes-closed', '--assert-pages-recovery-writer', '--retire-closed-ordinary-phase', '--reserve-pages-writer'].includes(argument)) {
      if (result.mode) throw new Error('Use exactly one operational evidence mode');
      result.mode = argument.slice(2);
      continue;
    }
    if (argument === '--require-retained') {
      result.requireRetained = true;
      continue;
    }
    const value = argv[++index];
    if (!value || value.startsWith('--')) throw new Error(`Missing value for ${argument}`);
    if (argument === '--directory') result.directory = value;
    else if (argument === '--deployment-id') result.deploymentId = value;
    else if (argument === '--public-manifest-sha256') result.publicManifestSha256 = value;
    else if (argument === '--retain-deployment-id') result.retainDeploymentId = value;
    else if (argument === '--retain-public-manifest-sha256') result.retainPublicManifestSha256 = value;
    else if (argument === '--active-public-deployment-id') result.activePublicDeploymentId = value;
    else if (argument === '--repository') result.repository = value;
    else if (argument === '--output') result.output = value;
    else if (['--attempt','--readiness','--plan','--base-url'].includes(argument)) result[argument.slice(2)] = value;
    else throw new Error(`Unknown operational evidence argument: ${argument}`);
  }
  if (!result.mode || (!['inspect-pre-activation','classify-pre-activation','claim-pre-activation','clear-pre-activation','complete-published-ordinary','assert-pre-activation-owner','assert-pages-writes-closed','assert-pages-recovery-writer','retire-closed-ordinary-phase','reserve-pages-writer'].includes(result.mode) && !result.directory) || !result.output) {
    throw new Error('Operational evidence mode, directory and output are required');
  }
  if (result.mode === 'publish' && (!result.repository || !result.deploymentId)) {
    throw new Error('Operational evidence publication requires repository');
  }
  if (result.mode === 'restore'
    && (Boolean(result.deploymentId) === Boolean(result.publicManifestSha256))) {
    throw new Error('Operational evidence restore requires exactly one identity');
  }
  return result;
}

async function writeJsonAtomic(file, value) {
  const target = path.resolve(file);
  const temporary = `${target}.tmp-${process.pid}-${crypto.randomBytes(5).toString('hex')}`;
  await fs.mkdir(path.dirname(target), { recursive: true });
  try {
    await fs.writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, {
      encoding: 'utf8', mode: 0o600, flag: 'wx',
    });
    await fs.rename(temporary, target);
  } catch (error) {
    await fs.rm(temporary, { force: true }).catch(() => {});
    throw error;
  }
}

async function main() {
  if (process.argv.length === 3 && process.argv[2] === '--read-live-main-head') {
    if (process.env.GITHUB_REF !== 'refs/heads/main') throw new Error('REENTRY_MAIN_REF_IDENTITY_REQUIRED');
    console.log(await readReentryMainHead({ repository: process.env.GITHUB_REPOSITORY, token: process.env.GH_TOKEN }));
    return;
  }
  const options = parseArgs(process.argv.slice(2));
  // Supabase remains primary. Six bounded R2 slots copy the exact sealed bytes;
  // an optional replica refusal cannot grant or block a primary publication.
  const env=process.env;
  const ownOrdinaryPublication=options.mode==='publish'&&env.GITHUB_ACTIONS==='true'
    &&env.GITHUB_REF==='refs/heads/main'&&options.repository===env.GITHUB_REPOSITORY
    &&env.GITHUB_WORKFLOW_REF===env.GITHUB_REPOSITORY+'/'+DEFAULT_WEATHER_PATH+'@refs/heads/main'
    &&env.GITHUB_EVENT_NAME==='workflow_dispatch'
    &&/^[1-9][0-9]*$/.test(env.GITHUB_RUN_ID??'')&&env.GITHUB_RUN_ATTEMPT==='1'
    &&options.deploymentId==='pages-'+env.GITHUB_RUN_ID+'-1'
    &&HEAD_PATTERN.test(env.GITHUB_SHA??'')&&Boolean(env.RUNNER_TEMP);
  const clients = createProtectedOperationalEvidenceClients({
    isolatedRestoreTarget:ownOrdinaryPublication
      ? {deploymentId:options.deploymentId,sourceHead:env.GITHUB_SHA,directory:env.RUNNER_TEMP} : null,
    onReplicaStatus: status => {
      if (status === 'OPERATIONAL_REPLICA_OBJECT_RESTORE_VERIFIED'
        || status === 'OPERATIONAL_REPLICA_BUCKET_RESTORE_VERIFIED') console.log(status);
    },
  });
  const own = () => phaseOwner({repository:process.env.GITHUB_REPOSITORY,runId:Number(process.env.GITHUB_RUN_ID),
    runAttempt:Number(process.env.GITHUB_RUN_ATTEMPT),headSha:process.env.GITHUB_SHA,
    attemptId:options.deploymentId??('pages-recovery-'+process.env.GITHUB_RUN_ID+'-'+process.env.GITHUB_RUN_ATTEMPT)});
  const common={request:clients.documentRequest,storage:clients.storage,repository:options.repository};
  const read=async name=>JSON.parse(await fs.readFile(options[name],'utf8'));
  let result;
  if(options.mode==='publish'||options.mode==='publish-pre-activation'){
    const beforeRotation=await readPointer(clients.documentRequest,{allowMissing:true,policy:PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY});
    if(!beforeRotation?.payload.pagesWrite){
      const incoming=await buildProtectedOperationalEvidenceArchive({directory:options.directory,deploymentId:options.deploymentId,
        repository:options.repository,policy:options.mode==='publish-pre-activation'?phasePolicy():PROTECTED_OPERATIONAL_REENTRY_EVIDENCE_POLICY});
      await assertProtectedPagesWritesClosed({...common,incomingDescriptor:incoming.descriptor,allowCurrentOwner:true});
    }
    // An existing slot is preserved and pins its immutable target even when
    // unknown. Backfill grants no Pages-write authority and cannot erase it.
  }
  if(options.mode==='publish-pre-activation'){
    const owner=own();if(owner.repository!==options.repository||owner.attemptId!==options.deploymentId)throw new Error('Phase CLI owner mismatch');
    result=await publishProtectedPreActivationTarget({...common,directory:options.directory,deploymentId:options.deploymentId});
  }else if(options.mode==='inspect-pre-activation')result=await inspectProtectedPreActivationTarget(common);
  else if(options.mode==='classify-pre-activation')result=await classifyProtectedPreActivationCurrent({...common,
    sourceHead:process.env.GITHUB_SHA,attempt:await read('attempt'),baseUrl:options['base-url']});
  else if(options.mode==='assert-pages-writes-closed')result=await assertProtectedPagesWritesClosed(common);
  else if(options.mode==='assert-pages-recovery-writer')result=await assertProtectedPagesRecoveryWriter({...common,owner:own()});
  else if(options.mode==='reserve-pages-writer')result=await registerProtectedPagesWriter({...common,owner:own(),
    baseUrl:options['base-url']});
  else if(options.mode==='retire-closed-ordinary-phase')result=await retireClosedUnpublishedOrdinaryPreActivationTarget({...common,
    sourceHead:process.env.GITHUB_SHA,baseUrl:options['base-url']});
  else if(options.mode==='begin-terminal-pre-activation'){
    const atomicRequest=createSupabaseAdminRequester({endpoint:process.env.SUPABASE_URL.replace(/\/$/,'')+'/rest/v1/rpc/ravradar_ravscore_operational_cas',key:process.env.SUPABASE_SERVICE_ROLE_KEY});
    result=await beginTerminalPreparedPreActivation({...common,atomicRequest,executor:own(),attempt:await read('attempt'),directory:options.directory,baseUrl:options['base-url']});
  }else if(options.mode==='complete-published-ordinary'){
    const atomicRequest=createSupabaseAdminRequester({endpoint:process.env.SUPABASE_URL.replace(/\/$/,'')+'/rest/v1/rpc/ravradar_ravscore_operational_cas',key:process.env.SUPABASE_SERVICE_ROLE_KEY});
    result=await completePublishedOrdinaryPreActivationTarget({...common,atomicRequest,sourceHead:process.env.GITHUB_SHA});
  }else if(options.mode==='claim-pre-activation')result=await claimProtectedPreActivationTarget({...common,
    sourceHead:process.env.GITHUB_SHA,owner:own(),attempt:await read('attempt')});
  else if(options.mode==='restore-pre-activation')result=await restoreProtectedPreActivationTarget({...common,directory:options.directory,owner:own()});
  else if(options.mode==='prepare-pre-activation-handoff')result=await prepareProtectedPreActivationHandoff({...common,
    directory:options.directory,owner:own(),readiness:await read('readiness'),plan:await read('plan')});
  else if(options.mode==='clear-pre-activation')result=await clearProtectedPreActivationTarget({...common,
    sourceHead:process.env.GITHUB_SHA,baseUrl:options['base-url']});
  else if(options.mode==='assert-pre-activation-owner'){
    const state=await inspectProtectedPreActivationTarget(common),current=await phaseCurrent(clients.documentRequest);
    if(state.action==='NONE'||!same(state.slot.owner,own())||!phaseSourceMatches(current,state.phase,state.slot.target))throw new Error('Phase owner/source changed before Edge write');
    result={owned:true,privatePayloadIncluded:false};
  }
  else result = options.mode === 'publish'
    ? await publishProtectedOperationalEvidence({
      directory: options.directory,
      deploymentId: options.deploymentId ?? null,
      publicManifestSha256: options.publicManifestSha256 ?? null,
      retainDeploymentId: options.retainDeploymentId ?? null,
      retainPublicManifestSha256: options.retainPublicManifestSha256 ?? null,
      activePublicDeploymentId: options.activePublicDeploymentId ?? null,
      requireRetained: options.requireRetained,
      repository: options.repository,
      request: clients.documentRequest,
      storage: clients.storage,
    })
    : await restoreProtectedOperationalEvidence({
      directory: options.directory,
      deploymentId: options.deploymentId ?? null,
      publicManifestSha256: options.publicManifestSha256 ?? null,
      repository: options.repository ?? null,
      request: clients.documentRequest,
      storage: clients.storage,
    });
  await writeJsonAtomic(options.output, result);
  if (result.replica) {
    console.log('OPERATIONAL_REPLICA_PUBLICATION ' + JSON.stringify({
      published: result.published,
      ...result.replica,
    }));
  }
  if(options.mode==='begin-terminal-pre-activation')console.log('Resumed the prepared historical BEGIN with its original target and actual repair executor.');
  else console.log(`${options.mode === 'publish' ? 'Published' : 'Restored'} protected operational evidence.`);
}

const isDirect = process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  main().catch(error => {
    console.error(`Protected operational evidence stopped safely: ${error.message}`);
    process.exitCode = 1;
  });
}
