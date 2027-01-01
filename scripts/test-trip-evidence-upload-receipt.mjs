import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import * as trip from '../js/services/trip-evidence-contract.js';
import * as quality from '../js/services/calibration-eligibility.js';
import * as model from '../js/core/ravscore-model-contract.js';
import * as account from '../js/services/account-trip-report-contract.js';
import * as store from '../js/services/trip-evidence-store.js';
import { formatDateTime, formatNumber, getLanguage, t } from '../js/i18n.js';
import { openTripEvidenceDialog } from '../js/ui/trip-evidence-dialog.js';
import { listPendingTripEvidence, tripEvidenceStorageKeys } from '../js/services/trip-evidence-store.js';
import { collectOwnTripExport } from '../js/services/own-trip-export.js';

// Actual controller/uploader/auth/service bodies share one login fixture in the
// existing VM seam. Only HTTP, browser storage and timer ownership are synthetic.
const source = file => fs.readFileSync(new URL(file, import.meta.url), 'utf8')
  .replace(/^import[\s\S]*?;\r?\n/gm, '').replace(/^export\s+/gm, '');
const authBody = source('../js/services/auth-service.js');
const serviceBody = source('../js/services/observation-service.js');
const uploaderBody = source('../js/services/trip-evidence-upload.js');
const controllerBody = source('../js/services/trip-evidence-controller.js');
const accountBody = source('../js/ui/account-panel.js');
const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const firstTrip = '11111111-1111-4111-8111-111111111111';
const secondTrip = '22222222-2222-4222-8222-222222222222';
const binding = model.ravScoreModelBinding();
const start = id => ({ tripId: id, startedAt: '2026-08-23T06:00:00.000Z', mode: 'waders',
  zoneId: 'DK-B04-12', coastalPartId: 'DK-B04-12-P01', forecastCalibrationEligible: true, dataQualityFlags: [],
  forecastSnapshot: { id: 'rr-synthetic-210', issuedAt: '2026-08-23T05:00:00.000Z',
    validAt: '2026-08-23T06:00:00.000Z', capturedAt: '2026-08-23T06:00:00.000Z' },
  calibrationFeatures: { modelVersion: binding.modelId, appVersion: '4.0.317', modelStateVersion: binding.stateSchemaVersion,
    modelVariantId: binding.variantId, modelProfileId: binding.profileId, modelComponentSchemaId: binding.componentSchemaId,
    modelExplanationSchemaId: binding.explanationSchemaId, modelRankingPolicyId: binding.rankingPolicyId,
    modelBestTimePolicyId: binding.bestTimePolicyId, modelPresentationPolicyId: binding.presentationPolicyId,
    modelContractSha256: binding.modelContractSha256, modelBundleSha256: binding.modelBundleSha256,
    totalScore: 50, scoreBoundLower: 50, scoreBoundUpper: 50, scoreBoundModelUncertaintyPoints: 0,
    scoreBoundRawLower: 50, scoreBoundRawUpper: 50, historyCoverageHours: 48, scoreQuality: 'FULL_HISTORY',
    scoreSemantics: 'EXACT_POINT_SCORE', scoreCalibrationEligible: true, conservativeTailResetApplied: false,
    historyReasonCodes: [], huntabilityScore: 50, transportScore: 50, mobilisationScore: 50, reasonCodes: [] } });
const stop = { endedAt: '2026-08-23T07:00:00.000Z' };
const answer = { zoneId: 'DK-B04-12', coastalPartId: 'DK-B04-12-P01', searchCoverage: 'normal', found: false, grams: null };
const sessionFor = owner => ({ access_token: 'synthetic-token', refresh_token: 'synthetic-refresh',
  expires_at: 9_999_999_999, user: { id: owner } });
const payload = id => trip.toObservationTripColumns(trip.completeTripEvidence(trip.createTripStartRecord(start(id)), { ...answer, ...stop }));
const clean = value => JSON.parse(JSON.stringify(value));

function harness(owner = A, hydrated = true, clock = null) {
  const values = new Map(owner ? [['ravradar-auth-session', JSON.stringify(hydrated ? sessionFor(owner) : { ...sessionFor(owner), user: null })]] : []);
  const timers = new Set();
  const state = { failSubmit: true, nextOwner: owner, submits: [], writes: [], failWrite: null, requests: [], tripLogCalls: [] };
  const storage = { values, getItem: key => values.get(key) ?? null,
    setItem(key, value) { state.writes.push(key); if (state.failWrite?.key === key) throw state.failWrite.error; values.set(key, String(value)); },
    removeItem: key => values.delete(key) };
  const config = { supabaseUrl: 'https://example.invalid', supabasePublishableKey: 'synthetic-public' };
  const fetch = async (input, options) => {
    const url = new URL(input); assert.equal(url.origin, config.supabaseUrl);
    // Activity is a separate best-effort RPC, never the held trip transport.
    // This receipt fixture deliberately models an unavailable activity journal;
    // successful activity/JSON ownership is covered by the existing auth target.
    if (url.pathname === '/rest/v1/rpc/record_account_lifecycle_activity') {
      assert.equal(options.method, 'POST'); assert.equal(options.body, '{}');
      assert.equal(options.headers.apikey, config.supabasePublishableKey);
      assert.ok(options.headers.Authorization.startsWith('Bearer '));
      assert.ok(options.signal instanceof AbortSignal);
      (state.activityRequests ??= []).push({ path: url.pathname, signal: options.signal });
      return { ok: false, status: 503, json() { throw new Error('Activity error body must not be consumed'); } };
    }
    // Existing counters still describe only their original auth/trip transport;
    // the new fixed RPC has its own explicitly observed counter above.
    state.requests.push(url.pathname + url.search);
    if (state.authTransport && url.pathname.startsWith('/auth/v1/')) return state.authTransport(url, options);
    if (url.pathname === '/rest/v1/profiles') return Response.json([{ id: url.searchParams.get('id')?.slice(3) || owner, role: 'user', is_active: true }]);
    if (url.pathname === '/auth/v1/user') {
      state.hydration.reached(); await state.hydration.promise;
      return Response.json({ id: owner });
    }
    if (url.pathname === '/auth/v1/logout') return Response.json({});
    if (url.pathname === '/auth/v1/token') return Response.json(sessionFor(state.nextOwner));
    if (url.pathname === '/functions/v1/submit-observation') {
      state.submits.push(options.body);
      if (state.hold) { state.hold.reached(); await state.hold.promise; }
      return state.submitResponse ?? { ok: !state.failSubmit, status: state.failSubmit ? 503 : 200, json: async () => ({ stored: true }) };
    }
    if (state.tripLogTransport) return state.tripLogTransport(url, options);
    if (state.tripLogResponse) return state.tripLogResponse;
    assert.equal(url.pathname, '/functions/v1/trip-log');
    return Response.json({ rows: [], snapshot_at: '2026-10-09T22:00:00.000Z', next_cursor: null });
  };
  const authScope = { PUBLIC_CONFIG: config, localStorage: storage, fetch, AbortController, DOMException, URLSearchParams,
    location: { hash: '', pathname: '/', search: '' }, history: { replaceState() {} },
    setTimeout(callback, delay) { const timer = (clock ? clock.set : setTimeout)(() => { timers.delete(timer); callback(); }, delay); timers.add(timer); return timer; },
    clearTimeout(timer) { (clock ? clock.clear : clearTimeout)(timer); timers.delete(timer); } };
  vm.runInNewContext(`${authBody}\nthis.api={authEnabled,authIdentityEpoch,currentSession,requireFreshSession,authorizedFetch,signOut,signInWithPassword,refreshSession,signUpWithPassword,consumeAuthCallback,getCurrentProfile,sendMagicLink,onAuthChange,...(typeof assertAuthIdentitySettled === 'function' ? { assertAuthIdentitySettled } : {})};`, authScope);
  const auth = authScope.api;
  const serviceScope = { ...trip, ...quality, ...model, ...account, ...auth, ...store, collectOwnTripExport,
    authorizedFetch(url, options, policy) {
      if (new URL(url).pathname === '/functions/v1/trip-log') state.tripLogCalls.push({ url, options, policy });
      return auth.authorizedFetch(url, options, policy);
    },
    PUBLIC_CONFIG: config, localStorage: storage, fetch, crypto, structuredClone, performance, setTimeout,
    Date: class extends Date { constructor(...args) { super(...(args.length || state.clockMs === undefined ? args : [state.clockMs++])); } },
    window: { addEventListener(name, listener) { (state.listeners ??= new Map()).set(name, listener); } } };
  vm.runInNewContext(`${serviceBody}\nthis.api={getOwnTripExport,reserveTripEvidenceUpload,getTripsMissingOutbox,submitObservation,submitTripEvidenceObservation,syncPendingObservations,getLocalObservations,getObservationSyncStatus,remoteObservationPayload,submitAccountTripReportObservation,getOwnTripObservations};`, serviceScope);
  const service = serviceScope.api;
  const uploaderScope = { ...trip, ...store, ...auth, getLocalObservations: service.getLocalObservations, getTripsMissingOutbox: service.getTripsMissingOutbox, reserveTripEvidenceUpload: service.reserveTripEvidenceUpload, submitTripEvidenceObservation: service.submitTripEvidenceObservation };
  vm.runInNewContext(`${uploaderBody}\nthis.api={currentTripDraftIdentity,requireSameTripDraftIdentity,uploadPendingTripEvidence};`, uploaderScope);
  const controllerScope = { ...store, ...auth, ...uploaderScope.api, t, openTripEvidenceDialog };
  vm.runInNewContext(`${controllerBody}\nthis.api={createTripEvidenceController};`, controllerScope);
  const { createTripEvidenceController } = controllerScope.api;
  const controller = persist => createTripEvidenceController({ storage, openDialog: async () => answer,
    persist: persist ?? service.submitTripEvidenceObservation });
  return { state, storage, service, controller, auth, authLocation: authScope.location, createController: createTripEvidenceController,
    async login(next) { await auth.signOut(); state.nextOwner = next; await auth.signInWithPassword('synthetic@example.invalid', 'synthetic-only'); },
    finish() {
      for (const dialog of state.dialogs ?? []) dialog.close();
      const leaked = timers.size; for (const timer of timers) (clock ? clock.clear : clearTimeout)(timer); assert.equal(leaked, 0);
    } };
}

for (const [label, receipt, queued] of [
  ['pending', { stored: 'pending' }, true], ['local', { stored: 'local' }, true],
  ['remote', { stored: 'remote' }, false], ['undefined legacy', undefined, false],
  ['opaque numeric legacy', 1, false], ['opaque null legacy', null, false], ['opaque object legacy', {}, false],
]) test(`normal uploader receipt ${label}`, async () => {
  const h = harness();
  try {
    const controller = h.controller(async () => receipt); controller.start(start(firstTrip));
    const result = await controller.stop(stop);
    assert.equal(result.status, queued ? 'queued' : 'submitted');
    assert.equal(listPendingTripEvidence(h.storage).length, queued ? 1 : 0);
    assert.equal(h.state.submits.length, 0);
  } finally { h.finish(); }
});

for (const asynchronous of [false, true]) test(`normal ${asynchronous ? 'rejection' : 'throw'} preserves first failure and queued evidence`, async () => {
  const h = harness(), error = new Error('synthetic-first-error');
  try {
    const controller = h.controller(() => { if (asynchronous) return Promise.reject(error); throw error; });
    controller.start(start(firstTrip)); assert.equal((await controller.stop(stop)).status, 'queued');
    const before = h.storage.getItem(tripEvidenceStorageKeys.pending);
    const retried = await controller.flush();
    assert.equal(retried.failures[0].message, error.message);
    assert.deepEqual(Array.from(retried.confirmedTripIds), []);
    assert.equal(h.storage.getItem(tripEvidenceStorageKeys.pending), before);
  } finally { h.finish(); }
});

test('actual503 service receipt stays queued; same-owner200 retry preserves exact immutable body', async () => {
  const h = harness();
  try {
    const controller = h.controller(); controller.start(start(firstTrip));
    assert.equal((await controller.stop(stop)).status, 'queued');
    const original = clean(h.service.getLocalObservations()[0]);
    assert.equal(listPendingTripEvidence(h.storage).length, 1);
    assert.equal(h.service.getLocalObservations().length, 1); assert.equal(h.service.getObservationSyncStatus().pending, 1);
    h.state.failSubmit = false;
    const retried = await controller.flush(); assert.equal(retried.submitted, 1); assert.equal(retried.failed, 0);
    assert.deepEqual(Array.from(retried.confirmedTripIds), [firstTrip]);
    assert.equal(listPendingTripEvidence(h.storage).length, 0);
    assert.equal(h.service.getObservationSyncStatus().pending, 0);
    assert.equal(h.service.getLocalObservations()[0].submitted_at, original.submitted_at);
    assert.equal(h.state.submits.length, 2); assert.equal(h.state.submits[1] === h.state.submits[0], true, 'Retry sends exact original body');
  } finally { h.finish(); }
});

for (const alreadyQueued of [false, true]) test(`odd live duration ${alreadyQueued ? 'from existing draft' : 'from normal timer'} retries exactly`, async () => {
  const h = harness();
  try {
    const controller = h.controller();
    const oddStop = { endedAt: '2026-08-23T07:00:00.001Z' };
    if (alreadyQueued) {
      store.beginTripEvidence({ ...start(firstTrip), observationOrigin: 'synthetic-test' }, h.storage, A);
      store.finishTripEvidence({ ...answer, ...oddStop }, h.storage, A);
      const before = h.storage.getItem(tripEvidenceStorageKeys.pending);
      assert.equal((await controller.flush()).failed, 1);
      assert.equal(h.storage.getItem(tripEvidenceStorageKeys.pending), before);
    } else {
      controller.start({ ...start(firstTrip), observationOrigin: 'synthetic-test' });
      assert.equal((await controller.stop(oddStop)).status, 'queued');
    }
    const original = listPendingTripEvidence(h.storage)[0];
    assert.equal(original.tripEndedAt, oddStop.endedAt);
    assert.equal(h.state.submits.length, 1);
    const sent = JSON.parse(h.state.submits[0]);
    assert.equal(sent.trip_ended_at, stop.endedAt);
    assert.equal(sent.observed_at, original.observedAt);
    assert.equal(sent.search_minutes, original.searchMinutes);
    assert.equal(sent.observation_origin, 'synthetic-test');
    assert.equal(sent.user_id, A);
    h.state.failSubmit = false;
    assert.deepEqual(Array.from((await controller.flush()).confirmedTripIds), [firstTrip]);
    assert.equal(h.state.submits.length, 2);
    assert.equal(h.state.submits[0], h.state.submits[1]);
    assert.equal(listPendingTripEvidence(h.storage).length, 0);
    assert.equal(h.service.getObservationSyncStatus().pending, 0);
    assert.equal((await controller.flush()).attempted, 0);
  } finally { h.finish(); }
});

for (const originalOwner of [A, null]) test(`existing ${originalOwner ? 'owner' : 'anonymous'} row cannot be adopted by a new login`, async () => {
  const h = harness(originalOwner);
  try {
    await h.service.submitTripEvidenceObservation(payload(firstTrip));
    await h.login(B); h.state.writes.length = 0;
    const local = h.storage.getItem('ravradar-observations-v2'), pending = h.storage.getItem('ravradar-observation-outbox-v1');
    await assert.rejects(h.service.submitTripEvidenceObservation(payload(firstTrip)), /konto|Konto/);
    assert.equal(h.state.submits.length, 1); assert.equal(h.state.writes.length, 0);
    assert.equal(h.storage.getItem('ravradar-observations-v2'), local);
    assert.equal(h.storage.getItem('ravradar-observation-outbox-v1'), pending);
    assert.equal(h.service.getLocalObservations().some(row => row.user_id === B), false);
  } finally { h.finish(); }
});

test('changed existing content rejects before writes or HTTP; key order alone is compatible', async () => {
  const h = harness();
  try {
    const columns = payload(firstTrip); await h.service.submitTripEvidenceObservation(columns);
    h.state.writes.length = 0; const before = JSON.stringify([...h.storage.values]);
    await assert.rejects(h.service.submitTripEvidenceObservation({ ...columns, search_coverage: 'thorough' }));
    assert.equal(h.state.writes.length, 0); assert.equal(h.state.submits.length, 1);
    assert.equal(JSON.stringify([...h.storage.values]), before);
    const reordered = { ...columns, calibration_features: Object.fromEntries(Object.entries(columns.calibration_features).reverse()) };
    h.state.failSubmit = false;
    assert.equal((await h.service.submitTripEvidenceObservation(reordered)).stored, 'remote');
    assert.equal(h.state.submits[1] === h.state.submits[0], true, 'Key ordering never changes the retried body');
  } finally { h.finish(); }
});

test('a successfully sent exact row is remote even when another owner remains pending', async () => {
  const h = harness(B);
  try {
    await h.service.submitTripEvidenceObservation(payload(firstTrip));
    await h.login(A); h.state.failSubmit = false;
    const result = await h.service.submitTripEvidenceObservation(payload(secondTrip));
    assert.equal(result.status.pending, 1); assert.equal(result.stored, 'remote');
    assert.equal(h.service.getLocalObservations().find(row => row.trip_id === secondTrip).sync_status, 'synced');
  } finally { h.finish(); }
});

test('existing-row storage failure preserves first exception and original local bytes', async () => {
  const h = harness();
  try {
    await h.service.submitTripEvidenceObservation(payload(firstTrip));
    const original = h.storage.getItem('ravradar-observations-v2');
    const error = new Error('synthetic-outbox-quota');
    h.state.failWrite = { key: 'ravradar-observation-outbox-v1', error };
    await assert.rejects(h.service.submitTripEvidenceObservation(payload(firstTrip)), value => value === error);
    assert.equal(h.storage.getItem('ravradar-observations-v2') === original, true, 'A failed outbox write cannot overwrite original local bytes');
    assert.equal(h.state.submits.length, 1);
  } finally { h.finish(); }
});

test('restored previously-synced row still requires a fresh normal server receipt', async () => {
  const h = harness();
  try {
    h.state.failSubmit = false;
    assert.equal((await h.service.submitTripEvidenceObservation(payload(firstTrip))).stored, 'remote');
    const original = h.state.submits[0]; h.state.failSubmit = true;
    assert.equal((await h.service.submitTripEvidenceObservation(payload(firstTrip))).stored, 'pending');
    assert.equal(h.state.submits.length, 2); assert.equal(h.state.submits[1] === original, true, 'Reconfirmation sends exact original body');
    assert.equal(h.service.getObservationSyncStatus().pending, 1);
  } finally { h.finish(); }
});

test('a conflicting same-id outbox entry is preserved and rejected before retry I/O', async () => {
  const h = harness();
  try {
    await h.service.submitTripEvidenceObservation(payload(firstTrip));
    const queued = JSON.parse(h.storage.getItem('ravradar-observation-outbox-v1'));
    queued[0].search_coverage = 'thorough';
    h.storage.setItem('ravradar-observation-outbox-v1', JSON.stringify(queued));
    const before = JSON.stringify([...h.storage.values]); h.state.writes.length = 0;
    await assert.rejects(h.service.submitTripEvidenceObservation(payload(firstTrip)));
    assert.equal(h.state.submits.length, 1); assert.equal(h.state.writes.length, 0);
    assert.equal(JSON.stringify([...h.storage.values]) === before, true);
  } finally { h.finish(); }
});

for (const change of ['same-owner-new-login', 'different-local-receipt']) {
  test(`awaited normal retry cannot acknowledge ${change}`, async () => {
    const h = harness(); let release, reached;
    const ready = new Promise(resolve => { reached = resolve; });
    const held = new Promise(resolve => { release = resolve; });
    let pending;
    try {
      await h.service.submitTripEvidenceObservation(payload(firstTrip));
      h.state.failSubmit = false; h.state.hold = { promise: held, reached };
      pending = h.service.submitTripEvidenceObservation(payload(firstTrip))
        .then(value => ({ value }), error => ({ error }));
      await ready;
      if (change === 'same-owner-new-login') await h.login(A);
      else {
        const rows = clean(h.service.getLocalObservations());
        rows[0].search_coverage = 'thorough'; rows[0].sync_status = 'synced';
        h.storage.setItem('ravradar-observations-v2', JSON.stringify(rows));
        h.storage.setItem('ravradar-observation-outbox-v1', '[]');
      }
      release(); const result = await pending;
      if (change === 'same-owner-new-login') {
        assert.match(result.error?.message ?? '', /Kontoen blev ændret/);
        assert.equal(h.service.getObservationSyncStatus().pending, 1);
      } else {
        assert.equal(result.value?.stored, 'pending');
        assert.equal(h.service.getLocalObservations()[0].search_coverage, 'thorough');
      }
    } finally { release(); if (pending) await pending; h.finish(); }
  });
}

// Combined normal store/intent/receipt boundary, not another isolated receipt stub.
test('interrupted completion preserves its first report through pending receipt and account switch', async () => {
  const h = harness(), keys = tripEvidenceStorageKeys;
  const write = h.storage.setItem, error = new Error('synthetic-active-cleanup-stop');
  const make = value => h.createController({ storage: h.storage, openDialog: async () => value,
    persist: h.service.submitTripEvidenceObservation });
  try {
    h.storage.setItem = (key, value) => { if (key === keys.active && value === 'null') throw error; write(key, value); };
    const controller = make(answer); controller.start(start(firstTrip));
    await assert.rejects(controller.stop(stop), value => value === error);
    const firstQueue = h.storage.getItem(keys.pending);
    assert.equal(h.state.submits.length, 0);
    h.storage.setItem = write;
    await assert.rejects(make({ ...answer, found: true, grams: 5 }).resume());
    assert.equal(h.storage.getItem(keys.pending), firstQueue); assert.equal(h.state.submits.length, 0);
    assert.equal((await make(answer).resume()).status, 'queued');
    assert.equal(h.storage.getItem(keys.pending), firstQueue);
    const originalBody = h.state.submits[0];
    await h.login(B); assert.equal((await make(answer).flush()).attempted, 0);
    assert.equal(h.state.submits.length, 1); assert.equal(h.storage.getItem(keys.pending), firstQueue);
    await h.login(A); h.state.failSubmit = false;
    assert.equal((await make(answer).flush()).submitted, 1);
    assert.equal(h.state.submits[1], originalBody);
    assert.equal(listPendingTripEvidence(h.storage).length, 0);
    assert.equal(h.service.getObservationSyncStatus().pending, 0);
  } finally { h.storage.setItem = write; h.finish(); }
});

