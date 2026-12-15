import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { collectPublishedRawCurrentCaptureUnion } from './lib/committed-raw-current-capture-union.mjs';
import { rawRotationPairDigest } from './lib/raw-rotation-handoff.mjs';
import { verifySavedRawCaptureCoverage } from './lib/verify-saved-raw-capture-coverage.mjs';
import { readPublishedRawRotationInputs, readPublishedProgressPreservationInputs } from './read-published-raw-rotation-runtime.mjs';
import { compareAuthenticatedCompactProgress, WEATHER_PROGRESS_CIPHER_PATH } from './weather-component-progress-cache.mjs';
import { projectCompactProgressPreservation } from './lib/verified-compact-progress-rotation.mjs';
import { compactProgressArchiveForCopy, LEGACY_COMPACT_PROGRESS_ARCHIVE,
  legacyCompactProgressNeedsCompletion, preserveLegacyCompactProgress } from './lib/legacy-compact-weather-progress.mjs';
import { createLegacyCompactProgressR2, createPrivateWeatherUploadReservationR2, PRIVATE_WEATHER_PUBLICATION_POLICY,
  PRIVATE_WEATHER_UPLOAD_RESERVATION_BYTES, readCompactProgressArchiveReservationBytes, readPrivateWeatherArchiveUploadReservationBytes }
  from './lib/operational-evidence-r2-slots.mjs';
import { PROTECTED_PRIVATE_RUNTIME_POLICY } from './protected-private-production-runtime.mjs';
import { RETIREMENT_MARKER_BYTES } from './lib/private-weather-runtime-retirement.mjs';
import { readRawRotationGithubMetadata } from './retire-verified-raw-caches.mjs';

const SHA256 = /^[a-f0-9]{64}$/;
const HEAD = /^[a-f0-9]{40}$/;
const RUN = /^[1-9][0-9]{0,19}$/;
const HOUR = /^\d{4}-\d\d-\d\dT\d\d:00:00Z$/;
const digest = data => createHash('sha256').update(data).digest('hex');

function requireProof(condition) {
  if (!condition) throw new Error('DMI_RAW_POST_PUBLISH_PROOF_REFUSED');
}

function validateSavedInventory(value) {
  requireProof(value && Object.keys(value).length === 2
    && Number.isSafeInteger(value.cacheId) && value.cacheId > 0
    && SHA256.test(value.inventorySha256 ?? ''));
  return value;
}

export function projectPostPublishSavedRawHandoff({ scope, plan, published, savedInventory, coverage }) {
  validateSavedInventory(savedInventory);
  const { runId, runAttempt, sourceHead, targetReferenceAt } = scope;
  const target = Date.parse(targetReferenceAt ?? '');
  requireProof(RUN.test(runId ?? '') && runAttempt === '1' && HEAD.test(sourceHead ?? '')
    && HOUR.test(targetReferenceAt ?? '') && Number.isFinite(target)
    && new Date(target).toISOString() === plan?.boundary?.productionReferenceAt
    && published?.bSourceHead === sourceHead
    && plan?.schemaVersion === 1 && plan.kind === 'PUBLISHED_ORDINARY_RAW_CAPTURE_UNION'
    && Array.isArray(plan.captures) && plan.captures.length <= 4096);
  requireProof(coverage && Object.keys(coverage).length === 4
    && coverage.cacheId === savedInventory.cacheId && coverage.inventorySha256 === savedInventory.inventorySha256
    && coverage.verifiedCaptureCount === plan.captures.length
    && coverage.capturePlanSha256 === digest(JSON.stringify(plan)));
  return {
    schemaVersion: 1, kind: 'DMI_RAW_SAVED_COVERAGE_HANDOFF_V1',
    runId, runAttempt, sourceHead, targetReferenceAt,
    savedCacheId: coverage.cacheId, inventorySha256: coverage.inventorySha256,
    capturePlanSha256: coverage.capturePlanSha256,
    protectedPairSha256: rawRotationPairDigest({ ...plan.boundary, ...published }),
    verifiedCaptureCount: coverage.verifiedCaptureCount,
  };
}

