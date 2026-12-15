
import {appendFile, readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {
  calculateRawCacheUploadBudget, isMainRawCache, isRawCacheKey, planRawCacheUpload, planRawCacheReadmission, rawCacheStockRows,
  planCompactProgressUpload, planCompactProgressReadback, readGithubActionsCacheStock,
} from './lib/github-actions-cache-stock.mjs';
import { proveCompactProgressProducer } from './lib/verified-compact-progress-rotation.mjs';
import { compactProgressArchiveForCopy, LEGACY_COMPACT_PROGRESS_ARCHIVE } from './lib/legacy-compact-weather-progress.mjs';

const REPOSITORY = 'jakobjorgensen82-commits/RavRadar';
const WORKFLOW = REPOSITORY + '/.github/workflows/run-current-weather-once.yml@refs/heads/main';
const OWNED_SAVE_WORKFLOWS = new Set([
  WORKFLOW,
  REPOSITORY + '/.github/workflows/update-and-deploy.yml@refs/heads/main',
]);
// Reserve room for the bounded encrypted follow-up (420 MB), normal state and
// checkpoint saves, and open control jobs elsewhere in this repository.
const CONCURRENT_SAVE_RESERVE_BYTES = 1_000_000_000;

export function projectRawCacheStock(stock, expectedKey) {
  if (!isRawCacheKey(expectedKey)) throw new Error('RAW_CACHE_OBSERVATION_KEY');
  const raw = rawCacheStockRows(stock);
  const saved = raw.filter(row => row.key === expectedKey && row.ref === 'refs/heads/main');
  if (saved.length !== 1) throw new Error('RAW_CACHE_OBSERVATION_SAVE_UNAVAILABLE');
  const {accountedBytes, rawUploadBudgetBytes} = calculateRawCacheUploadBudget(stock, 0);
  return {
    schemaVersion: 1, kind: 'RAW_CACHE_STOCK_OBSERVATION',
    rawCopies: raw.length, canonicalMainRawCopies: raw.filter(isMainRawCache).length,
    totalCacheEntries: stock.inventory.total_count,
    listedBytes: stock.inventoryBytes, usageMeterBytes: stock.reportedUsageBytes,
    accountedBytes, unreservedFreeBytes: rawUploadBudgetBytes, savedBytes: saved[0].size_in_bytes,
  };
}

async function compactAdmissionSignal(env) {
  const handoff = env.RAVRADAR_TERMINAL_CIPHER_HANDOFF;
  if (!handoff) return null;
  if (handoff.length > 2048) throw new Error('PROGRESS_CACHE_STOCK_TERMINAL_SCOPE');
  const { snapshotVersion, runId, runAttempt, bootId, startedAt, deadline } = JSON.parse(handoff);
  const [boot, uptime] = await Promise.all([
    readFile('/proc/sys/kernel/random/boot_id', 'ascii'), readFile('/proc/uptime', 'ascii'),
  ]);
  const now = Math.ceil(Number(uptime.split(' ')[0]) * 1000) + 10;
  if (snapshotVersion !== 3 || runId !== env.GITHUB_RUN_ID || runAttempt !== env.GITHUB_RUN_ATTEMPT
    || bootId !== boot.trim() || !Number.isSafeInteger(startedAt) || startedAt < 0
    || !Number.isSafeInteger(deadline) || deadline - startedAt !== 240_000 || !Number.isSafeInteger(now)
    || startedAt > now) throw new Error('PROGRESS_CACHE_STOCK_TERMINAL_SCOPE');
  const room = Math.min(12_000, deadline - now - 30_000);
  if (room <= 0) throw new Error('PROGRESS_CACHE_STOCK_TERMINAL_WINDOW');
  return AbortSignal.timeout(room);
}

async function main(env, mode) {
  const readmitUpload = mode === '--readmit-upload';
  const admitUpload = readmitUpload || mode === '--admit-upload' || mode === '--admit-progress-upload';
  const admitProgress = mode === '--admit-progress-upload';
  const planProgressReadback = mode === '--plan-progress-readback';
  const {GITHUB_RUN_ID: runId, GITHUB_RUN_ATTEMPT: attempt, GITHUB_TOKEN: token,
    RAVRADAR_EXPECTED_RAW_SAVE_KEY: rawKey, RAVRADAR_EXPECTED_PROGRESS_SAVE_KEY: progressKey} = env;
  const key = admitProgress ? progressKey : rawKey;
  const validKey = admitProgress
    ? env.RUNNER_OS === 'Linux' && key === ['weather-private-progress-encrypted-v3-Linux-main', runId, attempt].join('-')
    : isRawCacheKey(key) && key.endsWith('-' + runId + '-' + attempt);
  if (env.GITHUB_ACTIONS !== 'true' || env.RUNNER_ENVIRONMENT !== 'github-hosted'
      || env.GITHUB_REPOSITORY !== REPOSITORY || env.GITHUB_EVENT_NAME !== 'workflow_dispatch'
      || env.GITHUB_REF !== 'refs/heads/main' || !/^[a-f0-9]{40}$/.test(env.GITHUB_SHA ?? '')
      || env.GITHUB_API_URL !== 'https://api.github.com' || !/^[1-9][0-9]*$/.test(runId ?? '')
      || !/^[1-9][0-9]*$/.test(attempt ?? '')
      || (admitUpload ? !OWNED_SAVE_WORKFLOWS.has(env.GITHUB_WORKFLOW_REF) || !env.GITHUB_OUTPUT
        : env.GITHUB_WORKFLOW_REF !== WORKFLOW || env.GITHUB_ACTOR !== 'github-actions[bot]'
          || env.GITHUB_TRIGGERING_ACTOR !== 'github-actions[bot]' || attempt !== '1')
      || (readmitUpload && (env.GITHUB_WORKFLOW_REF !== WORKFLOW || env.GITHUB_ACTOR !== 'github-actions[bot]'
        || env.GITHUB_TRIGGERING_ACTOR !== 'github-actions[bot]' || attempt !== '1'))
      || !token || (planProgressReadback ? !env.GITHUB_OUTPUT : !validKey)) {
    throw new Error('RAW_CACHE_OBSERVATION_WORKFLOW');
  }
  const terminalSignal = admitProgress ? await compactAdmissionSignal(env) : null;
  const getJson = async route => {
    const response = await fetch('https://api.github.com' + route, {
      method: 'GET', redirect: 'error',
      signal: terminalSignal ? AbortSignal.any([terminalSignal, AbortSignal.timeout(8_000)]) : AbortSignal.timeout(8_000),
      headers: {Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2026-03-10'},
    });
    if (!response.ok) throw new Error('RAW_CACHE_OBSERVATION_INVENTORY_HTTP_' + response.status);
    return response.json();
  };
  const stock = await readGithubActionsCacheStock(REPOSITORY, getJson);
  if (planProgressReadback) {
    const plan = planCompactProgressReadback(stock);
    if (plan.status === 'READ_EXACT' && /^\d+$/.test(runId)
      && BigInt(plan.older.key.split('-').at(-2)) < BigInt(runId)
      && await proveCompactProgressProducer(plan.older, getJson)) {
      const profile = compactProgressArchiveForCopy(plan.older);
      let newerKey = '';
      try {
        if (compactProgressArchiveForCopy(plan.keeper) === null
          && BigInt(plan.keeper.key.split('-').at(-2)) <= BigInt(runId)
          && await proveCompactProgressProducer(plan.keeper, getJson, { ordinaryOnly: true })) {
          newerKey = plan.keeper.key;
        }
      } catch {
        console.log('NEWER_COMPACT_PROGRESS_PRODUCER_UNAVAILABLE');
      }
      await appendFile(env.GITHUB_OUTPUT, 'compact_readback_key=' + plan.older.key + '\n'
        + 'compact_readback_plan=' + JSON.stringify(plan) + '\n'
        + (newerKey ? 'newer_compact_readback_key=' + newerKey + '\n' : '')
        + (profile && profile !== LEGACY_COMPACT_PROGRESS_ARCHIVE
          ? 'compact_archive_key=' + profile.snapshotKey + '\n' : ''));
    }
  } else if (admitProgress) {
    terminalSignal?.throwIfAborted();
    const plan = planCompactProgressUpload(stock, key, CONCURRENT_SAVE_RESERVE_BYTES);
    if (plan.status === 'ADMIT') await appendFile(env.GITHUB_OUTPUT, 'progress_upload_allowed=true\n');
    console.log(JSON.stringify({kind: 'PROGRESS_CACHE_UPLOAD_ADMISSION', ...plan}));
  } else if (admitUpload) {
    const plan = readmitUpload
      ? planRawCacheReadmission(stock, key, CONCURRENT_SAVE_RESERVE_BYTES,
        Number(env.RAVRADAR_PREVIOUS_RAW_UPLOAD_BUDGET), env.RAVRADAR_EXPECTED_RAW_RETRY_PAIR)
      : planRawCacheUpload(stock, key, CONCURRENT_SAVE_RESERVE_BYTES);
    if (plan.status === 'ADMIT') {
      let output = 'raw_upload_budget_bytes=' + plan.rawUploadBudgetBytes + '\n';
      if (!readmitUpload && plan.rawCopies === 2 && stock.reportedUsageBytes > stock.inventoryBytes) {
        output += 'raw_retry_pair=' + rawCacheStockRows(stock).map(row => row.id).join(',') + '\n';
      }
      await appendFile(env.GITHUB_OUTPUT, output);
    }
    console.log(JSON.stringify({kind: readmitUpload ? 'RAW_CACHE_UPLOAD_READMISSION' : 'RAW_CACHE_UPLOAD_ADMISSION',
      listedBytes: stock.inventoryBytes, usageMeterBytes: stock.reportedUsageBytes, ...plan}));
  } else {
    console.log(JSON.stringify({...projectRawCacheStock(stock, key), runId, attempt, head: env.GITHUB_SHA}));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mode = process.argv[2];
  try {
    if (process.argv.length > 3 || ![undefined, '--admit-upload', '--readmit-upload', '--admit-progress-upload', '--plan-progress-readback'].includes(mode)) {
      throw new Error('RAW_CACHE_OBSERVATION_ARGUMENT');
    }
    await main(process.env, mode);
  }
  catch (error) {
    const message = typeof error?.message === 'string' && /^[A-Z0-9_]{1,100}$/.test(error.message)
      ? error.message : 'RAW_CACHE_OBSERVATION_UNAVAILABLE';
    console.error(message);
    process.exitCode = 1;
  }
}