test('shared initial hydration preserves the first immutable row through both normal submits', async () => {
  const h = harness(A, false);
  let release, reached, first, second;
  const ready = new Promise(resolve => { reached = resolve; });
  const held = new Promise(resolve => { release = resolve; });
  h.state.hydration = { promise: held, reached };
  h.state.clockMs = Date.parse('2026-10-10T00:00:00.000Z');
  try {
    const columns = payload(firstTrip); h.state.failSubmit = false;
    first = h.service.submitTripEvidenceObservation(columns); await ready;
    second = h.service.submitTripEvidenceObservation(columns);
    release(); const results = await Promise.all([first, second]);
    assert.equal(h.state.submits.length, 1, 'The shared normal drain sends the original once');
    const firstSubmittedAt = JSON.parse(h.state.submits[0]).submitted_at;
    const local = h.service.getLocalObservations()[0];
    assert.equal(local.submitted_at, firstSubmittedAt, 'Hydration continuation retains the first committed row');
    assert.equal(local.sync_status, 'synced');
    assert.equal(results.every(result => result.stored === 'remote'), true);
    assert.equal(h.service.getObservationSyncStatus().pending, 0);
  } finally { release(); await Promise.allSettled([first, second].filter(Boolean)); h.finish(); }
});

const pendingKey = tripEvidenceStorageKeys.pending;
const turn = () => new Promise(resolve => setImmediate(resolve));

test('owner can resume the original stopped draft after a login changes during the form', async () => {
  const h = harness(), form = deferred();
  let completion;
  try {
    const controller = h.createController({ storage: h.storage, openDialog: () => form.promise,
      persist: h.service.submitTripEvidenceObservation });
    controller.start(start(firstTrip));
    completion = controller.stop(stop);
    const original = h.storage.getItem(tripEvidenceStorageKeys.active);
    await h.login(B);
    form.resolve(answer);
    await assert.rejects(completion, /Kontoen blev ændret/);
    assert.equal(controller.active(), null);
    assert.equal(controller.startConflict(), 'other-account-draft');
    assert.throws(() => controller.start(start(secondTrip)), /uafsluttet ravtur/);
    assert.equal(h.storage.getItem(tripEvidenceStorageKeys.active), original);
    assert.equal(h.state.submits.length, 0);
    await h.login(A);
    h.state.failSubmit = false;
    const reopened = h.controller();
    assert.equal(reopened.active()?.tripId, firstTrip);
    assert.equal((await reopened.resume()).status, 'submitted');
    const submitted = JSON.parse(h.state.submits[0]);
    assert.equal(submitted.user_id, A);
    assert.equal(Object.hasOwn(submitted, 'localDraftOwnerId'), false);
  } finally {
    form.resolve(answer);
    if(completion) await Promise.allSettled([completion]);
    h.finish();
  }
});

test('offline first write never adopts an anonymous or ownerless draft on login', async () => {
  const h = harness(null);
  try {
    const controller = h.controller();
    controller.start(start(firstTrip));
    h.state.failWrite = { key: 'ravradar-observations-v2', error: new Error('offline local write interrupted') };
    assert.equal((await controller.stop(stop)).status, 'queued');
    const legacy = trip.completeTripEvidence(trip.createTripStartRecord(start(secondTrip)), { ...answer, ...stop });
    const original = JSON.stringify([...listPendingTripEvidence(h.storage), legacy]);
    h.storage.setItem(pendingKey, original);
    h.state.failWrite = null;
    await h.login(B);
    assert.equal((await controller.flush()).attempted, 0);
    assert.equal(h.storage.getItem(pendingKey), original);
    assert.equal(h.state.submits.length, 0);
    await h.auth.signOut();
    h.state.failSubmit = false;
    assert.equal((await h.controller().flush()).submitted, 1);
    assert.equal(h.state.submits.length, 1);
    assert.equal(JSON.parse(h.state.submits[0]).user_id, null);
    assert.deepEqual(listPendingTripEvidence(h.storage), [clean(legacy)]);
  } finally { h.finish(); }
});


test('old tabs and rollbacks never see a newer owner-bound draft in their storage', async () => {
  const h = harness();
  const oldActiveKey = 'ravradar-trip-evidence-v2-active';
  const oldPendingKey = 'ravradar-trip-evidence-v2-pending';
  try {
    const original = JSON.stringify(trip.createTripStartRecord(start(firstTrip)));
    const oldQueue = JSON.stringify([trip.completeTripEvidence(JSON.parse(original), { ...answer, ...stop })]);
    h.storage.setItem(oldActiveKey, original);
    h.storage.setItem(oldPendingKey, oldQueue);
    const controller = h.controller();
    assert.equal(controller.active(), null);
    assert.equal(controller.start(start(secondTrip)).tripId, secondTrip);
    assert.equal(h.storage.getItem(oldActiveKey), original);
    assert.equal(controller.active().tripId, secondTrip);
    h.state.failWrite = { key: 'ravradar-observations-v2', error: new Error('Pause before durable observation') };
    assert.equal((await controller.stop(stop)).status, 'queued');
    assert.equal(h.storage.getItem(oldActiveKey), original);
    assert.equal(h.storage.getItem(oldPendingKey), oldQueue);
    assert.equal(listPendingTripEvidence(h.storage)[0].tripId, secondTrip);
    assert.equal(h.state.submits.length, 0);
  } finally { h.finish(); }
});

test('owner can recover interrupted v2 outbox creation while original draft bytes stay untouched', async () => {
  const h = harness();
  const oldPendingKey = 'ravradar-trip-evidence-v2-pending';
  try {
    const rows = [firstTrip, secondTrip].map(id =>
      trip.completeTripEvidence(trip.createTripStartRecord(start(id)), { ...answer, ...stop }));
    const originalQueue = JSON.stringify(rows);
    h.storage.setItem(oldPendingKey, originalQueue);
    const error = new Error('Stop before old outbox write');
    h.state.failWrite = { key: 'ravradar-observation-outbox-v1', error };
    await assert.rejects(h.service.submitTripEvidenceObservation(payload(firstTrip)), value => value === error);
    const original = h.service.getLocalObservations()[0];
    assert.equal(original.user_id, A);
    assert.equal(original.sync_status, 'pending');
    assert.equal(h.storage.getItem('ravradar-observation-outbox-v1'), null);
    h.state.failWrite = null;
    h.state.failSubmit = false;
    const controller = h.controller();
    await h.login(B);
    assert.equal((await controller.flush()).attempted, 0);
    assert.equal(h.state.submits.length, 0);
    await h.login(A);
    assert.equal((await controller.flush()).submitted, 1);
    assert.deepEqual(h.state.submits.map(body => {
      const row = JSON.parse(body);
      return [row.trip_id, row.user_id, row.submitted_at];
    }), [[firstTrip, A, original.submitted_at]]);
    assert.equal(h.storage.getItem(oldPendingKey), originalQueue);
    assert.equal(h.service.getLocalObservations()[0].sync_status, 'synced');
    assert.equal((await controller.flush()).attempted, 0);
    assert.equal(h.state.submits.length, 1);
  } finally { h.finish(); }
});

test('new login retries its own raw queue after the other account upload finishes', async () => {
  const h = harness(), reached = deferred(), release = deferred();
  const controller = h.controller();
  let first, afterSwitch;
  try {
    h.state.failSubmit = false;
    h.state.hold = { reached: reached.resolve, promise: release.promise };
    controller.start(start(firstTrip));
    first = controller.stop(stop);
    await reached.promise;
    await h.login(B);
    store.beginTripEvidence(start(secondTrip), h.storage, B);
    store.finishTripEvidence({ ...answer, ...stop }, h.storage, B);
    afterSwitch = controller.flush();
    assert.equal(h.state.submits.length, 1, 'Do not start simultaneous account uploads');
    h.state.hold = null;
    release.resolve();
    assert.equal((await afterSwitch).submitted, 1);
    await first;
    const delivered = h.state.submits.map(value => JSON.parse(value));
    assert.deepEqual(delivered.map(row => [row.trip_id, row.user_id]), [[firstTrip, A], [secondTrip, B]]);
    assert.equal(listPendingTripEvidence(h.storage).some(row => row.tripId === secondTrip), false);
  } finally {
    release.resolve();
    await Promise.allSettled([first, afterSwitch]);
    h.finish();
  }
});

test('two real concurrent uploader callers accept one identical fresh remote receipt', async () => {
  const h = harness(); let release, first, second;
  const body = new Promise(resolve => { release = resolve; });
  let reads = 0;
  try {
    h.state.submitResponse = { ok: true, status: 200, async json() { reads += 1; return body; } };
    const controller = h.controller(); controller.start(start(firstTrip));
    first = controller.stop(stop);
    await turn();
    assert.equal(reads, 1, 'First actual caller is waiting in the real JSON-body boundary');
    second = controller.flush();
    await turn();
    assert.equal(h.state.submits.length, 1, 'Second normal call joins the same real drain');
    release({ stored: true });
    const [completion, flush] = await Promise.all([first, second]);
    assert.equal(completion.status, 'submitted');
    assert.equal(h.service.getObservationSyncStatus().pending, 0);
    assert.equal(JSON.parse(h.storage.getItem(pendingKey)).length, 0);
    assert.equal(flush.failed, 0, 'A second actual caller must not label the identical acknowledged trip queued');
    assert.equal(flush.submitted, 1);
    assert.equal(h.state.submits.length, 1);
  } finally { release({ stored: true }); await Promise.allSettled([first, second].filter(Boolean)); h.finish(); }
});

for (const replacement of ['changed same-id evidence', 'conflicting duplicate same-id evidence']) {
  test(`actual uploader preserves ${replacement} arriving during its body wait`, async () => {
    const h = harness(); let release, pending;
    const body = new Promise(resolve => { release = resolve; });
    let reads = 0;
    try {
      h.state.submitResponse = { ok: true, status: 200, async json() { reads += 1; return body; } };
      const controller = h.controller(); controller.start(start(firstTrip));
      pending = controller.stop(stop);
      await turn();
      assert.equal(reads, 1);
      const rows = JSON.parse(h.storage.getItem(pendingKey));
      const changed = { ...rows[0], searchCoverage: 'thorough' };
      // Synthetic bank mutation stands for a changed/legacy local value; this
      // is not evidence that another current controller creates the conflict.
      const preserved = JSON.stringify(replacement.startsWith('conflicting') ? [rows[0], changed] : [changed]);
      h.storage.setItem(pendingKey, preserved);
      release({ stored: true });
      const result = await pending;
      assert.equal(h.service.getObservationSyncStatus().pending, 0);
      assert.equal(h.service.getLocalObservations()[0].search_coverage, 'normal');
      assert.equal(JSON.parse(h.state.submits[0]).search_coverage, 'normal');
      assert.equal(h.storage.getItem(pendingKey) === preserved, true, 'An old exact server receipt cannot delete a different current record');
      assert.equal(result.status, 'queued');
      assert.equal(h.state.submits.length, 1);
    } finally { release({ stored: true }); if (pending) await pending; h.finish(); }
  });
}

test('control: local cleanup failure does not turn actual remote storage back into pending upload', async () => {
  const h = harness(); let release, pending;
  const body = new Promise(resolve => { release = resolve; });
  let reads = 0;
  const error = new Error('SYNTHETIC_FIRST_LOCAL_CLEANUP_FAILURE');
  try {
    h.state.submitResponse = { ok: true, status: 200, async json() { reads += 1; return body; } };
    const controller = h.controller(); controller.start(start(firstTrip));
    pending = controller.stop(stop);
    await turn(); assert.equal(reads, 1);
    const original = h.storage.getItem(pendingKey);
    h.state.failWrite = { key: pendingKey, error };
    release({ stored: true });
    const result = await pending;
    assert.equal(result.status, 'queued');
    assert.equal(h.storage.getItem(pendingKey), original);
    assert.equal(h.service.getObservationSyncStatus().pending, 0);
    assert.equal(h.service.getLocalObservations()[0].sync_status, 'synced');
    assert.equal(h.state.submits.length, 1);
    h.state.failWrite = null;
  } finally { release({ stored: true }); if (pending) await pending; h.state.failWrite = null; h.finish(); }
});

for (const kind of ['explicit false', 'stale typed receipt', 'opaque', 'wrapped actual service']) {
  test(`missing queue rejects ${kind} callback without a fresh direct receipt`, async () => {
    const h = harness();
    try {
      h.state.failSubmit = false;
      const controller = h.controller(async columns => {
        const receipt = kind === 'wrapped actual service'
          ? await h.service.submitTripEvidenceObservation(columns)
          : kind === 'stale typed receipt' ? { stored: 'remote', row: { ...columns, id: firstTrip, user_id: A } }
            : kind === 'explicit false' ? { stored: false } : undefined;
        h.storage.removeItem(pendingKey);
        return receipt;
      });
      controller.start(start(firstTrip));
      assert.equal((await controller.stop(stop)).status, 'queued');
      assert.equal(h.storage.getItem(pendingKey), null);
      assert.equal(h.state.submits.length, kind === 'wrapped actual service' ? 1 : 0);
    } finally { h.finish(); }
  });
}

for (const transition of ['same-owner new login', 'other-owner new login', 'logout', 'same-login renewal']) {
  test(`uploader intent rejects stale opaque receipt after ${transition}`, async () => {
    const h = harness(); let release, pending, reached;
    const ready = new Promise(resolve => { reached = resolve; });
    const held = new Promise(resolve => { release = resolve; });
    try {
      const controller = h.controller(async () => { reached(); await held; });
      controller.start(start(firstTrip)); pending = controller.stop(stop); await ready;
      const original = h.storage.getItem(pendingKey);
      if (transition === 'logout') await h.auth.signOut();
      else if (transition === 'same-login renewal') await h.auth.refreshSession({ force: true });
      else await h.login(transition === 'same-owner new login' ? A : B);
      release(); const result = await pending;
      const renewal = transition === 'same-login renewal';
      assert.equal(result.status, renewal ? 'submitted' : 'queued');
      assert.equal(h.storage.getItem(pendingKey), renewal ? '[]' : original);
      assert.equal(h.state.submits.length, 0);
    } finally { release(); if (pending) await pending; h.finish(); }
  });
}

test('trip waits for known initial identity and works after same-session hydration', async () => {
  const h = harness(A, false); let release, reached, pending;
  const ready = new Promise(resolve => { reached = resolve; });
  const held = new Promise(resolve => { release = resolve; });
  h.state.hydration = { promise: held, reached };
  try {
    h.state.failSubmit = false;
    const identity = h.auth.authIdentityEpoch();
    const controller = h.controller();
    assert.throws(() => controller.start(start(firstTrip)), /kontoen er indlæst/);
    assert.equal((await controller.flush()).attempted, 0);
    assert.equal(h.storage.getItem(tripEvidenceStorageKeys.active), null);
    pending = h.auth.requireFreshSession(); await ready;
    release(); await pending;
    controller.start(start(firstTrip));
    assert.equal((await controller.stop(stop)).status, 'submitted');
    assert.equal(h.auth.authIdentityEpoch(), identity);
    assert.equal(h.auth.currentSession().user.id, A);
    assert.equal(h.service.getLocalObservations()[0].user_id, A);
    assert.equal(h.storage.getItem(pendingKey), '[]');
    assert.equal(h.state.submits.length, 1);
  } finally { release(); if (pending) await pending; h.finish(); }
});

for (const variant of ['reordered keys', 'exact duplicate']) {
  test(`guarded removal accepts harmless ${variant} without losing unrelated evidence`, async () => {
    const h = harness(); let release, pending;
    const held = new Promise(resolve => { release = resolve; });
    let reads = 0;
    try {
      h.state.submitResponse = { ok: true, status: 200, async json() { reads += 1; return held; } };
      const controller = h.controller(); controller.start(start(firstTrip));
      pending = controller.stop(stop); await turn(); assert.equal(reads, 1);
      const [original] = JSON.parse(h.storage.getItem(pendingKey));
      const other = trip.completeTripEvidence(trip.createTripStartRecord(start(secondTrip)), { ...answer, ...stop });
      const reordered = value => Array.isArray(value) ? value.map(reordered)
        : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).reverse().map(([key, entry]) => [key, reordered(entry)])) : value;
      h.storage.setItem(pendingKey, JSON.stringify(variant === 'exact duplicate'
        ? [original, other, clean(original)] : [reordered(original), other]));
      release({ stored: true }); assert.equal((await pending).status, 'submitted');
      assert.deepEqual(JSON.parse(h.storage.getItem(pendingKey)), [other]);
      assert.equal(h.state.submits.length, 1);
    } finally { release({ stored: true }); if (pending) await pending; h.finish(); }
  });
}

const reportAnswer = { startedAt: '2026-08-23T06:00:00.000Z', searchMinutes: 60, mode: 'waders',
  zoneId: 'DK-B04-12', coastalPartId: 'DK-B04-12-P01', searchCoverage: 'normal', found: false, grams: null };
const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; };

function ui(h, form) {
  const noticeMarkup = '<p id="accountTripReportStatus" class="notice" role="status" hidden></p>';
  let markup = '', notice;
  const content = {
    get innerHTML() { return notice?.textContent ? markup.replace(noticeMarkup, notice.textContent) : markup; },
    set innerHTML(value) {
      markup = value;
      notice = markup.includes(noticeMarkup) ? { textContent: '', hidden: true } : null;
    },
    querySelector: selector => selector === '#accountTripReportStatus' ? notice : null,
  };
  const events = new EventTarget();
  const dialog = { open: true, querySelector: selector => selector === '.dialog-content' ? content : content.querySelector(selector),
    addEventListener: (...args) => events.addEventListener(...args),
    removeEventListener: (...args) => events.removeEventListener(...args),
    close() { this.open = false; events.dispatchEvent(new Event('close')); },
    showModal() { this.open = true; } };
  (h.state.dialogs ??= []).push(dialog);
  const scope = { ...h.auth, ...h.service, ...account, formatDateTime, formatNumber, getLanguage, t, ...quality, ...model, crypto,
    openAccountTripReportDialog: () => form.promise };
  vm.runInNewContext(`${accountBody}\nthis.api={openAccountDialog,showAccountTripReport,showTripHistory};`, scope);
  scope.api.openAccountDialog(dialog);
  return { dialog, content, ...scope.api };
}

async function transition(h, kind) {
  if (kind === 'logout') await h.auth.signOut();
  else if (kind === 'renewal') await h.auth.refreshSession({ force: true });
  else if (kind !== 'unchanged') await h.login(kind === 'same-owner new login' ? A : B);
}

for (const kind of ['other-owner new login', 'same-owner new login', 'logout', 'renewal', 'unchanged', 'cancel after other login']) {
  test(`manual account form original login intent: ${kind}`, async () => {
    const h = harness(), form = deferred(), panel = ui(h, form); let operation;
    try {
      h.state.failSubmit = false;
      operation = panel.showAccountTripReport(panel.dialog, {});
      await turn(); assert.equal(panel.dialog.open, false, 'Actual account caller is awaiting its report dialog');
      await transition(h, kind);
      form.resolve(kind.startsWith('cancel') ? null : reportAnswer); await operation;
      const permitted = kind === 'renewal' || kind === 'unchanged';
      assert.equal(h.state.submits.length, permitted ? 1 : 0, 'A report opened under an old login cannot acquire the current owner');
      assert.equal(h.service.getLocalObservations().length, permitted ? 1 : 0);
      if (permitted) {
        assert.equal(h.service.getLocalObservations()[0].user_id, A);
        assert.equal(h.service.getObservationSyncStatus().pending, 0);
        assert.ok(panel.content.innerHTML.includes(t('account.reportRemote')));
        await panel.showTripHistory(panel.dialog, {});
        assert.equal((panel.content.innerHTML.match(/class="trip-log-row"/g) || []).length, 1);
        assert.doesNotMatch(panel.content.innerHTML, /<span>Testtur<\/span>/);
      }
    } finally { form.resolve(null); if (operation) await operation; h.finish(); }
  });
}

for (const kind of ['other-owner new login', 'same-owner new login', 'logout', 'renewal']) {
  test(`manual account report held response cannot acknowledge a stale login: ${kind}`, async () => {
    const h = harness(), form = deferred(), panel = ui(h, form), body = deferred(); let operation, reads = 0;
    try {
      h.state.submitResponse = { ok: true, status: 200, async json() { reads += 1; return body.promise; } };
      form.resolve(reportAnswer); operation = panel.showAccountTripReport(panel.dialog, {});
      await turn(); assert.equal(reads, 1, 'Actual normal postRemote reaches the awaited body');
      const originalOwner = h.service.getLocalObservations()[0].user_id;
      assert.equal(originalOwner, A);
      await transition(h, kind); body.resolve({ stored: true }); await operation;
      assert.equal(h.state.submits.length, 1);
      assert.equal(h.service.getLocalObservations()[0].user_id, A);
      const acknowledged = panel.content.innerHTML.includes(t('account.reportRemote'))
        || panel.content.innerHTML.includes(t('account.reportQueued'));
      assert.equal(acknowledged, kind === 'renewal', 'A late old-report acknowledgment must not be presented under a new login');
      assert.equal(h.service.getObservationSyncStatus().pending, kind === 'renewal' ? 0 : 1);
    } finally { form.resolve(null); body.resolve({ stored: true }); if (operation) await operation; h.finish(); }
  });
}

