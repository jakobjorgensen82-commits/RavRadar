#!/usr/bin/env node
// Optional, encrypted acquisition progress only. Never production/state authority.
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { createReadStream, createWriteStream, constants as fsConstants } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable, Transform, Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createGzip, createGunzip } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { readDmiBulkDocument } from './lib/dmi-bulk-storage.mjs';
import { copernicusOfflineEnvironment } from './lib/copernicus-offline-environment.mjs';
import { classifyProductionTargetFreshness } from './check-production-target-freshness.mjs';
import { buildPrivateWeatherComponentPack, unpackPrivateWeatherComponentPack, privateWeatherPackJsonReadsClosed,
  ownFileDescriptorIdentity, ownedFileDescriptorClosed, privateWeatherPackSizeFailure } from './lib/private-weather-component-pack.mjs';
import { PRIVATE_WEATHER_COMPONENT_FILES, PRIVATE_WEATHER_COMPONENT_PACK_FILE } from './lib/private-weather-component-inventory.mjs';
import { PRIVATE_WEATHER_PROGRESS_ONLY_FILES } from './lib/private-weather-progress-files.mjs';
import { stageOperationalWeatherProgressPackSource } from './lib/build-operational-weather-progress-pack.mjs';
import { WEATHER_PROGRESS_COMPACT_MAX_BYTES, WEATHER_PROGRESS_SIDECARS,
  compactWeatherProgressBytes, splitAuthenticatedWeatherProgress, weatherProgressLayout,
} from './lib/compact-weather-progress-pack.mjs';
import { mergeVerifiedProtectedProgressComponents, protectedProgressUnionFailureCode, protectedProgressPackJsonReadsClosed } from './lib/verified-protected-progress-components.mjs';

export const WEATHER_PROGRESS_CIPHER_PATH = '.cache/weather-private-progress.encrypted';
const PURPOSE = 'RAVRADAR_WEATHER_PRIVATE_PROGRESS_ONLY';
const MAGIC = Buffer.from('RR-WEATHER-PRIVATE-PROGRESS-2\n');
const COMPACT_MAGIC = Buffer.from('RR-WEATHER-PRIVATE-PROGRESS-3\n');
const COMPACT_CACHE_KEY = /^weather-private-progress-encrypted-v3-Linux-main-[1-9][0-9]{0,18}-[1-9][0-9]{0,9}$/;
const PROGRESS_FIXED_PATHS = [
  ...Object.values(PRIVATE_WEATHER_COMPONENT_FILES), ...Object.values(PRIVATE_WEATHER_PROGRESS_ONLY_FILES),
];
const MAX_PACK_BYTES = 768 * 1024 * 1024;
// Best-effort progress shares GitHub's cache with the larger GRIB cache.
// This is a storage budget, not an estimate of real provider-bank sizes.
export const WEATHER_PROGRESS_MAX_CIPHER_BYTES = 384 * 1024 * 1024;
const MAX_CIPHER_BYTES = WEATHER_PROGRESS_MAX_CIPHER_BYTES;
const CONDITIONS_PATH = 'data/live/conditions.json';
const SHA = /^[0-9a-f]{64}$/;
// Only fixed, payload-free pack error codes may appear in Actions logs.
const SAFE_PACK_ERROR_CODES = new Set([
  'WEATHER_PACK_SIZE_LIMIT', 'WEATHER_PACK_FILE_SIZE_INVALID',
  'WEATHER_PACK_JSON_SIZE_INVALID', 'WEATHER_PACK_JSON_INVALID',
  'WEATHER_PACK_CP_INVENTORY_TIMEOUT', 'WEATHER_PACK_CP_INVENTORY_UNAVAILABLE',
  'WEATHER_PACK_CP_ORIGINALS_INVALID', 'WEATHER_PACK_CP_INVENTORY_INVALID',
  'WEATHER_PACK_CP_REFERENCE_INVALID', 'WEATHER_PACK_CP_ORIGINAL_CHANGED',
  'WEATHER_PACK_OM_BANK_HASH_INVALID', 'WEATHER_PACK_REQUIRED_INPUT_MISSING_OR_CHANGED',
  'WEATHER_PACK_CP_PROGRESS_WITHOUT_BANK', 'WEATHER_PACK_SOURCE_CHANGED',
]);
const fail = code => { const error = new Error(code); error.progressCode = code; throw error; };
const status = (value, code, extra = {}) => ({
  schemaVersion: 1, kind: 'WEATHER_COMPONENT_PROGRESS_CACHE_RESULT', status: value, code,
  captured: false, restored: false, saved: false, requiresProtectedRestore: false,
  productionAuthority: false, privatePayloadIncluded: false, ...extra,
});

function repoIdentity(repository) {
  if (typeof repository !== 'string' || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)) fail('REPOSITORY_INVALID');
  return repository;
}
function keyBytes(value, { masterSecret, repository } = {}) {
  if ((typeof value !== 'string' || !value.trim())
    && typeof masterSecret === 'string'
    && masterSecret.trim().length >= 32) {
    return Buffer.from(crypto.hkdfSync(
      'sha256',
      Buffer.from(masterSecret.trim(), 'utf8'),
      Buffer.from(`RavRadar/${repository}`, 'utf8'),
      Buffer.from(`${PURPOSE}/AES-256-GCM/v1`, 'utf8'),
      32,
    ));
  }
  if (typeof value !== 'string' || !value.trim()) fail('ENCRYPTION_KEY_UNAVAILABLE');
  const text = value.trim();
  if (!/^[A-Za-z0-9+/]{43}=$/.test(text)) fail('ENCRYPTION_KEY_INVALID');
  const result = Buffer.from(text, 'base64');
  if (result.length !== 32 || result.toString('base64') !== text) fail('ENCRYPTION_KEY_INVALID');
  return result;
}
function boundedStream(maximum) {
  let bytes = 0;
  return new Transform({ transform(chunk, encoding, callback) {
    bytes += chunk.length;
    if (bytes > maximum) { const error = new Error('SIZE_LIMIT'); error.progressCode = 'SIZE_LIMIT'; callback(error); }
    else callback(null, chunk);
  } });
}
async function rootPath(repositoryRoot) {
  const requested = path.resolve(repositoryRoot);
  const stat = await fs.lstat(requested);
  if (!stat.isDirectory() || stat.isSymbolicLink()) fail('ROOT_INVALID');
  return fs.realpath(requested);
}

async function openTerminalSealStage(repositoryRoot) {
  const { RUNNER_TEMP: runnerTemp, GITHUB_RUN_ID: runId, GITHUB_RUN_ATTEMPT: attempt } = process.env;
  if (!runnerTemp || !path.isAbsolute(runnerTemp)
    || !/^[1-9]\d{0,18}$/.test(runId ?? '') || !/^[1-9]\d{0,9}$/.test(attempt ?? '')) fail('TERMINAL_STAGE_INVALID');
  const temp = await rootPath(runnerTemp);
  const relative = path.relative(repositoryRoot, temp);
  if (temp !== path.resolve(runnerTemp) || relative === ''
    || (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith(`..${path.sep}`))) {
    fail('TERMINAL_STAGE_INVALID');
  }
  const root = path.join(temp, `ravradar-terminal-weather-progress-${runId}-${attempt}`);
  const cache = path.join(root, '.cache');
  const statDirectory = async (directory, privateDirectory) => {
    const stat = await fs.lstat(directory, { bigint: true });
    if (!stat.isDirectory() || stat.isSymbolicLink() || stat.ino <= 0n || await fs.realpath(directory) !== directory
      || (privateDirectory && typeof process.getuid === 'function'
        && (stat.uid !== BigInt(process.getuid()) || (stat.mode & 0o777n) !== 0o700n))) fail('TERMINAL_STAGE_INVALID');
    return stat;
  };
  const tempIdentity = await statDirectory(temp, false);
  try { await fs.mkdir(root, { mode: 0o700 }); }
  catch (error) { if (error.code === 'EEXIST') fail('TERMINAL_STAGE_EXISTS'); throw error; }
  const rootIdentity = await statDirectory(root, true);
  await fs.mkdir(cache, { mode: 0o700 });
  const cacheIdentity = await statDirectory(cache, true);
  return { root, async assertCurrent() {
    for (const [file, identity, privateDirectory] of [[temp, tempIdentity, false],
      [root, rootIdentity, true], [cache, cacheIdentity, true]]) {
      const actual = await statDirectory(file, privateDirectory);
      if (actual.dev !== identity.dev || actual.ino !== identity.ino) fail('TERMINAL_STAGE_CHANGED');
    }
  } };
}

