import {
  assertNoDirectIdentity,
  assertNoPrivateLocation,
  assertStoredExternalTripContract,
  canonicalJson,
  createTripExportCursor,
  externalTripPayload,
  externalTripRecord,
  isLegacyCompatibleTripReplay,
  readTripExportCursor,
  sha256Hex,
  verifyTripGatewaySignature,
} from '../../supabase/functions/_shared/trip-storage.js';

import { handleTripWeatherAggregate, handleVerifyTripWeatherAggregate } from './trip-aggregate.js';
import { ravScoreModelBinding } from '../../js/core/ravscore-model-contract.js';
import { AGGREGATE_PATH, AGGREGATE_VERIFY_PATH } from '../../supabase/functions/_shared/trip-aggregate-contract.js';
import { TRIP_FORECAST_WITNESS_PATH } from '../../supabase/functions/_shared/trip-forecast-witness-contract.js';

import {
  assertTripForecastWitnessLookup,
  assertTripForecastWitnessRequest,
  readTripForecastCandidate,
  storeTripForecastWitness,
} from './trip-forecast-witness-store.js';

const DATABASE_BINDINGS = Object.freeze(Array.from({ length: 10 }, (_, index) => `TRIP_DB_${index}`));
const JSON_HEADERS = Object.freeze({
  'Cache-Control': 'no-store',
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
});

function json(status, body) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

function databases(env) {
  return DATABASE_BINDINGS.map(binding => {
    const database = env[binding];
    if (!database || typeof database.prepare !== 'function') throw new Error('D1_BINDING_MISSING');
    return database;
  });
}

async function requestBody(request) {
  const contentType = request.headers.get('content-type') || '';
  if (!contentType.toLowerCase().startsWith('application/json')) throw new Error('CONTENT_TYPE_INVALID');
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > 262_144) throw new Error('REQUEST_TOO_LARGE');
  const bodyText = await request.text();
  if (bodyText.length > 262_144) throw new Error('REQUEST_TOO_LARGE');
  return bodyText;
}

async function authorized(request, env, pathname, bodyText) {
  const secret = String(env.TRIP_GATEWAY_SHARED_SECRET || '');
  if (secret.length < 32) throw new Error('TRIP_GATEWAY_NOT_CONFIGURED');
  return verifyTripGatewaySignature({
    secret,
    timestamp: request.headers.get('x-ravradar-timestamp'),
    signature: request.headers.get('x-ravradar-signature'),
    method: request.method,
    pathname,
    bodyText,
  });
}

function parsedObject(bodyText) {
  const body = JSON.parse(bodyText);
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('BODY_INVALID');
  return body;
}

async function validatedRecord(body) {
  const supplied = body.record;
  if (!supplied || typeof supplied !== 'object' || Array.isArray(supplied)) throw new Error('RECORD_INVALID');
  const payload = JSON.parse(String(supplied.payload_json || ''));
  const expected = await externalTripRecord({
    owner: { kind: supplied.owner_kind, subject: supplied.owner_subject },
    payload,
    source: supplied.source,
    stored: true,
  });
  if (canonicalJson(supplied) !== canonicalJson(expected)) throw new Error('RECORD_INTEGRITY_INVALID');
  assertNoDirectIdentity(payload);
  return expected;
}

async function shardIndex(record) {
  const key = record.trip_id || record.client_observation_id;
  const digest = await sha256Hex(key);
  return Number.parseInt(digest.slice(0, 8), 16) % DATABASE_BINDINGS.length;
}

async function matchingTripRows(databaseList, record) {
  const rowsByDatabase = await Promise.all(databaseList.map(async (database, index) => {
    const verification = await databaseList[index].prepare(
      `select owner_subject, payload_sha256, payload_json, source from trip_observations
        where client_observation_id = ? or (? is not null and trip_id = ?)
        limit 2`
    ).bind(record.client_observation_id, record.trip_id, record.trip_id).all();
    if (verification?.success !== true || !Array.isArray(verification.results)) throw new Error('TRIP_STORAGE_INVALID');
    return verification.results.map(row => ({ ...row, database_index: index }));
  }));
  return rowsByDatabase.flat();
}

