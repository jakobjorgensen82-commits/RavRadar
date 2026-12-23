import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildSupabaseAdminHeaders } from './lib/supabase-admin-rest.mjs';

const PROJECT = 'https://afqhhdrkjfjtpadntdzo.supabase.co';
const POINTER = 'ravscore-operational-reentry-evidence-pointer';
const TEST_KEY = /^github-e2e-[0-9]{13}$/;
const TEST_FILTER = 'match.^github-e2e-[0-9]{13}$';
const MACHINE_KEYS = Object.freeze([
  POINTER,
  'ravscore-operational-model-activation',
  'ravscore-private-production-runtime-pointer',
  'ravscore-continuation-checkpoint',
  'protected-asset-manifest',
  'implementation-audit',
  'ocean-diagnostics',
  'weather-health',
  'runtime-diagnostics',
  'water-station-routing-audit',
  'cache-audit',
  'dmi-water-stations',
  'operations-usage-status',
]);
const DAY = 86_400_000;
const LIMIT = 1_000;
const CONFIRMATION = 'ROTATE-EXPIRED-TECHNICAL-RECORDS';

function requireValid(value) {
  if (!value) throw new Error('TECHNICAL_RETENTION_UNCONFIRMED');
}

function before(value, cutoff) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
    && Date.parse(value) < Date.parse(cutoff);
}

function rowId(value) {
  requireValid((Number.isSafeInteger(value) && value > 0)
    || (typeof value === 'string' && /^[1-9][0-9]{0,18}$/.test(value)));
  return String(value);
}

function batches(rows, length) {
  const result = [];
  for (let offset = 0; offset < rows.length; offset += length) result.push(rows.slice(offset, offset + length));
  return result;
}

function policies(now, retainedPointerVersion) {
  const cutoff = days => new Date(now.getTime() - days * DAY).toISOString();
  const recent = cutoff(7), month = cutoff(30), quarter = cutoff(90);
  const versions = 'admin_document_versions', audit = 'admin_audit_log';
  const versionFields = 'id,document_key,version,created_at,created_by';
  const auditFields = 'id,subject_key,event_type,created_at,actor_id';
  return [
    { name: 'expired_request_limits', table: 'public_request_limits', fields: 'scope,subject_hash,updated_at,window_started_at',
      order: 'scope.asc,subject_hash.asc', filters: { updated_at: 'lt.' + recent, window_started_at: 'lt.' + recent },
      valid: row => typeof row.scope === 'string' && /^[A-Za-z0-9:_-]{3,120}$/.test(row.scope)
        && typeof row.subject_hash === 'string' && /^[A-Za-z0-9_-]{6,128}$/.test(row.subject_hash)
        && before(row.updated_at, recent) && before(row.window_started_at, recent),
      keyFields: 'scope,subject_hash', key: row => row.scope + ':' + row.subject_hash,
      deleteBatches(rows) {
        const byScope = new Map();
        for (const row of rows) {
          if (!byScope.has(row.scope)) byScope.set(row.scope, []);
          byScope.get(row.scope).push(row);
        }
        return [...byScope].flatMap(([scope, matches]) => batches(matches, 50).map(batch => ({
          rows: batch, identity: { scope: 'eq.' + scope, subject_hash: 'in.(' + batch.map(row => row.subject_hash).join(',') + ')' },
        })));
      } },
    { name: 'synthetic_test_versions', table: versions, fields: versionFields + ',payload_id:payload->>id',
      filters: { document_key: TEST_FILTER, created_by: 'is.null', created_at: 'lt.' + recent, 'payload->>phase': 'eq.create' },
      valid: row => TEST_KEY.test(row.document_key ?? '') && row.payload_id === row.document_key
        && row.created_by === null && before(row.created_at, recent) },
    { name: 'old_reentry_versions', table: versions, fields: versionFields,
      // Preserve the two latest earlier versions even if an outage lasts >30 days.
      filters: { document_key: 'eq.' + POINTER, created_by: 'is.null', created_at: 'lt.' + month, version: 'lt.' + retainedPointerVersion },
      valid: row => row.document_key === POINTER && row.created_by === null && Number.isSafeInteger(row.version)
        && row.version > 0 && row.version < retainedPointerVersion && before(row.created_at, month) },
    { name: 'synthetic_test_audit', table: audit, fields: auditFields,
      filters: { subject_key: TEST_FILTER, event_type: 'eq.admin_document_saved', actor_id: 'is.null', created_at: 'lt.' + month },
      valid: row => TEST_KEY.test(row.subject_key ?? '') && row.event_type === 'admin_document_saved'
        && row.actor_id === null && before(row.created_at, month) },
    { name: 'automatic_document_audit', table: audit, fields: auditFields,
      // These are normal service-produced document keys. User-edited documents,
      // permission events, account erasure, backup locators and other keys stay out.
      filters: { subject_key: 'in.(' + MACHINE_KEYS.join(',') + ')', event_type: 'eq.admin_document_saved', actor_id: 'is.null', created_at: 'lt.' + quarter },
      valid: row => MACHINE_KEYS.includes(row.subject_key) && row.event_type === 'admin_document_saved'
        && row.actor_id === null && before(row.created_at, quarter) },
  ].map(policy => ({
    order: 'id.asc', keyFields: 'id', key: row => rowId(row.id),
    deleteBatches: rows => batches(rows, 200).map(batch => ({
      rows: batch, identity: { id: 'in.(' + batch.map(row => rowId(row.id)).join(',') + ')' },
    })),
    ...policy,
  }));
}