async function checkedPath(root, relative, { optional = false, maximum = MAX_PACK_BYTES } = {}) {
  const destination = path.resolve(root, relative);
  const rel = path.relative(root, destination);
  if (!rel || rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) fail('PATH_INVALID');
  let current = root;
  const segments = rel.split(path.sep);
  for (let index = 0; index < segments.length; index += 1) {
    current = path.join(current, segments[index]);
    const stat = await fs.lstat(current).catch(error => {
      if (error.code === 'ENOENT' && optional) return null;
      throw error;
    });
    if (!stat) return null;
    if (stat.isSymbolicLink()) fail('SYMLINK_REJECTED');
    if (index < segments.length - 1 ? !stat.isDirectory() : !stat.isFile() || stat.size < 1 || stat.size > maximum) fail('FILE_INVALID');
  }
  return destination;
}
// Metadata only, after a failed SAVE. These fixed classes never expose paths,
// payloads or caller-supplied error text, and never reconstruct the codec plan.
const PROGRESS_OBSERVATION_FILES = Object.freeze([
  ['OPEN_METEO_BANK', PRIVATE_WEATHER_COMPONENT_FILES.openMeteoBank],
  ['COPERNICUS_BANK', PRIVATE_WEATHER_COMPONENT_FILES.copernicusBank],
  ['COPERNICUS_PROGRESS', PRIVATE_WEATHER_COMPONENT_FILES.copernicusProgress],
  ['FALLBACK_CURSOR', PRIVATE_WEATHER_COMPONENT_FILES.fallbackCursor],
  ['SELECTED_COMPONENTS', PRIVATE_WEATHER_COMPONENT_FILES.selectedComponents],
  ['DMI_ACTIVE', PRIVATE_WEATHER_COMPONENT_FILES.dmiActive],
  ['DMI_CANDIDATE', PRIVATE_WEATHER_COMPONENT_FILES.dmiCandidate],
  ['CURRENT_FIELD_SHADOW', PRIVATE_WEATHER_COMPONENT_FILES.currentFieldShadow],
  ['COPERNICUS_CURRENT_SHADOW', PRIVATE_WEATHER_COMPONENT_FILES.copernicusCurrentShadow],
  ['COPERNICUS_CURRENT_SOURCE_STAGE', PRIVATE_WEATHER_COMPONENT_FILES.copernicusCurrentSourceStage],
  ['COPERNICUS_CURRENT_DONOR_BANK', PRIVATE_WEATHER_COMPONENT_FILES.copernicusCurrentDonorBank],
  ['COPERNICUS_CURRENT_SEGMENT_JOURNAL', PRIVATE_WEATHER_COMPONENT_FILES.copernicusCurrentSegmentJournal],
  ['OPEN_METEO_CURRENT_FALLBACK', PRIVATE_WEATHER_COMPONENT_FILES.openMeteoCurrentFallback],
  ['OPEN_METEO_CURRENT_DONOR_BANK', PRIVATE_WEATHER_COMPONENT_FILES.openMeteoCurrentDonorBank],
  ['COASTAL_POINT_DMI', PRIVATE_WEATHER_COMPONENT_FILES.coastalPointDmi],
  ['COASTAL_POINT_STATE', PRIVATE_WEATHER_COMPONENT_FILES.coastalPointState],
  ['COASTAL_POINT_STATUS', PRIVATE_WEATHER_COMPONENT_FILES.coastalPointStatus],
  ['COASTAL_POINT_ACTIVATION_STATE', PRIVATE_WEATHER_COMPONENT_FILES.coastalPointActivationState],
  ['COASTAL_POINT_PENDING_PROMOTION', PRIVATE_WEATHER_COMPONENT_FILES.coastalPointPendingPromotion],
  ['DMI_FORECAST_STORE', PRIVATE_WEATHER_PROGRESS_ONLY_FILES.dmiForecastStore],
  ['DMI_WATER_STATIONS', PRIVATE_WEATHER_PROGRESS_ONLY_FILES.dmiWaterStations],
].map(Object.freeze));
async function observationRoot(root) {
  try {
    const stat = await fs.lstat(root, { bigint: true });
    return stat.isDirectory() && !stat.isSymbolicLink()
      && typeof stat.dev === 'bigint' && typeof stat.ino === 'bigint'
      ? { root, dev: stat.dev, ino: stat.ino } : null;
  } catch { return null; }
}
async function observeFixedProgressFile(root, relative) {
  try {
    let current = root;
    const segments = relative.split('/');
    for (const [index, segment] of segments.entries()) {
      if (!segment || segment === '.' || segment === '..' || segment.includes('\\')) return { status: 'UNKNOWN', bytes: null };
      current = path.join(current, segment);
      const stat = await fs.lstat(current, { bigint: true });
      if (stat.isSymbolicLink()) return { status: 'UNKNOWN', bytes: null };
      if (index < segments.length - 1) {
        if (!stat.isDirectory()) return { status: 'UNKNOWN', bytes: null };
      } else {
        if (!stat.isFile() || stat.size < 0n || stat.size > BigInt(Number.MAX_SAFE_INTEGER)) return { status: 'UNKNOWN', bytes: null };
        return { status: 'REGULAR_FILE', bytes: Number(stat.size) };
      }
    }
  } catch (error) {
    if (error?.code === 'ENOENT') return { status: 'ABSENT', bytes: null };
  }
  return { status: 'UNKNOWN', bytes: null };
}
async function postFailureFixedFileObservation(before, invocation) {
  const unknownFiles = () => PROGRESS_OBSERVATION_FILES.map(([componentClass]) => ({ componentClass, status: 'UNKNOWN', bytes: null }));
  const report = (files, reason) => {
    const present = files.filter(row => row.status === 'REGULAR_FILE');
    const knownPresentBytes = present.reduce((sum, row) => sum + row.bytes, 0);
    const unknownFileCount = files.filter(row => row.status === 'UNKNOWN').length;
    return {
      schemaVersion: 1, kind: 'WEATHER_PROGRESS_FIXED_FILE_OBSERVATION',
      phase: 'POST_SAVE_FAILURE', atomic: false, failedInputInventory: 'UNKNOWN',
      status: reason === 'ROOT_IDENTITY_STABLE' ? (unknownFileCount ? 'PARTIAL' : 'OBSERVED') : 'UNAVAILABLE', reason,
      fixedPathCount: 21, presentFileCount: present.length,
      absentFileCount: files.filter(row => row.status === 'ABSENT').length, unknownFileCount,
      knownPresentBytes, allFixedFileBytes: unknownFileCount ? null : knownPresentBytes, files,
      cpReferenceInventory: 'UNKNOWN', cpReferenceBytes: null, manifestBytes: null, headerBytes: null, rawPackBytes: null,
      maximumRawPackBytes: MAX_PACK_BYTES,
    };
  };
  // The exact owned invocation must have settled and closed all its readers.
  // A stable root does not make separate lstat observations an atomic snapshot.
  if (!invocation || !privateWeatherPackJsonReadsClosed(invocation)) return report(unknownFiles(), 'PACK_READERS_UNPROVED');
  const sameRoot = current => before !== null && current !== null && current.dev === before.dev && current.ino === before.ino;
  try {
    const paths = PROGRESS_OBSERVATION_FILES.map(([, relative]) => relative);
    if (paths.length !== 21 || new Set(paths).size !== 21 || paths.some(value => typeof value !== 'string'))
      return report(unknownFiles(), 'FIXED_PATHS_UNAVAILABLE');
    if (!before || !sameRoot(await observationRoot(before.root))) return report(unknownFiles(), 'ROOT_IDENTITY_UNPROVED');
    const files = [];
    for (const [componentClass, relative] of PROGRESS_OBSERVATION_FILES)
      files.push({ componentClass, ...await observeFixedProgressFile(before.root, relative) });
    if (!sameRoot(await observationRoot(before.root))) return report(unknownFiles(), 'ROOT_IDENTITY_UNPROVED');
    if (!Number.isSafeInteger(files.reduce((sum, row) => sum + (row.bytes ?? 0), 0))) return report(unknownFiles(), 'BYTE_SUM_UNAVAILABLE');
    return report(files, 'ROOT_IDENTITY_STABLE');
  } catch { return report(unknownFiles(), 'OBSERVATION_UNAVAILABLE'); }
}

async function conditionsDigest(root) {
  const source = await checkedPath(root, CONDITIONS_PATH);
  const hash = crypto.createHash('sha256');
  let bytes = 0;
  for await (const chunk of createReadStream(source)) {
    bytes += chunk.length;
    if (bytes > MAX_PACK_BYTES) fail('SIZE_LIMIT');
    hash.update(chunk);
  }
  return hash.digest('hex');
}
async function readBase(basePath, repository) {
  const stat = await fs.lstat(basePath);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 4096) fail('BASE_INVALID');
  let base;
  try { base = JSON.parse(await fs.readFile(basePath, 'utf8')); } catch { fail('BASE_INVALID'); }
  if (Object.keys(base ?? {}).sort().join(',') !== 'baselineSha256,kind,protectedBundleContentSha256,repository,schemaVersion'
    || base.kind !== PURPOSE || base.schemaVersion !== 1 || base.repository !== repository
    || !SHA.test(base.baselineSha256) || !SHA.test(base.protectedBundleContentSha256)) fail('BASE_INVALID');
  return base;
}
async function temporaryRoot() {
  const parent = await fs.realpath(os.tmpdir());
  const folder = await fs.mkdtemp(path.join(parent, 'rr-encrypted-progress-'));
  return { folder, async cleanup() {
    const resolved = path.resolve(folder);
    if (path.dirname(resolved) !== parent || !path.basename(resolved).startsWith('rr-encrypted-progress-')) fail('CLEANUP_PATH_INVALID');
    await fs.rm(resolved, { recursive: true, force: true });
  } };
}
async function readExactly(handle, length, position) {
  const buffer = Buffer.alloc(length);
  let offset = 0;
  while (offset < length) {
    const read = await handle.read(buffer, offset, length - offset, position + offset);
    if (!read.bytesRead) fail('SNAPSHOT_INVALID');
    offset += read.bytesRead;
  }
  return buffer;
}