async function compatibleStoredRow(row, record) {
  if (row.owner_subject !== record.owner_subject) return false;
  try {
    const storedPayload = JSON.parse(String(row.payload_json || ''));
    const storedDigestPayload = { ...storedPayload };
    delete storedDigestPayload.submitted_at;
    const storedHashValid = await sha256Hex(canonicalJson(storedDigestPayload)) === row.payload_sha256;
    if (!storedHashValid) return false;
    if (row.payload_sha256 === record.payload_sha256) return true;
    if (row.source !== 'supabase-migration' || record.source !== 'supabase-migration') {
      return false;
    }
    const incomingPayload = JSON.parse(record.payload_json);
    return isLegacyCompatibleTripReplay(storedPayload, incomingPayload, {
      allowMissingDerivedMatchedRuleIds: true,
    });
  } catch {
    return false;
  }
}

async function ownerErased(controlDatabase, ownerSubject) {
  const query = await controlDatabase.prepare(
    `select owner_subject from trip_owner_erasure_tombstones
      where owner_subject = ?
      limit 1`
  ).bind(ownerSubject).all();
  const rows = query?.results;
  if (query?.success !== true || !Array.isArray(rows) || rows.length > 1
    || (rows.length === 1 && rows[0]?.owner_subject !== ownerSubject)) {
    throw new Error('TRIP_ERASURE_STATE_INVALID');
  }
  return rows.length === 1;
}

async function purgeOwnerTrips(databaseList, ownerSubject) {
  let deleted = 0;
  for (const database of databaseList) {
    const result = await database.prepare('delete from trip_observations where owner_subject = ?').bind(ownerSubject).run();
    if (result?.success !== true || !Number.isSafeInteger(result.meta?.changes) || result.meta.changes < 0
      || !Number.isSafeInteger(deleted + result.meta.changes)) {
      throw new Error('TRIP_DELETE_INVALID');
    }
    deleted += result.meta.changes;
  }
  const registry = await databaseList[0].prepare('delete from trip_observation_registry where owner_subject = ?').bind(ownerSubject).run();
  if (registry?.success !== true) throw new Error('TRIP_DELETE_INVALID');
  if (!Number.isSafeInteger(deleted) || deleted < 0) throw new Error('TRIP_DELETE_INVALID');
  return deleted;
}

async function reserveTripIdentity(
  controlDatabase,
  record,
  targetDatabaseIndex,
  expectedPayloadSha256 = record.payload_sha256,
) {
  const reservation = await controlDatabase.prepare(
    `insert into trip_observation_registry (
      client_observation_id, trip_id, owner_subject, payload_sha256, target_database_index
    )
    select ?, ?, ?, ?, ?
    where not exists (
      select 1 from trip_owner_erasure_tombstones where owner_subject = ?
    )
    on conflict do nothing`
  ).bind(
    record.client_observation_id,
    record.trip_id,
    record.owner_subject,
    expectedPayloadSha256,
    targetDatabaseIndex,
    record.owner_subject,
  ).run();
  if (reservation?.success !== true) throw new Error('TRIP_STORAGE_INVALID');
  const verification = await controlDatabase.prepare(
    `select client_observation_id, trip_id, owner_subject, payload_sha256, target_database_index
      from trip_observation_registry
      where client_observation_id = ? or (? is not null and trip_id = ?)
      limit 2`
  ).bind(record.client_observation_id, record.trip_id, record.trip_id).all();
  if (verification?.success !== true || !Array.isArray(verification.results)) throw new Error('TRIP_STORAGE_INVALID');
  const rows = verification.results;
  if (await ownerErased(controlDatabase, record.owner_subject)) {
    throw new Error('TRIP_OWNER_ERASED');
  }
  if (rows.length !== 1
    || rows[0].client_observation_id !== record.client_observation_id
    || (rows[0].trip_id ?? null) !== (record.trip_id ?? null)
    || rows[0].owner_subject !== record.owner_subject
    || rows[0].payload_sha256 !== expectedPayloadSha256
    || Number(rows[0].target_database_index) !== targetDatabaseIndex) {
    throw new Error('TRIP_IDEMPOTENCY_CONFLICT');
  }
}