async function main(env) {
  const saved = env.RAW_SAVED_INVENTORY;
  requireProof(typeof saved === 'string' && Buffer.byteLength(saved) <= 256
    && path.isAbsolute(env.GITHUB_OUTPUT ?? '') && path.isAbsolute(env.RUNNER_TEMP ?? '')
    && await fs.realpath(env.RUNNER_TEMP) === env.RUNNER_TEMP);
  const savedInventory = validateSavedInventory(JSON.parse(saved));
  const view = await readPublishedRawRotationInputs();
  const plan = await collectPublishedRawCurrentCaptureUnion(view);
  const coverage = await verifySavedRawCaptureCoverage({ plan, savedInventory });
  const scope = { runId: env.GITHUB_RUN_ID, runAttempt: env.GITHUB_RUN_ATTEMPT,
    sourceHead: env.GITHUB_SHA, targetReferenceAt: env.RAVRADAR_PRODUCTION_TARGET_HOUR };
  const handoff = projectPostPublishSavedRawHandoff({ scope, plan, published: view.published, savedInventory, coverage });
  const bytes = Buffer.from(JSON.stringify(handoff));
  requireProof(bytes.length <= 1024);
  const directory = path.join(env.RUNNER_TEMP, 'ravradar-raw-after-publish');
  await fs.mkdir(directory, { mode: 0o700 });
  await fs.writeFile(path.join(directory, 'coverage.json'), bytes, { flag: 'wx', mode: 0o600 });
  await fs.appendFile(env.GITHUB_OUTPUT, 'raw_post_publish_proof=true\n');
  console.log('DMI_RAW_POST_PUBLISH_PROOF_COMPLETE');
}

async function preserveHistoricalArchive({ profile, archive, archiveRoot, comparison, view, scope, env }) {
  requireProof(env.GITHUB_TOKEN && env.GITHUB_API_URL === 'https://api.github.com'
    && comparison.snapshotKey === profile.snapshotKey && comparison.cipherBytes <= profile.maxCipherBytes
    && (profile !== LEGACY_COMPACT_PROGRESS_ARCHIVE || comparison.cipherBytes === LEGACY_COMPACT_PROGRESS_CIPHER_BYTES));
  const verifyMain = async () => {
    const ref = await readRawRotationGithubMetadata('/repos/' + env.GITHUB_REPOSITORY + '/git/ref/heads/main',
      env.GITHUB_TOKEN);
    requireProof(ref?.ref === 'refs/heads/main' && ref.object?.sha === scope.sourceHead);
  };
  const cipherPath = path.join(archiveRoot, WEATHER_PROGRESS_CIPHER_PATH);
  const info = await fs.lstat(cipherPath);
  requireProof(await fs.realpath(cipherPath) === cipherPath && info.isFile() && info.nlink === 1
    && info.size === comparison.cipherBytes);
  const cipher = await fs.readFile(cipherPath);
  await verifyMain();
  await view.verify();
  const preserved = await preserveLegacyCompactProgress({ profile, cipher, comparison, archive, reserveCapacity: async bytes => {
    const usage = await archive.bucketUsage();
    const reservation = createPrivateWeatherUploadReservationR2();
    const carried = await readPrivateWeatherArchiveUploadReservationBytes(reservation)
      + await readCompactProgressArchiveReservationBytes(undefined, profile);
    const { bucketCeilingBytes, reserveBytes } = PRIVATE_WEATHER_PUBLICATION_POLICY;
    // At most one part can be physically present before its catalog update.
    // During that gap ordinary writers count it both in stock and in reserve.
    const neededBytes = usage.usedBytes + carried + bytes + reserveBytes + RETIREMENT_MARKER_BYTES
      + 2 * PRIVATE_WEATHER_UPLOAD_RESERVATION_BYTES
      + PROTECTED_PRIVATE_RUNTIME_POLICY.maximumArchivePartBytes
      + PROTECTED_PRIVATE_RUNTIME_POLICY.maximumArchiveAggregateBytes;
    const admitted = neededBytes <= bucketCeilingBytes;
    console.log(profile.diagnosticPrefix + '_R2_ADMISSION '
      + JSON.stringify({ status: admitted ? 'ADMIT' : 'HOLD', usedBytes: usage.usedBytes, neededBytes, bucketCeilingBytes }));
    requireProof(admitted);
  } });
  await verifyMain();
  await view.verify();
  console.log(profile.diagnosticPrefix + '_R2_READBACK_VERIFIED');
  return preserved;
}