function compactSnapshotKey() {
  return ['weather-private-progress-encrypted-v3-Linux-main', process.env.GITHUB_RUN_ID,
    process.env.GITHUB_RUN_ATTEMPT].join('-');
}

function assertSnapshotKey(snapshotVersion, snapshotKey) {
  if (snapshotVersion === 3 ? !COMPACT_CACHE_KEY.test(snapshotKey ?? '') : snapshotKey !== undefined) {
    fail('SNAPSHOT_KEY_REQUIRED');
  }
}

async function readProgressFrame(file, { base, repository, snapshotVersion, snapshotKey, maximumEncryptedBytes }) {
  const magic = snapshotVersion === 3 ? COMPACT_MAGIC : MAGIC;
  const handle = await fs.open(file, 'r');
  try {
    const stat = await handle.stat();
    const encryptedBytes = stat.size;
    if (!stat.isFile() || encryptedBytes > maximumEncryptedBytes) fail('FILE_INVALID');
    if (!(await readExactly(handle, magic.length, 0)).equals(magic)) fail('SNAPSHOT_INVALID');
    const length = await readExactly(handle, 4, magic.length);
    const count = length.readUInt32BE();
    if (count < 2 || count > 4096 || encryptedBytes <= magic.length + 4 + count + 12 + 16) fail('SNAPSHOT_INVALID');
    const header = await readExactly(handle, count, magic.length + 4);
    let parsed;
    try { parsed = JSON.parse(header.toString('utf8')); } catch { fail('SNAPSHOT_INVALID'); }
    const expectedKeys = snapshotVersion === 3
      ? 'baselineSha256,cacheKey,candidateBytes,coreBytes,forecastBytes,kind,protectedBundleContentSha256,repository,schemaVersion'
      : 'baselineSha256,kind,protectedBundleContentSha256,repository,schemaVersion';
    if (Object.keys(parsed ?? {}).sort().join(',') !== expectedKeys || parsed.kind !== PURPOSE
      || parsed.schemaVersion !== (snapshotVersion === 3 ? 2 : 1) || parsed.repository !== repository) fail('SNAPSHOT_SCOPE_MISMATCH');
    if (snapshotVersion === 3 && parsed.cacheKey !== snapshotKey) fail('SNAPSHOT_KEY_MISMATCH');
    if (!SHA.test(parsed.baselineSha256 ?? '') || !SHA.test(parsed.protectedBundleContentSha256 ?? '')) fail('BASELINE_MISMATCH');
    if (base !== null && (parsed.baselineSha256 !== base.baselineSha256
      || parsed.protectedBundleContentSha256 !== base.protectedBundleContentSha256)) fail('BASELINE_MISMATCH');
    const layout = snapshotVersion === 3 ? weatherProgressLayout(parsed) : null;
    const aad = Buffer.concat([magic, length, header]);
    const iv = await readExactly(handle, 12, aad.length);
    const tag = await readExactly(handle, 16, encryptedBytes - 16);
    return { aad, iv, tag, start: aad.length + 12, end: encryptedBytes - 17, encryptedBytes, layout,
      baselineSha256: parsed.baselineSha256, protectedBundleContentSha256: parsed.protectedBundleContentSha256 };
  } finally { await handle.close(); }
}

// Authenticate the whole ciphertext before opening any of its contents.
async function authenticateProgressFrame(file, frame, key, folder, maximumEncryptedBytes) {
  const { aad, iv, tag, start, end, layout } = frame;
  const compressed = path.join(folder, 'authenticated-pack.gz');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv, { authTagLength: 16 });
  decipher.setAAD(aad);
  decipher.setAuthTag(tag);
  const digest = layout ? crypto.createHash('sha256').update(aad).update(iv) : null;
  const streams = [createReadStream(file, { start, end }), boundedStream(maximumEncryptedBytes)];
  if (digest) streams.push(new Transform({ transform(chunk, _encoding, callback) {
    digest.update(chunk);
    callback(null, chunk);
  } }));
  try {
    await pipeline(...streams, decipher, boundedStream(maximumEncryptedBytes),
      createWriteStream(compressed, { flags: 'wx', mode: 0o600 }));
  } catch { fail('SNAPSHOT_AUTHENTICATION_FAILED'); }
  return { compressed, cipherSha256: digest ? digest.update(tag).digest('hex') : null };
}

async function unpackAuthenticatedProgress({ compressed, frame, folder, maximumPackBytes, pythonExecutable, lifetime }) {
  const { layout } = frame;
  const packPath = path.join(folder, PRIVATE_WEATHER_COMPONENT_PACK_FILE.relativePath);
  await fs.mkdir(path.dirname(packPath), { recursive: true, mode: 0o700 });
  const verifiedRoot = path.join(folder, 'verified');
  const unpackCore = () => {
    lifetime.packInvocation = unpackPrivateWeatherComponentPack({ restoredRoot: folder, outputRoot: verifiedRoot,
      conditions: {}, pythonExecutable, includeOperationalProgress: true });
    return lifetime.packInvocation;
  };
  const payload = layout ? path.join(folder, 'authenticated-payload') : packPath;
  const rawLimit = layout ? layout.coreBytes + layout.candidateBytes + layout.forecastBytes : maximumPackBytes;
  if (rawLimit > maximumPackBytes) fail('SIZE_LIMIT');
  await pipeline(createReadStream(compressed), createGunzip(), boundedStream(rawLimit),
    createWriteStream(payload, { flags: 'wx', mode: 0o600 }));
  const files = layout
    ? await splitAuthenticatedWeatherProgress({ file: payload, layout, corePath: packPath, verifiedRoot, lifetime, unpackCore })
    : await unpackCore();
  return { files, verifiedRoot, rawPackBytes: (await fs.stat(payload)).size };
}

function progressReadsClosed(lifetime) {
  return lifetime.closed && (lifetime.packInvocation === null || privateWeatherPackJsonReadsClosed(lifetime.packInvocation));
}

async function measureCompactRemainder(files, relativePaths, lifetime) {
  const wanted = new Set(relativePaths);
  const selected = files.filter(file => wanted.has(file.relativePath));
  if (selected.length !== relativePaths.length) fail('PROGRESS_PRESERVATION_UNPROVED');
  const inventory = selected.map(({ relativePath, bytes, sha256 }) => ({ relativePath, bytes, sha256 }));
  const header = Buffer.from(JSON.stringify(inventory) + '\n');
  async function* framed() {
    yield header;
    yield* compactWeatherProgressBytes(selected, lifetime);
  }
  let gzipBytes = 0;
  await pipeline(Readable.from(framed()), createGzip({ level: 1 }), new Writable({
    write(chunk, _encoding, callback) {
      gzipBytes += chunk.length;
      callback();
    },
  }));
  return { members: selected.length, originalBytes: selected.reduce((total, file) => total + file.bytes, 0),
    inventoryBytes: header.length, gzipBytes };
}

async function inspectProgressBytes({ root, base, repository, key, snapshotVersion, snapshotKey,
  maximumEncryptedBytes, maximumPackBytes, pythonExecutable, measureUnproved = false }, inspect) {
  let temporary = null;
  const lifetime = { closed: true, packInvocation: null };
  try {
    const checkedCipher = await checkedPath(root, WEATHER_PROGRESS_CIPHER_PATH,
      { optional: true, maximum: maximumEncryptedBytes });
    if (!checkedCipher) fail('SNAPSHOT_ABSENT');
    const frame = await readProgressFrame(checkedCipher, { base, repository, snapshotVersion, snapshotKey, maximumEncryptedBytes });
    temporary = await temporaryRoot();
    const { compressed, cipherSha256 } = await authenticateProgressFrame(checkedCipher, frame, key,
      temporary.folder, maximumEncryptedBytes);
    const { files, verifiedRoot, rawPackBytes } = await unpackAuthenticatedProgress({ compressed, frame,
      folder: temporary.folder, maximumPackBytes, pythonExecutable, lifetime });
    return await inspect({ root, files, verifiedRoot, temporaryDirectory: temporary.folder,
      ...(measureUnproved ? { measureRemainder: relativePaths => measureCompactRemainder(files, relativePaths, lifetime) } : {}),
      baselineSha256: frame.baselineSha256, protectedBundleContentSha256: frame.protectedBundleContentSha256,
      capacity: Object.freeze({ encryptedBytes: frame.encryptedBytes, compressedBytes: (await fs.stat(compressed)).size,
        rawPackBytes, fileCount: files.length, ...(cipherSha256 ? { cipherSha256 } : {}) }) });
  } finally {
    if (temporary && progressReadsClosed(lifetime)) {
      try { await temporary.cleanup(); }
      catch { fail('TEMPORARY_CLEANUP_FAILED'); }
    }
  }
}