async function storeTrip(env, body) {
  const record = await validatedRecord(body);
  const databaseList = databases(env);
  if (await ownerErased(databaseList[0], record.owner_subject)) {
    throw new Error('TRIP_OWNER_ERASED');
  }
  const rowsBefore = await matchingTripRows(databaseList, record);
  if (rowsBefore.length > 1
    || (rowsBefore.length === 1 && !await compatibleStoredRow(rowsBefore[0], record))) {
    throw new Error('TRIP_IDEMPOTENCY_CONFLICT');
  }
  const targetDatabaseIndex = await shardIndex(record);
  if (rowsBefore.length === 1
    && Number(rowsBefore[0].database_index) !== targetDatabaseIndex) {
    throw new Error('TRIP_IDEMPOTENCY_CONFLICT');
  }
  // A migration-only compatibility replay must keep both the historical D1
  // row and its registry hash byte-identical. The incoming 4.0.311+
  // privacy/trust projection has a different digest even though it represents
  // the same legacy source row, so reserve/verify against the already-audited
  // stored hash instead of silently rewriting either record.
  const registryPayloadSha256 = rowsBefore.length === 1
    ? rowsBefore[0].payload_sha256
    : record.payload_sha256;
  await reserveTripIdentity(
    databaseList[0],
    record,
    targetDatabaseIndex,
    registryPayloadSha256,
  );
  let insert = { meta: { changes: 0 } };
  if (rowsBefore.length === 0) {
    const database = databaseList[targetDatabaseIndex];
    insert = await database.prepare(
      `insert into trip_observations (
        storage_schema_version, owner_subject, owner_kind, trip_id, client_observation_id,
        observed_at, submitted_at, payload_json, payload_sha256, source
      ) select ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      where not exists (
        select 1 from trip_owner_erasure_tombstones where owner_subject = ?
      )
      on conflict do nothing`
    ).bind(
      record.storage_schema_version,
      record.owner_subject,
      record.owner_kind,
      record.trip_id,
      record.client_observation_id,
      record.observed_at,
      record.submitted_at,
      record.payload_json,
      record.payload_sha256,
      record.source,
      record.owner_subject,
    ).run();
    if (insert?.success !== true || !Number.isSafeInteger(insert.meta?.changes) || insert.meta.changes < 0) throw new Error('TRIP_STORAGE_INVALID');
  }
  if (await ownerErased(databaseList[0], record.owner_subject)) {
    await deleteOwnerTrips(env, { owner_subject: record.owner_subject });
    throw new Error('TRIP_OWNER_ERASED');
  }
  const rows = await matchingTripRows(databaseList, record);
  if (rows.length !== 1 || !await compatibleStoredRow(rows[0], record)) {
    throw new Error('TRIP_IDEMPOTENCY_CONFLICT');
  }
  return { duplicate: rowsBefore.length > 0 || Number(insert?.meta?.changes || 0) === 0 };
}

async function listTrips(env, body) {
  const ownerSubject = body.owner_subject;
  const limit = Math.max(1, Math.min(200, Math.round(Number(body.limit) || 100)));
  if (typeof ownerSubject !== 'string' || !/^(?:usr|anon)_v1_[A-Za-z0-9_-]{43}$/.test(ownerSubject)) {
    throw new Error('TRIP_OWNER_INVALID');
  }
  const databaseList = databases(env);
  if (await ownerErased(databaseList[0], ownerSubject)) return [];
  const collected = [];
  for (const database of databaseList) {
    const query = await database.prepare(
      `select payload_json, payload_sha256, observed_at from trip_observations
        where owner_subject = ?
        order by observed_at desc
        limit ?`
    ).bind(ownerSubject, limit).all();
    if (query?.success !== true || !Array.isArray(query.results)) throw new Error('TRIP_STORAGE_INVALID');
    for (const row of query.results) {
      const storedPayload = JSON.parse(String(row.payload_json || ''));
      const storedDigestPayload = { ...storedPayload };
      delete storedDigestPayload.submitted_at;
      if (await sha256Hex(canonicalJson(storedDigestPayload)) !== row.payload_sha256) {
        throw new Error('TRIP_STORED_RECORD_INTEGRITY_INVALID');
      }
      const schemaVersion = Number(storedPayload.schema_version ?? 1);
      if ([2, 3].includes(schemaVersion)) {
        assertStoredExternalTripContract(storedPayload);
      }
      const payload = externalTripPayload(storedPayload, { stored: true });
      assertNoDirectIdentity(payload);
      assertNoPrivateLocation(payload);
      collected.push(payload);
    }
  }
  if (await ownerErased(databaseList[0], ownerSubject)) return [];
  collected.sort((left, right) => String(right.observed_at || '').localeCompare(String(left.observed_at || '')));
  return collected.slice(0, limit);
}

