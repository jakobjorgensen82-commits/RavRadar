import crypto from 'node:crypto';
import { constants } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { withFrozenI71Source } from '../check-native-identity-frozen-i71-source.mjs';

const REPOSITORY = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MIB = 1024 * 1024;
const pointerQuery = '?document_key=eq.ravscore-private-production-runtime-pointer&select=document_key,payload,version&limit=2';
const checkpointVersionQuery = '?document_key=eq.ravscore-continuation-checkpoint&select=document_key,version&limit=2';
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

function requireProof(condition, stage) {
  if (!condition) throw new Error('HISTORICAL_PAIRED_EPOCH_' + stage);
}

function contains(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative !== '' && !path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..' + path.sep);
}

async function readOriginal(root, file, maximumBytes, expected = null) {
  requireProof(path.isAbsolute(file ?? '') && path.dirname(file) === root
    && await fs.realpath(file) === file, 'PATH');
  const handle = await fs.open(file, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  try {
    const before = await handle.stat({ bigint: true });
    requireProof(before.isFile() && before.nlink === 1n && before.size > 0n && before.size <= BigInt(maximumBytes), 'FILE');
    const bytes = Buffer.allocUnsafe(Number(before.size));
    for (let offset = 0; offset < bytes.length;) {
      const { bytesRead } = await handle.read(bytes, offset, bytes.length - offset, offset);
      requireProof(bytesRead > 0, 'FILE_CHANGED');
      offset += bytesRead;
    }
    const after = await handle.stat({ bigint: true });
    requireProof(before.size === BigInt(bytes.length) && ['dev', 'ino', 'size', 'mtimeNs', 'ctimeNs']
      .every(key => before[key] === after[key]), 'FILE_CHANGED');
    if (expected) requireProof(bytes.length === expected.bytes && sha256(bytes) === expected.sha256, 'FILE_DIGEST');
    return bytes;
  } finally { await handle.close(); }
}

function exactReadRequest(expectedQuery, row) {
  return async (query, options = {}) => {
    requireProof(query === expectedQuery && Object.keys(options).length === 0, 'OFFLINE_QUERY');
    return [structuredClone(row)];
  };
}

function archiveStorage(archiveRoot, captureFiles) {
  const byKey = new Map(captureFiles.map(file => [file.objectPath, file]));
  const refuse = () => requireProof(false, 'OFFLINE_STORAGE');
  requireProof(byKey.size === captureFiles.length, 'B_INVENTORY');
  return {
    async ensurePrivateBucket(options) { requireProof(options?.allowCreate === false, 'OFFLINE_STORAGE'); },
    async download(objectPath) {
      const file = byKey.get(objectPath);
      requireProof(file, 'OFFLINE_STORAGE');
      return readOriginal(archiveRoot, file.sourcePath, 50_000_000, { bytes: file.objectBytes, sha256: file.objectSha256 });
    },
    uploadImmutable: refuse,
    removeExact: refuse,
    anonymousStatus: refuse,
  };
}

// The fixed materializer authenticates both catalog pins and reconstructs each
// transport part before these callbacks. Its caller owns all scratch cleanup.
// Historical row reads below never reach the live pointer or public forecast.
export async function withHistoricalPairedEpochSnapshotVerifier({ scratchRoot, observedAt }, useVerifier) {
  requireProof(typeof useVerifier === 'function' && typeof observedAt === 'string'
    && Number.isFinite(Date.parse(observedAt)) && new Date(observedAt).toISOString() === observedAt,
  'PROOF_SCOPE');
  requireProof(path.isAbsolute(scratchRoot ?? '') && await fs.realpath(scratchRoot) === scratchRoot
    && scratchRoot !== REPOSITORY && !contains(REPOSITORY, scratchRoot) && !contains(scratchRoot, REPOSITORY),
  'SCRATCH_ROOT');
  const privateRoot = scratchRoot, parent = path.dirname(privateRoot);
  const stat = await fs.lstat(privateRoot);
  requireProof(stat.isDirectory() && !stat.isSymbolicLink() && (await fs.readdir(privateRoot)).length === 0
    && (process.platform === 'win32' || (stat.mode & 0o077) === 0), 'SCRATCH_ROOT');
  const bundlePath = path.join(privateRoot, 'bundle');
  const restoredRoot = path.join(privateRoot, 'restored');
  const checkpointPath = path.join(privateRoot, 'original-S.json');
  return withFrozenI71Source(async oldRoot => {
    const load = name => import(pathToFileURL(path.join(oldRoot, 'scripts', name)).href);
    const [runtime, bundle, prewrite, bounded, hourly, hourPack] = await Promise.all([
      load('protected-private-production-runtime.mjs'), load('private-production-runtime-bundle.mjs'),
      load('current-grid-binding-prewrite.mjs'), load('lib/bounded-conditions-predecessor-transition.mjs'),
      load('lib/private-conditions-hourly.mjs'), load('lib/public-hour-delivery-pack.mjs'),
    ]);
    let prior, completed = false;
    const result = await useVerifier(async ({ phase, captureFiles, archivedFiles, catalog }) => {
      const before = phase === 'REHYDRATE_BEFORE';
      requireProof(before ? !prior : !completed && prior && phase === 'REHYDRATE_AFTER' && prior.archiveId === catalog?.archiveId
        && prior?.target === catalog?.targetReferenceAt, 'PHASE');
      const checkpoint = archivedFiles.find(file => file.role === 'checkpoint' && file.relativePath === 'original-S.json');
      const manifestFile = archivedFiles.find(file => file.role === 'public-snapshot' && file.relativePath === 'manifest.json');
      requireProof(checkpoint && manifestFile, 'ORIGINAL_INVENTORY');
      const archiveRoot = path.dirname(checkpoint.sourcePath);
      requireProof(path.dirname(archiveRoot) === parent && archiveRoot !== privateRoot
        && await fs.realpath(archiveRoot) === archiveRoot, 'PATH');
      const expect = relativePath => {
        const original = catalog.originalFiles.find(file => file.relativePath === relativePath);
        requireProof(original, 'ORIGINAL_INVENTORY');
        return original;
      };
      const checkpointSpec = expect('original-S.json');
      const checkpointBytes = await readOriginal(archiveRoot, checkpoint.sourcePath, 16 * MIB, checkpointSpec);
      const originalCheckpointPayload = JSON.parse(checkpointBytes.toString('utf8'));
      const originalPointerRow = catalog.source.originalPointerRow;
      const request = exactReadRequest(pointerQuery, originalPointerRow);
      const identity = await runtime.describeCurrentProtectedPrivateProductionRuntime({ request });
      requireProof(isDeepStrictEqual(identity, catalog.source.originalDescription), 'ORIGINAL_DESCRIPTION');
      const checkpointVersion = catalog.source.checkpointVersion, document_key = catalog.source.checkpointDocumentKey;
      const originalCheckpointRow = prewrite.assertOriginalCheckpointRow([
        { document_key, version: checkpointVersion, payload: originalCheckpointPayload },
      ], identity);
      const checkpointVersionRequest = exactReadRequest(checkpointVersionQuery, { document_key, version: checkpointVersion });
      const expected = await bounded.buildCurrentGridSamplingOriginalRestoreExpectation({
        sourceDescription: identity, targetReferenceAt: identity.productionReferenceAt, now: observedAt,
      });
      requireProof(expected, 'RESTORE_EXPECTATION');
      if (before) {
        const restored = await runtime.restoreProtectedPrivateProductionRuntime({
          privateRoot, bundlePath, repositoryRoot: oldRoot, expected, request,
          storage: archiveStorage(archiveRoot, captureFiles), now: observedAt,
        });
        requireProof(restored.restored === true && restored.rollbackSelected === false
          && restored.bundleContentSha256 === identity.bundleContentSha256, 'B_RESTORE');
        await bundle.restorePrivateProductionRuntimeBundle({
          privateRoot, bundlePath, outputPath: restoredRoot, repositoryRoot: oldRoot, expected,
          targetReferenceAt: identity.productionReferenceAt, minimumReferenceAt: identity.productionReferenceAt,
          minimumGeneratedAt: identity.generatedAt, now: observedAt,
        });
        await fs.writeFile(checkpointPath, checkpointBytes, { flag: 'wx', mode: 0o600 });
      }
      await prewrite.verifyCurrentGridPrewriteOriginals({
        privateRoot, bundlePath, restoredRoot, expected, identity, checkpointPath, checkpointVersion,
        request, checkpointVersionRequest, now: observedAt,
      });
      await readOriginal(privateRoot, checkpointPath, 16 * MIB, checkpointSpec);
      const verified = await bundle.verifyPrivateProductionRuntimeBundle({
        privateRoot, bundlePath, repositoryRoot: oldRoot, expected, now: observedAt,
      });
      const conditionsRoot = path.join(restoredRoot, 'data/live');
      const compact = JSON.parse((await readOriginal(conditionsRoot, path.join(conditionsRoot, 'conditions.json'), 768 * MIB))
        .toString('utf8'));
      const originalConditions = await hourly.hydratePrivateConditionsHourly(compact);
      const descriptor = verified.files.find(file => file.relativePath === '.cache/public-hour-delivery.pack');
      requireProof(descriptor, 'PUBLIC_PACK');
      await hourPack.inspectPrivatePublicHourDeliveryPack({
        packPath: path.join(restoredRoot, descriptor.relativePath), conditions: compact,
      });
      const publicPackReference = { archivedWithinOriginalBundle: true, relativePath: descriptor.relativePath,
        fileSha256: descriptor.sha256, bytes: descriptor.bytes, marker: compact.publicHourDelivery };
      const manifest = JSON.parse((await readOriginal(archiveRoot, manifestFile.sourcePath, MIB, expect('manifest.json')))
        .toString('utf8'));
      requireProof(manifest.datasetId === identity.datasetId && manifest.productionReferenceAt === identity.productionReferenceAt
        && manifest.publicConditionDetailsSha256 === publicPackReference.marker?.sourceDetailsSha256
        && isDeepStrictEqual(manifest.ravScoreModelBinding, publicPackReference.marker?.modelBinding), 'PUBLIC_MANIFEST');
      if (before) prior = { archiveId: catalog.archiveId, target: catalog.targetReferenceAt };
      else completed = true;
      return { originalConditions, originalCheckpointPayload, originalDescription: identity,
        checkpointVersion, originalPointerRow, originalCheckpointRow, publicPackReference,
        originalFileDigests: verified.files.map(({ relativePath, bytes, sha256 }) => ({ relativePath, bytes, sha256 })),
        files: archivedFiles };
    });
    requireProof(completed, 'PHASE');
    return result;
  });
}
