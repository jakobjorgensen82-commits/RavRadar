import { boundedFetch } from './lib/bounded-fetch.mjs';
import { appendFile } from 'node:fs/promises';

const SHARD_COUNT = 10;
const FREE_DATABASE_LIMIT = 10;
const SHARD_LIMIT_BYTES = 500_000_000;
const ACCOUNT_LIMIT_BYTES = 5_000_000_000;
const WARNING_RATIO = 0.70;
const CRITICAL_RATIO = 0.85;
const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
const apiToken = (process.env.CLOUDFLARE_AUDIT_API_TOKEN || process.env.CLOUDFLARE_API_TOKEN)?.trim();

function required(value, name) {
  if (!value) throw new Error(`${name} mangler.`);
  return value;
}

async function cloudflareGet(pathname) {
  const response = await boundedFetch(`https://api.cloudflare.com/client/v4/accounts/${required(accountId, 'CLOUDFLARE_ACCOUNT_ID')}${pathname}`, {
    headers: { Authorization: `Bearer ${required(apiToken, 'CLOUDFLARE_AUDIT_API_TOKEN')}` },
  });
  const body = await response.json();
  if (!response.ok || body?.success !== true) throw new Error(`Cloudflare D1-status kunne ikke læses (${response.status}).`);
  return body;
}

const databasePageSize = 100;
const incompleteInventory = () => new Error('Cloudflare D1-listen dækker ikke hele kontoen.');

async function readDatabasePage(page) {
  const { result: rows, result_info: info } = await cloudflareGet(`/d1/database?page=${page}&per_page=${databasePageSize}`);
  const total = info?.total_count;
  const perPage = info?.per_page;
  const totalPages = info?.total_pages;
  if (!Array.isArray(rows) || rows.length > databasePageSize
      || (info !== undefined && (!info || typeof info !== 'object' || Array.isArray(info)))
      || (info?.count !== undefined && info.count !== rows.length)
      || (info?.page !== undefined && info.page !== page)
      || (perPage !== undefined && (!Number.isSafeInteger(perPage) || perPage < 1
        || perPage > databasePageSize || rows.length > perPage))
      || (totalPages !== undefined && (!Number.isSafeInteger(totalPages) || totalPages < 0
        || (rows.length > 0 && page > totalPages)))
      || (total !== undefined && (!Number.isSafeInteger(total) || total < rows.length))) {
    throw new Error('Cloudflare D1-listen er ugyldig.');
  }
  if (rows.some(row => typeof row?.name !== 'string'
      || typeof row.uuid !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(row.uuid))
      || new Set(rows.map(row => row.uuid.toLowerCase())).size !== rows.length) {
    throw new Error('Cloudflare D1-listen indeholder en ugyldig eller gentaget database.');
  }
  return { rows, total, perPage, totalPages };
}

function requireWithinFree(count) {
  if (count > FREE_DATABASE_LIMIT) {
    throw new Error('Cloudflare-kontoen har flere end 10 D1-databaser og ligger over Free-grænsen.');
  }
}

async function listDatabases() {
  const first = await readDatabasePage(1);
  requireWithinFree(first.total ?? first.rows.length);
  const shortFirstPage = first.perPage !== undefined && first.rows.length < first.perPage;
  if (first.total === first.rows.length || shortFirstPage) {
    if (first.totalPages > 1 || (first.total !== undefined && first.total !== first.rows.length)) {
      throw incompleteInventory();
    }
    return first.rows;
  }

  // Without an effective page size the requested limit alone cannot attest
  // that ten databases are all that the account contains.
  const second = await readDatabasePage(2).catch(() => { throw incompleteInventory(); });
  const total = second.total ?? first.total;
  const perPage = second.perPage ?? first.perPage;
  const totalPages = second.totalPages ?? first.totalPages;
  const rows = [...first.rows, ...second.rows];
  if ((first.total !== undefined && first.total !== total)
      || (first.perPage !== undefined && first.perPage !== perPage)
      || (perPage !== undefined && (first.rows.length > perPage || second.rows.length > perPage
        || (second.rows.length > 0 && first.rows.length !== perPage)))
      || (first.totalPages !== undefined && first.totalPages !== totalPages)
      || (!first.rows.length && second.rows.length)
      || new Set(rows.map(row => row.uuid.toLowerCase())).size !== rows.length) {
    throw incompleteInventory();
  }
  requireWithinFree(Math.max(total ?? 0, rows.length));
  const inspectedPages = second.rows.length > 0 ? 2 : 1;
  if ((total !== undefined && total !== rows.length)
      || (rows.length > 0 && totalPages !== undefined && totalPages !== inspectedPages)
      || (total === undefined && second.rows.length > 0
      && (perPage === undefined || second.rows.length >= perPage))) {
    throw incompleteInventory();
  }
  return rows;
}