test('late manual report success updates its notice without replacing account controls', async () => {
  const h = harness(), form = deferred(), panel = ui(h, form), body = deferred();
  let operation, reads = 0;
  try {
    h.state.submitResponse = { ok: true, status: 200, async json() { reads += 1; return body.promise; } };
    const beforeForm = panel.content.querySelector('#accountTripReportStatus');
    form.resolve(reportAnswer);
    operation = panel.showAccountTripReport(panel.dialog, {});
    await turn();
    assert.equal(reads, 1);
    const notice = panel.content.querySelector('#accountTripReportStatus');
    assert.notStrictEqual(notice, beforeForm, 'Controls are restored before awaiting the save');
    body.resolve({ stored: true });
    await operation;
    assert.strictEqual(panel.content.querySelector('#accountTripReportStatus'), notice);
    assert.equal(notice.textContent, t('account.reportRemote'));
    assert.equal(notice.hidden, false);
  } finally { form.resolve(null); body.resolve({ stored: true }); if (operation) await operation; h.finish(); }
});

test('cancelled manual report restores the account controls without submitting', async () => {
  const h = harness(), form = deferred(), panel = ui(h, form);
  const beforeForm = panel.content.querySelector('#accountTripReportStatus');
  try {
    const operation = panel.showAccountTripReport(panel.dialog, {});
    form.resolve(null);
    await operation;
    assert.equal(panel.dialog.open, true);
    assert.notStrictEqual(panel.content.querySelector('#accountTripReportStatus'), beforeForm);
    assert.equal(h.state.submits.length, 0);
  } finally { h.finish(); }
});

test('manual form failure restores the account controls before any save', async () => {
  const h = harness();
  const form = { promise: Promise.resolve().then(() => { throw new Error('No zones available'); }) };
  const panel = ui(h, form);
  const beforeForm = panel.content.querySelector('#accountTripReportStatus');
  try {
    await panel.showAccountTripReport(panel.dialog, {});
    assert.equal(panel.dialog.open, true);
    assert.notStrictEqual(panel.content.querySelector('#accountTripReportStatus'), beforeForm);
    assert.ok(panel.content.innerHTML.includes('No zones available'));
    assert.equal(h.state.submits.length, 0);
  } finally { h.finish(); }
});

test('late manual report success preserves the open trip history', async () => {
  const h = harness(), form = deferred(), panel = ui(h, form), body = deferred();
  let operation, reads = 0;
  try {
    h.state.submitResponse = { ok: true, status: 200, async json() { reads += 1; return body.promise; } };
    form.resolve(reportAnswer);
    operation = panel.showAccountTripReport(panel.dialog, {});
    await turn();
    assert.equal(reads, 1);
    await panel.showTripHistory(panel.dialog, {});
    const history = panel.content.innerHTML;
    assert.ok(history.includes('tripHistoryBack'));
    body.resolve({ stored: true });
    await operation;
    assert.equal(panel.content.innerHTML, history);
    assert.equal(h.state.submits.length, 1);
    assert.equal(h.service.getObservationSyncStatus().pending, 0);
  } finally { body.resolve({ stored: true }); if (operation) await operation; h.finish(); }
});

for (const changeOwner of [false, true]) {
  test(`late manual report failure keeps dialog closed and feedback owner-scoped: ${changeOwner}`, async () => {
    const h = harness(), form = deferred(), panel = ui(h, form), body = deferred();
    let operation, reads = 0;
    try {
      h.state.submitResponse = { ok: true, status: 200, async json() { reads += 1; return body.promise; } };
      form.resolve(reportAnswer);
      operation = panel.showAccountTripReport(panel.dialog, {});
      await turn();
      assert.equal(reads, 1);
      panel.dialog.close();
      h.state.failWrite = { key: 'ravradar-observation-last-sync', error: new Error('Status storage unavailable') };
      body.resolve({ stored: true });
      await operation;
      assert.equal(panel.dialog.open, false);
      assert.equal(h.state.submits.length, 1);
      h.state.failWrite = null;
      if (changeOwner) await h.login(B);
      panel.openAccountDialog(panel.dialog);
      const unconfirmed = 'Vi kunne ikke bekræfte en tidligere indberetning.';
      assert.equal(panel.content.innerHTML.includes(unconfirmed), !changeOwner);
      assert.equal(panel.content.innerHTML.includes(t('account.reportRemote')), false);
      panel.openAccountDialog(panel.dialog);
      assert.equal(panel.content.innerHTML.includes(unconfirmed), false);
    } finally {
      h.state.failWrite = null;
      body.resolve({ stored: true });
      if (operation) await operation;
      h.finish();
    }
  });
}

// The normal Edge returns { stored: true } only after its storage operation.
// A successful HTTP status alone must never become a completed trip receipt.
test('forecast witness: an eligible saved trip sends only its IDs and settles before a refused lookup', async () => {
  const h = harness();
  const lookup = deferred();
  let networkRequest, result, completion;
  try {
    h.state.failSubmit = false;
    h.state.tripLogTransport = (url, options) => {
      networkRequest = { url, options };
      return lookup.promise;
    };
    const controller = h.controller();
    controller.start({ ...start(firstTrip), observationOrigin: 'self-reported' });
    completion = controller.stop(stop).then(value => { result = value; return value; });
    await turn();
    assert.ok(networkRequest, 'The existing authenticated browser transport began the lookup.');
    assert.equal(h.state.tripLogCalls.length, 1);
    const saved = JSON.parse(h.state.submits[0]);
    assert.equal(saved.user_id, A);
    assert.equal(saved.trip_id, firstTrip);
    const [call] = h.state.tripLogCalls;
    assert.equal(call.policy.expectedUserId, A);
    assert.equal(call.policy.retry401, false);
    assert.equal(networkRequest.options.method, 'POST');
    assert.equal(networkRequest.options.keepalive, true);
    assert.equal(networkRequest.options.headers.Authorization, 'Bearer ' + sessionFor(A).access_token);
    assert.deepEqual(JSON.parse(networkRequest.options.body), {
      operation: 'verify-trip-forecast', trip_id: firstTrip, client_observation_id: saved.client_observation_id,
    });
    assert.equal(result?.status, 'submitted', 'The held witness request cannot delay the save receipt.');
    assert.equal(listPendingTripEvidence(h.storage).length, 0);
    assert.equal(h.service.getObservationSyncStatus().pending, 0);
    assert.equal(h.service.getLocalObservations()[0].sync_status, 'synced');
    lookup.resolve(new Response(null, { status: 403 }));
    await turn();
    assert.equal(h.state.tripLogCalls.length, 1);
    assert.equal(h.state.submits.length, 1);
    assert.equal(h.service.getLocalObservations()[0].sync_status, 'synced');
  } finally {
    lookup.resolve(new Response(null, { status: 403 }));
    if (completion) await completion;
    await turn();
    h.finish();
  }
});

test('forecast witness: an HTTP failure cannot trigger a lookup from a claimed storage receipt', async () => {
  const h = harness();
  try {
    const controller = h.controller();
    controller.start({ ...start(firstTrip), observationOrigin: 'self-reported' });
    const result = await controller.stop(stop);
    assert.equal(result.status, 'queued');
    assert.equal(h.state.submits.length, 1);
    assert.equal(h.state.tripLogCalls.length, 0);
  } finally { h.finish(); }
});

for (const [label, body] of [
  ['missing stored', {}], ['false stored', { stored: false }],
  ['string stored', { stored: 'true' }], ['numeric stored', { stored: 1 }],
  ['null body', null], ['array body', []], ['malformed JSON', undefined],
]) test(`stored receipt: 200 ${label} preserves both queues`, async () => {
  const h = harness(); let reads = 0, originalQueue;
  try {
    h.state.submitResponse = { ok: true, status: 200, async json() {
      reads += 1;
      originalQueue = h.storage.getItem(tripEvidenceStorageKeys.pending);
      if (label === 'malformed JSON') throw new SyntaxError('SYNTHETIC_UNSAFE_RESPONSE_DETAIL');
      return body;
    } };
    const controller = h.controller(); controller.start({ ...start(firstTrip), observationOrigin: 'self-reported' });
    const result = await controller.stop(stop);
    assert.equal(result.status, 'queued');
    assert.equal(reads, 1);
    assert.equal(h.storage.getItem(tripEvidenceStorageKeys.pending), originalQueue);
    assert.equal(h.service.getObservationSyncStatus().pending, 1);
    const row = h.service.getLocalObservations()[0];
    assert.equal(row.sync_status, 'pending');
    assert.equal(row.sync_error, 'Turen kunne ikke sendes lige nu. Den bliver liggende på enheden, så du kan prøve igen.');
    assert.equal(h.state.submits.length, 1);
    assert.equal(h.state.tripLogCalls.length, 0);
  } finally { h.finish(); }
});

for (const owner of [A, null]) test(`stored receipt: exact success preserves normal ${owner ? 'account' : 'anonymous'} submit`, async () => {
  const h = harness(owner); let reads = 0;
  try {
    h.state.submitResponse = { ok: true, status: 200, async json() { reads += 1; return { stored: true }; } };
    const controller = h.controller(); controller.start(start(firstTrip));
    const result = await controller.stop(stop);
    assert.equal(result.status, 'submitted');
    assert.equal(reads, 1);
    assert.equal(listPendingTripEvidence(h.storage).length, 0);
    assert.equal(h.service.getObservationSyncStatus().pending, 0);
    assert.equal(h.service.getLocalObservations()[0].user_id, owner);
    assert.equal(JSON.parse(h.state.submits[0]).user_id, owner);
    assert.equal(h.state.submits.length, 1);
  } finally { h.finish(); }
});

for (const transition of ['logout', 'same-owner new login', 'other-owner new login', 'anonymous login', 'same-login renewal']) {
  test(`held stored body: ${transition}`, async () => {
    const h = harness(transition === 'anonymous login' ? null : A);
    let reads = 0, release, pending, settled = false;
    const held = new Promise(resolve => { release = resolve; });
    try {
      h.state.submitResponse = { ok: true, status: 200, async json() { reads += 1; return held; } };
      const controller = h.controller(); controller.start({ ...start(firstTrip), observationOrigin: 'self-reported' });
      pending = controller.stop(stop).then(result => { settled = true; return result; });
      await new Promise(resolve => setImmediate(resolve));
      assert.equal(reads, 1, 'Actual postRemote must reach the held JSON body.');
      assert.equal(settled, false, 'No UI or storage acknowledgment precedes the body.');
      const originalQueue = h.storage.getItem(tripEvidenceStorageKeys.pending);
      const originalPayload = JSON.stringify(h.service.getLocalObservations()[0]);
      const identity = h.auth.authIdentityEpoch();
      if (transition === 'logout') await h.auth.signOut();
      else if (transition === 'same-login renewal') await h.auth.refreshSession({ force: true });
      else await h.login(transition === 'same-owner new login' ? A : B);
      const renewal = transition === 'same-login renewal';
      assert.equal(h.auth.authIdentityEpoch() === identity, renewal);
      release({ stored: true });
      const result = await pending;
      assert.equal(result.status, renewal ? 'submitted' : 'queued');
      assert.equal(h.service.getObservationSyncStatus().pending, renewal ? 0 : 1);
      if (renewal) assert.equal(listPendingTripEvidence(h.storage).length, 0);
      else {
        assert.equal(h.storage.getItem(tripEvidenceStorageKeys.pending), originalQueue);
        const row = h.service.getLocalObservations()[0];
        const original = JSON.parse(originalPayload);
        assert.equal(JSON.stringify(h.service.remoteObservationPayload(row)), JSON.stringify(h.service.remoteObservationPayload(original)));
        assert.equal(row.sync_status, 'pending');
      }
      assert.equal(h.state.submits.length, 1);
      await turn();
      assert.equal(h.state.tripLogCalls.length, renewal ? 1 : 0, 'Only the same ongoing login may initiate verification.');
    } finally { release({ stored: true }); if (pending) await pending; h.finish(); }
  });
}

// Additive to the existing actual root receipt/auth/service fixture.
for (const choice of ['logout', 'login', 'same-owner login']) for (const caller of ['fresh', 'profile', 'manual', 'v2', 'legacy']) {
  test(`pending identity: new ${caller} during ${choice} does not borrow the old login`, async () => {
    const h = harness(), reached = deferred(), release = deferred();
    const operations = [];
    let evidence;
    h.state.failSubmit = false;
    h.state.authTransport = async url => {
      assert.equal(url.pathname, choice === 'logout' ? '/auth/v1/logout' : '/auth/v1/token');
      reached.resolve(); await release.promise;
      return Response.json(choice === 'logout' ? {} : sessionFor(choice === 'login' ? B : A));
    };
    try {
      const transition = choice === 'logout' ? h.auth.signOut() : h.auth.signInWithPassword('synthetic@example.invalid', 'synthetic-only');
      operations.push(transition);
      await Promise.race([reached.promise, transition.then(() => { throw new Error('Pending choice was not reached'); })]);
      assert.equal(h.auth.currentSession().user.id, A);
      h.state.writes.length = 0;
      const previousRequests = h.state.requests.length;
      const pending = caller === 'fresh' ? h.auth.requireFreshSession()
        : caller === 'profile' ? h.auth.getCurrentProfile()
        : caller === 'manual' ? h.service.submitAccountTripReportObservation(account.toAccountObservationColumns(account.buildAccountTripReport({ ...reportAnswer, tripId: firstTrip })))
        : caller === 'v2' ? h.service.submitTripEvidenceObservation(payload(firstTrip))
        : h.service.submitObservation({ zone: { id: 'DK-B04-12', name: 'synthetic-zone' }, huntMode: 'waders', result: 'none', tripId: firstTrip });
      const outcome = pending.then(value => ({ value }), error => ({ error }));
      operations.push(outcome);
      const result = await outcome;
      evidence = { error: result.error?.message ?? null, newRequests: h.state.requests.length - previousRequests,
        submits: h.state.submits.length, writes: [...h.state.writes], rows: h.service.getLocalObservations().length };
    } finally {
      release.resolve(); await Promise.allSettled(operations); h.finish();
    }
    assert.ok(evidence.error, 'The new operation must reject before using the superseded login');
    assert.match(evidence.error, /Kontoen blev ændret/);
    assert.equal(evidence.newRequests, 0);
    assert.equal(evidence.submits, 0);
    assert.equal(evidence.writes.length, 0, 'No old-owner observation may be created before the auth gate');
    assert.equal(evidence.rows, 0);
  });
}

for (const choice of ['logout', 'login', 'signup', 'callback']) {
  test(`pending identity: ${choice} remains closed while its normal JSON body is pending`, async () => {
    const h = harness(), reached = deferred(), release = deferred(); let operation;
    const result = choice === 'logout' ? {} : choice === 'callback' ? { id: B } : sessionFor(B);
    h.state.authTransport = async () => ({ ok: true, status: 200, async json() { reached.resolve(); return release.promise; } });
    try {
      if (choice === 'callback') h.authLocation.hash = '#access_token=synthetic-callback&refresh_token=synthetic-refresh';
      operation = choice === 'logout' ? h.auth.signOut() : choice === 'login' ? h.auth.signInWithPassword('synthetic@example.invalid', 'synthetic-only')
        : choice === 'signup' ? h.auth.signUpWithPassword('synthetic@example.invalid', 'synthetic-only') : h.auth.consumeAuthCallback();
      await reached.promise;
      const before = h.state.requests.length;
      const fresh = h.auth.requireFreshSession().then(value => ({ value }), error => ({ error }));
      // A missing guard may join callback hydration; always release it before checking.
      await turn(); const requests = h.state.requests.length - before;
      release.resolve(result); const outcome = await fresh; await operation;
      assert.match(outcome.error?.message ?? '', /Kontoen blev ændret/);
      assert.equal(requests, 0);
      assert.equal(h.auth.currentSession()?.user?.id ?? null, choice === 'logout' ? null : B);
    } finally { release.resolve(result); if (operation) await Promise.allSettled([operation]); h.finish(); }
  });
}

for (const oldResult of ['success', 'failure']) for (const phase of ['fetch', 'body']) {
  test(`pending identity: old ${oldResult} at ${phase} cannot release the newer login gate`, async () => {
    const h = harness(), reached = [deferred(), deferred()], release = [deferred(), deferred()];
    const operations = []; let calls = 0;
    h.state.authTransport = async url => {
      assert.equal(url.searchParams.get('grant_type'), 'password'); const index = calls++;
      const ok = index === 1 || oldResult === 'success';
      const response = { ok, status: ok ? 200 : 400, async json() {
        if (phase === 'body') { reached[index].resolve(); await release[index].promise; }
        return ok ? sessionFor(index ? B : A) : { message: 'Invalid login credentials' };
      } };
      if (phase === 'fetch') { reached[index].resolve(); await release[index].promise; }
      return response;
    };
    try {
      for (let index = 0; index < 2; index++) {
        operations.push(h.auth.signInWithPassword('synthetic@example.invalid', 'synthetic-only').then(value => ({ value }), error => ({ error })));
        await reached[index].promise;
      }
      release[0].resolve(); const old = await operations[0]; assert.ok(old.error);
      const before = h.state.requests.length;
      const pending = await h.auth.requireFreshSession().then(value => ({ value }), error => ({ error }));
      assert.match(pending.error?.message ?? '', /Kontoen blev ændret/);
      assert.equal(h.state.requests.length, before);
      release[1].resolve(); const next = await operations[1]; assert.equal(next.value.user.id, B);
      assert.equal((await h.auth.requireFreshSession()).user.id, B);
    } finally { for (const gate of release) gate.resolve(); await Promise.allSettled(operations); h.finish(); }
  });
}

for (const choice of ['failed login', 'signup without token', 'failed callback']) {
  test(`pending identity: ${choice} clears only its own completed gate`, async () => {
    const h = harness(), reached = deferred(), release = deferred(); let operation, fresh;
    const failed = choice !== 'signup without token';
    h.state.authTransport = async () => ({ ok: !failed, status: failed ? 400 : 200, async json() {
      reached.resolve(); await release.promise; return failed ? { message: 'Invalid login credentials' } : { user: { id: B } };
    } });
    try {
      if (choice === 'failed callback') h.authLocation.hash = '#access_token=synthetic-callback&refresh_token=synthetic-refresh';
      operation = (choice === 'failed login' ? h.auth.signInWithPassword('synthetic@example.invalid', 'synthetic-only')
        : choice === 'signup without token' ? h.auth.signUpWithPassword('synthetic@example.invalid', 'synthetic-only') : h.auth.consumeAuthCallback())
        .then(value => ({ value }), error => ({ error }));
      await reached.promise;
      fresh = h.auth.requireFreshSession().then(value => ({ value }), error => ({ error }));
      await turn(); release.resolve(); const pending = await fresh; const completed = await operation;
      assert.match(pending.error?.message ?? '', /Kontoen blev ændret/);
      if (choice === 'failed login') assert.match(completed.error?.message ?? '', /E-mail eller adgangskode/);
      else assert.ok(completed.value);
      h.state.authTransport = async url => { assert.equal(url.pathname, '/auth/v1/user'); return Response.json({ id: B }); };
      const active = await h.auth.requireFreshSession();
      assert.equal(active.user.id, choice === 'failed callback' ? B : A);
    } finally { release.resolve(); await Promise.allSettled([operation, fresh].filter(Boolean)); h.finish(); }
  });
}

for (const kind of ['same-login renewal', 'ordinary hydration', 'magic-link request']) {
  test(`pending identity: ${kind} does not become an explicit identity gate`, async () => {
    const h = harness(A, kind !== 'ordinary hydration'), reached = deferred(), release = deferred();
    const operations = []; let calls = 0;
    h.state.failSubmit = false;
    h.state.authTransport = async url => {
      calls += 1;
      assert.equal(url.pathname, kind === 'ordinary hydration' ? '/auth/v1/user' : kind === 'magic-link request' ? '/auth/v1/otp' : '/auth/v1/token');
      reached.resolve(); await release.promise;
      return Response.json(kind === 'ordinary hydration' ? { id: A } : kind === 'magic-link request' ? {} : { ...sessionFor(A), access_token: 'synthetic-renewed' });
    };
    try {
      operations.push(kind === 'ordinary hydration' ? h.auth.requireFreshSession() : kind === 'magic-link request'
        ? h.auth.sendMagicLink('synthetic@example.invalid') : h.auth.refreshSession({ force: true }));
      await reached.promise;
      const fresh = h.auth.requireFreshSession(); operations.push(fresh);
      if (kind !== 'ordinary hydration') {
        assert.equal((await fresh).user.id, A);
        const manual = await h.service.submitAccountTripReportObservation(account.toAccountObservationColumns(account.buildAccountTripReport({ ...reportAnswer, tripId: firstTrip })));
        assert.equal(manual.stored, 'remote');
        const v2 = await h.service.submitTripEvidenceObservation(payload(secondTrip)); assert.equal(v2.stored, 'remote');
      }
      release.resolve(); await Promise.all(operations);
      assert.equal(h.auth.authIdentityEpoch(), 0); assert.equal(calls, 1);
      assert.equal((await h.auth.requireFreshSession()).user.id, A);
    } finally { release.resolve(); await Promise.allSettled(operations); h.finish(); }
  });
}

for (const choice of ['logout', 'login']) test(`pending identity: actual account dialog during ${choice} cannot report queued or remote`, async () => {
  const h = harness(), reached = deferred(), release = deferred(), form = deferred(), panel = ui(h, form); const operations = [];
  h.state.authTransport = async () => { reached.resolve(); await release.promise; return Response.json(choice === 'logout' ? {} : sessionFor(B)); };
  try {
    operations.push(choice === 'logout' ? h.auth.signOut() : h.auth.signInWithPassword('synthetic@example.invalid', 'synthetic-only'));
    await reached.promise; h.state.writes.length = 0;
    form.resolve(reportAnswer); const report = panel.showAccountTripReport(panel.dialog, {}); operations.push(report); await report;
    assert.equal(h.state.writes.length, 0); assert.equal(h.state.submits.length, 0); assert.equal(h.service.getLocalObservations().length, 0);
    assert.equal(panel.content.innerHTML.includes(t('account.reportQueued')) || panel.content.innerHTML.includes(t('account.reportRemote')), false);
    assert.ok(panel.content.innerHTML.includes('Kontoen blev ændret. Prøv igen fra den rigtige konto.'));
  } finally { form.resolve(null); release.resolve(); await Promise.allSettled(operations); h.finish(); }
});