// Read-only consumers may inspect verified bytes for the lifetime of the awaited callback.
// The default remains the legacy format and requires the installed protected base.
export async function withAuthenticatedWeatherProgress({
  repositoryRoot = process.cwd(), basePath,
  repository = process.env.GITHUB_REPOSITORY,
  encryptionKey = process.env.WEATHER_PROGRESS_ENCRYPTION_KEY,
  masterSecret = process.env.WEATHER_PROGRESS_MASTER_SECRET,
  pythonExecutable, snapshotVersion = 2, snapshotKey,
  maximumEncryptedBytes = MAX_CIPHER_BYTES,
  maximumPackBytes = snapshotVersion === 3 ? WEATHER_PROGRESS_COMPACT_MAX_BYTES : MAX_PACK_BYTES,
} = {}, inspect) {
  if (typeof inspect !== 'function') fail('INSPECTION_CALLBACK_REQUIRED');
  if (![2, 3].includes(snapshotVersion)) fail('ARGUMENT_INVALID');
  assertSnapshotKey(snapshotVersion, snapshotKey);
  const maximum = snapshotVersion === 3 ? WEATHER_PROGRESS_COMPACT_MAX_BYTES : MAX_PACK_BYTES;
  if (!Number.isSafeInteger(maximumEncryptedBytes) || maximumEncryptedBytes < 1024
    || maximumEncryptedBytes > MAX_CIPHER_BYTES || !Number.isSafeInteger(maximumPackBytes)
    || maximumPackBytes < 1024 || maximumPackBytes > maximum) fail('SIZE_BUDGET_INVALID');
  repoIdentity(repository);
  const root = await rootPath(repositoryRoot);
  if (typeof basePath !== 'string' || !basePath) fail('BASE_INVALID');
  const baselineFile = path.resolve(basePath);
  if (baselineFile === path.join(root, WEATHER_PROGRESS_CIPHER_PATH)) fail('BASE_INVALID');
  const key = keyBytes(encryptionKey, { masterSecret, repository });
  const base = await readBase(baselineFile, repository);
  if (await conditionsDigest(root) !== base.baselineSha256) fail('BASELINE_MISMATCH');
  return inspectProgressBytes({ root, base, repository, key, snapshotVersion, snapshotKey,
    maximumEncryptedBytes, maximumPackBytes, pythonExecutable }, async view => {
    if (await conditionsDigest(root) !== base.baselineSha256) fail('BASELINE_MISMATCH');
    const result = await inspect(view);
    if (await conditionsDigest(root) !== base.baselineSha256) fail('BASELINE_MISMATCH');
    return result;
  });
}

// Only for comparing an older hosted copy with authenticated retained inputs.
// This entrypoint never provides bytes or changes the working weather state.
export async function compareAuthenticatedCompactProgress({
  archiveRoot, snapshotKey,
  repository = process.env.GITHUB_REPOSITORY,
  encryptionKey = process.env.WEATHER_PROGRESS_ENCRYPTION_KEY,
  masterSecret = process.env.WEATHER_PROGRESS_MASTER_SECRET,
  pythonExecutable,
  measureUnproved = false,
} = {}, compare) {
  if (typeof compare !== 'function' || typeof archiveRoot !== 'string') fail('ARGUMENT_INVALID');
  repoIdentity(repository);
  assertSnapshotKey(3, snapshotKey);
  const root = await rootPath(archiveRoot);
  const key = keyBytes(encryptionKey, { masterSecret, repository });
  return inspectProgressBytes({ root, base: null, repository, key, snapshotVersion: 3, snapshotKey,
    maximumEncryptedBytes: MAX_CIPHER_BYTES, maximumPackBytes: WEATHER_PROGRESS_COMPACT_MAX_BYTES,
    pythonExecutable, measureUnproved },
  async ({ files, capacity, protectedBundleContentSha256, measureRemainder }) => {
    const members = files.map(({ relativePath, bytes, sha256 }) => ({ relativePath, bytes, sha256 }));
    const counts = await compare(members);
    if (!counts || counts.total !== members.length || !['identical', 'different', 'absent']
      .every(name => Number.isSafeInteger(counts[name]) && counts[name] >= 0)
      || counts.identical + counts.different + counts.absent !== counts.total) fail('PROGRESS_PRESERVATION_UNPROVED');
    const remaining = counts.different + counts.absent;
    let remainder;
    if (measureRemainder && remaining > 0) {
      if (!Array.isArray(counts.unprovedPaths) || counts.unprovedPaths.length !== remaining) {
        fail('PROGRESS_PRESERVATION_UNPROVED');
      }
      remainder = await measureRemainder(counts.unprovedPaths);
    }
    return Object.freeze({
      snapshotKey, originalBaselineBundle: protectedBundleContentSha256,
      cipherBytes: capacity.encryptedBytes, cipherSha256: capacity.cipherSha256,
      members: counts.total, identical: counts.identical, different: counts.different, absent: counts.absent,
      ...(remainder ? { remainder } : {}),
    });
  });
}

export async function installComponents(root, files, { renameImpl = fs.rename, rollbackRenameImpl = fs.rename } = {}) {
  const transaction = crypto.randomUUID();
  const staged = [];
  let committed = false;
  let rollbackFailed = false;
  try {
    // All files are already authenticated, unpacked, allowlisted and hashed.
    for (const file of files) {
      await checkedPath(root, file.relativePath, { optional: true });
      const destination = path.join(root, file.relativePath);
      await fs.mkdir(path.dirname(destination), { recursive: true, mode: 0o700 });
      await checkedPath(root, file.relativePath, { optional: true });
      const previousExists = Boolean(await fs.lstat(destination).catch(error => {
        if (error.code === 'ENOENT') return null;
        throw error;
      }));
      const row = { destination, temporary: `${destination}.progress-new-${transaction}`,
        previous: `${destination}.progress-previous-${transaction}`, previousExists, installed: false };
      staged.push(row);
      await fs.copyFile(file.sourcePath, row.temporary, fs.constants.COPYFILE_EXCL);
      if (previousExists) await fs.copyFile(destination, row.previous, fs.constants.COPYFILE_EXCL);
    }
    for (const row of staged) {
      await renameImpl(row.temporary, row.destination);
      row.installed = true;
    }
    committed = true;
  } catch {
    for (const row of [...staged].reverse()) {
      if (!row.installed) continue;
      try {
        if (row.previousExists) await rollbackRenameImpl(row.previous, row.destination);
        else await fs.unlink(row.destination);
      } catch { rollbackFailed = true; }
    }
    if (rollbackFailed) fail('ROLLBACK_FAILED');
    fail('INSTALL_REJECTED');
  } finally {
    for (const row of staged) {
      await fs.unlink(row.temporary).catch(() => {});
      // Never delete the only backup if restoring originals failed.
      if (committed || !rollbackFailed) await fs.unlink(row.previous).catch(() => {});
    }
  }
}

async function originalProgressInputSha256(file) {
  const hash = crypto.createHash('sha256');
  let bytes = 0;
  for await (const chunk of createReadStream(file)) {
    bytes += chunk.length;
    if (bytes > MAX_PACK_BYTES) fail('ORIGINAL_TARGET_INPUT_TOO_LARGE');
    hash.update(chunk);
  }
  return hash.digest('hex');
}

function originalProgressFreshness(report) {
  try {
    return classifyProductionTargetFreshness({
      target: report.productionReferenceAt,
      operationalRangeEnd: report.operationalRangeEndAt,
      maximumAgeMinutes: 90,
    });
  } catch { fail('ORIGINAL_TARGET_TIME_REJECTED'); }
}

async function assertOriginalProgressInputs(selection) {
  if (await originalProgressInputSha256(selection.candidatePath) !== selection.report.dmiCandidateSha256
    || await originalProgressInputSha256(selection.registryPath) !== selection.report.coastalPartsSha256
    || await conditionsDigest(selection.root) !== selection.report.baselineSha256) {
    fail('ORIGINAL_TARGET_INPUT_CHANGED');
  }
  originalProgressFreshness(selection.report);
}

