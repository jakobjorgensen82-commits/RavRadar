import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { planCompactProgressReadback, readGithubActionsCacheStock } from './github-actions-cache-stock.mjs';
import { readRawCacheReaderActivity } from './verified-raw-cache-rotation.mjs';
import { DMI_PRODUCER_JOB, successfulStep } from './terminal-dmi-cache.mjs';
import { compactProgressArchiveForCopy } from './legacy-compact-weather-progress.mjs';

const REPOSITORY = 'jakobjorgensen82-commits/RavRadar';
const SHA = /^[a-f0-9]{64}$/;
const HEAD = /^[a-f0-9]{40}$/;
const COMPACT_KEY = /^weather-private-progress-encrypted-v3-Linux-main-([1-9][0-9]*)-([1-9][0-9]*)$/;
const NORMAL_PRODUCER = '.github/workflows/run-current-weather-once.yml';
const OBSOLETE_RECEIPT = 'COMPACT_WEATHER_PROGRESS_SUPERSEDED';
const MAX_CIPHER_BYTES = 384 * 1024 * 1024;
const hold = (reason, writeOutcome = 'not-sent') => ({ status: 'HOLD', reason, writeOutcome });
const identity = row => ({ id: row.id, key: row.key, ref: row.ref, version: row.version,
  archiveBytes: row.size_in_bytes, createdAt: row.created_at });

const OWNED_PROGRESS_UPLOADS = [
  'Save only the authenticated encrypted private weather snapshot',
  'Upload the physically closed terminal encrypted weather stage',
];

export async function proveCompactProgressProducer(copy, getJson, { ordinaryOnly = false, completedOrdinary = false } = {}) {
  if (!Number.isSafeInteger(copy?.archiveBytes) || copy.archiveBytes < 1 || copy.archiveBytes > 420_000_000
    || copy.ref !== 'refs/heads/main'
    || !COMPACT_KEY.test(copy.key ?? '')) return false;
  const [runId, attempt] = copy.key.split('-').slice(-2).map(Number);
  if (![runId, attempt].every(value => Number.isSafeInteger(value) && value > 0)) return false;
  const route = '/repos/' + REPOSITORY + '/actions/runs/' + runId + '/attempts/' + attempt;
  const run = await getJson(route);
  if (![NORMAL_PRODUCER, '.github/workflows/update-and-deploy.yml'].includes(run?.path)) return false;
  if (completedOrdinary && (attempt !== 1 || run.path !== NORMAL_PRODUCER
    || run.status !== 'completed' || !['success', 'failure'].includes(run.conclusion)
    || run.actor?.login !== 'github-actions[bot]' || run.triggering_actor?.login !== 'github-actions[bot]')) return false;
  if (run.id !== runId || run.run_attempt !== attempt || run.event !== 'workflow_dispatch' || run.head_branch !== 'main'
    || run.repository?.full_name !== REPOSITORY || run.head_repository?.full_name !== REPOSITORY
    || !HEAD.test(run.head_sha ?? '')) return false;
  const reply = await getJson(route + '/jobs?per_page=100');
  if (!Array.isArray(reply?.jobs) || reply.jobs.length !== reply.total_count || reply.jobs.length > 100) return false;
  const workers = reply.jobs.filter(job => job?.name === DMI_PRODUCER_JOB);
  if (workers.length !== 1) return false;
  const [job] = workers;
  if (job.run_id !== runId || job.run_attempt !== attempt || job.head_sha !== run.head_sha
    || job.head_branch !== 'main' || !Array.isArray(job.steps)) return false;
  const normal = successfulStep(job, OWNED_PROGRESS_UPLOADS[0]);
  const terminal = successfulStep(job, OWNED_PROGRESS_UPLOADS[1]);
  const upload = [normal, terminal].filter(Boolean);
  const created = Date.parse(copy.createdAt);
  return upload.length === 1 && (!ordinaryOnly || (normal !== null && run.path === NORMAL_PRODUCER))
    && created >= upload[0].startedAt - 1_000 && created <= upload[0].completedAt + 2_000;
}
export function hasExplicitCompactProgressPin(copy, sourceHead) {
  const match = COMPACT_KEY.exec(copy?.key ?? '');
  if (!match || !HEAD.test(sourceHead ?? '')) return true;
  try {
    execFileSync('git', ['grep', '-q', '-F', '-w', '-e', match[1], sourceHead, '--', '.github/workflows', 'scripts'], {
      env: { ...process.env, GIT_NO_REPLACE_OBJECTS: '1', GIT_NO_LAZY_FETCH: '1' },
      stdio: 'ignore', timeout: 5000,
    });
    return true;
  } catch (error) {
    return error?.status !== 1 || error.signal !== null;
  }
}