const allDatabases = await listDatabases();
const shards = Array.from({ length: SHARD_COUNT }, (_, index) => {
  const name = `ravradar-trips-${index}`;
  const database = allDatabases.find(candidate => candidate.name === name);
  if (!database) throw new Error(`${name} mangler.`);
  if (database.jurisdiction !== 'eu') throw new Error(`${name} er ikke EU-låst.`);
  return database;
});
const details = [];
for (const shard of shards) details.push((await cloudflareGet(`/d1/database/${shard.uuid}`)).result);
const sizes = details.map(database => database?.file_size);
if (sizes.some(size => !Number.isSafeInteger(size) || size < 0)) throw new Error('Cloudflare returnerede en ugyldig lagerstørrelse.');
const totalBytes = sizes.reduce((sum, size) => sum + size, 0);
const largestBytes = Math.max(...sizes);
const accountRatio = totalBytes / ACCOUNT_LIMIT_BYTES;
const shardRatio = largestBytes / SHARD_LIMIT_BYTES;
const status = Math.max(accountRatio, shardRatio) >= CRITICAL_RATIO
  ? 'critical'
  : Math.max(accountRatio, shardRatio) >= WARNING_RATIO ? 'warning' : 'ok';
const summary = {
  status,
  shards: SHARD_COUNT,
  account_database_count: allDatabases.length,
  account_database_limit: FREE_DATABASE_LIMIT,
  total_megabytes: Math.round(totalBytes / 1_000_000),
  account_percent: Number((accountRatio * 100).toFixed(1)),
  largest_shard_megabytes: Math.round(largestBytes / 1_000_000),
  largest_shard_percent: Number((shardRatio * 100).toFixed(1)),
};
console.log(`D1-kapacitet: ${JSON.stringify(summary)}`);
if (status === 'warning') console.warn('D1-lageret har passeret 70 %. Planlæg kapacitetsudvidelse før 85 %.');
if (status === 'critical') throw new Error('D1-lageret har passeret 85 %. Nye writes må ikke risikeres uden kapacitetsplan.');

// Fixed read-only point availability, not a restore or cross-shard snapshot.
// One shared UTC target; all optional requests retain the normal 15-second bound.
const recoveryTimestamp = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString();
const recoveryPoints = await Promise.all(shards.map(async shard => {
  try {
    const body = await cloudflareGet(`/d1/database/${shard.uuid}/time_travel/bookmark?timestamp=${encodeURIComponent(recoveryTimestamp)}`);
    const bookmark = body.result?.bookmark;
    return typeof bookmark === 'string' && bookmark.length > 0 && bookmark.length <= 1024
      && bookmark.trim() === bookmark;
  } catch {
    // Permission, timeout and malformed responses are UNKNOWN. Capacity remains independent.
    return false;
  }
}));
const availableRecoveryPoints = recoveryPoints.filter(Boolean).length;
const unknownRecoveryPoints = SHARD_COUNT - availableRecoveryPoints;
console.log('D1-gendannelsespunkter: ' + JSON.stringify({
  available: availableRecoveryPoints,
  unknown: unknownRecoveryPoints,
}));
if (process.argv.includes('--require-recovery-points') && unknownRecoveryPoints > 0) {
  console.error('D1-gendannelsespunkter kunne ikke bekræftes for ' + unknownRecoveryPoints + ' af ' + SHARD_COUNT + ' databaser.');
  process.exitCode = 1;
}

// The optional administration overview reuses this already checked capacity.
// A missing output file does not change the audit's established conclusion.
if (process.env.GITHUB_OUTPUT && process.exitCode !== 1) {
  try {
    await appendFile(process.env.GITHUB_OUTPUT,
      `d1_count=${allDatabases.length}\nd1_total_bytes=${totalBytes}\nd1_largest_bytes=${largestBytes}\n`);
  } catch { console.warn('Forbrugsoversigten kunne ikke modtage D1-kapaciteten.'); }
}