async function selectOriginalProgressTarget({ root, files, verifiedRoot, temporaryDirectory, baselineSha256,
  productionReferenceAt,
  pythonExecutable = process.env.PYTHON ?? 'python' }) {
  const candidates = files.filter(file => file.relativePath === PRIVATE_WEATHER_COMPONENT_FILES.dmiCandidate);
  if (candidates.length !== 1) fail('ORIGINAL_TARGET_CANDIDATE_REQUIRED');
  const candidate = candidates[0];
  const candidatePath = await checkedPath(verifiedRoot, PRIVATE_WEATHER_COMPONENT_FILES.dmiCandidate);
  if (candidate.sourcePath !== candidatePath
    || await originalProgressInputSha256(candidatePath) !== candidate.sha256) {
    fail('ORIGINAL_TARGET_INPUT_CHANGED');
  }
  const registryPath = await checkedPath(root, 'data/live/coastal-parts-v2.json');
  const coastalPartsSha256 = await originalProgressInputSha256(registryPath);
  // Use the normal bounded decoder, including dictionary validation. Python
  // independently expands and validates the same authenticated whole file.
  const document = await readDmiBulkDocument(candidatePath, { expandSources: false });
  const ledger = document?.diagnostics?.currentOperationalLedger;
  const exactHour = value => typeof value === 'string'
    && /^\d{4}-\d{2}-\d{2}T\d{2}:00:00(?:\.000)?Z$/.test(value)
    && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().replace('.000Z', 'Z') === value.replace('.000Z', 'Z');
  if (!exactHour(ledger?.productionReferenceAt) || !exactHour(ledger?.operationalRangeEndAt)
    || !/^sha256:[0-9a-f]{64}$/.test(ledger?.targetRegistrySha256 ?? '')) {
    fail('ORIGINAL_TARGET_LEDGER_REQUIRED');
  }
  if (!exactHour(productionReferenceAt)
    || Date.parse(productionReferenceAt) !== Date.parse(ledger.productionReferenceAt)) {
    fail('ORIGINAL_TARGET_REFERENCE_MISMATCH');
  }
  const baselinePath = await checkedPath(root, CONDITIONS_PATH);
  const baselineConditions = JSON.parse(await fs.readFile(baselinePath, 'utf8'));
  if (!exactHour(baselineConditions?.productionReferenceAt)
    || Date.parse(ledger.productionReferenceAt) < Date.parse(baselineConditions.productionReferenceAt)) {
    fail('ORIGINAL_TARGET_BEFORE_BASELINE');
  }
  const report = {
    schemaVersion: 1, kind: 'AUTHENTICATED_DMI_PROGRESS_ORIGINAL_TARGET',
    productionReferenceAt: new Date(ledger.productionReferenceAt).toISOString(),
    operationalRangeEndAt: new Date(ledger.operationalRangeEndAt).toISOString(),
    baselineSha256, dmiCandidateSha256: candidate.sha256, coastalPartsSha256,
    targetRegistrySha256: ledger.targetRegistrySha256,
    productionAuthority: false, privatePayloadIncluded: false,
  };
  originalProgressFreshness(report);
  // Normal registry CLI re-derives the actual attestation and verifies the
  // complete availability ledger against current central targets. Never pass
  // --full-coast or substitute a caller's boolean/JSON validation result.
  await new Promise((resolve, reject) => {
    const child = spawn(pythonExecutable, [
      fileURLToPath(new URL('./build-copernicus-target-registry.py', import.meta.url)),
      '--targets', registryPath, '--dmi', candidatePath,
      '--at', report.productionReferenceAt,
      '--output', path.join(temporaryDirectory, 'original-target-registry.json'),
    ], { windowsHide: true, stdio: 'ignore', env: copernicusOfflineEnvironment() });
    let fault = null, closed = false, stopRequested = false;
    const stop = code => {
      if (closed) return;
      fault ??= code;
      clearTimeout(timer);
      if (!stopRequested) {
        stopRequested = true;
        try { if (child.pid) child.kill('SIGKILL'); } catch { /* Await close. */ }
      }
    };
    const timer = setTimeout(() => stop('ORIGINAL_TARGET_VALIDATION_TIMEOUT'), 180_000);
    child.once('error', () => stop('ORIGINAL_TARGET_VALIDATOR_UNAVAILABLE'));
    child.once('close', (code, signal) => {
      closed = true;
      clearTimeout(timer);
      if (fault || code !== 0 || signal !== null) {
        const error = new Error('ORIGINAL_TARGET_LEDGER_REJECTED');
        error.progressCode = fault ?? 'ORIGINAL_TARGET_LEDGER_REJECTED';
        reject(error);
      } else resolve();
    });
  });
  // The owned stage stays alive until the real child close event. No new
  // registry/ledger replaces an original, and nothing has been installed.
  const selection = { report, candidatePath, registryPath, root };
  await assertOriginalProgressInputs(selection);
  report.selectionSha256 = crypto.createHash('sha256').update(JSON.stringify(report)).digest('hex');
  return selection;
}

const retainedEpochOriginalReaders = new Set();
async function epochActiveAbsent(root) {
  if (await checkedPath(root, PRIVATE_WEATHER_COMPONENT_FILES.dmiActive, { optional: true })) fail('EPOCH_ACTIVE_DESTINATION_EXISTS');
}
async function epochProgressView(view, root, productionReferenceAt) {
  const { assertWeatherStateEpochInputViewForTarget } = await import('./lib/weather-state-epoch-input-view.mjs');
  const file = await checkedPath(root, 'data/live/coastal-parts-v2.json', { maximum: 32 * 1024 * 1024 });
  return assertWeatherStateEpochInputViewForTarget(view, {
    registry: JSON.parse(await fs.readFile(file, 'utf8')), targetReferenceAt: new Date(productionReferenceAt).toISOString() });
}
async function epochProgressFiles({ view, root, productionReferenceAt, originalRoot, files }) {
  const verified = await epochProgressView(view, root, productionReferenceAt);
  await epochActiveAbsent(root);
  const proof = verified.facts.originalFileDigests.find(row => row.relativePath === PRIVATE_WEATHER_COMPONENT_PACK_FILE.relativePath);
  if (!proof || !Number.isSafeInteger(proof.bytes) || proof.bytes < 1 || proof.bytes > MAX_PACK_BYTES
    || !SHA.test(proof.sha256)) fail('EPOCH_ORIGINAL_PACK_REQUIRED');
  const original = await rootPath(originalRoot);
  const file = await checkedPath(original, PRIVATE_WEATHER_COMPONENT_PACK_FILE.relativePath);
  const named = await fs.lstat(file);
  const handle = await fs.open(file, fsConstants.O_RDONLY | (fsConstants.O_NOFOLLOW ?? 0)), fd = handle.fd;
  const descriptorIdentity = ownFileDescriptorIdentity(fd);
  let first = null, descriptor;
  try {
    const start = await handle.stat();
    if (!start.isFile() || start.nlink !== 1 || start.size !== proof.bytes) fail('EPOCH_ORIGINAL_PACK_CHANGED');
    for (const key of ['dev','ino','mode','nlink','size','mtimeMs','ctimeMs'])
      if (start[key] !== named[key]) fail('EPOCH_ORIGINAL_PACK_CHANGED');
    const magic = Buffer.from('RR-WEATHER-COMPONENT-PACK-1\n');
    const prefix = await readExactly(handle, magic.length + 4, 0);
    if (!prefix.subarray(0, magic.length).equals(magic)) fail('EPOCH_ORIGINAL_PACK_CHANGED');
    const length = prefix.readUInt32BE(magic.length);
    if (length < 2 || length > 32 * 1024 * 1024 || magic.length + 4 + length > proof.bytes) fail('EPOCH_ORIGINAL_PACK_CHANGED');
    const manifest = JSON.parse((await readExactly(handle, length, prefix.length)).toString('utf8'));
    if (manifest.kind !== 'PRIVATE_WEATHER_COMPONENT_PACK' || manifest.schemaVersion !== 1 || !Array.isArray(manifest.files)) fail('EPOCH_ORIGINAL_PACK_CHANGED');
    const rows = manifest.files.filter(row => row.relativePath === PRIVATE_WEATHER_COMPONENT_FILES.dmiActive);
    if (rows.length > 1) fail('EPOCH_ORIGINAL_PACK_CHANGED');
    descriptor = rows[0] ?? null;
    if (descriptor && (!Number.isSafeInteger(descriptor.bytes) || descriptor.bytes < 1 || !SHA.test(descriptor.sha256))) fail('EPOCH_ORIGINAL_PACK_CHANGED');
    const hash = crypto.createHash('sha256');
    for (let position = 0; position < proof.bytes;) {
      const chunk = await readExactly(handle, Math.min(64 * 1024, proof.bytes - position), position);
      position += chunk.length; hash.update(chunk);
    }
    if (hash.digest('hex') !== proof.sha256) fail('EPOCH_ORIGINAL_PACK_CHANGED');
    if ((await handle.read(Buffer.alloc(1), 0, 1, proof.bytes)).bytesRead !== 0) fail('EPOCH_ORIGINAL_PACK_CHANGED');
    for (const current of [await handle.stat(), await fs.lstat(file)])
      for (const key of ['dev','ino','mode','nlink','size','mtimeMs','ctimeMs'])
        if (current[key] !== start[key]) fail('EPOCH_ORIGINAL_PACK_CHANGED');
  } catch (error) { first = { error }; }
  try { await handle.close(); } catch (error) { first ??= { error }; }
  if (!await ownedFileDescriptorClosed(fd, descriptorIdentity)) {
    retainedEpochOriginalReaders.add(handle);
    first ??= { error: Object.assign(new Error('EPOCH_ORIGINAL_PACK_CLOSE_UNPROVED'), { progressCode:'EPOCH_ORIGINAL_PACK_CLOSE_UNPROVED' }) };
  }
  if (first !== null) throw first.error;
  await epochProgressView(view, root, productionReferenceAt);
  for (const row of files) if (row.relativePath === PRIVATE_WEATHER_COMPONENT_FILES.dmiActive
    && (descriptor === null || row.bytes !== descriptor.bytes || row.sha256 !== descriptor.sha256))
    fail('EPOCH_ACTIVE_PROGRESS_REQUIRES_SEPARATE_ADMISSION');
  return files.filter(row => row.relativePath !== PRIVATE_WEATHER_COMPONENT_FILES.dmiActive);
}