async function exportTripPage(env, body) {
  if (Object.keys(body).sort().join(',') !== 'cursor,owner_subject'
    || !/^usr_v1_[A-Za-z0-9_-]{43}$/.test(String(body.owner_subject || ''))) {
    throw new Error('TRIP_OWNER_INVALID');
  }
  const ownerSubject = body.owner_subject;
  const sharedSecret = String(env.TRIP_GATEWAY_SHARED_SECRET || '');
  const now = Date.now();
  // This is a storage-time cutoff, not an atomic transaction across shards.
  // Deliberately exclude the current millisecond so later inserts cannot join
  // a page merely because they carry an old, client-supplied observation time.
  const state = body.cursor === null
    ? { after: '', snapshotAt: new Date(now - 1).toISOString() }
    : await readTripExportCursor({ sharedSecret, ownerSubject, cursor: body.cursor, now });
  const databaseList = databases(env);
  if (await ownerErased(databaseList[0], ownerSubject)) throw new Error('TRIP_OWNER_ERASED');
  const collected = [];
  const identities = new Set();
  for (const database of databaseList) {
    const query = await database.prepare(
      `select client_observation_id, owner_subject, created_at, payload_json, payload_sha256 from trip_observations
        where owner_subject = ? and client_observation_id > ? and created_at <= ?
        order by client_observation_id asc
        limit ?`
    ).bind(ownerSubject, state.after, state.snapshotAt, 201).all();
    if (query?.success !== true || !Array.isArray(query.results) || query.results.length > 201) throw new Error('TRIP_EXPORT_INVALID');
    for (const row of query.results) {
      const identity = row.client_observation_id;
      if (row.owner_subject !== ownerSubject
        || typeof identity !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(identity)
        || identity <= state.after || identities.has(identity)
        || typeof row.created_at !== 'string' || !Number.isFinite(Date.parse(row.created_at))
        || Date.parse(row.created_at) > Date.parse(state.snapshotAt)) throw new Error('TRIP_EXPORT_INVALID');
      const payload = JSON.parse(String(row.payload_json || ''));
      if (payload?.client_observation_id !== identity) throw new Error('TRIP_EXPORT_INVALID');
      const digestPayload = { ...payload };
      delete digestPayload.submitted_at;
      if (await sha256Hex(canonicalJson(digestPayload)) !== row.payload_sha256) {
        throw new Error('TRIP_STORED_RECORD_INTEGRITY_INVALID');
      }
      assertStoredExternalTripContract(payload);
      assertNoDirectIdentity(payload);
      assertNoPrivateLocation(payload);
      // Do not run the display/model projection: the authenticated owner gets
      // the stored payload, including historical quality/model information.
      identities.add(identity);
      collected.push(payload);
    }
  }
  if (await ownerErased(databaseList[0], ownerSubject)) throw new Error('TRIP_OWNER_ERASED');
  // Match SQLite's binary TEXT ordering, not a locale-dependent comparison.
  collected.sort((a, b) => a.client_observation_id < b.client_observation_id ? -1 : 1);
  const rows = collected.slice(0, 200);
  const nextCursor = collected.length > 200
    ? await createTripExportCursor({
      sharedSecret, ownerSubject, after: rows.at(-1).client_observation_id,
      snapshotAt: state.snapshotAt,
    })
    : null;
  return { rows, snapshot_at: state.snapshotAt, next_cursor: nextCursor };
}

async function countTrips(env) {
  let total = 0;
  for (const database of databases(env)) {
    const query = await database.prepare('select count(*) as trip_count from trip_observations').all();
    const rows = query?.results;
    if (query?.success !== true || !Array.isArray(rows) || rows.length !== 1
      || !Number.isSafeInteger(rows[0]?.trip_count) || rows[0].trip_count < 0) {
      throw new Error('TRIP_COUNT_INVALID');
    }
    total += rows[0].trip_count;
  }
  if (!Number.isSafeInteger(total) || total < 0) throw new Error('TRIP_COUNT_INVALID');
  return total;
}

