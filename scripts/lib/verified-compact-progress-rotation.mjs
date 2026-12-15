import { isDeepStrictEqual } from 'node:util';
import { planCompactProgressReadback, readGithubActionsCacheStock } from './github-actions-cache-stock.mjs';
import { readRawCacheReaderActivity } from './verified-raw-cache-rotation.mjs';
import { DMI_PRODUCER_JOB, successfulStep } from './terminal-dmi-cache.mjs';
import { compactProgressArchiveForCopy, LEGACY_COMPACT_PROGRESS_ARCHIVE,
  LEGACY_COMPACT_PROGRESS_CIPHER_BYTES }
  from './legacy-compact-weather-progress.mjs';

const REPOSITORY = 'jakobjorgensen82-commits/RavRadar';
const SHA = /^[a-f0-9]{64}$/;
const HEAD = /^[a-f0-9]{40}$/;
const MAX_CIPHER_BYTES = 384 * 1024 * 1024;
const hold = (reason, writeOutcome = 'not-sent') => ({ status: 'HOLD', reason, writeOutcome });
const identity = row => ({ id: row.id, key: row.key, ref: row.ref, version: row.version,
  archiveBytes: row.size_in_bytes, createdAt: row.created_at });

const OWNED_PROGRESS_UPLOADS = [
  'Save only the authenticated encrypted private weather snapshot',
  'Upload the physically closed terminal encrypted weather stage',
];

export async function proveCompactProgressProducer(copy, getJson, { ordinaryOnly = false } = {}) {
  if (!Number.isSafeInteger(copy?.archiveBytes) || copy.archiveBytes < 1 || copy.archiveBytes > 420_000_000
    || copy.ref !== 'refs/heads/main'
    || !/^weather-private-progress-encrypted-v3-Linux-main-[1-9][0-9]*-[1-9][0-9]*$/.test(copy.key ?? '')) return false;
  const [runId, attempt] = copy.key.split('-').slice(-2).map(Number);
  if (![runId, attempt].every(value => Number.isSafeInteger(value) && value > 0)) return false;
  const route = '/repos/' + REPOSITORY + '/actions/runs/' + runId + '/attempts/' + attempt;
  const run = await getJson(route);
  if (!['.github/workflows/run-current-weather-once.yml', '.github/workflows/update-and-deploy.yml'].includes(run?.path)) return false;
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
  return upload.length === 1 && (!ordinaryOnly || (normal !== null && run.path === '.github/workflows/run-current-weather-once.yml'))
    && created >= upload[0].startedAt - 1_000 && created <= upload[0].completedAt + 2_000;
}
// A receipt transfers a private comparison result between the existing
// builder and the same run's verified-publication cache-write job.
export function projectCompactProgressPreservation({ scope, plan, comparison, pairSha256, archived,
  compactArchiveRetentionClear = false, retireNewer = false }) {
  const copy = retireNewer ? plan?.keeper : plan?.older;
  if (plan?.status !== 'READ_EXACT' || copy?.key !== comparison?.snapshotKey
    || !SHA.test(pairSha256 ?? '') || !SHA.test(comparison?.cipherSha256 ?? '')
    || !SHA.test(comparison?.originalBaselineBundle ?? '')
    || !Number.isSafeInteger(comparison?.cipherBytes) || comparison.cipherBytes < 1
    || comparison.cipherBytes > MAX_CIPHER_BYTES || !Number.isSafeInteger(comparison.members)
    || comparison.members < 1 || comparison.members > 65_536) return null;
  const protectedCopiesMatch = comparison.members === comparison.identical
    && comparison.different === 0 && comparison.absent === 0;
  const profile = compactProgressArchiveForCopy(copy);
  if (retireNewer && (!protectedCopiesMatch || profile !== null)) return null;
  const archiveAllowed = profile === LEGACY_COMPACT_PROGRESS_ARCHIVE
    ? comparison.cipherBytes === LEGACY_COMPACT_PROGRESS_CIPHER_BYTES
    : profile !== null && compactArchiveRetentionClear === true
      && comparison.cipherBytes <= profile.maxCipherBytes && comparison.members === profile.members;
  const archiveMatches = archived && archiveAllowed && archived.snapshotKey === comparison.snapshotKey
    && archived.cipherBytes === comparison.cipherBytes && archived.cipherSha256 === comparison.cipherSha256
    && archived.originalBaselineBundle === comparison.originalBaselineBundle && archived.members === comparison.members;
  if (!protectedCopiesMatch && !archiveMatches) return null;
  const exact = ({ id, key, ref, version, archiveBytes, createdAt }) => ({ id, key, ref, version, archiveBytes, createdAt });
  return {
    schemaVersion: 1, kind: 'COMPACT_WEATHER_PROGRESS_PRESERVED',
    runId: scope.runId, runAttempt: scope.runAttempt, sourceHead: scope.sourceHead,
    targetReferenceAt: scope.targetReferenceAt, pairSha256,
    older: exact(plan.older), keeper: exact(plan.keeper), cipherBytes: comparison.cipherBytes,
    cipherSha256: comparison.cipherSha256, members: comparison.members, privatePayloadIncluded: false,
    ...(retireNewer ? { newerSnapshotKey: comparison.snapshotKey } : {}),
  };
}

export async function retireVerifiedCompactProgress({
  receipt, scope, pairSha256, githubToken, getJson, verifyOwner, timeAvailable = () => true, request = fetch,
  readStock = () => readGithubActionsCacheStock(REPOSITORY, getJson), readActivity = readRawCacheReaderActivity,
}) {
  const ownerRunId = Number(scope.runId);
  if (!receipt || receipt.schemaVersion !== 1 || receipt.kind !== 'COMPACT_WEATHER_PROGRESS_PRESERVED'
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
    if (retireNewer && (typeof receipt.newerSnapshotKey !== 'string' || receipt.newerSnapshotKey !== retiring?.key
      || compactProgressArchiveForCopy(retiring) !== null
      || !await proveCompactProgressProducer(retiring, getJson, { ordinaryOnly: true }))) {
      return hold('newer-progress-producer-unproved');
    }
    const [stock, activity] = await Promise.all([readStock(),
      readActivity({ repository: REPOSITORY, sourceHead: scope.sourceHead, ownerRunId, getJson }), verifyOwner()]);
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