// Typed cold-reentry scope only: no CLI flag, caller file list or JSON grant.
const retainedColdProgressReaders = new Set();
async function coldProgressFile(root, relativePath, {
  expected = null, maximum = MAX_PACK_BYTES, json = false, copyTo = null,
} = {}, lifetime) {
  if (![CONDITIONS_PATH, 'data/live/coastal-parts-v2.json', PRIVATE_WEATHER_COMPONENT_PACK_FILE.relativePath].includes(relativePath)
    || (expected !== null && (expected.relativePath !== relativePath
      || !Number.isSafeInteger(expected.bytes) || expected.bytes < 1 || expected.bytes > maximum
      || !SHA.test(expected.sha256)))) fail('COLD_PROGRESS_ORIGINAL_INVALID');
  const file = await checkedPath(root, relativePath, { maximum });
  const named = await fs.lstat(file, { bigint: true });
  const opened = [];
  const own = handle => {
    const row = { handle, fd: handle.fd, identity: ownFileDescriptorIdentity(handle.fd) };
    opened.push(row); return handle;
  };
  let first = null, result;
  try {
    const input = own(await fs.open(file, fsConstants.O_RDONLY | (fsConstants.O_NOFOLLOW ?? 0)));
    const start = await input.stat({ bigint: true });
    const fields = ['dev', 'ino', 'mode', 'nlink', 'size', 'mtimeNs', 'ctimeNs'];
    if (!start.isFile() || start.nlink !== 1n || start.size < 1n || start.size > BigInt(maximum)
      || fields.some(key => start[key] !== named[key])
      || (expected !== null && start.size !== BigInt(expected.bytes))) fail('COLD_PROGRESS_ORIGINAL_CHANGED');
    const bytes = Number(start.size), chunks = json ? [] : null;
    const output = copyTo === null ? null : own(await fs.open(copyTo, 'wx', 0o600));
    const hash = crypto.createHash('sha256');
    for (let position = 0; position < bytes;) {
      const chunk = await readExactly(input, Math.min(64 * 1024, bytes - position), position);
      position += chunk.length; hash.update(chunk);
      if (chunks) chunks.push(chunk);
      if (output) await output.writeFile(chunk);
    }
    if ((await input.read(Buffer.alloc(1), 0, 1, bytes)).bytesRead !== 0) fail('COLD_PROGRESS_ORIGINAL_CHANGED');
    const sha256 = hash.digest('hex');
    if (expected !== null && sha256 !== expected.sha256) fail('COLD_PROGRESS_ORIGINAL_CHANGED');
    await checkedPath(root, relativePath, { maximum });
    for (const current of [await input.stat({ bigint: true }), await fs.lstat(file, { bigint: true })])
      if (fields.some(key => current[key] !== start[key])) fail('COLD_PROGRESS_ORIGINAL_CHANGED');
    if (output) {
      await output.sync();
      const actual = await output.stat({ bigint: true });
      if (!actual.isFile() || actual.nlink !== 1n || actual.size !== start.size) fail('COLD_PROGRESS_COPY_CHANGED');
      const destination = await fs.lstat(copyTo, { bigint: true });
      if (fields.some(key => destination[key] !== actual[key])) fail('COLD_PROGRESS_COPY_CHANGED');
    }
    result = { bytes, sha256, ...(json ? { value: JSON.parse(Buffer.concat(chunks, bytes).toString('utf8')) } : {}) };
  } catch (error) { first = { error }; }
  for (const row of opened.reverse()) {
    try { await row.handle.close(); } catch (error) { first ??= { error }; }
    if (!await ownedFileDescriptorClosed(row.fd, row.identity)) {
      lifetime.closed = false;
      retainedColdProgressReaders.add(row.handle);
      first ??= { error: Object.assign(new Error('COLD_PROGRESS_CLOSE_UNPROVED'), { progressCode: 'COLD_PROGRESS_CLOSE_UNPROVED' }) };
    }
  }
  if (first !== null) throw first.error;
  return result;
}
async function coldProgressScope(capability, root, base, productionReferenceAt, lifetime) {
  const registry = await coldProgressFile(root, 'data/live/coastal-parts-v2.json',
    { maximum: 16 * 1024 * 1024, json: true }, lifetime);
  const { currentFamilyColdStartProgressUnionScope } = await import('./current-family-cold-start.mjs');
  const scope = currentFamilyColdStartProgressUnionScope(capability, {
    registry: registry.value, targetReferenceAt: new Date(productionReferenceAt).toISOString(),
  });
  if (!Object.isFrozen(scope) || scope.repositoryRoot !== root
    || scope.protectedBundleContentSha256 !== base.protectedBundleContentSha256
    || scope.registrySha256 !== 'sha256:' + registry.sha256
    || scope.targetReferenceAt !== new Date(productionReferenceAt).toISOString()
    || scope.conditionsFile?.relativePath !== CONDITIONS_PATH
    || scope.conditionsFile?.sha256 !== base.baselineSha256
    || scope.componentPackFile?.relativePath !== PRIVATE_WEATHER_COMPONENT_PACK_FILE.relativePath) {
    fail('COLD_PROGRESS_SCOPE_MISMATCH');
  }
  const conditions = await coldProgressFile(root, CONDITIONS_PATH,
    { expected: scope.conditionsFile, json: true }, lifetime);
  return { scope, conditions: conditions.value };
}

async function fixedProgressBytes(root) {
  let bytes = 0;
  for (const relative of PROGRESS_FIXED_PATHS) {
    const item = await observeFixedProgressFile(root, relative);
    if (item.status !== 'ABSENT' && item.status !== 'REGULAR_FILE') return null;
    bytes += item.bytes ?? 0;
  }
  return bytes;
}

export function weatherComponentProgressCache(options) {
  return runWeatherComponentProgressCache(options);
}

// Seal only. The terminal supervisor must own the source lease and physical
// deadline before invoking this path. No upload or canonical promotion here.
export function sealTerminalWeatherProgressStage(options) {
  return runWeatherComponentProgressCache({ ...options, mode: 'save' }, true);
}