for (const caller of ['manual', 'v2']) test(`pending identity: ${caller} must retain its epoch across the original hydration await`, async () => {
  const h = harness(A, false), reached = deferred(), release = deferred(); const operations = [];
  h.state.authTransport = async url => {
    if (url.pathname === '/auth/v1/user') { reached.resolve(); await release.promise; return Response.json({ id: A }); }
    return Response.json(sessionFor(A));
  };
  try {
    const report = (caller === 'manual'
      ? h.service.submitAccountTripReportObservation(account.toAccountObservationColumns(account.buildAccountTripReport({ ...reportAnswer, tripId: firstTrip })))
      : h.service.submitTripEvidenceObservation(payload(firstTrip))).then(value => ({ value }), error => ({ error }));
    operations.push(report);
    await reached.promise;
    const login = h.auth.signInWithPassword('synthetic@example.invalid', 'synthetic-only'); operations.push(login); await login;
    h.state.writes.length = 0; release.resolve();
    const result = await report;
    assert.match(result.error?.message ?? '', /Kontoen blev ændret/);
    assert.equal(h.service.getLocalObservations().length, 0); assert.equal(h.state.submits.length, 0); assert.equal(h.state.writes.length, 0);
  } finally { release.resolve(); await Promise.allSettled(operations); h.finish(); }
});

for (const caller of ['manual', 'v2', 'legacy']) test(`pending identity: offline renewal preserves normal ${caller} local-first retention`, async () => {
  const h = harness();
  try {
    h.auth.currentSession().expires_at = 1;
    h.state.authTransport = async url => {
      assert.equal(url.pathname, '/auth/v1/token'); assert.equal(url.searchParams.get('grant_type'), 'refresh_token');
      throw new TypeError('synthetic offline transport');
    };
    const result = await (caller === 'manual'
      ? h.service.submitAccountTripReportObservation(account.toAccountObservationColumns(account.buildAccountTripReport({ ...reportAnswer, tripId: firstTrip })))
      : caller === 'v2' ? h.service.submitTripEvidenceObservation(payload(firstTrip))
      : h.service.submitObservation({ zone: { id: 'DK-B04-12', name: 'synthetic-zone' }, huntMode: 'waders', result: 'none', tripId: firstTrip }));
    assert.equal(result.stored, 'pending'); assert.equal(result.row.user_id, A);
    assert.equal(h.service.getLocalObservations().length, 1); assert.equal(h.service.getObservationSyncStatus().pending, 1);
    assert.equal(h.state.submits.length, 0); assert.equal(h.auth.currentSession().user.id, A);
  } finally { h.finish(); }
});

for (const choice of ['login', 'signup', 'callback', 'logout']) test(`auth notification: committed ${choice} is already settled for its normal subscribers`, async () => {
  const h = harness(), notifications = [], operations = [];
  h.state.authTransport = async url => Response.json(url.pathname === '/auth/v1/user' ? { id: B }
    : url.pathname === '/auth/v1/logout' ? {} : sessionFor(B));
  const unsubscribe = h.auth.onAuthChange(active => {
    const fresh = h.auth.requireFreshSession().then(value => ({ value }), error => ({ error }));
    const profile = h.auth.getCurrentProfile().then(value => ({ value }), error => ({ error }));
    operations.push(fresh, profile); notifications.push({ owner: active?.user?.id ?? null, fresh, profile });
  });
  try {
    if (choice === 'callback') h.authLocation.hash = '#access_token=synthetic-callback&refresh_token=synthetic-refresh';
    const operation = choice === 'login' ? h.auth.signInWithPassword('synthetic@example.invalid', 'synthetic-only')
      : choice === 'signup' ? h.auth.signUpWithPassword('synthetic@example.invalid', 'synthetic-only')
      : choice === 'callback' ? h.auth.consumeAuthCallback() : h.auth.signOut();
    operations.push(operation); await operation; await Promise.all(operations);
    assert.equal(notifications.length, choice === 'callback' ? 2 : 1, 'No additional auth notification');
    const committed = notifications.at(-1), fresh = await committed.fresh, profile = await committed.profile;
    if (choice === 'logout') {
      assert.equal(committed.owner, null);
      assert.match(fresh.error?.message ?? '', /Du er ikke logget ind/);
      assert.match(profile.error?.message ?? '', /Du er ikke logget ind/);
    } else {
      assert.equal(committed.owner, B);
      assert.equal(fresh.error, undefined, 'A committed login cannot notify before its own pending gate is settled');
      assert.equal(fresh.value.user.id, B); assert.equal(profile.error, undefined); assert.equal(profile.value.id, B);
    }
  } finally { unsubscribe(); await Promise.allSettled(operations); h.finish(); }
});

test('auth notification: late old callback hydration cannot release a newer pending login', async () => {
  const h = harness(), reached = [deferred(), deferred()], release = [deferred(), deferred()], operations = [], notifications = [];
  h.state.authTransport = async url => {
    const index = url.pathname === '/auth/v1/user' ? 0 : 1;
    reached[index].resolve(); await release[index].promise;
    return Response.json(index ? sessionFor(B) : { id: A });
  };
  const unsubscribe = h.auth.onAuthChange(active => {
    const fresh = h.auth.requireFreshSession().then(value => ({ value }), error => ({ error }));
    operations.push(fresh); notifications.push({ owner: active?.user?.id ?? null, fresh });
  });
  try {
    h.authLocation.hash = '#access_token=synthetic-callback&refresh_token=synthetic-refresh';
    const callback = h.auth.consumeAuthCallback(); operations.push(callback); await reached[0].promise;
    const login = h.auth.signInWithPassword('synthetic@example.invalid', 'synthetic-only'); operations.push(login); await reached[1].promise;
    release[0].resolve();
    assert.equal(await callback, null, 'A superseded callback must allow public startup to continue');
    assert.deepEqual(notifications.map(item => item.owner), [null]);
    assert.match((await notifications[0].fresh).error?.message ?? '', /Kontoen blev ændret/);
    await assert.rejects(h.auth.requireFreshSession(), /Kontoen blev ændret/);
    release[1].resolve(); await login;
    assert.equal(notifications.length, 2); assert.equal(notifications[1].owner, B);
    assert.equal((await notifications[1].fresh).value?.user?.id, B);
  } finally { for (const gate of release) gate.resolve(); unsubscribe(); await Promise.allSettled(operations); h.finish(); }
});

for (const kind of ['renewal', 'hydration']) test(`auth notification: default ${kind} commit cannot release a newer pending login`, async () => {
  const h = harness(A, kind !== 'hydration'), reached = [deferred(), deferred()], release = [deferred(), deferred()], operations = [];
  h.state.authTransport = async url => {
    const index = url.searchParams.get('grant_type') === 'password' ? 1 : 0;
    reached[index].resolve(); await release[index].promise;
    return Response.json(index ? sessionFor(B) : kind === 'hydration' ? { id: A } : { ...sessionFor(A), access_token: 'synthetic-renewed' });
  };
  try {
    const ordinary = (kind === 'hydration' ? h.auth.requireFreshSession() : h.auth.refreshSession({ force: true }))
      .then(value => ({ value }), error => ({ error }));
    operations.push(ordinary); await reached[0].promise;
    const login = h.auth.signInWithPassword('synthetic@example.invalid', 'synthetic-only'); operations.push(login); await reached[1].promise;
    release[0].resolve();
    assert.match((await ordinary).error?.message ?? '', /Kontoen blev ændret/);
    const before = h.state.requests.length;
    await assert.rejects(h.auth.requireFreshSession(), /Kontoen blev ændret/);
    await assert.rejects(h.service.submitObservation({ zone: { id: 'DK-B04-12', name: 'synthetic-zone' }, huntMode: 'waders', result: 'none' }), /Kontoen blev ændret/);
    assert.equal(h.state.requests.length, before); assert.equal(h.service.getLocalObservations().length, 0);
    release[1].resolve(); await login; assert.equal((await h.auth.requireFreshSession()).user.id, B);
  } finally { for (const gate of release) gate.resolve(); await Promise.allSettled(operations); h.finish(); }
});

for (const failure of ['storage', 'listener']) test(`auth notification: throwing ${failure} preserves the first error without a stuck own gate`, async () => {
  const h = harness(), error = new Error(`synthetic-first-${failure}`), operations = []; let notices = 0;
  h.state.authTransport = async () => Response.json(sessionFor(B));
  if (failure === 'storage') h.state.failWrite = { key: 'ravradar-auth-session', error };
  const unsubscribe = h.auth.onAuthChange(() => { notices += 1; if (failure === 'listener') throw error; });
  try {
    const login = h.auth.signInWithPassword('synthetic@example.invalid', 'synthetic-only').then(value => ({ value }), caught => ({ error: caught }));
    operations.push(login); assert.equal((await login).error, error);
    assert.equal(notices, failure === 'storage' ? 0 : 1);
    assert.equal((await h.auth.requireFreshSession()).user.id, B, 'Preserve existing in-memory session semantics after commit failure');
    assert.equal(JSON.parse(h.storage.getItem('ravradar-auth-session')).user.id, failure === 'storage' ? A : B);
    if (failure === 'storage') {
      h.state.failWrite = null;
      h.storage.setItem('ravradar-auth-session', JSON.stringify({ ...sessionFor(A), access_token: 'synthetic-external-login' }));
      assert.equal(h.auth.currentSession().user.id, A, 'An actual subsequent change to shared storage supersedes memory');
    }
  } finally { unsubscribe(); await Promise.allSettled(operations); h.finish(); }
});

for (const throwing of [false, true]) test(`auth notification: listener starts B inside A notification${throwing ? ' then throws' : ''}`, async () => {
  const h = harness(), reached = deferred(), release = deferred(), operations = [], notifications = [], error = new Error('synthetic-listener-first');
  let calls = 0, next;
  h.state.authTransport = async () => {
    if (calls++ === 0) return Response.json(sessionFor(A));
    reached.resolve(); await release.promise; return Response.json(sessionFor(B));
  };
  const unsubscribe = h.auth.onAuthChange(active => {
    notifications.push(active.user.id);
    if (active.user.id === A) {
      next = h.auth.signInWithPassword('synthetic@example.invalid', 'synthetic-only'); operations.push(next);
      if (throwing) throw error;
    }
  });
  try {
    const first = h.auth.signInWithPassword('synthetic@example.invalid', 'synthetic-only').then(value => ({ value }), caught => ({ error: caught }));
    operations.push(first); await reached.promise;
    const outcome = await first;
    if (throwing) assert.equal(outcome.error, error); else assert.equal(outcome.value.user.id, A);
    await assert.rejects(h.auth.requireFreshSession(), /Kontoen blev ændret/);
    assert.deepEqual(notifications, [A]);
    release.resolve(); await next; assert.deepEqual(notifications, [A, B]);
    assert.equal((await h.auth.requireFreshSession()).user.id, B);
  } finally { release.resolve(); unsubscribe(); await Promise.allSettled(operations); h.finish(); }
});

// Automatic retained-v2 completion through existing normal startup/online callers.
const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const startup = app.match(/^\s*syncPendingObservations\(\)\.catch\(\(\)=>\{\}\);updateTripUi\(\);/m)?.[0];
assert.ok(startup);

async function queue(h) {
  const controller = h.controller(); controller.start(start(firstTrip));
  assert.equal((await controller.stop(stop)).status, 'queued');
  assert.equal(h.state.submits.length, 1);
  assert.equal(h.service.getObservationSyncStatus().pending, 1);
  return h.storage.getItem(pendingKey);
}
async function automatic(h, caller) {
  if (caller === 'online') return h.state.listeners.get('online')();
  vm.runInNewContext(startup, { syncPendingObservations: h.service.syncPendingObservations, updateTripUi() {} });
  return h.service.syncPendingObservations(); // Join the existing drain, not a parallel retry.
}

for (const caller of ['startup', 'online']) test(`ROOT58 actual ${caller} settles the exact retained v2 after fresh stored:true`, async () => {
  const h = harness();
  try {
    await queue(h); const body = h.state.submits[0], row = h.service.getLocalObservations()[0];
    h.state.failSubmit = false; await automatic(h, caller);
    assert.equal(h.state.submits.length, 2); assert.equal(h.state.submits[1], body);
    assert.equal(h.service.getObservationSyncStatus().pending, 0);
    assert.equal(h.service.getLocalObservations()[0].sync_status, 'synced');
    assert.equal(h.service.getLocalObservations()[0].submitted_at, row.submitted_at);
    assert.equal(JSON.parse(h.storage.getItem(pendingKey)).length, 0, 'Fresh exact acknowledgment must finish retained v2');
  } finally { h.finish(); }
});
for (const condition of ['offline', 'other-owner', 'same-owner-new-login', 'invalid-receipt']) {
  test(`ROOT58 automatic retry preserves original v2 on ${condition}`, async () => {
    const h = harness(); let release, operation;
    try {
      const before = await queue(h);
      if (condition === 'other-owner') await h.login(B);
      h.state.failSubmit = condition === 'offline';
      if (condition === 'invalid-receipt') h.state.submitResponse = Response.json({ stored: false });
      if (condition === 'same-owner-new-login') {
        let reached; const ready = new Promise(resolve => { reached = resolve; });
        h.state.submitResponse = { ok: true, status: 200, async json() { reached(); return new Promise(resolve => { release = () => resolve({ stored: true }); }); } };
        operation = automatic(h, 'online'); await ready; await h.login(A); release(); await operation;
      } else await automatic(h, 'online');
      assert.equal(h.storage.getItem(pendingKey), before);
      assert.equal(h.service.getObservationSyncStatus().pending, 1);
      if (condition === 'other-owner') assert.equal(h.state.submits.length, 1);
    } finally { release?.(); if (operation) await operation; h.finish(); }
  });
}

// Appended only to the existing SAME auth/service/controller/store VM fixture.
test('normal wrapping callback retains its existing success when the actual service stores its row', async () => {
  const h = harness();
  try {
    h.state.failSubmit = false;
    const controller = h.controller(columns => h.service.submitTripEvidenceObservation(columns));
    controller.start(start(firstTrip));
    assert.equal((await controller.stop(stop)).status, 'submitted');
    assert.equal(h.storage.getItem(pendingKey), '[]');
    assert.equal(h.state.submits.length, 1);
  } finally { h.finish(); }
});

test('normal wrapping multi-row flush preserves both existing success receipts', async () => {
  const h = harness();
  try {
    await queue(h);
    const second = h.controller(); second.start(start(secondTrip));
    assert.equal((await second.stop(stop)).status, 'queued');
    assert.equal(JSON.parse(h.storage.getItem(pendingKey)).length, 2);
    h.state.failSubmit = false;
    const result = await h.controller(columns => h.service.submitTripEvidenceObservation(columns)).flush();
    assert.equal(result.submitted, 2); assert.equal(result.failed, 0);
    assert.equal(h.storage.getItem(pendingKey), '[]');
  } finally { h.finish(); }
});

for (const wrapped of [false, true]) test(`automatic initial hydration with retained original; foreground wrapper=${wrapped}`, async () => {
  const seeded = harness(); let bank;
  try { await queue(seeded); bank = [...seeded.storage.values].filter(([key]) => key !== 'ravradar-auth-session'); }
  finally { seeded.finish(); }
  const h = harness(A, false); let reached, release, operation, flushing;
  const ready = new Promise(resolve => { reached = resolve; });
  const promise = new Promise(resolve => { release = resolve; });
  h.state.hydration = { promise, reached };
  try {
    for (const [key, value] of bank) h.storage.setItem(key, value);
    h.state.failSubmit = false;
    operation = automatic(h, 'startup'); await ready;
    assert.equal(h.auth.currentSession().user, null);
    if (wrapped) flushing = h.controller(columns => h.service.submitTripEvidenceObservation(columns)).flush();
    release(); await operation;
    if (flushing) { const result = await flushing; assert.equal(result.submitted, 1); assert.equal(result.failed, 0); }
    assert.equal(h.auth.currentSession().user.id, A); assert.equal(h.auth.authIdentityEpoch(), 0);
    assert.equal(h.storage.getItem(pendingKey), '[]'); assert.equal(h.state.submits.length, 1);
  } finally { release(); await Promise.allSettled([operation, flushing].filter(Boolean)); h.finish(); }
});

const autoRuntimeBody = source('../js/services/trip-evidence-runtime.js');
function actualRuntime(h) {
  const scope = { createTripEvidenceController: h.createController, openTripEvidenceStartDialog() {} };
  vm.runInNewContext(`${autoRuntimeBody}\nthis.create=createPublicTripEvidenceRuntime;`, scope);
  return scope.create({ getContext: () => ({}), storage: h.storage,
    persist: h.service.submitTripEvidenceObservation, openDialog: async () => answer });
}
function holdBody(h) {
  let reached, release;
  const ready = new Promise(resolve => { reached = resolve; });
  const body = new Promise(resolve => { release = resolve; });
  h.state.submitResponse = { ok: true, status: 200, async json() { reached(); return body; } };
  return { ready, release: () => release({ stored: true }) };
}

test('snapshot reservation leaves a later background-only neighbor free to finish', async () => {
  const h = harness(); let foreground, neighbor, releaseFirst, releaseSecond, reachedFirst, reachedSecond;
  const firstReady = new Promise(resolve => { reachedFirst = resolve; });
  const secondReady = new Promise(resolve => { reachedSecond = resolve; });
  const firstBody = new Promise(resolve => { releaseFirst = () => resolve({ stored: true }); });
  const secondBody = new Promise(resolve => { releaseSecond = () => resolve({ stored: true }); });
  try {
    await queue(h); let bodies = 0;
    h.state.submitResponse = { ok: true, status: 200, async json() {
      if (++bodies === 1) { reachedFirst(); return firstBody; }
      reachedSecond(); return secondBody;
    } };
    foreground = h.controller(columns => h.service.submitTripEvidenceObservation(columns)).flush();
    await firstReady;
    const backgroundOnly = h.createController({ storage: h.storage, persist: null, openDialog: async () => answer });
    backgroundOnly.start(start(secondTrip)); assert.equal((await backgroundOnly.stop(stop)).status, 'queued');
    const transitions = [], setItem = h.storage.setItem;
    h.storage.setItem = (key, value) => { if (key === pendingKey) transitions.push(JSON.parse(value).map(row => row.tripId)); return setItem(key, value); };
    neighbor = h.service.submitTripEvidenceObservation(payload(secondTrip));
    releaseFirst(); await secondReady; releaseSecond();
    assert.equal((await neighbor).stored, 'remote');
    const result = await foreground; assert.equal(result.submitted, 1); assert.equal(result.failed, 0);
    assert.deepEqual(transitions, [[firstTrip], []], 'Neighbor cleans while the earlier uploader snapshot remains reserved');
    assert.equal(h.state.submits.length, 3); assert.equal(h.storage.getItem(pendingKey), '[]');
  } finally { releaseFirst(); releaseSecond(); await Promise.allSettled([foreground, neighbor].filter(Boolean)); h.finish(); }
});

test('overlapping wrapped uploaders preserve direct-only missing-queue refusal without duplicate HTTP', async () => {
  const h = harness(); let held, first, second;
  try {
    await queue(h); held = holdBody(h);
    first = h.controller(columns => h.service.submitTripEvidenceObservation(columns)).flush(); await held.ready;
    second = h.controller(columns => h.service.submitTripEvidenceObservation(columns)).flush();
    held.release(); const results = await Promise.all([first, second]);
    assert.deepEqual(results.map(result => [result.submitted, result.failed]).sort(), [[0, 1], [1, 0]]);
    assert.equal(h.state.submits.length, 2); assert.equal(h.storage.getItem(pendingKey), '[]');
    assert.equal(results.find(result => result.failed).failures[0].message, 'Den bekræftede tur fandtes ikke længere i den lokale kø.');
  } finally { held?.release(); await Promise.allSettled([first, second].filter(Boolean)); h.finish(); }
});

for (const outcome of ['throw', 'offline', 'false receipt', 'outbox quota', 'local quota']) {
  test(`snapshot finally releases its exact row after ${outcome}; next automatic retry finishes`, async () => {
    const h = harness();
    try {
      const original = await queue(h), firstError = new Error('SYNTHETIC_FIRST_UPLOAD_FAILURE');
      if (outcome === 'false receipt') h.state.submitResponse = Response.json({ stored: false });
      if (outcome === 'outbox quota' || outcome === 'local quota') h.state.failWrite = {
        key: outcome === 'outbox quota' ? 'ravradar-observation-outbox-v1' : 'ravradar-observations-v2', error: firstError };
      const result = await h.controller(outcome === 'throw' ? () => { throw firstError; }
        : columns => h.service.submitTripEvidenceObservation(columns)).flush();
      assert.equal(result.submitted, 0); assert.equal(result.failed, 1); assert.equal(h.storage.getItem(pendingKey), original);
      if (outcome === 'throw' || outcome.endsWith('quota')) assert.equal(result.failures[0].message, firstError.message);
      h.state.failWrite = null; h.state.submitResponse = undefined; h.state.failSubmit = false;
      await automatic(h, 'online');
      assert.equal(h.storage.getItem(pendingKey), '[]'); assert.equal(h.service.getObservationSyncStatus().pending, 0);
      assert.equal(h.state.submits.at(-1), h.state.submits[0]);
    } finally { h.state.failWrite = null; h.finish(); }
  });
}

for (const transition of ['logout', 'same-owner new login', 'other-owner new login', 'same-login renewal']) {
  test(`wrapped actual server body with ${transition} preserves original intent`, async () => {
    const h = harness(); let held, operation;
    try {
      const original = await queue(h); held = holdBody(h);
      operation = h.controller(columns => h.service.submitTripEvidenceObservation(columns)).flush(); await held.ready;
      if (transition === 'logout') await h.auth.signOut();
      else if (transition === 'same-login renewal') await h.auth.refreshSession({ force: true });
      else await h.login(transition === 'same-owner new login' ? A : B);
      held.release(); const result = await operation;
      const renewed = transition === 'same-login renewal';
      assert.equal(result.submitted, renewed ? 1 : 0); assert.equal(result.failed, renewed ? 0 : 1);
      assert.equal(h.storage.getItem(pendingKey), renewed ? '[]' : original);
      assert.equal(h.state.submits.length, 2); assert.equal(h.state.submits[1], h.state.submits[0]);
    } finally { held?.release(); if (operation) await operation; h.finish(); }
  });
}

