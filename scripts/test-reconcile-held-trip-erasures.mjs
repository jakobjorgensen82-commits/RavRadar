import assert from 'node:assert/strict';
import { verifyPortableTripR2ProbeAccess } from './lib/portable-trip-r2-probe.mjs';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { handleRequest } from '../cloudflare/trip-gateway/worker.js';
import {
  canonicalJson, deleteCloudflareTrips, externalOwnerSubject, listCloudflareTrips, storeCloudflareTrip,
} from '../supabase/functions/_shared/trip-storage.js';
import {
  identifyCloudflareTripRestore, openRetainedTripSnapshot, prepareRetainedTripSnapshot,
  reconcileCloudflareHeldTripErasures, reconcileHeldTripErasures, replayAdditiveRetainedTripSnapshot,
  resumeRetainedTripSnapshot, sealRetainedTripSnapshot, verifyCloudflarePortableTripReplay,
} from './lib/reconcile-held-trip-erasures.mjs';

const migrations = ['001_trip_observations', '002_owner_export_keyset', '003_owner_erasure_insert_guard']
  .map(name => readFileSync(new URL(`../cloudflare/trip-gateway/migrations/${name}.sql`, import.meta.url), 'utf8'));
const sharedSecret = 'synthetic-restore-hold-probe-secret';
const gatewayUrl = 'https://trip-restore-test.example.workers.dev';
const epoch = 'e'.repeat(64);
const time = '2026-08-26T10:00:00.000Z';
const observation = id => ({
  client_observation_id: id, trip_id: null, observed_at: time, submitted_at: time,
  actual_zone_id: 'DK-B01-01', actual_coastal_part_id: 'DK-B01-01-P01',
  hunt_mode: 'beach', found: false, result: 'none', gps: null,
});

function fixture(t) {
  const databases = Array.from({ length: 10 }, () => new DatabaseSync(':memory:'));
  t.after(() => databases.forEach(database => database.close()));
  for (const database of databases) for (const migration of migrations) database.exec(migration);
  const active = [...databases];
  const env = { TRIP_GATEWAY_SHARED_SECRET: sharedSecret };
  let interrupt = false;
  const shards = active.map((_, index) => ({
    prepare(sql) {
      return { bind(...parameters) {
        return {
          async all() {
            return { success: true, results: active[index].prepare(sql).all(...parameters) };
          },
          async run() {
            if (index === 1 && interrupt && sql.startsWith('insert into trip_owner_erasure_tombstones')) {
              return { success: false };
            }
            return { success: true, meta: { changes: Number(active[index].prepare(sql).run(...parameters).changes) } };
          },
        };
      } };
    },
  }));
  for (const [index, shard] of shards.entries()) env[`TRIP_DB_${index}`] = shard;
  const config = { gatewayUrl, sharedSecret, fetchImpl: (url, init) => handleRequest(new Request(url, init), env) };
  return {
    active, config, shards,
    hold(value) { env.TRIP_RESTORE_HOLD = value; },
    interrupt(value) { interrupt = value; },
  };
}