async function runWeatherComponentProgressCache({
  mode, repositoryRoot = process.cwd(), basePath,
  protectedBundleSha256,
  repository = process.env.GITHUB_REPOSITORY,
  encryptionKey = process.env.WEATHER_PROGRESS_ENCRYPTION_KEY,
  masterSecret = process.env.WEATHER_PROGRESS_MASTER_SECRET,
  productionReferenceAt = process.env.RAVRADAR_PRODUCTION_TARGET_HOUR,
  resumeOriginalTarget = false,
  stateEpochInputView = null, epochOriginalRoot = null,
  currentFamilyColdStartCapability = null,
  pythonExecutable, renameImpl, rollbackRenameImpl,
  maximumEncryptedBytes = MAX_CIPHER_BYTES,
  compactThresholdBytes = MAX_PACK_BYTES,
  snapshotVersion = 2, snapshotKey,
} = {}, terminalStage = false) {
  let temporary = null;
  let packInvocation = null;
  let unionInvocation = null;
  const coldLifetime = { closed: true };
  const compactLifetime = { closed: true, packInvocation: null };
  let coldPackInvocation = null;
  let cipherTemporary = null;
  let restoreInstalled = false;
  let saveObservationRoot = null;
  try {
    if (!['capture-base', 'save', 'restore'].includes(mode)) fail('MODE_INVALID');
    if (typeof resumeOriginalTarget !== 'boolean' || (resumeOriginalTarget && mode !== 'restore')) fail('ARGUMENT_INVALID');
    if (![2, 3].includes(snapshotVersion) || (snapshotVersion === 3 && (mode === 'capture-base'
      || resumeOriginalTarget || stateEpochInputView !== null || currentFamilyColdStartCapability !== null))) fail('ARGUMENT_INVALID');
    assertSnapshotKey(snapshotVersion, snapshotKey);
    if (currentFamilyColdStartCapability !== null
      && (mode !== 'restore' || !resumeOriginalTarget || stateEpochInputView !== null || epochOriginalRoot !== null)) fail('ARGUMENT_INVALID');
    if (stateEpochInputView !== null) {
      if (mode !== 'restore' || !resumeOriginalTarget || typeof epochOriginalRoot !== 'string') fail('ARGUMENT_INVALID');
      const { assertWeatherStateEpochInputView } = await import('./lib/weather-state-epoch-input-view.mjs');
      const view = assertWeatherStateEpochInputView(stateEpochInputView);
      if (view.targetReferenceAt !== new Date(productionReferenceAt).toISOString()) fail('ORIGINAL_TARGET_MISMATCH');
    } else if (epochOriginalRoot !== null) fail('ARGUMENT_INVALID');
    repoIdentity(repository);
    const root = await rootPath(repositoryRoot);
    if (typeof basePath !== 'string' || !basePath) fail('BASE_INVALID');
    const baselineFile = path.resolve(basePath);
    if (baselineFile === path.join(root, WEATHER_PROGRESS_CIPHER_PATH)) fail('BASE_INVALID');
    if (mode === 'capture-base') {
      // Caller MUST invoke only after a successful protected-runtime install.
      if (!SHA.test(protectedBundleSha256 ?? '')) fail('PROTECTED_BUNDLE_IDENTITY_REQUIRED');
      const baselineSha256 = await conditionsDigest(root);
      await fs.writeFile(baselineFile, `${JSON.stringify({ kind: PURPOSE, schemaVersion: 1, repository, baselineSha256,
        protectedBundleContentSha256: protectedBundleSha256 })}\n`, { flag: 'wx', mode: 0o600 });
      return status('BASE_CAPTURED', 'BASE_CAPTURED', { captured: true });
    }
    const key = keyBytes(encryptionKey, { masterSecret, repository });
    const base = await readBase(baselineFile, repository);
    const coldBinding = currentFamilyColdStartCapability === null ? null
      : await coldProgressScope(currentFamilyColdStartCapability, root, base, productionReferenceAt, coldLifetime);
    const stage = terminalStage ? await openTerminalSealStage(root) : null;
    const cipherRoot = stage?.root ?? root;
    const cipherPath = path.join(cipherRoot, WEATHER_PROGRESS_CIPHER_PATH);
    if (mode === 'save') {
      if (!Number.isSafeInteger(maximumEncryptedBytes) || maximumEncryptedBytes < 1024
        || maximumEncryptedBytes > MAX_CIPHER_BYTES) fail('SIZE_BUDGET_INVALID');
      temporary = await temporaryRoot();
      saveObservationRoot = await observationRoot(root);
      const buildPack = inputRoot => {
        packInvocation = buildPrivateWeatherComponentPack({
          repositoryRoot: inputRoot, outputRoot: temporary.folder, conditions: {}, pythonExecutable,
          includeOperationalProgress: true,
        });
        return packInvocation;
      };
      let pack, layout, members, sourceView;
      // Callers may lower the compact transition for a bounded fixture. The
      // actual component and archive size ceilings are enforced independently.
      if (!Number.isSafeInteger(compactThresholdBytes) || compactThresholdBytes < 4096
        || compactThresholdBytes > MAX_PACK_BYTES) fail('SIZE_BUDGET_INVALID');
      let compact = snapshotVersion === 3 && (await fixedProgressBytes(root)) > compactThresholdBytes;
      if (!compact) {
        try { pack = await buildPack(root); }
        catch (error) {
          const limit = privateWeatherPackSizeFailure(error)?.limit;
          if (snapshotVersion !== 3 || !['SOURCE_BYTES', 'RAW_PACK_BYTES'].includes(limit)
            || !privateWeatherPackJsonReadsClosed(packInvocation)) throw error;
          compact = true;
        }
      }
      if (compact) {
        const sourceRoot = path.join(temporary.folder, 'component-source');
        await fs.mkdir(sourceRoot, { mode: 0o700 });
        sourceView = await stageOperationalWeatherProgressPackSource({
          sourceRoot: root, shadowRoot: sourceRoot, omittedDmiSidecars: WEATHER_PROGRESS_SIDECARS,
        });
        pack = await buildPack(sourceRoot);
        const core = pack ? { sourcePath: pack.sourcePath, bytes: (await fs.stat(pack.sourcePath)).size } : null;
        const [candidate, forecast] = WEATHER_PROGRESS_SIDECARS
          .map(relative => sourceView.sidecars.find(file => file.relativePath === relative));
        layout = weatherProgressLayout({
          coreBytes: core?.bytes ?? 0, candidateBytes: candidate?.bytes ?? 0, forecastBytes: forecast?.bytes ?? 0,
        });
        members = [core, candidate, forecast].filter(Boolean);
      }
      if (!pack && !layout) return status('SKIPPED', 'NO_COMPONENT_PROGRESS');
      if (stage) await stage.assertCurrent();
      else {
        await checkedPath(root, WEATHER_PROGRESS_CIPHER_PATH, { optional: true, maximum: MAX_CIPHER_BYTES });
        await fs.mkdir(path.dirname(cipherPath), { recursive: true, mode: 0o700 });
        await checkedPath(root, WEATHER_PROGRESS_CIPHER_PATH, { optional: true, maximum: MAX_CIPHER_BYTES });
      }
      const header = Buffer.from(JSON.stringify({ kind: PURPOSE, schemaVersion: layout ? 2 : 1, repository,
        baselineSha256: base.baselineSha256, protectedBundleContentSha256: base.protectedBundleContentSha256,
        ...(layout ? { cacheKey: snapshotKey, ...layout } : {}),
      }));
      const length = Buffer.alloc(4);
      length.writeUInt32BE(header.length);
      const aad = Buffer.concat([layout ? COMPACT_MAGIC : MAGIC, length, header]);
      const iv = crypto.randomBytes(12);
      const cipher = crypto.createCipheriv('aes-256-gcm', key, iv, { authTagLength: 16 });
      cipher.setAAD(aad);
      cipherTemporary = `${cipherPath}.new-${crypto.randomUUID()}`;
      const prefix = Buffer.concat([aad, iv]);
      await fs.writeFile(cipherTemporary, prefix, { flag: 'wx', mode: 0o600 });
      const digest = stage ? crypto.createHash('sha256').update(prefix) : null;
      const payload = layout
        ? Readable.from(compactWeatherProgressBytes(members, compactLifetime))
        : createReadStream(pack.sourcePath);
      const streams = [payload, boundedStream(layout ? WEATHER_PROGRESS_COMPACT_MAX_BYTES : MAX_PACK_BYTES),
        layout ? createGzip({ level: 1 }) : createGzip(),
        boundedStream(maximumEncryptedBytes - prefix.length - 16), cipher];
      if (digest) streams.push(new Transform({ transform(chunk, _encoding, callback) {
        digest.update(chunk);
        callback(null, chunk);
      } }));
      streams.push(createWriteStream(cipherTemporary, { flags: 'a', mode: 0o600 }));
      await pipeline(...streams);
      await fs.appendFile(cipherTemporary, cipher.getAuthTag());
      const encryptedBytes = (await fs.stat(cipherTemporary)).size;
      if (encryptedBytes > maximumEncryptedBytes) fail('SIZE_LIMIT');
      // Flush the complete owned ciphertext (including the authentication tag)
      // before replacing the previous snapshot. This does not prove directory
      // crash durability, Actions upload, or survival of a lost runner.
      const cipherHandle = await fs.open(cipherTemporary, 'r+');
      let flushFailure = null;
      try { await cipherHandle.sync(); }
      catch { flushFailure = 'CIPHER_SYNC_FAILED'; }
      try { await cipherHandle.close(); }
      catch { flushFailure ??= 'CIPHER_CLOSE_FAILED'; }
      if (flushFailure !== null) fail(flushFailure);
      if (sourceView) await sourceView.assertCurrent();
      if (stage) {
        await stage.assertCurrent();
        // Publish a closed staged member exactly once without replacement.
        await fs.link(cipherTemporary, cipherPath);
        await fs.unlink(cipherTemporary);
        cipherTemporary = null;
        return status('STAGED', 'ENCRYPTED_PROGRESS_STAGED', { staged: true, encryptedBytes,
          sha256: digest.update(cipher.getAuthTag()).digest('hex'), ...(layout ? { snapshotVersion: 3 } : {}) });
      }
      await fs.rename(cipherTemporary, cipherPath);
      cipherTemporary = null;
      return status('SAVED', 'ENCRYPTED_PROGRESS_SAVED', {
        saved: true, encryptedBytes, ...(layout ? { snapshotVersion: 3 } : {}),
      });
    }

    if (await conditionsDigest(root) !== base.baselineSha256) fail('BASELINE_MISMATCH');
    const checkedCipher = await checkedPath(root, WEATHER_PROGRESS_CIPHER_PATH, { optional: true, maximum: MAX_CIPHER_BYTES });
    if (!checkedCipher) return status('CACHE_MISS', 'SNAPSHOT_ABSENT');
    const frame = await readProgressFrame(checkedCipher, { base, repository, snapshotVersion, snapshotKey,
      maximumEncryptedBytes: MAX_CIPHER_BYTES });
    temporary = await temporaryRoot();
    const { compressed } = await authenticateProgressFrame(checkedCipher, frame, key, temporary.folder, MAX_CIPHER_BYTES);
    const { files: authenticatedFiles } = await unpackAuthenticatedProgress({ compressed, frame, folder: temporary.folder,
      maximumPackBytes: snapshotVersion === 3 ? WEATHER_PROGRESS_COMPACT_MAX_BYTES : MAX_PACK_BYTES,
      pythonExecutable, lifetime: compactLifetime });
    const files = stateEpochInputView === null ? authenticatedFiles : await epochProgressFiles({
      view: stateEpochInputView, root, productionReferenceAt, originalRoot: epochOriginalRoot, files: authenticatedFiles });
    // Reconfirm after the potentially slower CP-original validation.
    if (await conditionsDigest(root) !== base.baselineSha256) fail('BASELINE_MISMATCH');
    const originalTarget = resumeOriginalTarget ? await selectOriginalProgressTarget({
      root, files, verifiedRoot: path.join(temporary.folder, 'verified'),
      temporaryDirectory: temporary.folder, baselineSha256: base.baselineSha256,
      productionReferenceAt, pythonExecutable,
    }) : null;
    if (stateEpochInputView !== null) await epochActiveAbsent(root);
    let coldCompleteFiles = null;
    if (coldBinding !== null) {
      // Verify/copy the WHOLE original pack before the normal unpack. Only its
      // two OLD CURRENT donor descriptors are omitted from the later union.
      const originalRoot = path.join(temporary.folder, 'cold-protected-original');
      const originalPack = path.join(originalRoot, PRIVATE_WEATHER_COMPONENT_PACK_FILE.relativePath);
      await fs.mkdir(originalRoot, { mode: 0o700 });
      await fs.mkdir(path.dirname(originalPack), { mode: 0o700 });
      await coldProgressFile(root, PRIVATE_WEATHER_COMPONENT_PACK_FILE.relativePath,
        { expected: coldBinding.scope.componentPackFile, copyTo: originalPack }, coldLifetime);
      coldPackInvocation = unpackPrivateWeatherComponentPack({ restoredRoot: originalRoot,
        outputRoot: path.join(temporary.folder, 'cold-protected-verified'),
        conditions: coldBinding.conditions, pythonExecutable });
      const complete = await coldPackInvocation;
      await coldProgressFile(originalRoot, PRIVATE_WEATHER_COMPONENT_PACK_FILE.relativePath,
        { expected: coldBinding.scope.componentPackFile }, coldLifetime);
      coldCompleteFiles = complete.filter(file =>
        file.relativePath !== PRIVATE_WEATHER_COMPONENT_FILES.copernicusCurrentDonorBank
        && file.relativePath !== PRIVATE_WEATHER_COMPONENT_FILES.openMeteoCurrentDonorBank);
    }
    let reconciled;
    try {
      unionInvocation = mergeVerifiedProtectedProgressComponents({
        root, progressFiles: files, progressVerifiedRoot: path.join(temporary.folder, 'verified'),
        temporaryDirectory: temporary.folder,
        productionReferenceAt, pythonExecutable,
        ...(coldCompleteFiles === null ? {} : { completeFiles: coldCompleteFiles }),
      });
      reconciled = await unionInvocation;
    } catch (error) {
      return status('RESTORE_REPAIR_REQUIRED', 'PROTECTED_PROGRESS_UNION_FAILED', {
        requiresProtectedRestore: true, unionFailureCode: protectedProgressUnionFailureCode(error),
      });
    }
    if (await conditionsDigest(root) !== base.baselineSha256) fail('BASELINE_MISMATCH');
    if (originalTarget) await assertOriginalProgressInputs(originalTarget);
    if (stateEpochInputView !== null) {
      await epochProgressView(stateEpochInputView, root, productionReferenceAt);
      await epochActiveAbsent(root);
    }
    if (coldBinding !== null) {
      await coldProgressScope(currentFamilyColdStartCapability, root, base, productionReferenceAt, coldLifetime);
      await coldProgressFile(root, PRIVATE_WEATHER_COMPONENT_PACK_FILE.relativePath,
        { expected: coldBinding.scope.componentPackFile }, coldLifetime);
    }
    await installComponents(root, reconciled.files, { renameImpl, rollbackRenameImpl });
    restoreInstalled = true;
    if (stateEpochInputView !== null) await epochActiveAbsent(root);
    // Installation has changed working inputs. Finish baseline verification
    // and cleanup before success; a late failure is no untouched cache miss.
    if (await conditionsDigest(root) !== base.baselineSha256) fail('BASELINE_MISMATCH');
    const installedTemporary = temporary;
    temporary = null; // One cleanup attempt; failure is reported below.
    try { await installedTemporary.cleanup(); }
    catch { fail('TEMPORARY_CLEANUP_FAILED'); }
    return status('RESTORED', 'ENCRYPTED_PROGRESS_RESTORED', {
      restored: true, fileCount: reconciled.files.length,
      protectedOpenMeteoRecordsRecovered: reconciled.openMeteoAdded,
      protectedCopernicusBankMerged: reconciled.copernicusMerged,
      protectedCurrentDonorBanksMerged: reconciled.currentDonorMerged,
      dmiProgress: reconciled.dmiProgress,
      ...(originalTarget ? {
        restoredProductionReferenceAt: originalTarget.report.productionReferenceAt,
        restoredOriginalTargetSha256: originalTarget.report.selectionSha256,
      } : {}),
    });
  } catch (error) {
    const code = error?.progressCode
      ?? (mode === 'save' && SAFE_PACK_ERROR_CODES.has(error?.message) ? error.message : null)
      ?? (mode === 'capture-base' ? 'BASE_UNAVAILABLE' : 'PROGRESS_UNAVAILABLE');
    const sizeLimitGuard = mode === 'save' && code === 'WEATHER_PACK_SIZE_LIMIT'
      ? privateWeatherPackSizeFailure(error) : null;
    return restoreInstalled || ['ROLLBACK_FAILED', 'PROTECTED_PROGRESS_UNION_FAILED'].includes(code)
      ? status('RESTORE_REPAIR_REQUIRED', code, { requiresProtectedRestore: true })
      : status('CACHE_MISS', code, mode === 'save' && code === 'WEATHER_PACK_SIZE_LIMIT'
        ? { ...(sizeLimitGuard ? { sizeLimitGuard } : {}),
            postFailureObservation: await postFailureFixedFileObservation(saveObservationRoot, packInvocation) } : {});
  } finally {
    if (cipherTemporary) await fs.unlink(cipherTemporary).catch(() => {});
    // Preserve earlier primary errors, especially failed rollback/union,
    // even when their best-effort temporary cleanup also fails.
    if (temporary && coldLifetime.closed && progressReadsClosed(compactLifetime)
      && (coldPackInvocation === null || privateWeatherPackJsonReadsClosed(coldPackInvocation))
      && (packInvocation === null || privateWeatherPackJsonReadsClosed(packInvocation))
      && (unionInvocation === null || protectedProgressPackJsonReadsClosed(unionInvocation))) {
      await temporary.cleanup().catch(() => {});
    }
  }
}