/** Run only from the qualified, locked history-maintenance caller.
 * Fixed server predicates apply again on every DELETE. In particular, rate
 * counters may be refreshed after selection; the age predicate is still part
 * of the actual DELETE, rather than deleting by the earlier identity alone.
 * The only output is fixed categories and counts, never hashes or row contents.
 */
export async function rotateOperationalSupabaseHistory({ env = process.env, fetchImpl = globalThis.fetch,
  now = new Date(), confirmation = '', deadlineMs = 45_000 } = {}) {
  requireValid(confirmation === CONFIRMATION && env.SUPABASE_URL?.replace(/\/$/, '') === PROJECT
    && typeof env.SUPABASE_SERVICE_ROLE_KEY === 'string' && env.SUPABASE_SERVICE_ROLE_KEY.length > 0
    && Number.isFinite(now.getTime()) && Number.isSafeInteger(deadlineMs) && deadlineMs > 0 && deadlineMs <= 45_000);
  const deadline = Date.now() + deadlineMs;
  const headers = buildSupabaseAdminHeaders(env.SUPABASE_SERVICE_ROLE_KEY);
  const completed = [];
  let phase = 'active_pointer';
  async function request(table, query, method = 'GET', count = false) {
    const timeLeft = deadline - Date.now();
    requireValid(timeLeft > 0);
    const response = await fetchImpl(PROJECT + '/rest/v1/' + table + '?' + new URLSearchParams(query), {
      method, redirect: 'error', signal: AbortSignal.timeout(Math.min(timeLeft, 6_000)),
      headers: { ...headers, ...(method === 'DELETE' ? { Prefer: 'return=representation' } : count ? { Prefer: 'count=exact' } : {}) },
    });
    requireValid(response.ok);
    const rows = await response.json();
    requireValid(Array.isArray(rows) && rows.length <= LIMIT);
    if (!count) return { rows };
    const total = /\/(\d+)$/.exec(response.headers.get('content-range') ?? '')?.[1];
    requireValid(total !== undefined && Number.isSafeInteger(Number(total)) && Number(total) >= rows.length);
    return { rows, total: Number(total) };
  }
  async function readActivePointer() {
    const { rows } = await request('admin_documents', { select: 'document_key,version,updated_at', document_key: 'eq.' + POINTER, limit: '2' });
    requireValid(rows.length === 1 && rows[0].document_key === POINTER && Number.isSafeInteger(rows[0].version)
      && rows[0].version > 0 && Number.isFinite(Date.parse(rows[0].updated_at)));
    return rows[0];
  }
  try {
    const pointer = await readActivePointer();
    const retained = await request('admin_document_versions', {
      document_key: 'eq.' + POINTER, select: 'id,document_key,version', order: 'version.desc,id.desc', limit: '2',
    }, 'GET', true);
    requireValid(retained.rows.length === Math.min(retained.total, 2) && retained.rows.every(row => row.document_key === POINTER
      && Number.isSafeInteger(row.version) && row.version > 0 && row.version < pointer.version)
      && new Set(retained.rows.map(row => rowId(row.id))).size === retained.rows.length
      && (retained.rows.length < 2 || retained.rows[0].version >= retained.rows[1].version));
    // Keep the actual two most recent historical rows, including any gaps in
    // old version numbers. A single or absent earlier snapshot is protected.
    const retainedPointerVersion = retained.rows.at(-1)?.version ?? 0;
    for (const policy of policies(now, retainedPointerVersion)) {
      phase = policy.name;
      const selection = await request(policy.table, { ...policy.filters, select: policy.fields, order: policy.order, limit: String(LIMIT) }, 'GET', true);
      requireValid(selection.rows.every(policy.valid) && new Set(selection.rows.map(policy.key)).size === selection.rows.length
        && selection.rows.length === Math.min(selection.total, LIMIT));
      let deleted = 0;
      for (const batch of policy.deleteBatches(selection.rows)) {
        const query = { ...policy.filters, ...batch.identity, select: policy.keyFields };
        const ids = new Set(batch.rows.map(policy.key));
        const result = await request(policy.table, query, 'DELETE');
        const removed = result.rows.map(policy.key);
        requireValid(new Set(removed).size === removed.length && removed.every(key => ids.has(key)));
        deleted += removed.length;
        // A missing eligible identity is settled even if its counter was
        // refreshed in the meantime. We never reissue an uncertain mutation.
        const verified = await request(policy.table, { ...query, limit: '1' });
        requireValid(verified.rows.length === 0);
      }
      const after = await request(policy.table, { ...policy.filters, select: policy.keyFields, limit: '1' }, 'GET', true);
      requireValid(after.total <= selection.total && deleted <= selection.rows.length);
      completed.push({ category: policy.name, eligibleBefore: selection.total, deleted, eligibleAfter: after.total });
    }
    phase = 'active_pointer_readback';
    const current = await readActivePointer();
    requireValid(current.version === pointer.version && current.updated_at === pointer.updated_at);
    return { status: 'TECHNICAL_RETENTION_VERIFIED', completed };
  } catch {
    return { status: 'TECHNICAL_RETENTION_UNCONFIRMED', phase, completed };
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    requireValid(process.argv.length === 4 && process.argv[2] === '--confirm');
    console.log(JSON.stringify(await rotateOperationalSupabaseHistory({ confirmation: process.argv[3] })));
  } catch {
    console.log(JSON.stringify({ status: 'TECHNICAL_RETENTION_UNCONFIRMED', phase: 'authority', completed: [] }));
    process.exitCode = 1;
  }
}