test('failed initial hydration releases its snapshot before a fresh automatic same-login attempt', async () => {
  const seeded = harness(); let bank;
  try { await queue(seeded); bank = [...seeded.storage.values].filter(([key]) => key !== 'ravradar-auth-session'); }
  finally { seeded.finish(); }
  const h = harness(A, false);
  try {
    for (const [key, value] of bank) h.storage.setItem(key, value);
    const original = h.storage.getItem(pendingKey);
    h.state.authTransport = async url => { assert.equal(url.pathname, '/auth/v1/user'); return Response.json({}, { status: 503 }); };
    await assert.rejects(h.controller(columns => h.service.submitTripEvidenceObservation(columns)).flush());
    assert.equal(h.storage.getItem(pendingKey), original);
    assert.equal(h.state.submits.length, 0);
    h.state.authTransport = null; h.state.hydration = { promise: Promise.resolve(), reached() {} }; h.state.failSubmit = false;
    await automatic(h, 'online');
    assert.equal(h.storage.getItem(pendingKey), '[]'); assert.equal(h.auth.authIdentityEpoch(), 0);
    assert.equal(h.state.submits.length, 1);
  } finally { h.finish(); }
});

test('automatic receipt and simultaneous actual runtime.flush share exact remote success', async () => {
  const h = harness(); let held, automaticRun, flushing;
  try {
    await queue(h); const body = h.state.submits[0]; held = holdBody(h);
    automaticRun = automatic(h, 'online'); await held.ready;
    flushing = actualRuntime(h).flush(); await new Promise(resolve => setImmediate(resolve));
    assert.equal(h.state.submits.length, 2);
    held.release(); await automaticRun;
    const result = await flushing;
    assert.equal(result.submitted, 1); assert.equal(result.failed, 0);
    assert.equal(h.state.submits.length, 2); assert.equal(h.state.submits[1], body);
    assert.equal(h.storage.getItem(pendingKey), '[]');
  } finally { held?.release(); await Promise.allSettled([automaticRun, flushing].filter(Boolean)); h.finish(); }
});

test('first successful normal controller completion remains submitted after automatic cleanup', async () => {
  const h = harness();
  try {
    h.state.failSubmit = false; const controller = h.controller(); controller.start(start(firstTrip));
    assert.equal((await controller.stop(stop)).status, 'submitted');
    assert.equal(h.storage.getItem(pendingKey), '[]'); assert.equal(h.state.submits.length, 1);
  } finally { h.finish(); }
});

for (const timing of ['before', 'body']) test(`automatic cleanup preserves changed same-id evidence ${timing}`, async () => {
  const h = harness(); let held, operation;
  try {
    await queue(h); const changed = JSON.parse(h.storage.getItem(pendingKey)); changed[0].searchCoverage = 'thorough';
    const original = JSON.stringify(changed);
    h.state.failSubmit = false;
    if (timing === 'body') { held = holdBody(h); operation = automatic(h, 'online'); await held.ready; }
    h.storage.setItem(pendingKey, original);
    if (held) { held.release(); await operation; } else await automatic(h, 'startup');
    assert.equal(h.storage.getItem(pendingKey), original);
    assert.equal(h.service.getObservationSyncStatus().pending, 0);
    assert.equal(h.service.getLocalObservations()[0].sync_status, 'synced');
  } finally { held?.release(); if (operation) await operation; h.finish(); }
});

for (const variant of ['key reorder', 'identical duplicate', 'conflicting duplicate']) {
  test(`automatic guarded store removal handles ${variant} and preserves unrelated evidence`, async () => {
    const h = harness(); let held, operation;
    try {
      await queue(h); const evidence = JSON.parse(h.storage.getItem(pendingKey))[0];
      const unrelated = { ...structuredClone(evidence), tripId: secondTrip };
      h.storage.setItem(pendingKey, JSON.stringify([evidence, unrelated]));
      held = holdBody(h); operation = automatic(h, 'online'); await held.ready;
      const other = variant === 'key reorder' ? Object.fromEntries(Object.entries(evidence).reverse())
        : variant === 'identical duplicate' ? structuredClone(evidence) : { ...evidence, searchCoverage: 'thorough' };
      const pending = variant === 'key reorder' ? [other, unrelated] : [evidence, other, unrelated];
      const original = JSON.stringify(pending); h.storage.setItem(pendingKey, original);
      held.release(); await operation;
      if (variant === 'conflicting duplicate') assert.equal(h.storage.getItem(pendingKey), original);
      else assert.deepEqual(JSON.parse(h.storage.getItem(pendingKey)), [unrelated]);
      assert.equal(h.state.submits.length, 2);
    } finally { held?.release(); if (operation) await operation; h.finish(); }
  });
}

for (const variant of ['malformed', 'object', 'unknown', 'legacy-unrelated']) {
  test(`automatic receipt never migrates or overwrites ${variant} v2 queue`, async () => {
    const h = harness();
    try {
      await queue(h); const evidence = JSON.parse(h.storage.getItem(pendingKey))[0];
      const original = variant === 'malformed' ? '{synthetic-invalid' : variant === 'object' ? '{"synthetic":true}'
        : JSON.stringify(variant === 'unknown' ? [{ ...evidence, schemaVersion: 99 }]
          : [evidence, { tripId: secondTrip, schemaVersion: 2, syntheticOriginal: 'DO_NOT_MIGRATE' }]);
      h.storage.setItem(pendingKey, original); h.state.failSubmit = false;
      await automatic(h, 'online');
      assert.equal(h.storage.getItem(pendingKey), original);
      assert.equal(h.service.getObservationSyncStatus().pending, 0);
    } finally { h.finish(); }
  });
}

for (const laterLogin of [false, true]) test(`anonymous retained evidence stays original during automatic receipt; login=${laterLogin}`, async () => {
  const h = harness(null);
  try {
    const original = await queue(h), row = JSON.stringify(h.service.getLocalObservations()[0]);
    if (laterLogin) await h.login(B);
    h.state.failSubmit = false; await automatic(h, 'online');
    assert.equal(h.storage.getItem(pendingKey), original);
    assert.equal(h.service.getLocalObservations()[0].user_id, null);
    assert.equal(JSON.parse(h.state.submits[1]).user_id, null);
    assert.equal(h.state.submits[1], h.state.submits[0]);
    assert.equal(JSON.parse(row).submitted_at, h.service.getLocalObservations()[0].submitted_at);
  } finally { h.finish(); }
});

for (const key of ['ravradar-observations-v2', 'ravradar-observation-outbox-v1']) {
  test(`automatic cleanup requires exact settlement of ${key}`, async () => {
    const h = harness(); let held, operation;
    try {
      const original = await queue(h); held = holdBody(h); operation = automatic(h, 'online'); await held.ready;
      const changed = JSON.parse(h.storage.getItem(key)); changed[0].search_coverage = 'thorough';
      const replacement = JSON.stringify(changed); h.storage.setItem(key, replacement);
      held.release(); await operation;
      assert.equal(h.storage.getItem(pendingKey), original);
      assert.equal(h.storage.getItem(key), replacement);
    } finally { held?.release(); if (operation) await operation; h.finish(); }
  });
}

test('cleanup write failure preserves first local error and remote receipt; fresh normal retry recovers', async () => {
  const h = harness(); let held, joining;
  try {
    const original = await queue(h), body = h.state.submits[0]; held = holdBody(h);
    const online = automatic(h, 'online'); await held.ready;
    joining = h.service.syncPendingObservations(); const first = new Error('SYNTHETIC_FIRST_CLEANUP_QUOTA');
    const checked = assert.rejects(joining, error => error === first);
    h.state.failWrite = { key: pendingKey, error: first }; held.release(); await online; await checked;
    assert.equal(h.storage.getItem(pendingKey), original);
    assert.equal(h.service.getObservationSyncStatus().pending, 0);
    assert.equal(h.service.getLocalObservations()[0].sync_status, 'synced');
    h.state.failWrite = null; h.state.submitResponse = undefined; h.state.failSubmit = false;
    const retried = await actualRuntime(h).flush();
    assert.equal(retried.failed, 0); assert.equal(retried.submitted, 1);
    assert.equal(h.state.submits.length, 3); assert.equal(h.state.submits[2], body);
    assert.equal(h.storage.getItem(pendingKey), '[]');
  } finally { held?.release(); h.state.failWrite = null; if (joining) await Promise.allSettled([joining]); h.finish(); }
});

test('a restored synced flag without an outbox POST is never fresh automatic cleanup proof', async () => {
  const h = harness();
  try {
    const original = await queue(h); const rows = JSON.parse(h.storage.getItem('ravradar-observations-v2'));
    rows[0].sync_status = 'synced'; h.storage.setItem('ravradar-observations-v2', JSON.stringify(rows));
    h.storage.setItem('ravradar-observation-outbox-v1', '[]'); h.state.failSubmit = false;
    await automatic(h, 'online');
    assert.equal(h.state.submits.length, 1); assert.equal(h.storage.getItem(pendingKey), original);
    assert.equal((await actualRuntime(h).flush()).submitted, 1);
    assert.equal(h.state.submits.length, 2); assert.equal(h.storage.getItem(pendingKey), '[]');
  } finally { h.finish(); }
});

test('remote renewal to another owner during body cannot clear original evidence even without epoch change', async () => {
  const h = harness(); let held, operation;
  try {
    const original = await queue(h); held = holdBody(h); operation = automatic(h, 'online'); await held.ready;
    h.state.nextOwner = B; await h.auth.refreshSession({ force: true }); assert.equal(h.auth.authIdentityEpoch(), 0);
    held.release(); await operation;
    assert.equal(h.storage.getItem(pendingKey), original); assert.equal(h.auth.currentSession().user.id, B);
    assert.equal(h.service.getLocalObservations()[0].user_id, A);
  } finally { held?.release(); if (operation) await operation; h.finish(); }
});

for(const key of ['ravradar-observations-v2','ravradar-observation-outbox-v1'])test('durable read: new normal v2 submit preserves unreadable original '+key,async()=>{
 const h=harness(),read=h.storage.getItem,firstError=new Error('synthetic-original-storage-read-failure');
 try{
  await h.service.submitTripEvidenceObservation(payload(firstTrip));
  const original=h.storage.values.get(key);assert.ok(original.includes(firstTrip));
  const beforeRequests=h.state.submits.length;
  h.storage.getItem=requested=>{if(requested===key)throw firstError;return read(requested);};
  const result=await h.service.submitTripEvidenceObservation(payload(secondTrip)).then(value=>({value}),error=>({error}));
  assert.equal(h.storage.values.get(key),original,'A failed read must never authorize overwriting the original saved bank');
  assert.equal(result.error,firstError,'Preserve the first storage exception');
  assert.equal(h.state.submits.length,beforeRequests,'Do not send from an unreadable saved bank');
 }finally{h.storage.getItem=read;h.finish();}
});
test('durable read: malformed outbox is preserved instead of becoming an empty queue',async()=>{
 const h=harness();
 try{
  await h.service.submitTripEvidenceObservation(payload(firstTrip));
  const key='ravradar-observation-outbox-v1',original='{"recoverable-prefix":"synthetic-original"';
  h.storage.setItem(key,original);const beforeRequests=h.state.submits.length;
  const result=await h.service.submitTripEvidenceObservation(payload(secondTrip)).then(value=>({value}),error=>({error}));
  assert.equal(h.storage.values.get(key),original,'Unknown original bytes must survive a refused normal submission');
  assert.ok(result.error);assert.equal(h.state.submits.length,beforeRequests);
 }finally{h.finish();}
});

for(const caller of ['manual','legacy'])for(const key of ['ravradar-observations-v2','ravradar-observation-outbox-v1'])test('durable read: '+caller+' preserves read failure '+key,async()=>{
 const h=harness(),read=h.storage.getItem,error=new Error('synthetic-first-read-error');
 try{
  await h.service.submitTripEvidenceObservation(payload(firstTrip));const original=h.storage.values.get(key),submits=h.state.submits.length;
  h.storage.getItem=requested=>{if(requested===key)throw error;return read(requested);};
  const operation=caller==='manual'?h.service.submitAccountTripReportObservation(account.toAccountObservationColumns(account.buildAccountTripReport({...reportAnswer,tripId:secondTrip})))
   :h.service.submitObservation({zone:{id:'DK-B04-12',name:'synthetic-zone'},huntMode:'waders',result:'none',tripId:secondTrip});
  const result=await operation.then(value=>({value}),error=>({error}));
  assert.equal(h.storage.values.get(key)===original,true);assert.equal(result.error,error);assert.equal(h.state.submits.length,submits);
 }finally{h.storage.getItem=read;h.finish();}
});
for(const original of ['null','{}','"not-an-array"',''])test('durable read: nonarray outbox remains original '+JSON.stringify(original),async()=>{
 const h=harness();try{
  await h.service.submitTripEvidenceObservation(payload(firstTrip));const key='ravradar-observation-outbox-v1';h.storage.setItem(key,original);
  const before=h.state.submits.length;const result=await h.service.submitTripEvidenceObservation(payload(secondTrip)).then(value=>({value}),error=>({error}));
  assert.equal(h.storage.values.get(key),original);assert.equal(result.error?.message,'Gemte ture kunne ikke læses sikkert.');assert.equal(h.state.submits.length,before);
 }finally{h.finish();}
});
for(const empty of [null,'[]'])test('durable read: genuinely missing or empty bank accepts normal owner save '+empty,async()=>{
 const h=harness();try{
  if(empty!==null){h.storage.setItem('ravradar-observations-v2',empty);h.storage.setItem('ravradar-observation-outbox-v1',empty);}
  h.state.failSubmit=false;const result=await h.service.submitTripEvidenceObservation(payload(firstTrip));
  assert.equal(result.stored,'remote');assert.equal(h.state.submits.length,1);
  assert.equal(h.service.getLocalObservations().length,1);assert.equal(h.service.getObservationSyncStatus().pending,0);
 }finally{h.finish();}
});
test('durable read: ordinary history fallback stays read-only on unavailable local storage',()=>{
 const h=harness(),read=h.storage.getItem;try{
  const original='{"unparsed":"synthetic"';h.storage.setItem('ravradar-observations-v2',original);const writes=h.state.writes.length;
  assert.equal(h.service.getLocalObservations().length,0);assert.equal(h.storage.values.get('ravradar-observations-v2'),original);
  h.storage.getItem=key=>{if(key==='ravradar-observations-v2')throw new Error('synthetic-display-read-error');return read(key);};
  assert.equal(h.service.getLocalObservations().length,0);assert.equal(h.state.writes.length,writes);
 }finally{h.storage.getItem=read;h.finish();}
});

for (const kind of ['other-owner pending', 'same-owner pending'])
test('manual row receipt: actual account UI confirms its stored row despite '+kind, async () => {
  const h=harness(),form=deferred(),panel=ui(h,form);let operation;
  try {
    const first=await h.service.submitTripEvidenceObservation(payload(firstTrip));
    assert.equal(first.stored,'pending');
    const original=clean(h.service.remoteObservationPayload(h.service.getLocalObservations()[0]));
    if(kind==='other-owner pending')await h.login(B);
    Object.defineProperty(h.state,'submitResponse',{get(){
      const row=JSON.parse(h.state.submits.at(-1));
      return {ok:row.trip_id!==firstTrip,status:row.trip_id===firstTrip?503:200,json:async()=>({stored:true})};
    }});
    form.resolve(reportAnswer);operation=panel.showAccountTripReport(panel.dialog,{});await operation;
    const rows=h.service.getLocalObservations(),manual=rows.find(row=>row.trip_id!==firstTrip);
    assert.equal(manual.user_id,kind==='other-owner pending'?B:A);
    assert.equal(manual.sync_status,'synced','The actual normal direct POST was acknowledged and locally settled');
    assert.equal(h.service.getObservationSyncStatus().pending,1,'The unrelated original remains legitimately queued');
    assert.deepEqual(clean(h.service.remoteObservationPayload(rows.find(row=>row.trip_id===firstTrip))),original);
    assert.ok(panel.content.innerHTML.includes(t('account.reportRemote')),'Only the submitted report determines its normal user-facing receipt');
    assert.equal(panel.content.innerHTML.includes(t('account.reportQueued')),false);
  } finally {form.resolve(null);if(operation)await operation;h.finish();}
});
test('manual row receipt: ordinary failed own report stays queued',async()=>{
  const h=harness(),form=deferred(),panel=ui(h,form);let operation;
  try{
    form.resolve(reportAnswer);operation=panel.showAccountTripReport(panel.dialog,{});await operation;
    assert.equal(h.service.getObservationSyncStatus().pending,1);
    assert.equal(h.service.getLocalObservations()[0].sync_status,'pending');
    assert.equal(JSON.parse(h.state.submits[0]).observation_origin,'self-reported');
    assert.ok(panel.content.innerHTML.includes(t('account.reportQueued')));
    assert.equal(panel.content.innerHTML.includes(t('account.reportRemote')),false);
  }finally{form.resolve(null);if(operation)await operation;h.finish();}
});

test('manual row receipt: marked test trip stays marked across retry',async()=>{
  const h=harness(),form=deferred(),panel=ui(h,form);
  try{
    form.resolve({...reportAnswer,observationOrigin:'synthetic-test'});
    await panel.showAccountTripReport(panel.dialog,{});
    assert.equal(h.service.getObservationSyncStatus().pending,1);
    const [first]=h.state.submits;
    assert.equal(JSON.parse(first).observation_origin,'synthetic-test');
    h.state.failSubmit=false;
    await h.service.syncPendingObservations();
    assert.deepEqual(h.state.submits,[first,first]);
    assert.equal(h.service.getObservationSyncStatus().pending,0);
    assert.equal(h.service.getLocalObservations()[0].observation_origin,'synthetic-test');
    await panel.showTripHistory(panel.dialog, {});
    assert.match(panel.content.innerHTML, /<span>Testtur<\/span>/);
  }finally{h.finish();}
});

function virtualDeadlineClock(){
  let now=0,next=0;const jobs=new Map();
  return{jobs,set(callback,delay){const id=++next;jobs.set(id,{at:now+delay,callback});return id;},clear(id){jobs.delete(id);},
    async advance(ms){now+=ms;for(const[id,job]of [...jobs])if(job.at<=now){jobs.delete(id);job.callback();}await new Promise(resolve=>setImmediate(resolve));}};
}
function heldJson(value){
  const read=deferred();let controller;
  const stream=new ReadableStream({start(value){controller=value;},pull(){read.resolve();}});
  return{response:new Response(stream,{headers:{'Content-Type':'application/json'}}),read:read.promise,
    release(){try{controller.enqueue(new TextEncoder().encode(JSON.stringify(value)));controller.close();}catch{} }};
}
for(const action of ['logout','own-log','queued-upload'])test('normal body deadline: held '+action+' must reach a bounded result',async()=>{
  const clock=virtualDeadlineClock(),h=harness(A,true,clock),body=heldJson(action==='logout'?{}:action==='own-log'?{rows:[]}:{stored:true});
  const operations=[];let complete=false,result,error;
  try{
    if(action==='logout')h.state.authTransport=()=>Promise.resolve(body.response);
    if(action==='own-log')h.state.tripLogResponse=body.response;
    if(action==='queued-upload')h.state.submitResponse=body.response;
    const operation=action==='logout'?h.auth.signOut():action==='own-log'?h.service.getOwnTripObservations():h.service.submitTripEvidenceObservation(payload(firstTrip));
    operations.push(operation.then(value=>{complete=true;result=value;},value=>{complete=true;error=value;}));
    await body.read;await new Promise(resolve=>setImmediate(resolve));
    if(action==='queued-upload'){
      const next=h.service.submitTripEvidenceObservation(payload(secondTrip));operations.push(next.catch(()=>{}));
      await new Promise(resolve=>setImmediate(resolve));
      assert.equal(h.service.getObservationSyncStatus().pending,2);assert.equal(h.state.submits.length,1);
    }
    await clock.advance(12_001);
    console.log(JSON.stringify({boundary:action,completeAfterVirtualDeadline:complete,remainingTimeouts:clock.jobs.size,pending:action==='queued-upload'?h.service.getObservationSyncStatus().pending:null,posts:h.state.submits.length}));
    assert.equal(complete,true,'The normal12s guard must still bound the body phase; headers alone must not leave the operation indefinitely pending');
    if(action==='logout')assert.equal(h.auth.currentSession(),null);
    if(action==='own-log')assert.ok(error);
    if(action==='queued-upload')assert.equal(result.stored,'pending');
  }finally{body.release();h.state.submitResponse={ok:false,status:503,json:async()=>({})};await Promise.all(operations);h.finish();assert.equal(clock.jobs.size,0);}
});
test('normal body deadline: existing header deadline still aborts through normal auth',async()=>{
  const clock=virtualDeadlineClock(),h=harness(A,true,clock);let operation,aborted=false;
  try{
    h.state.authTransport=(url,options)=>new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>{aborted=true;reject(options.signal.reason);},{once:true}));
    operation=h.auth.signOut();await clock.advance(12_001);await operation;
    assert.equal(aborted,true);assert.equal(h.auth.currentSession(),null);
  }finally{if(operation)await operation;h.finish();assert.equal(clock.jobs.size,0);}
});
test('normal body deadline: ordinary EOF read and logout preserve normal behavior',async()=>{
  const clock=virtualDeadlineClock(),h=harness(A,true,clock);
  try{assert.deepEqual(clean(await h.service.getOwnTripObservations()),[]);await h.auth.signOut();assert.equal(h.auth.currentSession(),null);}
  finally{h.finish();assert.equal(clock.jobs.size,0);}
});
test('JSON deadline: default and explicit false return exact Response without body consumption',async()=>{
 for(const flag of [undefined,false,0,'true',{},()=>{throw new Error('No generic executor');}]){
  const clock=virtualDeadlineClock(),h=harness(A,true,clock);let reads=0;
  try{
   const response={ok:true,status:200,json:async()=>{reads+=1;return{rows:[]};}};h.state.tripLogResponse=response;
   const actual=await h.auth.authorizedFetch('https://example.invalid/functions/v1/trip-log',{},flag===undefined?{}:{consumeJson:flag});
   assert.equal(actual,response);assert.equal(reads,0);assert.equal(clock.jobs.size,0);await clock.advance(12_001);assert.equal(reads,0);
  }finally{h.finish();}
 }
});
test('receipt transport: unavailable activity owns a distinct RPC and settles its own guard',async()=>{
 const clock=virtualDeadlineClock(),h=harness(A,true,clock);let reads=0;
 try{
  const original=JSON.stringify([...h.storage.values]);
  const response={ok:true,status:200,json:async()=>{reads++;return{rows:[]};}};
  h.state.tripLogTransport=async url=>{assert.equal(url.pathname,'/functions/v1/trip-log');return response;};
  const actual=await h.auth.authorizedFetch('https://example.invalid/functions/v1/trip-log');
  assert.equal(actual,response);assert.equal(reads,0);
  assert.deepEqual(h.state.requests,['/functions/v1/trip-log']);
  assert.equal(h.state.activityRequests.length,1);
  assert.equal(h.state.activityRequests[0].signal.aborted,false);
  assert.equal(clock.jobs.size,0,'The actual activity finally, not fixture timer clearing, closes its own guard');
  assert.equal(JSON.stringify([...h.storage.values]),original);assert.equal(h.state.writes.length,0);
 }finally{h.finish();assert.equal(clock.jobs.size,0);}
});