async function compareCompactProgress(env, retireNewer = false) {
  const rawPlan = env.RAVRADAR_COMPACT_READBACK_PLAN ?? '';
  requireProof(Buffer.byteLength(rawPlan) > 0 && Buffer.byteLength(rawPlan) <= 1024
    && path.isAbsolute(env.RUNNER_TEMP ?? '') && await fs.realpath(env.RUNNER_TEMP) === env.RUNNER_TEMP
    && path.isAbsolute(env.GITHUB_OUTPUT ?? ''));
  const plan = JSON.parse(rawPlan);
  requireProof(plan.status === 'READ_EXACT' && typeof plan.older?.key === 'string' && plan.keeper);
  const copy = retireNewer ? plan.keeper : plan.older;
  requireProof(/^weather-private-progress-encrypted-v3-Linux-main-[1-9][0-9]*-[1-9][0-9]*$/.test(copy.key ?? ''));
  const profile = compactProgressArchiveForCopy(copy);
  if (retireNewer) requireProof(profile === null);
  const view = await readPublishedProgressPreservationInputs();
  const legacy = profile === LEGACY_COMPACT_PROGRESS_ARCHIVE;
  const compactArchiveRetentionClear = profile !== null && !legacy
    && env.RAVRADAR_COMPACT_ARCHIVE_PROVEN_KEY === profile.snapshotKey;
  let routes;
  const archiveRoot = path.join(env.RUNNER_TEMP, 'ravradar-compact-retirement-archive', copy.key);
  const comparison = await compareAuthenticatedCompactProgress({
    archiveRoot, snapshotKey: copy.key,
    masterSecret: env.SUPABASE_SERVICE_ROLE_KEY, measureUnproved: !retireNewer && !legacy && !compactArchiveRetentionClear,
  }, async members => {
    let unprovedPaths;
    const counts = await view.compareProgressMembers(members, (summary, paths) => {
      routes = summary;
      unprovedPaths = paths;
    });
    return { ...counts, unprovedPaths };
  });
  const scope = { runId: env.GITHUB_RUN_ID, runAttempt: env.GITHUB_RUN_ATTEMPT, sourceHead: env.GITHUB_SHA,
    targetReferenceAt: env.RAVRADAR_PRODUCTION_TARGET_HOUR };
  const pairSha256 = rawRotationPairDigest({ ...view.boundary, ...view.published });
  let receipt = projectCompactProgressPreservation({ scope, plan, comparison, pairSha256, retireNewer });
  if (profile) {
    try {
      const archive = createLegacyCompactProgressR2(undefined, profile);
      if (legacy || compactArchiveRetentionClear) {
        if (!receipt || await legacyCompactProgressNeedsCompletion(archive.readCatalog, profile)) {
          const archived = await preserveHistoricalArchive({ profile, archive, archiveRoot, comparison, view, scope, env });
          receipt = projectCompactProgressPreservation({ scope, plan, comparison, pairSha256, archived, compactArchiveRetentionClear });
        }
      } else if (receipt && await legacyCompactProgressNeedsCompletion(archive.readCatalog, profile)) {
        // Keep the source of an admitted unfinished upload available for resume.
        receipt = null;
      }
    } catch {
      receipt = null;
      console.log(profile.diagnosticPrefix + '_R2_READBACK_UNCONFIRMED');
    }
  }
  if (receipt) {
    await fs.appendFile(env.GITHUB_OUTPUT, 'compact_retire_proof=' + JSON.stringify(receipt) + '\n');
    if (retireNewer) console.log('NEWER_COMPACT_PROGRESS_ALREADY_PROTECTED ' + comparison.members);
  } else {
    const { CURRENT, PREVIOUS, changed, absent, unprovedBytes, unprovedRoles } = routes;
    const { remainder } = comparison;
    console.log('COMPACT_PROGRESS_HAS_UNPROVED_ORIGINALS '
      + JSON.stringify({ CURRENT, PREVIOUS, changed, absent, unprovedBytes, unprovedRoles,
        ...(remainder ? { remainder } : {}) }));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length === 3 && process.argv[2] === '--compare-compact-progress') {
      await compareCompactProgress(process.env);
    } else if (process.argv.length === 3 && process.argv[2] === '--compare-redundant-compact-progress') {
      await compareCompactProgress(process.env, true);
    } else {
      requireProof(process.argv.length === 2);
      await main(process.env);
    }
  } catch (error) {
    const safe = /^(?:DMI_(?:SAVED_RAW|RAW_POST_PUBLISH)|RAW_(?:CAPTURE_UNION|ROTATION_PUBLISHED_PAIR))_[A-Z_]+$/;
    console.error(safe.test(error?.message ?? '') ? error.message : 'DMI_RAW_POST_PUBLISH_PROOF_REFUSED');
    process.exitCode = 2;
  }
}