const DIRECT_CALL = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (DIRECT_CALL && process.argv[2] === '--seal-terminal-stage') {
  try {
    const { GITHUB_OUTPUT: output, RUNNER_TEMP: runnerTemp } = process.env;
    if (process.platform !== 'linux' || process.versions.node.split('.')[0] !== '22' || process.argv.length !== 3
      || !runnerTemp || !path.isAbsolute(runnerTemp) || !output || path.basename(output) !== 'GITHUB_OUTPUT'
      || path.dirname(path.dirname(output)) !== runnerTemp
      || !/^rr-weather-provider-[a-zA-Z0-9_]+$/.test(path.basename(path.dirname(output)))) fail('ARGUMENT_INVALID');
    const result = await sealTerminalWeatherProgressStage({
      repositoryRoot: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
      basePath: path.join(runnerTemp, 'weather-progress-base.json'),
      snapshotVersion: 3, snapshotKey: compactSnapshotKey(),
    });
    if (!result.staged) fail('TERMINAL_STAGE_UNAVAILABLE');
    const destination = await fs.open(output, fsConstants.O_WRONLY | fsConstants.O_APPEND | fsConstants.O_NOFOLLOW);
    try {
      const version = result.snapshotVersion === 3 ? 'terminal_stage_version=3\n' : '';
      await destination.writeFile(version + `terminal_stage_sha256=${result.sha256}\nterminal_stage_bytes=${result.encryptedBytes}\n`);
    } finally {
      await destination.close();
    }
  } catch {
    console.error('WEATHER_PROGRESS_TERMINAL_STAGE_REFUSED');
    process.exitCode = 1;
  }
} else if (DIRECT_CALL) {
  try {
    const args = process.argv.slice(2);
    const mode = args.shift();
    const values = {};
    while (args.length) {
      const key = args.shift();
      if (!['--root', '--base', '--report', '--protected-bundle-sha256', '--resume-original-target', '--snapshot-version', '--snapshot-key'].includes(key) || !args.length || values[key]) fail('ARGUMENT_INVALID');
      values[key] = args.shift();
    }
    if (!values['--base'] || !values['--report']) fail('ARGUMENT_INVALID');
    if (mode !== 'capture-base' && values['--protected-bundle-sha256']) fail('ARGUMENT_INVALID');
    if (Object.hasOwn(values, '--resume-original-target')
      && (mode !== 'restore' || !['true', 'false'].includes(values['--resume-original-target']))) fail('ARGUMENT_INVALID');
    const requestedVersion = values['--snapshot-version'];
    if (requestedVersion !== undefined
      && (!['save', 'restore'].includes(mode) || !['2', '3'].includes(requestedVersion))) fail('ARGUMENT_INVALID');
    const snapshotVersion = requestedVersion === '3' ? 3 : 2;
    if (mode !== 'restore' && Object.hasOwn(values, '--snapshot-key')) fail('ARGUMENT_INVALID');
    const snapshotKey = mode === 'save' && snapshotVersion === 3 ? compactSnapshotKey() : values['--snapshot-key'];
    const resumeOriginalTarget = values['--resume-original-target'] === 'true';
    const result = await weatherComponentProgressCache({ mode, repositoryRoot: values['--root'], basePath: values['--base'],
      protectedBundleSha256: values['--protected-bundle-sha256'], resumeOriginalTarget, snapshotVersion, snapshotKey });
    await fs.writeFile(path.resolve(values['--report']), `${JSON.stringify(result, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
    console.log(JSON.stringify(result));
    // Ordinary misses never fail a deployment. A failed rollback requires
    // reinstalling the protected baseline before weather files are consumed.
    if (result.requiresProtectedRestore) process.exitCode = 2;
    else if (resumeOriginalTarget && result.restored !== true) process.exitCode = 1;
  } catch {
    console.error('WEATHER_PROGRESS_CACHE_REPORT_UNAVAILABLE');
    process.exitCode = 1;
  }
}