function isObsoleteBaseline(copy, basis, currentBundleContentSha256, scope) {
  const match = COMPACT_KEY.exec(copy?.key ?? '');
  const previous = basis?.protectedPrevious;
  const previousTime = Date.parse(previous?.productionReferenceAt);
  return match && match[2] === '1' && Number.isSafeInteger(Number(match[1]))
    && typeof previous?.productionReferenceAt === 'string'
    && Number(match[1]) < Number(scope.runId) && compactProgressArchiveForCopy(copy) === null
    && SHA.test(basis?.originalBundleContentSha256 ?? '') && SHA.test(currentBundleContentSha256 ?? '')
    && basis.currentBundleContentSha256 === currentBundleContentSha256
    && SHA.test(previous?.bundleContentSha256 ?? '') && previous.bundleContentSha256 !== currentBundleContentSha256
    && basis.originalBundleContentSha256 !== previous.bundleContentSha256
    && basis.originalBundleContentSha256 !== currentBundleContentSha256
    && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(previous.datasetId ?? '')
    && Date.parse(copy.createdAt) < previousTime && previousTime < Date.parse(scope.targetReferenceAt);
}

// A receipt transfers a private comparison result between the existing
// builder and the same run's verified-publication cache-write job.
export function projectCompactProgressPreservation({ scope, plan, comparison, pairSha256, retireNewer = false,
  currentBundleContentSha256, protectedPrevious }) {
  const copy = retireNewer ? plan?.keeper : plan?.older;
  if (plan?.status !== 'READ_EXACT' || copy?.key !== comparison?.snapshotKey
    || !SHA.test(pairSha256 ?? '') || !SHA.test(comparison?.cipherSha256 ?? '')
    || !SHA.test(comparison?.originalBaselineBundle ?? '')
    || !Number.isSafeInteger(comparison?.cipherBytes) || comparison.cipherBytes < 1
    || comparison.cipherBytes > MAX_CIPHER_BYTES || !Number.isSafeInteger(comparison.members)
    || comparison.members < 1 || comparison.members > 65_536) return null;
  const protectedCopiesMatch = comparison.members === comparison.identical
    && comparison.different === 0 && comparison.absent === 0;
  if (retireNewer && (!protectedCopiesMatch || compactProgressArchiveForCopy(copy) !== null)) return null;
  let obsoleteBaseline;
  if (!protectedCopiesMatch) {
    obsoleteBaseline = { originalBundleContentSha256: comparison.originalBaselineBundle,
      currentBundleContentSha256, protectedPrevious };
    if (!isObsoleteBaseline(copy, obsoleteBaseline, currentBundleContentSha256, scope)) return null;
  }
  const exact = ({ id, key, ref, version, archiveBytes, createdAt }) => ({ id, key, ref, version, archiveBytes, createdAt });
  return {
    schemaVersion: 1, kind: obsoleteBaseline ? OBSOLETE_RECEIPT : 'COMPACT_WEATHER_PROGRESS_PRESERVED',
    runId: scope.runId, runAttempt: scope.runAttempt, sourceHead: scope.sourceHead,
    targetReferenceAt: scope.targetReferenceAt, pairSha256,
    older: exact(plan.older), keeper: exact(plan.keeper), cipherBytes: comparison.cipherBytes,
    cipherSha256: comparison.cipherSha256, members: comparison.members, privatePayloadIncluded: false,
    ...(retireNewer ? { newerSnapshotKey: comparison.snapshotKey } : {}),
    ...(obsoleteBaseline ? { obsoleteBaseline } : {}),
  };
}