test('recovery replays a pending erasure on a rolled-back data shard while ordinary access stays held', async t => {
  const live = fixture(t);
  const snapshot = fixture(t);
  const erased = await externalOwnerSubject({ userId: '11111111-1111-4111-8111-111111111111', secret: sharedSecret });
  const other = await externalOwnerSubject({ userId: '22222222-2222-4222-8222-222222222222', secret: sharedSecret });
  const erasedRow = observation('33333333-3333-4333-8333-333333333333');
  const otherRow = observation('44444444-4444-4444-8444-444444444444');
  const pendingId = '99999999-9999-4999-8999-999999999999';
  for (const { config, active } of [live, snapshot]) {
    await storeCloudflareTrip({ ...config, owner: erased, payload: erasedRow });
    await storeCloudflareTrip({ ...config, owner: other, payload: otherRow });
    for (const db of active) {
      db.prepare('update trip_observations set created_at = ?').run(time);
      db.prepare('update trip_observation_registry set created_at = ?').run(time);
    }
  }
  live.active[0].prepare(`insert into trip_observation_registry
    (client_observation_id,trip_id,owner_subject,payload_sha256,target_database_index,created_at)
    values (?,null,?,?,1,?)`).run(pendingId, other.subject, 'a'.repeat(64), time);
  const list = owner => listCloudflareTrips({ ...live.config, ownerSubject: owner.subject });
  const count = (table, owner) => live.active.reduce((total, db) => total
    + db.prepare(`select count(*) as n from ${table} where owner_subject = ?`).get(owner.subject).n, 0);
  live.interrupt(true);
  await assert.rejects(deleteCloudflareTrips({ ...live.config, ownerSubject: erased.subject }));
  assert.equal(count('trip_owner_erasure_tombstones', erased), 1);
  assert.deepEqual(await list(erased), []);
  live.interrupt(false);
  live.hold('true');
  const saved = await prepareRetainedTripSnapshot(live.shards, [erased.subject]);
  const retainedTripRowsSha256 = saved.sha256;

  const projectRef = 'tttttttttttttttttttt';
  const accountId = 'c'.repeat(32);
  const serviceKey = 'sb_secret_SYNTHETIC_DELETE_TEST';
  const cloudflareToken = 'SYNTHETIC_LOCAL_D1_TEST_ONLY';
  const publishableKey = 'synthetic-public-readiness-key';
  const versionId = '66666666-6666-4666-8666-666666666666';
  const deploymentId = '77777777-7777-4777-8777-777777777777';
  const restoreFrom = '2026-08-26T09:00:00.000Z';
  const captureAt = '2026-08-26T12:00:00.123456Z';
  const bindings = live.shards.map((_, index) => ({
    binding: `TRIP_DB_${index}`, database_name: `ravradar-trips-${index}`,
    database_id: `55555555-5555-4555-8555-${String(index).padStart(12, '0')}`,
  }));
  const targetIndex = snapshot.active.findIndex(database => database.prepare(
    'select 1 from trip_observations where client_observation_id = ?',).get(erasedRow.client_observation_id));
  assert.ok(targetIndex > 0, 'This fixture models a data shard and keeps control state intact');
  const databaseId = bindings[targetIndex].database_id;
  const baseRestoreUrl = `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/time_travel/`;
  const providerBookmark = 'synthetic-selected-bookmark';
  const journalCoveredFrom = '2026-08-26T06:00:00.000Z';
  const baselineLookup = {
    method: 'GET', url: baseRestoreUrl + 'bookmark?timestamp=' + encodeURIComponent(journalCoveredFrom), status: 200,
    body: { success: true, result: { bookmark: 'synthetic-older-baseline-bookmark' } },
  };
  const scope = { accountId, projectRef, bindings, versionId, deploymentId };
  const restorePlan = {
    intentId: '88888888-8888-4888-8888-888888888888', sourceSha: 'e'.repeat(40), runId: '1234', attempt: 1,
    heldAt: '2026-08-26T11:55:00.123456Z', snapshotAt: '2026-08-26T11:55:30.000Z', captureAt, journalCoveredFrom, retainedTripRowsSha256,
    targets: [{
      databaseId, at: restoreFrom, bookmark: providerBookmark, baselineLookup,
      lookup: { method: 'GET', url: baseRestoreUrl + 'bookmark?timestamp=' + encodeURIComponent(restoreFrom), status: 200,
        body: { success: true, result: { bookmark: providerBookmark } } },
    }],
  };
  const archiveSecret = 'synthetic-local-trip-before-image-encryption-secret';
  const unverifiedControlPlan = { ...restorePlan,
    targets: [{ ...restorePlan.targets[0], databaseId: bindings[0].database_id }],
  };
  assert.throws(() => sealRetainedTripSnapshot({ scope, plan: unverifiedControlPlan, snapshot: saved, archiveSecret }),
    /TRIP_RESTORE_CONTROL_STATE_UNVERIFIED/);
  const sealed = sealRetainedTripSnapshot({ scope, plan: restorePlan, snapshot: saved, archiveSecret });
  restorePlan.retainedArchiveSha256 = sealed.sha256;
  assert.equal(sealed.archive.includes(otherRow.client_observation_id), false);
  assert.notEqual(sealRetainedTripSnapshot({ scope, plan: restorePlan, snapshot: saved, archiveSecret }).sha256, sealed.sha256);
  const directory = mkdtempSync(join(tmpdir(), 'ravradar-test-d1-restore-'));
  const filename = join(directory, 'retained-trips.enc');
  t.after(() => {
    unlinkSync(filename);
    rmdirSync(directory);
  });
  writeFileSync(filename, sealed.archive, { flag: 'wx', mode: 0o600 });
  const reopened = openRetainedTripSnapshot({
    scope, plan: restorePlan, archive: readFileSync(filename), archiveSecret,
  });
  assert.deepEqual(reopened, JSON.parse(JSON.stringify(saved.rows)));
  const hold = { intentId: restorePlan.intentId, heldAt: restorePlan.heldAt };
  const savedEnvelope = readFileSync(filename);
  const resumed = resumeRetainedTripSnapshot({ scope, hold, archive: savedEnvelope, archiveSecret });
  assert.equal(savedEnvelope.includes(providerBookmark), false);
  assert.equal(savedEnvelope.includes(otherRow.client_observation_id), false);
  assert.equal(resumed.plan.runId, '1234');
  assert.equal(resumed.plan.attempt, 1);
  assert.equal(resumed.sha256, sealed.sha256);
  assert.deepEqual(resumed.rows, reopened);
  assert.deepEqual(resumed.plan.variants, saved.variants);
  const legacyEnvelope = sealRetainedTripSnapshot({
    scope, plan: restorePlan, snapshot: {rows: saved.rows, sha256: saved.sha256}, archiveSecret,
  });
  assert.deepEqual(openRetainedTripSnapshot({scope,
    plan: {...restorePlan, retainedArchiveSha256: legacyEnvelope.sha256}, archive: legacyEnvelope.archive, archiveSecret,
  }), reopened);
  assert.equal(Object.hasOwn(resumeRetainedTripSnapshot({
    scope, hold, archive: legacyEnvelope.archive, archiveSecret,
  }).plan, 'variants'), false);
  assert.deepEqual(resumed.plan.targets, [{ databaseId, at: restoreFrom, bookmark: providerBookmark }]);
  assert.equal(Object.hasOwn(resumed.plan, 'captureAt'), false);
  assert.deepEqual(resumeRetainedTripSnapshot({ scope, hold: { ...hold, heldAt: '2026-08-26T11:55:00.123456+00:00' },
    archive: savedEnvelope, archiveSecret }), resumed);
  const reversedBindings = { ...scope, bindings: [...bindings.slice(1), bindings[0]] };
  const alteredEnvelope = Buffer.from(savedEnvelope);
  alteredEnvelope[alteredEnvelope.length - 1] ^= 1;
  for (const override of [{ archive: alteredEnvelope },
    { hold: { ...hold, heldAt: '2026-08-26T11:55:00.123457+00:00' } },
    { hold: { ...hold, intentId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' } },
    { scope: { ...scope, deploymentId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' } },
    { scope: reversedBindings }]) {
    assert.throws(() => resumeRetainedTripSnapshot({ scope, hold, archive: savedEnvelope, archiveSecret, ...override }),
      /TRIP_RESTORE_RETAINED_ARCHIVE_UNVERIFIED/);
  }
  const resumedPlan = { ...resumed.plan, captureAt, retainedArchiveSha256: resumed.sha256,
    targets: [{ ...resumed.plan.targets[0], baselineLookup, lookup: restorePlan.targets[0].lookup }] };

  live.active[targetIndex] = snapshot.active[targetIndex];
  assert.equal(count('trip_owner_erasure_tombstones', erased), 1);
  assert.equal(count('trip_observations', erased), 1);
  await assert.rejects(list(erased));

  const restoreReplies = [{
    databaseId, method: 'POST', url: baseRestoreUrl + 'restore?bookmark=' + providerBookmark, status: 200,
    startedAt: '2026-08-26T11:56:00.000Z', completedAt: '2026-08-26T11:58:00.000Z',
    body: { success: true, result: { bookmark: 'synthetic-after-restore-bookmark', previous_bookmark: 'synthetic-before-restore-bookmark' } },
  }];
  const restoreIdentity = identifyCloudflareTripRestore({ ...scope, plan: restorePlan, replies: restoreReplies });
  assert.equal(restoreIdentity.restoreFrom, journalCoveredFrom);
  assert.equal(restoreIdentity.captureAt, captureAt);
  assert.notEqual(restoreIdentity.epoch, epoch);
  let primaryRead = true;
  let portableReads = 0;
  let portableDefinitionReads = 0;
  let portableWritesReported = 0;
  let changePortableRows = false;
  const proofClientId = '90000000-0000-4000-8000-000000000001';
  let edgeMode = 'd1';
  let providerRequests = 0;
  let d1Requests = 0;
  let d1Writes = 0;
  const activeHold = [{ hold_id: restorePlan.intentId, held_at: restorePlan.heldAt }];
  let holdReadbacks = [];
  const reinsertedTables = [];
  const provider = {
    bindings, projectRef, accountId, serviceKey, cloudflareToken, restorePlan: resumedPlan, restoreReplies,
    retainedArchive: readFileSync(filename), archiveSecret,
    gatewayUrl, sharedSecret, publishableKey, versionId, deploymentId,
    async fetchImpl(input, init) {
      providerRequests += 1;
      const url = new URL(input);
      const request = new Request(input, init);
      if (url.origin === gatewayUrl) return live.config.fetchImpl(input, init);
      if (url.hostname === `${projectRef}.supabase.co`) {
        if (request.method === 'OPTIONS') {
          assert.match(url.pathname, /^\/functions\/v1\/(trip-log|submit-observation)$/);
          assert.equal(request.headers.get('apikey'), publishableKey);
          return new Response(null, { status: 204, headers: {
            'access-control-allow-origin': 'https://ravradar.dk', 'x-ravradar-trip-contract-version': '4.0.311',
            'x-ravradar-trip-storage-mode': edgeMode, 'x-ravradar-trip-export-version': '1',
          } });
        }
        if (url.pathname === '/rest/v1/rpc/read_trip_erasure_recovery_hold') {
          assert.equal(request.method, 'GET');
          assert.equal(request.redirect, 'error');
          assert.equal(request.headers.get('apikey'), serviceKey);
          assert.equal(request.headers.get('authorization'), null);
          assert.equal(request.body, null);
          return Response.json(holdReadbacks.shift() ?? activeHold);
        }
        assert.equal(request.method, 'POST');
        assert.equal(request.redirect, 'error');
        assert.equal(url.pathname, '/rest/v1/rpc/read_trip_erasure_restore_subjects');
        assert.equal(request.headers.get('apikey'), serviceKey);
        assert.equal(request.headers.get('authorization'), null);
        assert.deepEqual(await request.json(), {
          p_hold_id: restorePlan.intentId, p_restore_from: journalCoveredFrom, p_capture_at: captureAt, p_after_subject: null,
        });
        return Response.json([{ owner_subject: erased.subject }]);
      }
      assert.equal(url.hostname, 'api.cloudflare.com');
      assert.equal(request.headers.get('authorization'), `Bearer ${cloudflareToken}`);
      const workerPath = `/client/v4/accounts/${accountId}/workers/scripts/ravradar-trip-gateway`;
      if (url.pathname === workerPath + '/deployments') {
        assert.equal(request.method, 'GET');
        return Response.json({ success: true, result: { deployments: [{
          id: deploymentId, strategy: 'percentage', versions: [{ version_id: versionId, percentage: 100 }],
        }] } });
      }
      if (url.pathname === workerPath + '/versions/' + versionId) {
        assert.equal(request.method, 'GET');
        return Response.json({ success: true, result: { id: versionId, resources: { bindings: bindings.map(binding => ({
          type: 'd1', name: binding.binding, id: binding.database_id,
        })) } } });
      }
      assert.equal(request.method, 'POST');
      assert.equal(request.redirect, 'error');
      const index = bindings.findIndex(binding => url.pathname ===
        `/client/v4/accounts/${accountId}/d1/database/${binding.database_id}/query`);
      assert.notEqual(index, -1);
      d1Requests += 1;
      const body = await request.json();
      if (body.sql === "select sql from sqlite_master where name = 'trip_observations' and type = 'table'"
        && request.cache === 'no-store') {
        assert.deepEqual(body.params, []);
        portableDefinitionReads += 1;
        return Response.json({ success: true, result: [{
          success: true, results: live.active[index].prepare(body.sql).all(),
          meta: { served_by_primary: primaryRead, changed_db: portableWritesReported > 0, rows_written: portableWritesReported },
        }] });
      }
      if (body.sql.startsWith('with projected as (')) {
        assert.equal(request.cache, 'no-store');
        assert.equal(index, portableReads % 10);
        assert.match(body.params[0], /^\d+$/);
        assert.doesNotMatch(body.sql, /\b(insert|update|delete|pragma)\b/i);
        assert.doesNotMatch(body.sql, /trip_storage_control|trip_weather_aggregate/);
        if (changePortableRows && portableReads === 50) {
          live.active[7].prepare('update trip_observations set forecast_witness = ? where client_observation_id = ?')
            .run(exactWitness.replace('b'.repeat(64), 'c'.repeat(64)), proofClientId);
        }
        portableReads += 1;
        return Response.json({ success: true, result: [{
          success: true, results: live.active[index].prepare(body.sql).all(...body.params),
          meta: { served_by_primary: primaryRead, changed_db: portableWritesReported > 0, rows_written: portableWritesReported },
        }] });
      }
      if (body.sql.startsWith('select *')) {
        if (body.sql.includes(' collate binary ')) assert.deepEqual(body.params, ['']);
        else assert.ok(body.params.length === 1 && [otherRow.client_observation_id, pendingId].includes(body.params[0]));
      } else if (/^insert into trip_(observations|observation_registry) /.test(body.sql)) {
        assert.ok(body.params.includes(other.subject));
        reinsertedTables.push(body.sql.split(' ')[2]);
      } else assert.deepEqual(body.params, [erased.subject]);
      assert.equal(body.sql.includes(erased.subject), false);
      const read = body.sql.startsWith('select');
      if (!read) d1Writes += 1;
      const statement = live.shards[index].prepare(body.sql).bind(...body.params);
      const result = read ? await statement.all() : await statement.run();
      return Response.json({ success: true, result: [{
        ...result, results: result.results ?? [], meta: { ...result.meta, served_by_primary: !read || primaryRead },
      }] });
    },
  };
  await assert.rejects(reconcileCloudflareHeldTripErasures({
    ...provider, restorePlan: { ...unverifiedControlPlan, retainedArchiveSha256: sealed.sha256 },
  }), /TRIP_RESTORE_CONTROL_STATE_UNVERIFIED/);
  assert.equal(providerRequests, 0);
  await assert.rejects(reconcileCloudflareHeldTripErasures({
    ...provider, restoreReplies: [{ ...restoreReplies[0], method: 'GET' }],
  }), /TRIP_RESTORE_RECEIPT_UNVERIFIED/);
  await assert.rejects(reconcileCloudflareHeldTripErasures({
    ...provider, restorePlan: { ...restorePlan, snapshotAt: restoreReplies[0].startedAt },
  }), /TRIP_RESTORE_RECEIPT_UNVERIFIED/);
  await assert.rejects(reconcileCloudflareHeldTripErasures({
    ...provider, restorePlan: { ...restorePlan, journalCoveredFrom: '2026-08-26T09:00:00.000001Z' },
  }), /TRIP_RESTORE_RECEIPT_UNVERIFIED/);
  await assert.rejects(reconcileCloudflareHeldTripErasures({
    ...provider, restorePlan: { ...restorePlan, targets: [{
      ...restorePlan.targets[0],
      baselineLookup: { ...baselineLookup, body: { success: true, result: { bookmark: providerBookmark } } },
    }] },
  }), /TRIP_RESTORE_RECEIPT_UNVERIFIED/);
  assert.equal(d1Requests, 0);
  const changedArchive = Buffer.from(sealed.archive);
  changedArchive[changedArchive.length - 1] ^= 1;
  const changedArchiveDigest = createHash('sha256').update(changedArchive).digest('hex');
  for (const overrides of [
    { retainedArchive: undefined, retainedTripRows: saved.rows },
    { retainedArchive: changedArchive },
    { retainedArchive: changedArchive, restorePlan: { ...restorePlan, retainedArchiveSha256: changedArchiveDigest } },
    { archiveSecret: archiveSecret + '-incorrect' },
    { restorePlan: { ...restorePlan, runId: '5678' } },
    { restorePlan: { ...restorePlan, snapshotAt: '2026-08-26T11:55:31.000Z' } },
    { restorePlan: { ...restorePlan, retainedTripRowsSha256: 'a'.repeat(64) } },
    { restorePlan: { ...restorePlan, variants: ['forecast-witness', ...saved.variants.slice(1)] } },
  ]) {
    await assert.rejects(reconcileCloudflareHeldTripErasures({ ...provider, ...overrides }), /TRIP_RESTORE_RETAINED_ARCHIVE_UNVERIFIED/);
  }
  assert.equal(providerRequests, 0);
  for (const readbacks of [
    [[]],
    [[{ hold_id: null, held_at: null }]],
    [[{ hold_id: restorePlan.intentId, held_at: '2026-08-26T11:55:00.123457Z' }]],
    [activeHold, [{ hold_id: null, held_at: null }]],
    [activeHold, [{ hold_id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', held_at: restorePlan.heldAt }]],
  ]) {
    holdReadbacks = [...readbacks];
    await assert.rejects(reconcileCloudflareHeldTripErasures(provider), /TRIP_RESTORE_HOLD_UNVERIFIED/);
    assert.equal(d1Requests, 0);
    assert.equal(holdReadbacks.length, 0);
  }
  edgeMode = 'supabase';
  await assert.rejects(reconcileCloudflareHeldTripErasures(provider), /TRIP_RESTORE_HOLD_UNVERIFIED/);
  assert.equal(d1Requests, 0);
  edgeMode = 'd1';
  const verifyOnly = () => reconcileCloudflareHeldTripErasures({ ...provider, verifyOnly: true });
  await assert.rejects(verifyOnly(), /TRIP_DELETE_INVALID/);
  assert.equal(d1Writes, 0, 'A remaining trip must not turn a readback into a replay');
  const otherDb = live.active.find(db => db.prepare('select 1 from trip_observations where owner_subject = ?').get(other.subject));
  const original = otherDb.prepare('select * from trip_observations where owner_subject = ?').get(other.subject);
  otherDb.prepare('update trip_observations set payload_json = ? where owner_subject = ?').run('{}', other.subject);
  await assert.rejects(reconcileCloudflareHeldTripErasures(provider), /TRIP_RESTORE_RETAINED_ROWS_MISMATCH/);
  assert.equal(d1Writes, 0, 'Retained row conflicts must be found before erasure replay can write');
  assert.equal(count('trip_observations', erased), 1);
  otherDb.prepare('update trip_observations set payload_json = ? where owner_subject = ?').run(original.payload_json, other.subject);
  const result = await reconcileCloudflareHeldTripErasures(provider);
  assert.deepEqual(result, {
    kind: 'TRIP_RESTORE_ERASURE_JOURNAL_REPLAYED', epoch: restoreIdentity.epoch, owners: 1, removedRows: 1, recoveredRows: 0, retainedTripRowsSha256,
  });
  assert.deepEqual(reinsertedTables.splice(0), []);
  assert.equal(live.active[0].prepare('select created_at from trip_observation_registry where client_observation_id = ?').get(pendingId).created_at, time);
  assert.ok(live.active.every(db => !db.prepare('select 1 from trip_observations where client_observation_id = ?').get(pendingId)));
  assert.equal(count('trip_observations', erased), 0);
  assert.equal(count('trip_observation_registry', erased), 0);
  assert.equal(count('trip_owner_erasure_tombstones', erased), 10);
  await assert.rejects(list(erased));
  const writesAfterReplay = d1Writes;
  assert.deepEqual(await verifyOnly(), {
    kind: 'TRIP_RESTORE_ERASURE_JOURNAL_READBACK_VERIFIED', epoch: restoreIdentity.epoch, owners: 1, retainedTripRowsSha256,
  });
  const mutablePlan = structuredClone(resumedPlan);
  let mutated = false;
  const boundReadback = await reconcileCloudflareHeldTripErasures({
    ...provider, restorePlan: mutablePlan, verifyOnly: true,
    async fetchImpl(input, init) {
      if (!mutated && new URL(input).pathname === '/rest/v1/rpc/read_trip_erasure_recovery_hold') {
        mutated = true;
        mutablePlan.intentId = '90000000-0000-4000-8000-000000000005';
        mutablePlan.heldAt = '2026-08-26T11:56:00Z';
        mutablePlan.targets.length = 0;
      }
      return provider.fetchImpl(input, init);
    },
  });
  assert.equal(mutated, true);
  assert.deepEqual(boundReadback, {
    kind: 'TRIP_RESTORE_ERASURE_JOURNAL_READBACK_VERIFIED', epoch: restoreIdentity.epoch, owners: 1, retainedTripRowsSha256,
  });
  assert.equal(d1Writes, writesAfterReplay, 'The authenticated plan must survive awaited readback without issuing writes');
  const erasedInTarget = live.active[targetIndex].prepare(
    'select * from trip_owner_erasure_tombstones where owner_subject = ?'
  ).get(erased.subject);
  live.active[targetIndex].prepare('delete from trip_owner_erasure_tombstones where owner_subject = ?').run(erased.subject);
  await assert.rejects(verifyOnly(), /TRIP_DELETE_INVALID/);
  live.active[targetIndex].prepare('insert into trip_owner_erasure_tombstones (owner_subject, erased_at) values (?, ?)').run(
    erasedInTarget.owner_subject, erasedInTarget.erased_at,
  );
  const control = live.active[0];
  const originalReservation = control.prepare(
    'select * from trip_observation_registry where client_observation_id = ?'
  ).get(otherRow.client_observation_id);
  control.prepare(`insert into trip_observation_registry
    (client_observation_id, trip_id, owner_subject, payload_sha256, target_database_index, created_at)
    values (?, ?, ?, ?, ?, ?)`).run(
    erasedRow.client_observation_id, null, erased.subject, originalReservation.payload_sha256, targetIndex, time,
  );
  await assert.rejects(verifyOnly(), /TRIP_DELETE_INVALID/);
  control.prepare('delete from trip_observation_registry where client_observation_id = ?').run(erasedRow.client_observation_id);
  otherDb.prepare('update trip_observations set payload_json = ? where owner_subject = ?').run('{}', other.subject);
  await assert.rejects(verifyOnly(), /TRIP_RESTORE_RETAINED_ROWS_MISMATCH/);
  otherDb.prepare('update trip_observations set payload_json = ? where owner_subject = ?').run(original.payload_json, other.subject);
  await assert.rejects(reconcileCloudflareHeldTripErasures({ ...provider, verifyOnly: true, restoreReplies: [] }),
    /TRIP_RESTORE_RECEIPT_UNVERIFIED/);
  assert.equal(d1Writes, writesAfterReplay, 'Readback must use only primary SELECT queries');
  otherDb.prepare('delete from trip_observations where owner_subject = ?').run(other.subject);
  live.active[0].prepare('delete from trip_observation_registry where client_observation_id = ?').run(otherRow.client_observation_id);
  assert.equal((await reconcileCloudflareHeldTripErasures(provider)).recoveredRows, 2);
  assert.deepEqual(reinsertedTables, ['trip_observation_registry', 'trip_observations']);
  assert.deepEqual(otherDb.prepare('select * from trip_observations where owner_subject = ?').get(other.subject), original);
  assert.deepEqual(live.active[0].prepare('select * from trip_observation_registry where client_observation_id = ?').get(otherRow.client_observation_id), originalReservation);
  assert.equal((await reconcileCloudflareHeldTripErasures(provider)).recoveredRows, 0);
  const priorWrites = d1Writes;
  primaryRead = false;
  await assert.rejects(reconcileCloudflareHeldTripErasures(provider), /TRIP_RESTORE_D1_QUERY_UNVERIFIED/);
  assert.equal(d1Writes, priorWrites, 'Unconfirmed primary reads must stop replay before writes');
  await assert.rejects(list(erased));

  live.hold('false');
  assert.deepEqual(await list(erased), []);
  await assert.rejects(storeCloudflareTrip({ ...live.config, owner: erased, payload: erasedRow }));
  assert.equal((await list(other)).length, 1);

  let verifiedLocks = 0;
  portableDefinitionReads = 0;
  const portable = () => verifyCloudflarePortableTripReplay({
    accountId, cloudflareToken, expectedBindings: bindings, expectedVersion: versionId, fetchImpl: provider.fetchImpl,
    verifyRecoveryLock: async () => { verifiedLocks += 1; return true; },
  });
  primaryRead = true;
  assert.deepEqual(await portable(), {
    kind: 'TRIP_CURRENT_ROWS_REPLAY_VERIFIED', databases: 10,
    observations: 1, registryEntries: 2, erasureMarkers: 10,
  });
  assert.equal(portableReads, 20);
  assert.equal(portableDefinitionReads, 20);
  assert.equal(verifiedLocks, 2);
  live.active[7].exec(witnessMigration);
  keepProofTrip(live.active, 7, proofClientId, 'usr_v1_' + 'e'.repeat(43), exactWitness);
  assert.deepEqual(await portable(), {
    kind: 'TRIP_CURRENT_ROWS_REPLAY_VERIFIED', databases: 10,
    observations: 2, registryEntries: 3, erasureMarkers: 10,
  });
  assert.equal(portableReads, 40);
  assert.equal(portableDefinitionReads, 40);
  changePortableRows = true;
  await assert.rejects(portable(), /TRIP_CURRENT_ROWS_UNVERIFIED/);
  assert.equal(portableReads, 60);
  assert.equal(portableDefinitionReads, 60);
  portableWritesReported = 1;
  await assert.rejects(portable(), /TRIP_CURRENT_ROWS_UNVERIFIED/);
  assert.equal(portableReads, 60);
  assert.equal(portableDefinitionReads, 61);
  assert.equal(d1Writes, priorWrites, 'Portable inspection must not call remote SQL writes');

  portableWritesReported = 0;
  const receipt = {ciphertextBytes:128,byteExactReadback:true,anonymousDenied:true,cleanupVerified:true};
  const fromArchive = archiveRoundTrip => verifyCloudflarePortableTripReplay({
    accountId, cloudflareToken, expectedBindings: bindings, expectedVersion: versionId, fetchImpl: provider.fetchImpl,
    verifyRecoveryLock: async () => true, archiveRoundTrip,
  });
  assert.deepEqual(await fromArchive(async snapshot => ({snapshot:structuredClone(snapshot),receipt})), {
    kind: 'TRIP_R2_ARCHIVE_REPLAY_VERIFIED', databases: 10, observations: 2, registryEntries: 3,
    erasureMarkers: 10, archive: receipt, isolatedSyntheticErasureReplayVerified: true,
  });
  await assert.rejects(fromArchive(async snapshot => ({
    snapshot: structuredClone(snapshot), receipt: { ...receipt, cleanupVerified: false },
  })), /TRIP_CURRENT_ROWS_REPLAY_UNVERIFIED/);
  await assert.rejects(fromArchive(() => verifyPortableTripR2ProbeAccess()),
    error => error.stage==='TRIP_R2_PROBE_CONFIGURATION_INVALID');
  const accessOnly = fetchImpl => verifyCloudflarePortableTripReplay({
    accountId, cloudflareToken, expectedBindings: bindings, expectedVersion: versionId, fetchImpl,
    verifyRecoveryLock: async () => true,
    archiveAccessCheck: async () => ({privateBucketReachable:true,emptyBucketVerified:true}),
  });
  assert.deepEqual(await accessOnly(provider.fetchImpl), {kind:'TRIP_R2_PROBE_ACCESS_VERIFIED',databases:10,
    matchingPrimaryCaptures:true,privateBucketReachable:true,emptyBucketVerified:true,archiveCreated:false});
  await assert.rejects(accessOnly((input,init) => new URL(input).pathname.endsWith('/query')
    ? Promise.resolve(new Response('private provider body',{status:403}))
    : provider.fetchImpl(input,init)), error => error.stage==='TRIP_D1_PRIMARY_HTTP_403'
        && !error.message.includes('private provider body'));
  assert.equal(d1Writes, priorWrites, 'R2 replay and simulated erasure must never write to remote D1');
});

test('retained snapshots stop collecting rows at the archive budget', async () => {
  const oversizedPayload = 'x'.repeat(360_000);
  const firstPage = Array.from({ length: 100 }, (_, index) => ({
    storage_schema_version: 1, owner_subject: 'usr_v1_' + 'a'.repeat(43), owner_kind: 'user', trip_id: null,
    client_observation_id: String(index).padStart(4, '0'), observed_at: time, submitted_at: time,
    payload_json: oversizedPayload, payload_sha256: 'a'.repeat(64), source: 'fixture', created_at: time,
  }));
  let requests = 0;
  const shards = Array.from({ length: 10 }, () => ({ prepare: () => ({ bind: () => ({ all: async () => {
    assert.equal(++requests, 1);
    return { success: true, results: firstPage };
  } }) }) }));
  await assert.rejects(prepareRetainedTripSnapshot(shards, []), /TRIP_RESTORE_RETAINED_ARCHIVE_UNVERIFIED/);
  assert.equal(requests, 1);
});

test('a changed hold or incomplete journal cannot authorize restoration writes', async t => {
  let requests = 0;
  const shards = Array.from({ length: 10 }, () => ({ prepare() { requests += 1; } }));
  const rows = Array.from({ length: 100 }, (_, i) => ({ owner_subject: 'usr_v1_' + String(i).padStart(43, '0') }));
  await assert.rejects(reconcileHeldTripErasures({
    shards, epoch, retainedTripRowsSha256: epoch, readHoldEpoch: async () => epoch,
    readJournalPage: async cursor => cursor === null ? rows : [rows.at(-1)],
  }), /TRIP_RESTORE_JOURNAL_UNVERIFIED/);
  const snapshot = await prepareRetainedTripSnapshot(fixture(t).shards, []);
  let checks = 0;
  await assert.rejects(reconcileHeldTripErasures({
    shards, epoch, retainedTripRowsSha256: snapshot.sha256, retainedTripRows: snapshot.rows,
    readHoldEpoch: async () => checks++ === 0 ? epoch : null,
    readJournalPage: async () => [rows[0]],
  }), /TRIP_RESTORE_HOLD_UNVERIFIED/);
  assert.equal(requests, 0);
});

const witnessMigration = readFileSync(new URL(
  '../cloudflare/trip-gateway/migrations/008_trip_forecast_witness.sql', import.meta.url,
), 'utf8');
const oldTripColumns = 'owner_subject, owner_kind, client_observation_id, trip_id, observed_at, submitted_at, payload_json, payload_sha256, source, created_at';
const exactWitness = JSON.stringify({ schemaVersion: 1, manifestSha256: 'a'.repeat(64),
  hourSha256: 'b'.repeat(64), verifiedAt: '2026-08-26T10:05:00.000Z' });

function keepProofTrip(databases, index, id, subject, witness = null) {
  const payload = canonicalJson({ schema_version: 3, observation_origin: 'self-reported' });
  const digest = createHash('sha256').update(payload).digest('hex');
  const idTrip = id.slice(0,-1)+'9';
  databases[0].prepare(`insert into trip_observation_registry
    (client_observation_id, trip_id, owner_subject, payload_sha256, target_database_index, created_at)
    values (?, ?, ?, ?, ?, ?)`).run(id, idTrip, subject, digest, index, time);
  const database = databases[index];
  const ownerKind = subject.startsWith('anon_v1_') ? 'anonymous' : 'user';
  database.prepare(`insert into trip_observations (${oldTripColumns})
    values (?, ?, ?, ?, ?, ?, ?, ?, 'live', ?)`).run(subject, ownerKind, id, idTrip, time, time, payload, digest, time);
  if (witness !== null) database.prepare('update trip_observations set forecast_witness = ? where client_observation_id = ?').run(witness,id);
}

function watchReplayWrites(shards, runWrite) {
  return shards.map((shard, index) => ({
    prepare(sql) {
      return { bind(...parameters) {
        const statement = shard.prepare(sql).bind(...parameters);
        return { ...statement, run: () => runWrite({ index, sql, parameters, run: statement.run }) };
      } };
    },
  }));
}

const replayId = n => String(n).padStart(8, '0') + '-0000-4000-8000-000000000001';
const replayOwner = 'usr_v1_' + 'a'.repeat(43);

test('additive replay preserves newer trips, applies erasure barriers and resumes a committed reservation', async t => {
  const historical = fixture(t), live = fixture(t);
  const erasedByJournal = 'usr_v1_' + 'b'.repeat(43);
  const erasedInLive = 'anon_v1_' + 'c'.repeat(43);
  const erasedInArchive = 'anon_v1_' + 'd'.repeat(43);
  for (const index of [2, 7]) historical.active[index].exec(witnessMigration);
  for (const index of [2, 5, 7]) live.active[index].exec(witnessMigration);
  keepProofTrip(historical.active, 2, replayId(1), replayOwner, exactWitness);
  keepProofTrip(historical.active, 7, replayId(2), replayOwner);
  keepProofTrip(historical.active, 5, replayId(3), replayOwner);
  keepProofTrip(historical.active, 6, replayId(4), erasedByJournal);
  keepProofTrip(historical.active, 7, replayId(5), erasedInLive);
  keepProofTrip(live.active, 2, replayId(1), replayOwner);
  keepProofTrip(live.active, 7, replayId(2), replayOwner, exactWitness);
  keepProofTrip(live.active, 1, replayId(6), replayOwner);
  for (const database of live.active) database.prepare(
    'insert into trip_owner_erasure_tombstones (owner_subject, erased_at) values (?, ?)',
  ).run(erasedInLive, time);
  for (const database of historical.active) database.prepare(
    'insert into trip_owner_erasure_tombstones (owner_subject, erased_at) values (?, ?)',
  ).run(erasedInArchive, time);

  const getTrip = (copy, index, id) => copy.active[index].prepare(
    'select * from trip_observations where client_observation_id = ?',
  ).get(replayId(id));
  const laterTrip = getTrip(live, 1, 6);
  const laterWitness = getTrip(live, 7, 2);
  const archive = await prepareRetainedTripSnapshot(historical.shards, []);
  const input = {
    shards: live.shards, archive, journalSubjects: [erasedByJournal], verifyHold: () => true,
  };
  const lostReceipt = watchReplayWrites(live.shards, async ({ index, sql, parameters, run }) => {
    const result = await run();
    if (index === 0 && sql.startsWith('insert into trip_observation_registry ') && parameters[0] === replayId(3)) {
      throw new Error('simulated lost reservation receipt');
    }
    return result;
  });
  await assert.rejects(replayAdditiveRetainedTripSnapshot({ ...input, shards: lostReceipt }), /lost reservation receipt/);
  assert(live.active[0].prepare('select 1 from trip_observation_registry where client_observation_id = ?').get(replayId(3)));
  assert.equal(getTrip(live, 5, 3), undefined);

  const reply = await replayAdditiveRetainedTripSnapshot(input);
  assert.equal(reply.recoveredRows, 2); // The missing observation and an authenticated witness upgrade.
  assert.deepEqual(getTrip(live, 1, 6), laterTrip);
  assert.deepEqual(getTrip(live, 2, 1), getTrip(historical, 2, 1));
  assert.deepEqual(getTrip(live, 7, 2), laterWitness);
  const { forecast_witness, ...restored } = getTrip(live, 5, 3);
  assert.equal(forecast_witness, null);
  assert.deepEqual(restored, { ...getTrip(historical, 5, 3) });
  for (const database of live.active) {
    for (const id of [4, 5]) {
      assert.equal(database.prepare('select 1 from trip_observations where client_observation_id = ?').get(replayId(id)), undefined);
      assert.equal(database.prepare('select 1 from trip_observation_registry where client_observation_id = ?').get(replayId(id)), undefined);
    }
    const markers = database.prepare('select owner_subject, erased_at from trip_owner_erasure_tombstones order by owner_subject').all();
    assert.deepEqual(markers.map(row => ({ ...row })), [erasedInLive, erasedInArchive]
      .map(owner_subject => ({ owner_subject, erased_at: time })));
  }
  assert.deepEqual(await replayAdditiveRetainedTripSnapshot(input), { recoveredRows: 0, snapshot: reply.snapshot });
});

test('additive replay refuses a changed identity, bytes or erasure authority before its first write', async t => {
  const historical = fixture(t), live = fixture(t);
  keepProofTrip(historical.active, 2, replayId(1), replayOwner);
  keepProofTrip(historical.active, 7, replayId(2), replayOwner);
  keepProofTrip(live.active, 7, replayId(2), replayOwner);
  keepProofTrip(live.active, 8, replayId(3), replayOwner);
  const erasedInArchive = 'anon_v1_' + 'd'.repeat(43);
  historical.active[0].prepare('insert into trip_owner_erasure_tombstones (owner_subject, erased_at) values (?, ?)').run(erasedInArchive, time);
  const archive = await prepareRetainedTripSnapshot(historical.shards, []);
  let writeAttempts = 0;
  const observed = watchReplayWrites(live.shards, ({ run }) => { writeAttempts++; return run(); });
  const input = { shards: observed, archive, journalSubjects: [], verifyHold: () => true };
  await assert.rejects(replayAdditiveRetainedTripSnapshot({ ...input, archive: { ...archive, sha256: 'f'.repeat(64) } }),
    /TRIP_RESTORE_RETAINED_ARCHIVE_UNVERIFIED/);
  await assert.rejects(replayAdditiveRetainedTripSnapshot({ ...input, verifyHold: () => false }), /TRIP_RESTORE_HOLD_UNVERIFIED/);
  let holdReads = 0;
  await assert.rejects(replayAdditiveRetainedTripSnapshot({ ...input, verifyHold: () => ++holdReads === 1 }),
    /TRIP_RESTORE_HOLD_UNVERIFIED/);
  assert.equal(holdReads, 2);
  await assert.rejects(replayAdditiveRetainedTripSnapshot({ ...input, journalSubjects: [replayOwner] }), /TRIP_RESTORE_PENDING_ERASURE/);

  const setSubmitted = live.active[7].prepare('update trip_observations set submitted_at = ? where client_observation_id = ?');
  setSubmitted.run('2026-08-26T11:00:00.000Z', replayId(2));
  await assert.rejects(replayAdditiveRetainedTripSnapshot(input), /TRIP_RESTORE_RETAINED_ROWS_MISMATCH/);
  setSubmitted.run(time, replayId(2));

  const missingArchivedTripId = historical.active[0].prepare(
    'select trip_id from trip_observation_registry where client_observation_id = ?',
  ).get(replayId(1)).trip_id;
  live.active[0].prepare('update trip_observation_registry set trip_id = ? where client_observation_id = ?')
    .run(missingArchivedTripId, replayId(3));
  live.active[8].prepare('update trip_observations set trip_id = ? where client_observation_id = ?')
    .run(missingArchivedTripId, replayId(3));
  await assert.rejects(replayAdditiveRetainedTripSnapshot(input), /TRIP_RESTORE_RETAINED_ROWS_UNVERIFIED/);
  keepProofTrip(live.active, 9, replayId(4), erasedInArchive);
  await assert.rejects(replayAdditiveRetainedTripSnapshot(input), /TRIP_RESTORE_PENDING_ERASURE/);
  assert.equal(writeAttempts, 0);
});

test('additive replay uses the original targets, archive and journal across hold checks', async t => {
  const historical = fixture(t), live = fixture(t);
  const erased = 'usr_v1_' + 'b'.repeat(43);
  const nextTimestamp = '2026-08-26T11:00:00.000Z';
  for (const database of [historical.active[2], live.active[2]]) database.exec(witnessMigration);
  keepProofTrip(historical.active, 2, replayId(1), replayOwner, exactWitness);
  keepProofTrip(historical.active, 7, replayId(2), erased);
  const archive = await prepareRetainedTripSnapshot(historical.shards, []);
  const journalSubjects = [erased];
  const unexpectedTarget = { prepare() { assert.fail('restore used a replacement target'); } };
  const result = await replayAdditiveRetainedTripSnapshot({
    shards: live.shards, archive, journalSubjects,
    verifyHold() {
      live.shards[0] = unexpectedTarget;
      live.shards[2].prepare = unexpectedTarget.prepare;
      archive.rows[2][0][0].submitted_at = nextTimestamp;
      archive.variants[2] = 'original';
      archive.sha256 = 'f'.repeat(64);
      journalSubjects[0] = replayOwner;
      return true;
    },
  });
  assert.equal(result.recoveredRows, 2);
  assert.deepEqual(live.active[2].prepare('select * from trip_observations').get(),
    historical.active[2].prepare('select * from trip_observations').get());
  assert.equal(live.active[7].prepare('select * from trip_observations').get(), undefined);
  assert.equal(live.active[0].prepare('select 1 from trip_observation_registry where client_observation_id = ?')
    .get(replayId(2)), undefined);
});

test('retained backup preserves witness bytes and restores the exact additive schema while held', async t => {
  const original = fixture(t), restored = fixture(t);
  const kept = 'usr_v1_'+'a'.repeat(43), removed = 'usr_v1_'+'b'.repeat(43);
  const existingId = '70000000-0000-4000-8000-000000000001';
  const missingId = '80000000-0000-4000-8000-000000000001';
  const erasedId = '90000000-0000-4000-8000-000000000001';
  keepProofTrip(original.active, 2, existingId, kept);
  const originalFormat = await prepareRetainedTripSnapshot(original.shards, []);
  for (const index of [2, 7]) original.active[index].exec(witnessMigration);
  // A null field leaves the row digest as it was, even though the shard format changed.
  const schemaOnly = await prepareRetainedTripSnapshot(original.shards, []);
  assert.equal(canonicalJson(schemaOnly.rows), canonicalJson(originalFormat.rows));
  assert.equal(schemaOnly.sha256, originalFormat.sha256);
  assert.deepEqual(schemaOnly.variants, original.active.map((_, index) =>
    [2, 7].includes(index) ? 'forecast-witness' : 'original'));
  original.active[2].prepare('update trip_observations set forecast_witness = ?').run(exactWitness);
  keepProofTrip(original.active, 7, missingId, kept, exactWitness);
  keepProofTrip(restored.active, 2, existingId, kept);
  keepProofTrip(restored.active, 9, erasedId, removed);
  const archived = await prepareRetainedTripSnapshot(original.shards, [removed]);
  const bindings = original.shards.map((_,index)=>({binding:'TRIP_DB_'+index,database_name:'ravradar-trips-'+index,
    database_id:'55555555-5555-4555-8555-'+String(index).padStart(12,'0')}));
  const scope={bindings,accountId:'c'.repeat(32),projectRef:'t'.repeat(20),
    versionId:'66666666-6666-4666-8666-666666666666',deploymentId:'77777777-7777-4777-8777-777777777777'};
  const plan={intentId:'88888888-8888-4888-8888-888888888888',sourceSha:'e'.repeat(40),runId:'51',attempt:1,
    heldAt:'2026-08-26T11:55:00.123456Z',snapshotAt:'2026-08-26T11:55:30.000Z',
    journalCoveredFrom:'2026-08-26T06:00:00.000Z',retainedTripRowsSha256:archived.sha256,
    targets:[{databaseId:bindings[2].database_id,at:'2026-08-26T09:00:00.000Z',bookmark:'synthetic-older-point'}]};
  const archiveSecret='local only witness recovery fixture secret';
  const schemaOnlyPlan = {...plan, retainedTripRowsSha256: schemaOnly.sha256};
  const sealedSchemaOnly = sealRetainedTripSnapshot({scope, plan:schemaOnlyPlan, snapshot:schemaOnly, archiveSecret});
  const resumedSchemaOnly = resumeRetainedTripSnapshot({scope, hold:schemaOnlyPlan, archive:sealedSchemaOnly.archive, archiveSecret});
  assert.deepEqual(resumedSchemaOnly.plan.variants, schemaOnly.variants);
  const schemaOnlyRestore = fixture(t);
  keepProofTrip(schemaOnlyRestore.active, 2, existingId, kept);
  const schemaReplay = {
    shards:schemaOnlyRestore.shards, epoch, retainedTripRows:resumedSchemaOnly.rows,
    retainedTripRowsSha256:schemaOnly.sha256, variants:resumedSchemaOnly.plan.variants,
    restoredShardIndexes:[2,7], readHoldEpoch:async()=>epoch, readJournalPage:async()=>[],
  };
  await assert.rejects(reconcileHeldTripErasures({...schemaReplay,verifyOnly:true}), /TRIP_RESTORE_RETAINED_ROWS_UNVERIFIED/);
  await assert.rejects(reconcileHeldTripErasures({...schemaReplay,restoredShardIndexes:[2]}), /TRIP_RESTORE_RETAINED_ROWS_UNVERIFIED/);
  await assert.rejects(reconcileHeldTripErasures({...schemaReplay,restoredShardIndexes:[0,2,7]}), /TRIP_RESTORE_RECONCILIATION_INPUT_INVALID/);
  assert.deepEqual(await prepareRetainedTripSnapshot(schemaOnlyRestore.shards, []), originalFormat);
  assert.equal((await reconcileHeldTripErasures(schemaReplay)).recoveredRows, 0);
  assert.deepEqual(await prepareRetainedTripSnapshot(schemaOnlyRestore.shards, []), schemaOnly);
  await reconcileHeldTripErasures({...schemaReplay,verifyOnly:true});
  schemaOnlyRestore.active[1].exec(witnessMigration);
  await assert.rejects(reconcileHeldTripErasures(schemaReplay), /TRIP_RESTORE_RETAINED_ROWS_UNVERIFIED/);
  assert.equal(schemaOnlyRestore.active[1].prepare("select count(*) n from pragma_table_info('trip_observations') where name='forecast_witness'").get().n,1);
  const sealed=sealRetainedTripSnapshot({scope,plan,snapshot:archived,archiveSecret});
  assert.equal(sealed.archive.includes(exactWitness),false);
  const reopened=openRetainedTripSnapshot({scope,plan:{...plan,retainedArchiveSha256:sealed.sha256},
    archive:sealed.archive,archiveSecret});
  assert.equal(reopened[2][0][0].forecast_witness,exactWitness);
  const input = { shards:restored.shards, epoch, retainedTripRows:reopened,
    retainedTripRowsSha256:archived.sha256, variants:archived.variants, restoredShardIndexes:[2,7], readHoldEpoch:async()=>epoch,
    readJournalPage:async()=>[{owner_subject:removed}] };
  const justVerify = () => reconcileHeldTripErasures({...input,verifyOnly:true});
  await assert.rejects(justVerify(), /TRIP_RESTORE_RETAINED_ROWS_UNVERIFIED/);
  assert.equal(restored.active[2].prepare("select count(*) n from pragma_table_info('trip_observations') where name='forecast_witness'").get().n,0);
  const reply=await reconcileHeldTripErasures(input);
  assert.equal(reply.recoveredRows,3); // One proof update, one reservation and one complete row.
  assert.equal(reply.removedRows,1);
  for (const index of [2,7]) {
    const actual=restored.active[index].prepare('select * from trip_observations').get();
    assert.equal(actual.forecast_witness,exactWitness);
    assert.deepEqual(actual,original.active[index].prepare('select * from trip_observations').get());
  }
  assert.equal(restored.active[9].prepare('select count(*) n from trip_observations').get().n,0);
  assert.equal((await justVerify()).retainedTripRowsSha256,archived.sha256);
  assert.equal((await reconcileHeldTripErasures(input)).recoveredRows,0);
  restored.active[7].prepare('update trip_observations set forecast_witness = ?').run(
    exactWitness.replace('b'.repeat(64),'c'.repeat(64)));
  await assert.rejects(reconcileHeldTripErasures(input), /TRIP_RESTORE_RETAINED_ROWS_MISMATCH/);
});

test('a mismatched trip table aborts recovery before restoring bytes or erasing rows', async t => {
  const original = fixture(t), old = fixture(t);
  const kept = 'usr_v1_'+'a'.repeat(43), erased = 'usr_v1_'+'b'.repeat(43);
  for (const index of [2,4]) original.active[index].exec(witnessMigration);
  keepProofTrip(original.active, 2, '70000000-0000-4000-8000-000000000001', kept, exactWitness);
  keepProofTrip(old.active, 9, '90000000-0000-4000-8000-000000000001', erased);
  old.active[4].exec('alter table trip_observations add column changed text');
  const archived=await prepareRetainedTripSnapshot(original.shards,[erased]);
  await assert.rejects(reconcileHeldTripErasures({shards:old.shards,epoch,retainedTripRows:archived.rows,
    retainedTripRowsSha256:archived.sha256,variants:archived.variants,restoredShardIndexes:[2,4],
    readHoldEpoch:async()=>epoch,readJournalPage:async()=>[{owner_subject:erased}]}),
    /TRIP_RESTORE_RETAINED_ROWS_UNVERIFIED/);
  assert.equal(old.active[9].prepare('select count(*) n from trip_observations').get().n,1);
  assert.equal(old.active[2].prepare("select count(*) n from pragma_table_info('trip_observations') where name='forecast_witness'").get().n,0);
});