async function countAdminTripSummary(env) {
  let tripCount = 0, syntheticTestCount = 0;
  for (const database of databases(env)) {
    const query = await database.prepare(`select count(*) as trip_count,
      coalesce(sum(case when json_valid(payload_json) then
        case when json_type(payload_json, '$.observation_origin') = 'text'
          and json_extract(payload_json, '$.observation_origin') = 'synthetic-test'
        then 1 else 0 end else 0 end), 0) as synthetic_test_count
      from trip_observations`).all();
    const rows = query?.results, row = rows?.[0];
    if (query?.success !== true || !Array.isArray(rows) || rows.length !== 1
      || !Number.isSafeInteger(row?.trip_count) || row.trip_count < 0
      || !Number.isSafeInteger(row?.synthetic_test_count) || row.synthetic_test_count < 0
      || row.synthetic_test_count > row.trip_count) throw new Error('TRIP_COUNT_INVALID');
    tripCount += row.trip_count; syntheticTestCount += row.synthetic_test_count;
  }
  if (!Number.isSafeInteger(tripCount) || !Number.isSafeInteger(syntheticTestCount)) throw new Error('TRIP_COUNT_INVALID');
  return { trip_count: tripCount, synthetic_test_count: syntheticTestCount,
    scope: 'active-d1-all-stored-rows-including-test-legacy-anonymous' };
}

async function assertOwnerTripRowsAbsent(databaseList, ownerSubject) {
  for (const database of databaseList) {
    const query = await database.prepare(
      'select owner_subject from trip_observations where owner_subject = ? limit 1'
    ).bind(ownerSubject).all();
    if (query?.success !== true || !Array.isArray(query.results) || query.results.length !== 0) {
      throw new Error('TRIP_DELETE_INVALID');
    }
  }
  const registry = await databaseList[0].prepare(
    'select owner_subject from trip_observation_registry where owner_subject = ? limit 1'
  ).bind(ownerSubject).all();
  if (registry?.success !== true || !Array.isArray(registry.results) || registry.results.length !== 0) {
    throw new Error('TRIP_DELETE_INVALID');
  }
}

const erasureOwnerSubjectPattern = /^(?:usr|anon)_v1_[A-Za-z0-9_-]{43}$/;

async function assertOwnerTripTombstones(databaseList, ownerSubject) {
  for (const database of databaseList) {
    if (!await ownerErased(database, ownerSubject)) throw new Error('TRIP_DELETE_INVALID');
  }
}

export async function assertOwnerTripErasureReadback(env, ownerSubject) {
  if (typeof ownerSubject !== 'string' || !erasureOwnerSubjectPattern.test(ownerSubject)) {
    throw new Error('TRIP_OWNER_INVALID');
  }
  const databaseList = databases(env);
  await assertOwnerTripRowsAbsent(databaseList, ownerSubject);
  await assertOwnerTripTombstones(databaseList, ownerSubject);
}

export async function deleteOwnerTrips(env, body, { verifyTombstones = false } = {}) {
  const ownerSubject = body.owner_subject;
  if (typeof ownerSubject !== 'string' || !erasureOwnerSubjectPattern.test(ownerSubject)) {
    throw new Error('TRIP_OWNER_INVALID');
  }
  const databaseList = databases(env);
  // Control first stops new reservations; each local barrier also excludes
  // already-reserved inserts atomically inside that shard's INSERT statement.
  for (const database of databaseList) {
    const tombstone = await database.prepare(
      `insert into trip_owner_erasure_tombstones (owner_subject)
        values (?)
        on conflict do nothing`
    ).bind(ownerSubject).run();
    if (tombstone?.success !== true) throw new Error('TRIP_DELETE_INVALID');
  }
  const deleted = await purgeOwnerTrips(databaseList, ownerSubject);
  await assertOwnerTripRowsAbsent(databaseList, ownerSubject);
  if (verifyTombstones) {
    await assertOwnerTripTombstones(databaseList, ownerSubject);
  }
  return deleted;
}