test('JSON deadline: non-ok response is header-only under fixed JSON opt-in',async()=>{
 const clock=virtualDeadlineClock(),h=harness(A,true,clock);let reads=0;
 try{const response={ok:false,status:503,json:async()=>{reads++;throw new Error('PRIVATE_BODY');}};h.state.tripLogResponse=response;
  const actual=await h.auth.authorizedFetch('https://example.invalid/functions/v1/trip-log',{}, {consumeJson:true});
  assert.equal(actual.response,response);assert.equal(actual.body,undefined);assert.equal(reads,0);assert.equal(clock.jobs.size,0);
 }finally{h.finish();}
});
for(const retry of [true,false])test('JSON deadline: ordinary401 same-owner renewal retry='+retry,async()=>{
 const clock=virtualDeadlineClock(),h=harness(A,true,clock),requests=[];let refreshes=0,reads=0;
 try{
  h.state.tripLogTransport=(url,options)=>{requests.push(options.headers.Authorization);return Promise.resolve({ok:requests.length>1,status:requests.length===1?401:200,json:async()=>{reads++;return{rows:[]};}});};
  h.state.authTransport=async url=>{assert.equal(url.searchParams.get('grant_type'),'refresh_token');refreshes++;return Response.json({...sessionFor(A),access_token:'synthetic-renewed'});};
  const actual=await h.auth.authorizedFetch('https://example.invalid/functions/v1/trip-log',{}, {consumeJson:true,retry401:retry});
  assert.equal(actual.response.status,retry?200:401);assert.equal(requests.length,retry?2:1);assert.equal(refreshes,retry?1:0);assert.equal(reads,retry?1:0);
  if(retry){assert.deepEqual(clean(actual.body),{rows:[]});assert.deepEqual(requests,['Bearer synthetic-token','Bearer synthetic-renewed']);}
 }finally{h.finish();}
});
test('JSON deadline: old401 cannot refresh or retry under a new explicit owner',async()=>{
 const clock=virtualDeadlineClock(),h=harness(A,true,clock),headers=deferred(),reached=deferred();let operation,refreshes=0;
 try{
  h.state.tripLogTransport=async()=>{reached.resolve();return headers.promise;};
  operation=h.auth.authorizedFetch('https://example.invalid/functions/v1/trip-log',{}, {consumeJson:true}).then(value=>({value}),error=>({error}));
  await reached.promise;h.state.authTransport=async url=>{if(url.searchParams.get('grant_type')==='refresh_token')refreshes++;return Response.json(sessionFor(B));};
  await h.auth.signInWithPassword('synthetic@example.invalid','synthetic-only');headers.resolve({ok:false,status:401,json:async()=>({})});
  const result=await operation;assert.match(result.error.message,/Kontoen blev ændret/);assert.equal(refreshes,0);assert.equal(h.state.requests.filter(x=>x.includes('trip-log')).length,1);
 }finally{headers.resolve({ok:false,status:401});if(operation)await operation;h.finish();}
});
for(const choice of ['login','signup','callback','refresh','hydrate'])test('JSON deadline: timed-out '+choice+' ignores late body and releases own pending state',async()=>{
 const clock=virtualDeadlineClock(),h=harness(A,choice!=='hydrate',clock),body=heldJson(choice==='callback'||choice==='hydrate'?{id:B}:sessionFor(B));let operation;
 try{
  h.state.authTransport=async()=>body.response;
  if(choice==='callback')h.authLocation.hash='#access_token=synthetic-callback&refresh_token=synthetic-refresh';
  operation=(choice==='login'?h.auth.signInWithPassword('synthetic@example.invalid','synthetic-only')
   :choice==='signup'?h.auth.signUpWithPassword('synthetic@example.invalid','synthetic-only')
   :choice==='callback'?h.auth.consumeAuthCallback():choice==='refresh'?h.auth.refreshSession({force:true}):h.auth.requireFreshSession())
   .then(value=>({value}),error=>({error}));
  await body.read;await new Promise(resolve=>setImmediate(resolve));
  if(['login','signup','callback'].includes(choice))await assert.rejects(h.auth.requireFreshSession(),/Kontoen blev ændret/);
  await clock.advance(12_001);const result=await operation;
  if(choice!=='callback')assert.match(result.error.message,/svarede ikke i tide/);
  const after=JSON.stringify(h.auth.currentSession());body.release();await new Promise(resolve=>setImmediate(resolve));assert.equal(JSON.stringify(h.auth.currentSession()),after);
  assert.notEqual(h.auth.currentSession()?.user?.id,B,'A late timed-out result must never commit a new owner');
  h.state.authTransport=async()=>Response.json(choice==='hydrate'||choice==='callback'?{id:A}:sessionFor(A));
  assert.equal((await h.auth.requireFreshSession()).user.id,A,'Own finally state permits a later legitimate operation');
 }finally{body.release();if(operation)await operation;h.finish();assert.equal(clock.jobs.size,0);}
});
test('JSON deadline: timeout of older login never releases newer pending intent',async()=>{
 const clock=virtualDeadlineClock(),h=harness(A,true,clock),a=heldJson(sessionFor(A)),b=heldJson(sessionFor(B));const operations=[];let calls=0;
 try{
  h.state.authTransport=async()=>++calls===1?a.response:b.response;
  const first=h.auth.signInWithPassword('synthetic-a@example.invalid','synthetic-only').then(value=>({value}),error=>({error}));operations.push(first);await a.read;await turn();
  await clock.advance(6_000);const second=h.auth.signInWithPassword('synthetic-b@example.invalid','synthetic-only');operations.push(second.catch(()=>{}));await b.read;await turn();
  await clock.advance(6_001);assert.match((await first).error.message,/svarede ikke i tide/);await assert.rejects(h.auth.requireFreshSession(),/Kontoen blev ændret/);
  b.release();await second;assert.equal(h.auth.currentSession().user.id,B);a.release();await turn();assert.equal(h.auth.currentSession().user.id,B);
 }finally{a.release();b.release();await Promise.allSettled(operations);h.finish();}
});
test('JSON deadline: timed-out POST is unknown remote outcome; exact original retries normally',async()=>{
 const clock=virtualDeadlineClock(),h=harness(A,true,clock),body=heldJson({stored:true});let operation;
 try{
  h.state.submitResponse=body.response;const controller=h.controller();controller.start(start(firstTrip));operation=controller.stop(stop);await body.read;await turn();
  const originalV2=h.storage.getItem(tripEvidenceStorageKeys.pending),originalPayload=h.state.submits[0];
  await clock.advance(12_001);assert.equal((await operation).status,'queued');assert.equal(h.storage.getItem(tripEvidenceStorageKeys.pending),originalV2);
  assert.equal(h.service.getObservationSyncStatus().pending,1);assert.equal(h.state.submits.length,1,'No hidden automatic retry after unknown outcome');
  body.release();await turn();assert.equal(h.service.getObservationSyncStatus().pending,1);assert.equal(h.storage.getItem(tripEvidenceStorageKeys.pending),originalV2);
  h.state.submitResponse=undefined;h.state.failSubmit=false;const retry=await controller.flush();assert.equal(retry.submitted,1);assert.equal(retry.failed,0);
  assert.equal(h.state.submits.length,2);assert.equal(h.state.submits[1],originalPayload);assert.equal(h.service.getObservationSyncStatus().pending,0);assert.equal(h.storage.getItem(tripEvidenceStorageKeys.pending),'[]');
 }finally{body.release();if(operation)await operation;h.finish();}
});
test('JSON deadline: first transport error stays exact, without JSON or retry',async()=>{
 const clock=virtualDeadlineClock(),h=harness(A,true,clock),first=new Error('SYNTHETIC_FIRST_TRANSPORT');
 try{h.state.tripLogTransport=async()=>{throw first;};await assert.rejects(h.auth.authorizedFetch('https://example.invalid/functions/v1/trip-log',{}, {consumeJson:true}),error=>error===first);assert.equal(h.state.requests.length,1);}
 finally{h.finish();}
});
test('JSON deadline: explicit abort rejects body promptly and preserves original reason',async()=>{
 const clock=virtualDeadlineClock(),h=harness(A,true,clock),body=heldJson({rows:[]}),controller=new AbortController(),reason=new Error('SYNTHETIC_CALLER_ABORT');let operation;
 try{h.state.tripLogResponse=body.response;operation=h.auth.authorizedFetch('https://example.invalid/functions/v1/trip-log',{signal:controller.signal},{consumeJson:true}).then(value=>({value}),error=>({error}));await body.read;await turn();controller.abort(reason);assert.equal((await operation).error,reason);}
 finally{body.release();if(operation)await operation;h.finish();}
});

test('JSON deadline: total12seconds covers headers and body without restarting the budget',async()=>{
 const clock=virtualDeadlineClock(),h=harness(A,true,clock),headers=deferred(),reached=deferred(),body=heldJson({rows:[]});let operation,complete=false;
 try{
  h.state.tripLogTransport=async()=>{reached.resolve();return headers.promise;};
  operation=h.service.getOwnTripObservations().then(value=>{complete=true;return{value};},error=>{complete=true;return{error};});
  await reached.promise;await clock.advance(6_000);headers.resolve(body.response);await body.read;await turn();
  await clock.advance(5_999);assert.equal(complete,false);assert.equal(clock.jobs.size,1);
  await clock.advance(2);assert.equal(complete,true);assert.match((await operation).error.message,/svarede ikke i tide/);
 }finally{headers.resolve(body.response);body.release();if(operation)await operation;h.finish();}
});
test('JSON deadline: late logout body cannot clear a subsequent explicit login',async()=>{
 const clock=virtualDeadlineClock(),h=harness(A,true,clock),body=heldJson({});let operation;
 try{
  h.state.authTransport=async()=>body.response;operation=h.auth.signOut();await body.read;await turn();await clock.advance(12_001);await operation;
  assert.equal(h.auth.currentSession(),null);h.state.authTransport=async()=>Response.json(sessionFor(B));await h.auth.signInWithPassword('synthetic@example.invalid','synthetic-only');
  const next=JSON.stringify(h.auth.currentSession());body.release();await turn();assert.equal(JSON.stringify(h.auth.currentSession()),next);assert.equal((await h.auth.requireFreshSession()).user.id,B);
 }finally{body.release();if(operation)await operation;h.finish();}
});
test('JSON deadline: malformed own-log body becomes existing safe failure with zero storage writes',async()=>{
 const clock=virtualDeadlineClock(),h=harness(A,true,clock);
 try{
  h.state.tripLogResponse={ok:true,status:200,json:async()=>{throw new SyntaxError('UNSAFE_SYNTHETIC_BODY');}};
  const before=JSON.stringify([...h.storage.values]);await assert.rejects(h.service.getOwnTripObservations(),error=>error.message==='Dine ture kunne ikke hentes sikkert.');
  assert.equal(JSON.stringify([...h.storage.values]),before);assert.equal(h.state.writes.length,0);
 }finally{h.finish();}
});
test('JSON deadline: observed signal abort settles a transport-owned stream without unbounded cancel await',async()=>{
 const clock=virtualDeadlineClock(),h=harness(A,true,clock),reached=deferred();let controller,operation,aborts=0,cancels=0;
 try{
  h.state.tripLogTransport=async(url,options)=>{
   const stream=new ReadableStream({start(value){controller=value;},pull(){reached.resolve();},cancel(){cancels++;return new Promise(()=>{});}});
   options.signal.addEventListener('abort',()=>{aborts++;controller.error(options.signal.reason);},{once:true});
   return new Response(stream);
  };
  operation=h.service.getOwnTripObservations().then(value=>({value}),error=>({error}));await reached.promise;await turn();await clock.advance(12_001);
  assert.match((await operation).error.message,/svarede ikke i tide/);assert.equal(aborts,1);assert.equal(cancels,0);
 }finally{try{controller?.close();}catch{}if(operation)await operation;h.finish();}
});