export async function retireVerifiedCompactProgress({
  receipt, scope, pairSha256, githubToken, getJson, verifyOwner, currentBundleContentSha256, verifyObsoleteBaseline,
  timeAvailable = () => true, request = fetch,
  readStock = () => readGithubActionsCacheStock(REPOSITORY, getJson), readActivity = readRawCacheReaderActivity,
}) {
  const ownerRunId = Number(scope.runId);
  const obsolete = receipt?.kind === OBSOLETE_RECEIPT;
  if (!receipt || receipt.schemaVersion !== 1 || (!obsolete && receipt.kind !== 'COMPACT_WEATHER_PROGRESS_PRESERVED')
    || obsolete !== (receipt.obsoleteBaseline !== undefined)
    || receipt.privatePayloadIncluded !== false || receipt.runId !== scope.runId || receipt.runAttempt !== '1'
    || receipt.runAttempt !== scope.runAttempt || receipt.sourceHead !== scope.sourceHead || !HEAD.test(scope.sourceHead)
    || !Number.isSafeInteger(ownerRunId) || ownerRunId < 1 || receipt.targetReferenceAt !== scope.targetReferenceAt
    || !SHA.test(pairSha256 ?? '') || receipt.pairSha256 !== pairSha256
    || !Number.isSafeInteger(receipt.members) || receipt.members < 1 || receipt.members > 65_536
    || !Number.isSafeInteger(receipt.cipherBytes) || receipt.cipherBytes < 1 || receipt.cipherBytes > MAX_CIPHER_BYTES
    || !SHA.test(receipt.cipherSha256 ?? '') || !githubToken) return hold('progress-preservation-unproved');
  const expected = { status: 'READ_EXACT', older: receipt.older, keeper: receipt.keeper };
  const retireNewer = receipt.newerSnapshotKey !== undefined;
  const retiring = retireNewer ? receipt.keeper : receipt.older;
  const retained = retireNewer ? receipt.older : receipt.keeper;
  try {
    if (obsolete && retireNewer) return hold('obsolete-progress-baseline-unproved');
    if (retireNewer && (typeof receipt.newerSnapshotKey !== 'string' || receipt.newerSnapshotKey !== retiring?.key
      || compactProgressArchiveForCopy(retiring) !== null
      || !await proveCompactProgressProducer(retiring, getJson, { ordinaryOnly: true }))) {
      return hold('newer-progress-producer-unproved');
    }
    if (obsolete && (typeof verifyObsoleteBaseline !== 'function'
      || !isObsoleteBaseline(retiring, receipt.obsoleteBaseline, currentBundleContentSha256, scope)
      || !await proveCompactProgressProducer(retiring, getJson, { completedOrdinary: true }))) {
      return hold('obsolete-progress-baseline-unproved');
    }
    const [stock, activity] = await Promise.all([readStock(),
      readActivity({ repository: REPOSITORY, sourceHead: scope.sourceHead, ownerRunId, getJson }), verifyOwner(),
      obsolete && verifyObsoleteBaseline(retiring, receipt.obsoleteBaseline.protectedPrevious)]);
    if (activity.status !== 'CLEAR') return hold('possible-progress-reader-active-or-queued');
    if (!isDeepStrictEqual(planCompactProgressReadback(stock), expected) || !timeAvailable()) {
      return hold('compact-progress-stock-moved');
    }
  } catch {
    return hold('compact-progress-prewrite-evidence-unavailable');
  }

  let acknowledged = false;
  try {
    const response = await request('https://api.github.com/repos/' + REPOSITORY + '/actions/caches/' + retiring.id, {
      method: 'DELETE', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(10_000),
      headers: { Authorization: 'Bearer ' + githubToken, Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2026-03-10' },
    });
    acknowledged = response.status === 204 && !response.redirected;
  } catch {
    // An ambiguous write can only be settled by a fresh authenticated read.
  }
  try {
    const [after] = await Promise.all([readStock(), verifyOwner()]);
    const copies = after.inventory.actions_caches
      .filter(row => row.key.startsWith('weather-private-progress-encrypted-v3-')).map(identity);
    if (after.reportedUsageCount <= after.inventory.total_count && isDeepStrictEqual(copies, [retained])) {
      return { status: acknowledged ? 'RETIRED' : 'ABSENCE_VERIFIED', cacheId: retiring.id };
    }
  } catch {
    // Preserve uncertainty. Never repeat DELETE or move to another cache.
  }
  return hold('compact-progress-delete-outcome-unconfirmed', 'unknown');
}