export async function handleRequest(request, env) {
  const url = new URL(request.url);
  // The operator controls this encrypted setting outside ordinary Wrangler vars.
  const restoreHold = env.TRIP_RESTORE_HOLD;
  const restoreHeld = restoreHold !== undefined && restoreHold !== 'false';
  if (request.method === 'GET' && url.pathname === '/health') {
    return json(200, {
      ok: true,
      service: 'ravradar-trip-gateway',
      contract_version: '4.0.311',
      model_bundle_sha256: ravScoreModelBinding().modelBundleSha256,
      storage_schema_version: 1,
      idempotency_registry_schema_version: 2,
      owner_erasure_tombstone_schema_version: 1,
      trip_export_version: 1,
      shards: 10,
      ...(restoreHeld ? { restore_hold: true } : {}),
    });
  }
  if (request.method !== 'POST' || !['/v1/trips/store', '/v1/trips/list', '/v1/trips/export-page', '/v1/trips/count', '/v1/trips/delete-owner', TRIP_FORECAST_WITNESS_PATH, AGGREGATE_PATH, AGGREGATE_VERIFY_PATH].includes(url.pathname)) {
    return json(404, { ok: false, error: 'NOT_FOUND' });
  }
  try {
    const bodyText = await requestBody(request);
    if (!await authorized(request, env, url.pathname, bodyText)) return json(401, { ok: false, error: 'UNAUTHORIZED' });
    if (restoreHeld) return json(503, { ok: false, error: 'TRIP_RESTORE_HOLD' });
    const body = parsedObject(bodyText);
    // Aggregate preparation and frozen export are separately opt-in; OFF must do no D1 work.
    if ((url.pathname === AGGREGATE_PATH || url.pathname === AGGREGATE_VERIFY_PATH)
        && env.TRIP_AGGREGATE_ENABLED !== 'true') return json(404, { ok: false, error: 'NOT_FOUND' });
    if (url.pathname === AGGREGATE_PATH) return json(200, { ok: true, report: await handleTripWeatherAggregate(databases(env), body) });
    if (url.pathname === AGGREGATE_VERIFY_PATH) return json(200, { ok: true, report: await handleVerifyTripWeatherAggregate(databases(env), body) });
    if (url.pathname === '/v1/trips/count') {
      try {
        if (body.operation === 'admin-summary') {
          if (Object.keys(body).join(',') !== 'operation') throw new Error('TRIP_COUNT_INVALID');
          return json(200, { ok: true, ...await countAdminTripSummary(env) });
        }
        return json(200, { ok: true, trip_count: await countTrips(env) });
      } catch {
        return json(503, { ok: false, error: 'COUNT_UNAVAILABLE' });
      }
    }
    if (url.pathname === TRIP_FORECAST_WITNESS_PATH) {
      const reading = !Object.hasOwn(body, 'witness');
      if (reading) assertTripForecastWitnessLookup(body);
      else assertTripForecastWitnessRequest(body);
      const shards = databases(env);
      const database = shards[await shardIndex(body)];
      const erased = await ownerErased(shards[0], body.owner_subject);
      if (reading) {
        const candidate = erased ? null : await readTripForecastCandidate(database, body);
        return json(200, { ok: true, candidate });
      }
      const stored = !erased && await storeTripForecastWitness(database, body);
      return json(200, { ok: true, witness_stored: stored });
    }
    if (url.pathname === '/v1/trips/store') return json(200, { ok: true, ...await storeTrip(env, body) });
    if (url.pathname === '/v1/trips/list') return json(200, { ok: true, rows: await listTrips(env, body) });
    if (url.pathname === '/v1/trips/export-page') return json(200, { ok: true, ...await exportTripPage(env, body) });
    if (url.pathname === '/v1/trips/delete-owner') return json(200, { ok: true, deleted: await deleteOwnerTrips(env, body) });
  } catch (error) {
    const knownConflict = error?.message === 'TRIP_IDEMPOTENCY_CONFLICT';
    return json(knownConflict ? 409 : 400, { ok: false, error: knownConflict ? 'TRIP_IDEMPOTENCY_CONFLICT' : 'INVALID_REQUEST' });
  }
}

export default { fetch: handleRequest };