// Additive negative provenance tests. These are always part of this normal
// target; old tests are neither skipped nor conditionally replaced.
{
const external = await import('../supabase/functions/_shared/trip-storage.js');
const { stripTypeScriptTypes } = await import('node:module');
const { createTripStartFromPublicState } = await import('../js/services/trip-evidence-public-adapter.js');
const publicContract = await import('../js/core/ravscore-public-runtime-contract.js');
const weatherAge = await import('../js/core/ravscore-public-weather-source-age.js');
const { resolvePublicRavScoreProfile } = await import('../js/core/ravscore-public-model.js');
const learningBody = source('../js/services/learning-analysis.js');
const historyBody = source('../js/services/historical-analysis.js');
const runtimeBody = source('../js/services/trip-evidence-runtime.js');
const storeBody = stripTypeScriptTypes(fs.readFileSync(new URL('../supabase/functions/_shared/trip-store.ts', import.meta.url), 'utf8'), { mode: 'strip' })
  .replace(/^import[\s\S]*?;\r?\n/gm, '').replace(/^export\s+/gm, '');
const contractFixture = fs.readFileSync(new URL('./test-trip-evidence-contract.mjs', import.meta.url), 'utf8');
function fixturePart(first, last) {
  const start = contractFixture.indexOf(first), end = contractFixture.indexOf(last, start);
  assert.ok(start >= 0 && end > start); return contractFixture.slice(start, end);
}
// Exact existing synthetic public-state fixture, not real weather or a validator bypass.
const publicFixture = fixturePart('const verifiedOnlyTrust =', 'const calibrationFeatures =')
  + "\nconst input={startedAt:'2026-08-21T03:10:00.000Z'};\n"
  + fixturePart('const freshManifest =', 'const publicStart =');

function normalAnalysis(h) {
  const scope = { ...quality, ...model, getLocalObservations: h.service.getLocalObservations };
  const learning = { ...scope }, history = { ...scope };
  vm.runInNewContext(learningBody + '\nthis.api={analyzeObservations};', learning);
  vm.runInNewContext(historyBody + '\nthis.api={historicalSummary};', history);
  return { learning: learning.api.analyzeObservations(), history: history.api.historicalSummary() };
}
async function ordinaryMarked(h, origin = 'synthetic-test') {
  const controller = h.controller(); controller.start({ ...start(firstTrip), observationOrigin: origin });
  assert.equal((await controller.stop(stop)).status, 'queued');
  return h.service.getLocalObservations()[0];
}
test('origin: same explicit synthetic input: normal complete/save/reload/coverage preserves and excludes origin', async () => {
  const h = harness();
  try {
    const row = await ordinaryMarked(h);
    assert.equal(h.state.submits.length, 1);
    assert.equal(row.calibration_eligible, true, 'No invented weather-quality or model change');
    const analysis = normalAnalysis(h);
    assert.equal(analysis.learning.sampleSize, 0);
    assert.equal(analysis.history.count, 0);
    assert.equal(analysis.history.totalCount, 1);
    assert.equal(analysis.history.allRows[0].trip_id, firstTrip);
    assert.equal(row.observation_origin, 'synthetic-test');
    assert.equal(JSON.parse(h.state.submits[0]).observation_origin, 'synthetic-test');
    assert.equal(listPendingTripEvidence(h.storage)[0].observationOrigin, 'synthetic-test');
    assert.equal(analysis.learning.exclusionCounts.SYNTHETIC_TEST_OBSERVATION, 1);
    assert.equal(analysis.learning.calibrationLocked, true); assert.deepEqual(clean(analysis.learning.suggestions), []);
  } finally { h.finish(); }
});
test('origin: old missing origin stays physically absent/semantically unknown; technical coverage is not reuse authority', async () => {
  const h = harness();
  try {
    const controller = h.controller(); controller.start(start(firstTrip)); await controller.stop(stop);
    const row = h.service.getLocalObservations()[0], before = JSON.stringify([...h.storage.values]);
    assert.equal(Object.hasOwn(row, 'observation_origin'), false);
    assert.equal(Object.hasOwn(JSON.parse(h.state.submits[0]), 'observation_origin'), false);
    assert.equal(normalAnalysis(h).learning.sampleSize, 1, 'Preserve old technical-coverage assertions, not a positive reuse permission');
    if (quality.observationOrigin) assert.equal(quality.observationOrigin(row), 'unknown');
    assert.equal(JSON.stringify([...h.storage.values]), before);
  } finally { h.finish(); }
});
for (const origin of [null, true, 1, '', 'genuine', {}, []]) test('origin: invalid/positive origin rejects before storage: ' + JSON.stringify(origin), async () => {
  const h = harness();
  try {
    assert.throws(() => h.controller().start({ ...start(firstTrip), observationOrigin: origin }), /TRIP_OBSERVATION_ORIGIN_INVALID/);
    assert.equal(h.state.writes.length, 0); assert.equal(h.state.submits.length, 0);
  } finally { h.finish(); }
});
test('origin: origin survives same-owner503→200 exact retry without changing owner/time/body', async () => {
  const h = harness();
  try {
    const row = await ordinaryMarked(h), first = h.state.submits[0];
    h.state.failSubmit = false;
    assert.equal((await h.controller().flush()).submitted, 1);
    assert.equal(h.state.submits[1], first);
    assert.equal(h.service.getLocalObservations()[0].observation_origin, 'synthetic-test');
    assert.equal(h.service.getLocalObservations()[0].submitted_at, row.submitted_at);
    assert.equal(listPendingTripEvidence(h.storage).length, 0);
    assert.equal(h.state.tripLogCalls.length, 0, 'The confirmed synthetic trip stays out of forecast verification.');
  } finally { h.finish(); }
});
test('origin: same-id changed origin cannot overwrite original v2/local/outbox or perform HTTP', async () => {
  const h = harness();
  try {
    await ordinaryMarked(h);
    const original = JSON.stringify([...h.storage.values]), requests = h.state.submits.length;
    const columns = trip.toObservationTripColumns(listPendingTripEvidence(h.storage)[0]);
    await assert.rejects(h.service.submitTripEvidenceObservation({ ...columns, observation_origin: 'unknown' }), /ændret/);
    assert.equal(JSON.stringify([...h.storage.values]), original); assert.equal(h.state.submits.length, requests);
  } finally { h.finish(); }
});
test('origin: manual origin independent of historical quality; changed-origin retry is loss-preserving', async () => {
  const h = harness();
  try {
    const report = account.buildAccountTripReport({ tripId: firstTrip, startedAt: start(firstTrip).startedAt,
      searchMinutes: 60, mode: 'waders', ...answer, observationOrigin: 'synthetic-test' });
    const columns = account.toAccountObservationColumns(report);
    await h.service.submitAccountTripReportObservation(columns);
    const row = h.service.getLocalObservations()[0];
    assert.equal(row.observation_origin, 'synthetic-test'); assert.equal(row.calibration_eligible, false);
    const before = JSON.stringify([...h.storage.values]), requests = h.state.submits.length;
    await assert.rejects(h.service.submitAccountTripReportObservation({ ...columns, observation_origin: 'unknown' }), /ændret/);
    assert.equal(JSON.stringify([...h.storage.values]), before); assert.equal(h.state.submits.length, requests);
    assert.equal(normalAnalysis(h).learning.sampleSize, 0);
  } finally { h.finish(); }
});
test('origin: changed owner does not adopt or reclassify a marked original', async () => {
  const h = harness();
  try {
    await ordinaryMarked(h); const evidence = listPendingTripEvidence(h.storage)[0];
    const local = h.storage.getItem('ravradar-observations-v2');
    await h.login(B); const requests = h.state.submits.length;
    await assert.rejects(h.service.submitTripEvidenceObservation(trip.toObservationTripColumns(evidence)), /konto/i);
    assert.equal(h.storage.getItem('ravradar-observations-v2'), local); assert.equal(h.state.submits.length, requests);
  } finally { h.finish(); }
});
test('origin: canonical remote payload/readback preserves marker; origin change is an immutable hash difference', async () => {
  const h = harness();
  try {
    await ordinaryMarked(h); const original = JSON.parse(h.state.submits[0]);
    const owner = { kind: 'user', subject: 'usr_v1_' + 'a'.repeat(64) };
    const record = await external.externalTripRecord({ owner, payload: original });
    const stored = JSON.parse(record.payload_json);
    assert.equal(stored.observation_origin, 'synthetic-test');
    assert.equal(external.assertStoredExternalTripContract(stored), true);
    assert.equal((await external.externalTripRecord({ owner, payload: { ...original, submitted_at: '2026-10-10T12:00:00.000Z' } })).payload_sha256, record.payload_sha256);
    const changed = await external.externalTripRecord({ owner, payload: { ...original, observation_origin: 'unknown' } });
    assert.notEqual(changed.payload_sha256, record.payload_sha256);
    assert.throws(() => external.assertStoredExternalTripContract({ ...stored, observation_origin: null }), /ORIGIN/);
    const absent = { ...original }; delete absent.observation_origin;
    const oldRecord = await external.externalTripRecord({ owner, payload: absent });
    assert.equal(Object.hasOwn(JSON.parse(oldRecord.payload_json), 'observation_origin'), false);
    assert.notEqual(oldRecord.payload_sha256, record.payload_sha256);
  } finally { h.finish(); }
});

function publicRuntime(h, { cancelled = false, selectionOrigin, confirm, prepareStart, now = () => '2026-08-21T04:10:00.000Z' } = {}) {
  const scope = { ...quality, ...model, ...publicContract, ...weatherAge, resolvePublicRavScoreProfile,
    Date, createTripStartFromPublicState, createTripEvidenceController: h.createController,
    openTripEvidenceStartDialog() {} };
  // Construct fixtures in the same realm as the real imported strict validators.
  // A VM-realm plain object is correctly rejected by their exact-record check.
  scope.context = Function(...Object.keys(scope), publicFixture + '\nreturn publicStartInput;')(...Object.values(scope));
  vm.runInNewContext(runtimeBody + '\nthis.create=createPublicTripEvidenceRuntime;', scope);
  return scope.create({ getContext: () => scope.context, storage: h.storage,
    persist: h.service.submitTripEvidenceObservation, now, prepareStart,
    openStartDialog: async () => {
      if (cancelled) return null;
      confirm?.();
      return { mode: 'waders', zoneId: 'zone-42', coastalPartId: 'zone-42-part-2', observationOrigin: selectionOrigin };
    },
    openDialog: async () => ({ ...answer, zoneId: 'zone-42', coastalPartId: 'zone-42-part-2' }) });
}
for (const prompted of [false, true]) test('origin: actual public runtime/adapter→controller→service carries explicit origin: prompt=' + prompted, async () => {
  const h = harness();
  try {
    const runtime = publicRuntime(h, { prepareStart: () => assert.fail('Explicit trip time must be preserved.') });
    const options = { tripId: firstTrip, startedAt: '2026-08-21T03:10:00.000Z', observationOrigin: 'synthetic-test' };
    if (prompted) assert.equal((await runtime.startWithPrompt(options)).status, 'started');
    else runtime.start(null, options);
    assert.equal(runtime.active().observationOrigin, 'synthetic-test');
    assert.equal(runtime.active().startedAt, options.startedAt);
    assert.equal((await runtime.stop()).status, 'queued');
    assert.equal(JSON.parse(h.state.submits[0]).observation_origin, 'synthetic-test');
    assert.equal(normalAnalysis(h).learning.sampleSize, 0);
  } finally { h.finish(); }
});
for (const [ownerId, status] of [[null, 'anonymous-draft'], [undefined, 'unknown-owner-draft']]) {
  test('public trip start preserves a stopped draft and returns only ' + status, async () => {
    const h = harness(null);
    const activeKey = tripEvidenceStorageKeys.active;
    try {
      const originalController = h.createController({ storage: h.storage, openDialog: async () => null });
      originalController.start(start(firstTrip));
      assert.equal((await originalController.stop(stop)).status, 'deferred');
      if (ownerId === undefined) {
        const { localDraftOwnerId, ...legacyDraft } = JSON.parse(h.storage.getItem(activeKey));
        assert.equal(localDraftOwnerId, null);
        h.storage.setItem(activeKey, JSON.stringify(legacyDraft));
      }
      const original = h.storage.getItem(activeKey);
      await h.login(B);
      const writes = h.state.writes.length;
      const runtime = publicRuntime(h, {
        confirm: () => assert.fail('A blocked start must not open the form.'),
        prepareStart: () => assert.fail('A blocked start must not load forecast details.'),
      });
      assert.equal(runtime.active(), null);
      assert.equal(runtime.startConflict(), status);
      assert.deepEqual(clean(await runtime.startWithPrompt({ tripId: secondTrip })), { status });
      assert.equal(h.storage.getItem(activeKey), original);
      assert.equal(h.state.writes.length, writes);
      assert.equal(h.state.submits.length, 0);
      if (ownerId === null) {
        await h.auth.signOut();
        assert.equal(runtime.startConflict(), null);
        assert.equal(runtime.active().tripId, firstTrip);
        assert.equal(runtime.active().stoppedAt, stop.endedAt);
      }
    } finally { h.finish(); }
  });
}
test('public trip start preserves another account draft written while forecast details load', async () => {
  const h = harness();
  try {
    let writtenDraft;
    const runtime = publicRuntime(h, {
      prepareStart: async () => {
        await Promise.resolve();
        store.beginTripEvidence(start(firstTrip), h.storage, B);
        writtenDraft = h.storage.getItem(tripEvidenceStorageKeys.active);
        return '2026-08-21T03:10:00.000Z';
      },
    });
    assert.deepEqual(clean(await runtime.startWithPrompt({ tripId: secondTrip })), { status: 'other-account-draft' });
    assert.equal(h.storage.getItem(tripEvidenceStorageKeys.active), writtenDraft);
    assert.equal(h.state.submits.length, 0);
  } finally { h.finish(); }
});
test('public trip confirmation prepares the new forecast hour before creating the start record', async () => {
  const h = harness();
  try {
    const atConfirmation = '2026-08-21T03:10:00.000Z';
    let clock = '2026-08-21T02:55:00.000Z', prepared = 0;
    const runtime = publicRuntime(h, {
      now: () => clock,
      confirm: () => { clock = atConfirmation; },
      prepareStart: async () => {
        await Promise.resolve();
        assert.equal(clock, atConfirmation);
        assert.equal(h.state.writes.length, 0);
        prepared += 1;
        return clock;
      },
    });
    assert.equal((await runtime.startWithPrompt({ tripId: firstTrip, observationOrigin: 'synthetic-test' })).status, 'started');
    assert.equal(prepared, 1);
    assert.equal(runtime.active().startedAt, atConfirmation);
    assert.equal(runtime.active().forecastSnapshot.validAt, '2026-08-21T03:00:00.000Z');
    assert.equal(h.state.submits.length, 0);
  } finally { h.finish(); }
});
for (const selectionOrigin of [undefined, 'synthetic-test']) test('normal map start preserves the selected test marker through submit: ' + (selectionOrigin ?? 'unchecked'), async () => {
  const h = harness();
  try {
    const runtime = publicRuntime(h, { selectionOrigin });
    const options = { tripId: firstTrip, startedAt: '2026-08-21T03:10:00.000Z', observationOrigin: 'self-reported' };
    assert.equal((await runtime.startWithPrompt(options)).status, 'started');
    const expectedOrigin = selectionOrigin ?? options.observationOrigin;
    assert.equal(runtime.active().observationOrigin, expectedOrigin);
    assert.equal((await runtime.stop()).status, 'queued');
    assert.equal(JSON.parse(h.state.submits[0]).observation_origin, expectedOrigin);
    if (selectionOrigin) assert.equal(normalAnalysis(h).learning.sampleSize, 0);
  } finally { h.finish(); }
});
test('origin: cancelled public prompt does not write a marked or invented unmarked trip', async () => {
  const h = harness();
  try {
    const runtime = publicRuntime(h, {
      cancelled: true,
      prepareStart: () => assert.fail('Cancelled prompt must not load forecast evidence.'),
      now: () => assert.fail('Cancelled prompt must not sample a trip time.'),
    });
    assert.equal((await runtime.startWithPrompt({ observationOrigin: 'synthetic-test' })).status, 'cancelled');
    assert.equal(h.state.writes.length, 0); assert.equal(h.state.submits.length, 0);
  } finally { h.finish(); }
});
test('origin: normal legacy writer retains optional explicit origin and rejects invalid before writes', async () => {
  const h = harness();
  try {
    const input = { zone: { id: 'DK-B04-12', name: 'synthetic-zone' }, huntMode: 'waders', result: 'none', tripId: firstTrip };
    await h.service.submitObservation({ ...input, observationOrigin: 'synthetic-test' });
    assert.equal(h.service.getLocalObservations()[0].observation_origin, 'synthetic-test');
    assert.equal(JSON.parse(h.state.submits[0]).observation_origin, 'synthetic-test');
    const before = JSON.stringify([...h.storage.values]), requests = h.state.submits.length;
    await assert.rejects(h.service.submitObservation({ ...input, observationOrigin: null }), /ORIGIN/);
    assert.equal(JSON.stringify([...h.storage.values]), before); assert.equal(h.state.submits.length, requests);
  } finally { h.finish(); }
});
test('origin: completion cannot reclassify original start provenance; explicit unknown stays present', () => {
  const original = trip.createTripStartRecord({ ...start(firstTrip), observationOrigin: 'synthetic-test' });
  const complete = trip.completeTripEvidence(original, { ...answer, ...stop, observationOrigin: 'unknown' });
  assert.equal(complete.observationOrigin, 'synthetic-test');
  assert.equal(trip.toObservationTripColumns(complete).observation_origin, 'synthetic-test');
  const unknown = trip.completeTripEvidence(trip.createTripStartRecord({ ...start(secondTrip), observationOrigin: 'unknown' }), { ...answer, ...stop });
  assert.equal(unknown.observationOrigin, 'unknown');
  assert.equal(trip.toObservationTripColumns(unknown).observation_origin, 'unknown');
});
test('origin: original marked active survives interrupted pending-write and exact normal completion retry', async () => {
  const h = harness();
  try {
    const controller = h.controller(); controller.start({ ...start(firstTrip), observationOrigin: 'synthetic-test' });
    const error = new Error('synthetic-pending-storage-full');
    h.state.failWrite = { key: tripEvidenceStorageKeys.pending, error };
    await assert.rejects(controller.stop(stop), value => value === error);
    assert.equal(controller.active().observationOrigin, 'synthetic-test');
    assert.equal(h.state.submits.length, 0);
    h.state.failWrite = null;
    assert.equal((await controller.resume(stop)).status, 'queued');
    assert.equal(listPendingTripEvidence(h.storage)[0].observationOrigin, 'synthetic-test');
    assert.equal(JSON.parse(h.state.submits[0]).observation_origin, 'synthetic-test');
  } finally { h.finish(); }
});test('origin: legacy Supabase mode cannot silently persist a marked new-field report: fixed error before any transport', async () => {
  const requests = [];
  class GatewayError extends Error { constructor(status, code) { super(code); this.status = status; } }
  const scope = { ...external, ...quality, ...model, GatewayError, URL,
    Deno: { env: { get: key => ({ TRIP_STORAGE_MODE: 'supabase', SUPABASE_URL: 'https://example.invalid', SUPABASE_SERVICE_ROLE_KEY: 'synthetic-only' })[key] } },
    fetchWithTimeout: async (url, options) => {
      requests.push({ url, method: options?.method });
      return url.includes('/rpc/') ? Response.json(true) : new Response('', { status: 503 });
    } };
  vm.runInNewContext(storeBody + '\nthis.api={storeObservation};', scope);
  await assert.rejects(scope.api.storeObservation({ ...payload(firstTrip), client_observation_id: firstTrip,
    observation_origin: 'synthetic-test', submitted_at: '2026-10-10T00:00:00.000Z' }, A), /OBSERVATION_STORE_UNAVAILABLE/);
  assert.equal(requests.length, 0, 'No model-admission read or attempted legacy row write');
});
test('origin: unmarked legacy Supabase caller preserves ordinary model admission then store path', async () => {
  const requests = [];
  class GatewayError extends Error { constructor(status, code) { super(code); this.status = status; } }
  const scope = { ...external, ...quality, ...model, GatewayError, URL,
    Deno: { env: { get: key => ({ TRIP_STORAGE_MODE: 'supabase', SUPABASE_URL: 'https://example.invalid', SUPABASE_SERVICE_ROLE_KEY: 'synthetic-only' })[key] } },
    fetchWithTimeout: async (input, options) => {
      const url = String(input); requests.push({ url, method: options?.method });
      return url.includes('/rpc/') ? Response.json(true) : new Response('', { status: 503 });
    } };
  vm.runInNewContext(storeBody + '\nthis.api={storeObservation};', scope);
  await assert.rejects(scope.api.storeObservation({ ...payload(firstTrip), client_observation_id: firstTrip,
    submitted_at: '2026-10-10T00:00:00.000Z' }, A), /OBSERVATION_STORE_UNAVAILABLE/);
  assert.equal(requests.length, 2); assert.match(requests[0].url, /\/rpc\//);
  assert.match(requests[1].url, /\/observations\?on_conflict=client_observation_id/); assert.equal(requests[1].method, 'POST');
});
{
const { default: test } = await import('node:test');
const { handleRequest } = await import('../cloudflare/trip-gateway/worker.js');
const { externalOwnerSubject, externalTripRecord, storeCloudflareTrip, listCloudflareTrips, sha256Hex } = await import('../supabase/functions/_shared/trip-storage.js');
const sharedSecret = 'synthetic-normal-owner-readback-secret-at-least-32-characters';
const gatewayUrl = 'https://synthetic-normal-owner-readback.example.workers.dev';
const owner = await externalOwnerSubject({ userId: '11111111-1111-4111-8111-111111111111', secret: sharedSecret });
const foreign = await externalOwnerSubject({ userId: '22222222-2222-4222-8222-222222222222', secret: sharedSecret });
const payload = { observation_origin: 'synthetic-test', client_observation_id: '33333333-3333-4333-8333-333333333333', trip_id: null,
  observed_at: '2000-01-01T10:00:00.000Z', submitted_at: '2000-01-01T11:00:00.000Z',
  actual_zone_id: 'DK-B01-01', actual_coastal_part_id: 'DK-B01-01-P01', hunt_mode: 'beach', found: false, result: 'none' };
const record = await externalTripRecord({ owner, payload });
const targetShard = Number.parseInt((await sha256Hex(record.client_observation_id)).slice(0, 8), 16) % 10;

async function call(mode, { faultAt = 0, invalid, erased = false, requestPayload = payload } = {}) {
  const original = JSON.stringify(record), writes = [], nonTombstoneReads = [];
  let tombstoneReads = 0, requests = 0;
  const env = { TRIP_GATEWAY_SHARED_SECRET: sharedSecret };
  for (let shard = 0; shard < 10; shard += 1) env[`TRIP_DB_${shard}`] = { prepare(sql) {
    const normalized = sql.replace(/\s+/g, ' ').trim();
    return { bind(...args) { return {
      async all() {
        if (normalized === 'select owner_subject from trip_owner_erasure_tombstones where owner_subject = ? limit 1') {
          assert.equal(shard, 0); assert.deepEqual(args, [owner.subject]); tombstoneReads += 1;
          return tombstoneReads === faultAt ? structuredClone(invalid)
            : { success: true, results: erased ? [{ owner_subject: owner.subject }] : [] };
        }
        nonTombstoneReads.push(normalized);
        if (normalized === 'select owner_subject, payload_sha256, payload_json, source from trip_observations where client_observation_id = ? or (? is not null and trip_id = ?) limit 2') {
          assert.deepEqual(args, [record.client_observation_id, null, null]);
          return { success: true, results: shard === targetShard ? [{ ...record }] : [] };
        }
        if (normalized === 'select client_observation_id, trip_id, owner_subject, payload_sha256, target_database_index from trip_observation_registry where client_observation_id = ? or (? is not null and trip_id = ?) limit 2') {
          assert.equal(shard, 0); assert.deepEqual(args, [record.client_observation_id, null, null]);
          return { success: true, results: [{ client_observation_id: record.client_observation_id, trip_id: null,
            owner_subject: owner.subject, payload_sha256: record.payload_sha256, target_database_index: targetShard }] };
        }
        assert.equal(normalized, 'select payload_json, payload_sha256, observed_at from trip_observations where owner_subject = ? order by observed_at desc limit ?');
        assert.deepEqual(args, [owner.subject, 100]);
        return { success: true, results: shard === targetShard ? [{ ...record }] : [] };
      },
      async run() {
        assert.ok(normalized.startsWith('insert into trip_observation_registry (')
          || normalized === 'delete from trip_observations where owner_subject = ?'
          || normalized === 'delete from trip_observation_registry where owner_subject = ?');
        // Observe calls only. No fixture record, database or file is changed.
        writes.push(normalized); return { success: true, meta: { changes: 0 } };
      },
    }; } };
  } };
  const fetchImpl = async (input, init) => {
    const request = new Request(input, init); requests += 1;
    assert.equal(new URL(request.url).origin, gatewayUrl);
    assert.equal(new URL(request.url).pathname, `/v1/trips/${mode}`); assert.equal(request.method, 'POST');
    const response = await handleRequest(request, env);
    if (response.status !== 200) assert.deepEqual(await response.clone().json(), { ok: false, error: requestPayload === payload ? 'INVALID_REQUEST' : 'TRIP_IDEMPOTENCY_CONFLICT' });
    return response;
  };
  const operation = mode === 'store'
    ? storeCloudflareTrip({ gatewayUrl, sharedSecret, owner, payload: requestPayload, fetchImpl })
    : listCloudflareTrips({ gatewayUrl, sharedSecret, ownerSubject: owner.subject, fetchImpl });
  const result = await operation.then(value => ({ ok: true, value }), error => ({ ok: false, error }));
  assert.equal(JSON.stringify(record), original); assert.equal(requests, 1);
  return { ...result, writes, nonTombstoneReads, tombstoneReads };
}


test('origin: normal signed store exact marked duplicate and list preserve immutable original', async () => {
  assert.equal(JSON.parse(record.payload_json).observation_origin, 'synthetic-test');
  const stored = await call('store'); assert.equal(stored.ok, true); assert.equal(stored.value.duplicate, true);
  const listed = await call('list'); assert.equal(listed.ok, true);
  assert.deepEqual(listed.value, [JSON.parse(record.payload_json)]); assert.deepEqual(listed.writes, []);
});
for (const change of ['unknown', 'remove']) test('origin: normal signed same-id origin ' + change + ' conflicts before registry write', async () => {
  const changed = { ...payload, observation_origin: change };
  if (change === 'remove') delete changed.observation_origin;
  const result = await call('store', { requestPayload: changed });
  assert.equal(result.ok, false); assert.equal(result.error.message, 'TRIP_GATEWAY_UNAVAILABLE:IDEMPOTENCY_CONFLICT');
  assert.deepEqual(result.writes, []);
});
}

const heldExternal = external;
const { handleRequest: heldWorkerRequest } = await import('../cloudflare/trip-gateway/worker.js');
test('own export preserves a completed offline trip before it enters the observation stores', async () => {
  const h = harness();
  try {
    h.state.failWrite = { key: 'ravradar-observations-v2', error: new Error('OFFLINE_LOCAL_WRITE_INTERRUPTED') };
    const controller = h.controller();
    controller.start(start(firstTrip));
    assert.equal((await controller.stop(stop)).status, 'queued');
    const queued = listPendingTripEvidence(h.storage)[0];
    assert.equal(queued.localDraftOwnerId, A);
    assert.equal(h.storage.getItem('ravradar-observations-v2'), null);
    assert.equal(h.storage.getItem('ravradar-observation-outbox-v1'), null);
    const historical = { ...queued, accountMarker: 'omit-local-marker',
      calibrationFeatures: { ...queued.calibrationFeatures, modelVersion: 'historical-model' } };
    h.storage.setItem(tripEvidenceStorageKeys.pending, JSON.stringify([
      historical, historical, { ...queued, tripId: secondTrip, localDraftOwnerId: B },
      { ...queued, tripId: '33333333-3333-4333-8333-333333333333', localDraftOwnerId: null },
    ]));
    const before = JSON.stringify([...h.storage.values]);
    const exported = await h.service.getOwnTripExport();
    assert.deepEqual(exported.device_trips, []);
    assert.deepEqual(exported.pending_trips, []);
    assert.equal(exported.pending_trip_evidence.length, 1);
    const completed = exported.pending_trip_evidence[0];
    assert.equal(completed.tripId, firstTrip);
    assert.equal(completed.tripEndedAt, stop.endedAt);
    assert.equal(completed.calibrationFeatures.modelVersion, 'historical-model');
    assert.equal(Object.hasOwn(completed, 'localDraftOwnerId'), false);
    assert.equal(Object.hasOwn(completed, 'accountMarker'), false);
    assert.equal(JSON.stringify([...h.storage.values]), before);
    assert.equal(h.state.submits.length, 0);

    h.state.tripLogResponse = Response.json({
      rows: [{ client_observation_id: secondTrip, trip_id: firstTrip }],
      snapshot_at: '2026-10-09T22:00:00.000Z', next_cursor: null,
    });
    const alsoStored = await h.service.getOwnTripExport();
    assert.deepEqual(alsoStored.pending_trip_evidence, []);
    assert.equal(alsoStored.stored_trips.length, 1);
    assert.equal(JSON.stringify([...h.storage.values]), before);
    assert.equal(h.state.submits.length, 0);

    h.state.tripLogResponse = Response.json({
      rows: [{ client_observation_id: firstTrip, trip_id: secondTrip }],
      snapshot_at: '2026-10-09T22:00:00.000Z', next_cursor: null,
    });
    const differentTrip = await h.service.getOwnTripExport();
    assert.equal(differentTrip.pending_trip_evidence[0].tripId, firstTrip);

    h.storage.setItem(tripEvidenceStorageKeys.pending, JSON.stringify([
      { ...historical, calibrationFeatures: {
        ...historical.calibrationFeatures, reasonCodes: [{ accountMarker: 'omit-local-marker' }],
      } },
    ]));
    h.state.tripLogResponse = Response.json({
      rows: [], snapshot_at: '2026-10-09T22:00:00.000Z', next_cursor: null,
    });
    const malformedBefore = JSON.stringify([...h.storage.values]);
    await assert.rejects(h.service.getOwnTripExport(), /TRIP_EXPORT_LOCAL_INVALID/);
    assert.equal(JSON.stringify([...h.storage.values]), malformedBefore);
    assert.equal(h.state.submits.length, 0);
  } finally { h.finish(); }
});

test('origin-export: held actual owner collector/service exports marked local+pending originals without reuse filtering', async () => {
  const h = harness();
  try {
    const row = await ordinaryMarked(h), before = JSON.stringify([...h.storage.values]);
    const exported = await h.service.getOwnTripExport();
    assert.equal(exported.device_trips[0].observation_origin, 'synthetic-test');
    assert.equal(exported.pending_trips[0].observation_origin, 'synthetic-test');
    assert.equal(exported.device_trips[0].user_id, row.user_id);
    assert.equal(JSON.stringify([...h.storage.values]), before);
  } finally { h.finish(); }
});
test('origin-export: normal signed held owner-export returns marked originals byte-identically without reuse filtering', async () => {
  const secret = 'synthetic-origin-export-shared-secret-at-least32';
  const owner = await heldExternal.externalOwnerSubject({ userId: A, secret });
  const raw = { ...payload(firstTrip), client_observation_id: firstTrip,
    submitted_at: '2000-01-01T12:00:00.000Z', observation_origin: 'synthetic-test' };
  const record = await heldExternal.externalTripRecord({ owner, payload: raw });
  const row = { ...record, created_at: '2000-01-01T12:00:00.000Z' }, before = JSON.stringify(row);
  const env = { TRIP_GATEWAY_SHARED_SECRET: secret }; let requests = 0, reads = 0;
  const tombstone = 'select owner_subject from trip_owner_erasure_tombstones where owner_subject = ? limit 1';
  const pageSql = 'select client_observation_id, owner_subject, created_at, payload_json, payload_sha256 from trip_observations where owner_subject = ? and client_observation_id > ? and created_at <= ? order by client_observation_id asc limit ?';
  // Existing normal test's exact query seam, not a database/SQL executor.
  for (let shard = 0; shard < 10; shard++) env['TRIP_DB_' + shard] = { prepare(sql) {
    const query = sql.replace(/\s+/g, ' ').trim(); assert.ok([tombstone, pageSql].includes(query));
    return { bind(...args) { return { async all() {
      assert.equal(args[0], owner.subject);
      if (query === tombstone) return { success: true, results: [] };
      reads++; assert.equal(args[1], ''); assert.equal(args[3], 201);
      return { success: true, results: shard === 3 ? [structuredClone(row)] : [] };
    } }; } };
  } };
  const page = await heldExternal.exportCloudflareTripPage({
    gatewayUrl: 'https://origin-only.example.workers.dev', sharedSecret: secret, ownerSubject: owner.subject,
    fetchImpl: async (input, init) => { requests++; return heldWorkerRequest(new Request(input, init), env); },
  });
  assert.equal(page.rows[0].observation_origin, 'synthetic-test');
  assert.deepEqual(page.rows, [JSON.parse(record.payload_json)]);
  assert.equal(page.next_cursor, null); assert.equal(reads, 10); assert.equal(requests, 1);
  assert.equal(JSON.stringify(row), before);
});

// END origin-only cases; owner-export companions require the actual held feature.
}

// A single local rehearsal of normal persistence, not hosted-installation proof.
for (const manual of [false, true]) test(`origin persistence: ${manual ? 'manual-v1 control' : 'full-history-v3'} normal save then fresh owner LIST and EXPORT use actual SQLite rows`, async () => {
  const { DatabaseSync } = await import('node:sqlite');
  const { stripTypeScriptTypes } = await import('node:module');
  const external = await import('../supabase/functions/_shared/trip-storage.js');
  const { handleRequest } = await import('../cloudflare/trip-gateway/worker.js');
  const databases = [], clients = [], gatewayCalls = [], writes = [], fixtureFailures = [], reads = [];
  const secret = 'synthetic-origin-persistence-secret-at-least-32-characters';
  const gatewayUrl = 'https://origin-persistence.example.workers.dev';
  const env = { TRIP_GATEWAY_SHARED_SECRET: secret };
  const migrationPaths = ['001_trip_observations.sql', '002_owner_export_keyset.sql'];
  const migrationBytes = migrationPaths.map(name => fs.readFileSync(new URL(`../cloudflare/trip-gateway/migrations/${name}`, import.meta.url)));
  const storeBody = stripTypeScriptTypes(fs.readFileSync(new URL('../supabase/functions/_shared/trip-store.ts', import.meta.url), 'utf8'), { mode: 'strip' })
    .replace(/^import[\s\S]*?;\r?\n/gm, '').replace(/^export\s+/gm, '');
  class GatewayError extends Error { constructor(status, code) { super(code); this.status = status; } }
  const backendScope = { ...external, ...quality, ...model, GatewayError, URL,
    Deno: { env: { get: key => ({ TRIP_STORAGE_MODE: 'd1', CLOUDFLARE_TRIP_GATEWAY_URL: gatewayUrl,
      TRIP_GATEWAY_SHARED_SECRET: secret, TRIP_PSEUDONYM_SECRET_V1: secret,
      SUPABASE_URL: 'https://example.invalid', SUPABASE_SERVICE_ROLE_KEY: 'synthetic-only' })[key] } },
    fetchWithTimeout: async (input, init) => {
      const url = new URL(input);
      if (url.origin === 'https://example.invalid') {
        assert.equal(url.pathname, '/rest/v1/rpc/ravradar_trip_v3_active_binding_admitted');
        assert.equal(init.method, 'POST');
        assert.equal(JSON.parse(init.body).p_model_bundle_sha256, binding.modelBundleSha256);
        return Response.json(true); // Existing synthetic active-model admission HTTP seam only.
      }
      assert.equal(url.origin, gatewayUrl);
      const request = new Request(input, init);
      assert.ok(request.headers.get('X-RavRadar-Signature'));
      gatewayCalls.push(url.pathname);
      const response = await handleRequest(request, env);
      if (!response.ok) fixtureFailures.push(await response.clone().text());
      assert.equal(response.status, 200, `Synthetic signed ${url.pathname}: ${await response.clone().text()}`);
      return response;
    } };
  vm.runInNewContext(storeBody + '\nthis.api={storeObservation,listOwnTripObservations,exportOwnTripPage};', backendScope);
  const backend = backendScope.api;
  function client(owner) {
    const h = harness(owner); clients.push(h);
    Object.defineProperty(h.state, 'submitResponse', { get() {
      const payload = JSON.parse(h.state.submits.at(-1)), originalOwner = h.auth.currentSession()?.user?.id;
      return backend.storeObservation(payload, originalOwner).then(() => Response.json({ stored: true }))
        .catch(error => { fixtureFailures.push(error.stack); throw error; });
    } });
    h.state.tripLogTransport = async (_url, options) => {
      const body = JSON.parse(options.body), originalOwner = h.auth.currentSession()?.user?.id;
      assert.ok(originalOwner);
      return body.operation === 'export-page'
        ? Response.json(await backend.exportOwnTripPage(originalOwner, body.cursor))
        : Response.json({ rows: await backend.listOwnTripObservations(originalOwner, body.limit) });
    };
    return h;
  }
  const snapshot = () => external.canonicalJson(databases.map(database =>
    ['trip_observations', 'trip_observation_registry', 'trip_owner_erasure_tombstones', 'trip_storage_control']
      .map(table => database.prepare(`select * from ${table} order by rowid`).all().map(row => ({ ...row })))));
  try {
    for (let index = 0; index < 10; index++) {
      const database = new DatabaseSync(':memory:'); databases.push(database);
      for (const bytes of migrationBytes) database.exec(bytes.toString('utf8'));
      env[`TRIP_DB_${index}`] = { prepare(sql) {
        let statement;
        try { statement = database.prepare(sql); } catch (error) { fixtureFailures.push(`SQL prepare: ${error.message}`); throw error; }
        return { bind(...args) { return {
          async all() { reads.push(sql); try { return { success: true, results: statement.all(...args).map(row => ({ ...row })) }; } catch (error) { fixtureFailures.push(`SQL all: ${error.message}`); throw error; } },
          async run() { const result = statement.run(...args); writes.push({ index, sql }); return { success: true, meta: { changes: Number(result.changes) } }; },
        }; } };
      } };
    }
    const writer = client(A), controller = writer.controller();
    const columns = manual ? account.toAccountObservationColumns(account.buildAccountTripReport({
      tripId: firstTrip, startedAt: start(firstTrip).startedAt, searchMinutes: 60, mode: 'waders', ...answer, observationOrigin: 'synthetic-test',
    })) : trip.toObservationTripColumns(trip.completeTripEvidence(
      trip.createTripStartRecord({ ...start(firstTrip), observationOrigin: 'synthetic-test' }), { ...answer, ...stop }));
    if (manual) {
      assert.equal((await writer.service.submitAccountTripReportObservation(columns)).stored, 'remote', JSON.stringify(fixtureFailures));
    } else {
      controller.start({ ...start(firstTrip), observationOrigin: 'synthetic-test' });
      const stopped = await controller.stop(stop);
      assert.equal(stopped.status, 'submitted', JSON.stringify({ stopped, fixtureFailures, gatewayCalls, writes, reads }));
    }
    assert.equal(writer.service.getObservationSyncStatus().pending, 0);
    assert.equal(listPendingTripEvidence(writer.storage).length, 0);
    const original = snapshot(), row = writer.service.getLocalObservations()[0];
    assert.equal(row.calibration_eligible, !manual, 'Test origin must not fake weather quality');
    assert.equal(databases.reduce((sum, db) => sum + db.prepare('select count(*) as n from trip_observations').get().n, 0), 1);
    assert.ok(writes.some(({ sql }) => sql.includes('insert into trip_observations')));
    // Repeat the exact accepted transport payload, not a newly-created manual report.
    await backend.storeObservation(JSON.parse(writer.state.submits[0]), A);
    assert.equal(snapshot(), original, 'Exact normal retry cannot rewrite original SQL bytes');
    for (const database of databases) database.exec('pragma query_only = on');
    const writesBeforeRead = writes.length, fresh = client(A);
    assert.deepEqual(clean(fresh.service.getLocalObservations()), [], 'No device row may impersonate remote readback');
    const rows = clean(await fresh.service.getOwnTripObservations());
    assert.equal(rows.length, 1); assert.equal(rows[0].trip_id, firstTrip);
    assert.equal(rows[0].observation_origin, 'synthetic-test');
    const exported = clean(await fresh.service.getOwnTripExport());
    assert.equal(exported.stored_trips.length, 1);
    assert.equal(exported.stored_trips[0].observation_origin, 'synthetic-test');
    assert.deepEqual(exported.device_trips, []); assert.deepEqual(exported.pending_trips, []);
    const stored = databases.flatMap(db => db.prepare('select payload_json from trip_observations').all())[0];
    assert.deepEqual(exported.stored_trips[0], JSON.parse(stored.payload_json));
    for (const [stage, payload] of [
      ['raw columns', columns], ['submitted payload', JSON.parse(writer.state.submits[0])],
      ['device row', row], ['SQLite row', JSON.parse(stored.payload_json)],
      ['fresh LIST', rows[0]], ['fresh EXPORT', exported.stored_trips[0]],
    ]) {
      assert.equal(payload.schema_version, manual ? 1 : 3,
        `${stage}: preserve the genuine manual-v1 or full-history-v3 contract without retagging`);
    }
    const foreign = client(B);
    assert.deepEqual(clean(await foreign.service.getOwnTripObservations()), []);
    assert.deepEqual(clean((await foreign.service.getOwnTripExport()).stored_trips), []);
    const learning = { ...quality, ...model, getLocalObservations: () => rows };
    vm.runInNewContext(source('../js/services/learning-analysis.js') + '\nthis.api={analyzeObservations};', learning);
    const coverage = learning.api.analyzeObservations();
    assert.equal(coverage.sampleSize, 0); assert.equal(coverage.exclusionCounts.SYNTHETIC_TEST_OBSERVATION, 1);
    assert.equal(coverage.calibrationLocked, true); assert.deepEqual(clean(coverage.suggestions), []);
    assert.equal(writes.length, writesBeforeRead); assert.equal(snapshot(), original);
    assert.deepEqual(gatewayCalls, ['/v1/trips/store', '/v1/trips/store', '/v1/trips/list', '/v1/trips/export-page', '/v1/trips/list', '/v1/trips/export-page']);
    migrationPaths.forEach((name, index) => assert.deepEqual(fs.readFileSync(new URL(`../cloudflare/trip-gateway/migrations/${name}`, import.meta.url)), migrationBytes[index]));
  } finally {
    try { for (const h of clients) h.finish(); }
    finally { for (const database of databases) database.close(); }
  }
});

// The stored context is an internal gateway caller choice, never a payload flag.
for (const [label, mutate, error] of [
  ['false eligibility cannot masquerade as raw full-history', row => { row.calibration_eligible = false; row.stored = true; }, /TRIP_GLOBAL_WARMUP_LOCK_BINDING_INVALID/],
  ['quality reason must still match flags', row => { row.calibration_features = { ...row.calibration_features, reasonCodes: ['public-emergency-last-complete'] }; }, /TRIP_QUALITY_REASON_BINDING_INVALID/],
  ['snapshot must still match the raw forecast', row => { row.weather_snapshot.forecastSnapshotId = 'different-snapshot'; }, /TRIP_WEATHER_SNAPSHOT_INVALID/],
]) test(`stored context raw guard: ${label}`, async () => {
  const external = await import('../supabase/functions/_shared/trip-storage.js');
  const raw = { ...payload(firstTrip), client_observation_id: firstTrip,
    observed_at: stop.endedAt, submitted_at: stop.endedAt };
  const original = structuredClone(raw);
  assert.equal(external.externalTripPayload(raw).calibration_eligible, false);
  assert.deepEqual(raw, original, 'Normal raw projection does not mutate its input');
  mutate(raw);
  assert.throws(() => external.externalTripPayload(raw), error);
});

for (const [label, changePayload, changeRecord] of [
  ['forged true with matching digest', row => { row.calibration_eligible = true; }, null],
  ['mismatched quality reason with matching digest', row => {
    row.calibration_features.reasonCodes = ['public-emergency-last-complete'];
    row.weather_snapshot.calibrationFeatures.reasonCodes = ['public-emergency-last-complete'];
  }, null],
  ['wrong digest', null, record => { record.payload_sha256 = '0'.repeat(64); }],
  ['invalid owner kind', null, record => { record.owner_kind = 'foreign'; }],
  ['invalid source', null, record => { record.source = 'foreign'; }],
  ['timestamp-envelope mismatch', null, record => { record.submitted_at = '2026-08-24T07:00:00.000Z'; }],
]) test(`stored context signed rejection: ${label}`, async () => {
  const external = await import('../supabase/functions/_shared/trip-storage.js');
  const { handleRequest } = await import('../cloudflare/trip-gateway/worker.js');
  const secret = 'synthetic-stored-context-secret-at-least-32-characters';
  const env = { TRIP_GATEWAY_SHARED_SECRET: secret };
  let calls = 0, databaseAccesses = 0;
  for (let index = 0; index < 10; index++) Object.defineProperty(env, `TRIP_DB_${index}`, { get() {
    databaseAccesses++;
    throw new Error('Malformed signed record must stop before all database access');
  } });
  await assert.rejects(external.storeCloudflareTrip({
    gatewayUrl: 'https://stored-context.example.workers.dev', sharedSecret: secret,
    owner: { kind: 'user', subject: `usr_v1_${'a'.repeat(43)}` },
    payload: { ...payload(firstTrip), client_observation_id: firstTrip,
      observed_at: stop.endedAt, submitted_at: stop.endedAt },
    fetchImpl: async (url, init) => {
      calls++;
      const body = JSON.parse(init.body), record = body.record;
      const projected = JSON.parse(record.payload_json);
      assert.equal(projected.calibration_eligible, false);
      if (changePayload) {
        changePayload(projected);
        const digest = { ...projected }; delete digest.submitted_at;
        record.payload_json = external.canonicalJson(projected);
        record.payload_sha256 = await external.sha256Hex(external.canonicalJson(digest));
      }
      if (changeRecord) changeRecord(record);
      const bodyText = JSON.stringify(body), timestamp = String(Date.now());
      const signature = await external.tripGatewaySignature({ secret, timestamp,
        method: 'POST', pathname: '/v1/trips/store', bodyText });
      const response = await handleRequest(new Request(url, { method: 'POST', body: bodyText,
        headers: { 'Content-Type': 'application/json', 'X-RavRadar-Timestamp': timestamp,
          'X-RavRadar-Signature': signature } }), env);
      assert.equal(response.status, 400);
      assert.deepEqual(await response.clone().json(), { ok: false, error: 'INVALID_REQUEST' });
      return response;
    },
  }), /TRIP_GATEWAY_UNAVAILABLE:REQUEST_REJECTED/);
  assert.equal(calls, 1); assert.equal(databaseAccesses, 0);
});

for (const originallyPending of [true, false]) test(`manual same-ID ${originallyPending ? 'pending' : 'synced'} re-submit preserves its exact original body`, async () => {
  const h = harness();
  try {
    h.state.clockMs = Date.parse('2026-10-25T06:00:00.000Z');
    h.state.failSubmit = originallyPending;
    const columns = account.toAccountObservationColumns(account.buildAccountTripReport({
      ...reportAnswer, tripId: firstTrip, observationOrigin: 'self-reported'
    }));
    assert.equal((await h.service.submitAccountTripReportObservation(columns)).stored,
      originallyPending ? 'pending' : 'remote');
    const original = clean(h.service.getLocalObservations()[0]), wire = h.state.submits[0];
    assert.equal(h.service.getObservationSyncStatus().pending, originallyPending ? 1 : 0);
    h.state.clockMs += 60_000;
    h.state.failSubmit = false;
    const reordered = Object.fromEntries(Object.entries(columns).reverse());
    const retried = await h.service.submitAccountTripReportObservation(reordered);
    assert.equal(retried.stored, 'remote');
    assert.equal(h.state.submits.length, 2, 'Even a synced original needs its fresh normal POST receipt');
    assert.equal(h.state.submits[1], wire, 'Re-submit transmits the exact first body');
    assert.equal(JSON.stringify(h.service.remoteObservationPayload(h.service.getLocalObservations()[0])), wire);
    assert.equal(h.service.getLocalObservations()[0].submitted_at, original.submitted_at);
    assert.equal(h.service.getLocalObservations()[0].weather_snapshot.capturedAt, original.weather_snapshot.capturedAt);
    assert.equal(h.service.getObservationSyncStatus().pending, 0);
    assert.equal(h.service.getLocalObservations()[0].sync_status, 'synced');
  } finally { h.finish(); }
});

test('manual same-ID changed or omitted inputs refuse before any storage or transport', async () => {
  const h = harness();
  try {
    const columns = account.toAccountObservationColumns(account.buildAccountTripReport({ ...reportAnswer, tripId: firstTrip }));
    await h.service.submitAccountTripReportObservation(columns);
    const { grams: omitted, ...withoutGrams } = columns;
    assert.equal(omitted, null);
    for (const changed of [
      { ...columns, search_coverage: 'thorough' },
      { ...columns, found: true, result: 'medium' },
      { ...columns, actual_coastal_part_id: 'DK-B04-12-P02' },
      withoutGrams
    ]) {
      h.state.writes.length = 0;
      const before = JSON.stringify([...h.storage.values]), requests = h.state.requests.length;
      await assert.rejects(h.service.submitAccountTripReportObservation(changed), /gemte tur er ændret/);
      assert.equal(h.state.writes.length, 0);
      assert.equal(h.state.requests.length, requests);
      assert.equal(h.state.submits.length, 1);
      assert.equal(JSON.stringify([...h.storage.values]), before);
    }
  } finally { h.finish(); }
});

test('manual same-ID cannot adopt the original report after an account change', async () => {
  const h = harness();
  try {
    const columns = account.toAccountObservationColumns(account.buildAccountTripReport({ ...reportAnswer, tripId: firstTrip }));
    await h.service.submitAccountTripReportObservation(columns);
    await h.login(B);
    h.state.writes.length = 0;
    const before = JSON.stringify([...h.storage.values]), requests = h.state.requests.length;
    await assert.rejects(h.service.submitAccountTripReportObservation(columns), /konto/);
    assert.equal(h.state.writes.length, 0);
    assert.equal(h.state.requests.length, requests);
    assert.equal(h.state.submits.length, 1);
    assert.equal(JSON.stringify([...h.storage.values]), before);
    assert.equal(h.service.getLocalObservations()[0].user_id, A);
  } finally { h.finish(); }
});

test('manual same-ID refuses a changed pending body before local writes or transport', async () => {
  const h = harness();
  try {
    const columns = account.toAccountObservationColumns(account.buildAccountTripReport({ ...reportAnswer, tripId: firstTrip }));
    await h.service.submitAccountTripReportObservation(columns);
    const pending = JSON.parse(h.storage.getItem('ravradar-observation-outbox-v1'));
    pending[0].search_coverage = 'thorough';
    h.storage.setItem('ravradar-observation-outbox-v1', JSON.stringify(pending));
    h.state.writes.length = 0;
    const before = JSON.stringify([...h.storage.values]), requests = h.state.requests.length;
    await assert.rejects(h.service.submitAccountTripReportObservation(columns), /gemte tur er ændret/);
    assert.equal(h.state.writes.length, 0);
    assert.equal(h.state.requests.length, requests);
    assert.equal(h.state.submits.length, 1);
    assert.equal(JSON.stringify([...h.storage.values]), before);
  } finally { h.finish(); }
});

test('manual refusal with missing or falsy original anonymous ID never allocates a replacement', async () => {
  for (const anonymousId of [undefined, null, '']) {
    const h = harness();
    try {
      const columns = account.toAccountObservationColumns(account.buildAccountTripReport({ ...reportAnswer, tripId: firstTrip }));
      await h.service.submitAccountTripReportObservation(columns);
      const rows = JSON.parse(h.storage.getItem('ravradar-observations-v2'));
      if (anonymousId === undefined) delete rows[0].anonymous_id;
      else rows[0].anonymous_id = anonymousId;
      h.storage.setItem('ravradar-observations-v2', JSON.stringify(rows));
      h.storage.removeItem('ravradar-anonymous-id');
      h.state.writes.length = 0;
      const before = JSON.stringify([...h.storage.values]), requests = h.state.requests.length;
      await assert.rejects(h.service.submitAccountTripReportObservation({ ...columns, search_coverage: 'thorough' }), /gemte tur er ændret/);
      assert.equal(h.state.writes.length, 0, 'Refusal cannot allocate an anonymous ID or rewrite either queue');
      assert.equal(h.storage.getItem('ravradar-anonymous-id'), null);
      assert.equal(h.state.requests.length, requests);
      assert.equal(h.state.submits.length, 1);
      assert.equal(JSON.stringify([...h.storage.values]), before);
    } finally { h.finish(); }
  }
});
