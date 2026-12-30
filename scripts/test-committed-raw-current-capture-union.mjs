import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { collectPublishedRawCurrentCaptureUnion } from './lib/committed-raw-current-capture-union.mjs';
import { packDmiPartContinuity } from './lib/dmi-part-continuity.mjs';
import { inspectDmiForecastFile, writeDmiForecastFileAtomic } from './lib/dmi-forecast-file.mjs';
import { buildPrivateDmiRecoveryRecord } from './lib/private-dmi-recovery-record.mjs';
import { buildProtectedDmiNativeCurrentProofs } from './lib/protected-dmi-native-current-proofs.mjs';
import { dmiExpectedIdentityForPart } from './lib/ravscore-production-adapters.mjs';
import { canonicalSavedDmiOriginalCapture } from './lib/saved-dmi-original-capture.mjs';
import { selectQualifiedWeatherComponent } from './lib/weather-component-selection.mjs';
import {
  createCheckpointPublicationRpcRequester,
  rawCheckpointPublicationOutputs,
} from './publish-checkpoint-with-raw-receipt.mjs';

const sha = text => crypto.createHash('sha256').update(text).digest('hex');
const h0 = Date.parse('2026-10-18T00:00:00.000Z');
const at = hours => new Date(h0 + hours * 3_600_000).toISOString();

test('RAW publication receipt requires the matching validated checkpoint hour and central version', () => {
  const checkpointAt = at(2);
  const generationSha256 = sha('published state');
  const result = { published: false, checkpointAt, centralVersion: 17 };
  const metadata = { productionReferenceAt: checkpointAt, centralVersion: 17, generationSha256 };
  assert.equal(rawCheckpointPublicationOutputs(result, metadata, checkpointAt),
    `raw_s_central_version=17\nraw_s_generation_sha256=${generationSha256}\n`);
  for (const rejected of [undefined, { ...metadata, centralVersion: 16 },
    { ...metadata, productionReferenceAt: at(1) }, { ...metadata, generationSha256: 'not a digest' }]) {
    assert.throws(() => rawCheckpointPublicationOutputs(result, rejected, checkpointAt),
      /RAW_PUBLICATION_RECEIPT_UNAVAILABLE/);
  }
  assert.throws(() => rawCheckpointPublicationOutputs(result, metadata, at(3)),
    /RAW_PUBLICATION_RECEIPT_UNAVAILABLE/);
});

test('ordinary checkpoint publication resolves an oversized HTTP 520 and a timeout followed by database recovery', async () => {
  const documentKey = 'ravscore-continuation-checkpoint';
  const serviceRoleKey = 'sb_secret_synthetic_gateway_recovery_test_key';
  const checkpointAt = at(2);
  const payload = {
    productionReferenceAt: checkpointAt,
    generationSha256: sha('published state'),
    modelBinding: {
      modelId: 'synthetic-model',
      stateSchemaVersion: '6.0.0',
      modelContractSha256: sha('contract'),
      modelBundleSha256: sha('bundle'),
    },
    partCount: 1,
    candidateGRollbackCompanion: { partCount: 1 },
  };
  const body = { p_expected_version: 4, p_payload: payload, p_target_reference: checkpointAt };
  const receipt = {
    schemaVersion: '1.0.0', documentKey, disposition: 'unchanged', centralVersion: 5,
    productionReferenceAt: checkpointAt, ...payload.modelBinding,
    generationSha256: payload.generationSha256, partCount: 1, candidatePartCount: 1,
  };
  const hiddenText = 'private gateway or upstream diagnostic';
  const gateway = (withLength = true) => new Response(hiddenText.padEnd(7_427), {
    status: 520,
    headers: withLength ? { 'content-length': '7427' } : {},
  });
  const version = version => () => Response.json([{ document_key: documentKey, version }]);
  const fullRow = (content, version = 5) => () => Response.json([{
    document_key: documentKey, version, payload: content,
  }]);
  async function run(steps, expectedDelays, expectedReceipt,
    expectedDiagnostic = 'HTTP_520_UNKNOWN_READBACK_UNRESOLVED') {
    const calls = [];
    const delays = [];
    const logs = [];
    const request = createCheckpointPublicationRpcRequester({
      supabaseUrl: 'https://synthetic.supabase.co',
      serviceRoleKey,
      fetchImpl: async (endpoint, options) => {
        const { pathname, searchParams } = new URL(endpoint);
        const actual = options.method === 'POST' ? 'post' : searchParams.get('select');
        const [expected, response] = steps[calls.length] ?? [];
        calls.push(actual);
        assert.equal(actual, expected);
        assert.equal(options.headers.apikey, serviceRoleKey);
        if (actual === 'post') {
          assert.equal(pathname, '/rest/v1/rpc/ravradar_ravscore_checkpoint_cas');
          assert.equal(options.body, JSON.stringify(body));
        } else {
          assert.equal(options.method, 'GET');
          assert.equal(options.cache, 'no-store');
          assert.equal(pathname, '/rest/v1/admin_documents');
          assert.equal(searchParams.get('document_key'), `eq.${documentKey}`);
          assert.equal(searchParams.get('limit'), '2');
          assert.equal(options.body, undefined);
          assert.ok([15_000, 45_000].includes(delays.at(-1)));
        }
        return response();
      },
      delayImpl: async ms => { delays.push(ms); },
      logger: message => logs.push(message),
    });
    if (expectedReceipt) {
      const actual = await request(body);
      assert.deepEqual(actual, expectedReceipt);
      assert.equal(rawCheckpointPublicationOutputs({ checkpointAt, centralVersion: 5 }, actual, checkpointAt),
        `raw_s_central_version=5\nraw_s_generation_sha256=${payload.generationSha256}\n`);
    } else if (expectedDiagnostic === null || expectedDiagnostic instanceof RegExp) {
      await assert.rejects(request(body), expectedDiagnostic ?? /could not be reached/);
    } else {
      await assert.rejects(request(body), {
        safeDiagnostic: expectedDiagnostic,
      });
    }
    assert.deepEqual(calls, steps.map(([operation]) => operation));
    assert.deepEqual(delays, expectedDelays);
    assert.equal(logs.some(message => message.includes(hiddenText) || message.includes(serviceRoleKey)), false);
  }
  const V = 'document_key,version';
  const FULL = 'document_key,payload,version';
  const saved = { ...receipt, disposition: 'updated' };
  await run([['post', () => Response.json(saved)]], [], saved);
  await run([['post', gateway], [V, version(4)], ['post', () => Response.json(saved)]],
    [15_000, 1_000], saved);
  const committed = [['post', () => gateway(false)], [V, version(5)], [FULL, fullRow(payload)]];
  await run(committed, [15_000], receipt);
  await run([['post', gateway], [V, version(4)], ...committed], [15_000, 1_000, 15_000], receipt);
  await run([['post', gateway], [V, version(6)]], [15_000]);
  const predecessor = { document_key: documentKey, version: 4 };
  await run([['post', gateway], [V, () => Response.json([predecessor, predecessor])]], [15_000]);
  await run([['post', gateway], [V, () => Response.json([{ ...predecessor, document_key: 'unexpected' }])]], [15_000]);
  await run([['post', gateway], [V, version(5)], [FULL, fullRow({ ...payload, partCount: 2 })]], [15_000]);
  await run([['post', gateway], [V, version(5)], [FULL, fullRow(payload, 6)]], [15_000]);
  await run([['post', gateway], [V, () => new Response(hiddenText, { status: 503 })]], [15_000]);
  await run([['post', gateway], [V, version(4)], ['post', gateway], [V, version(4)]],
    [15_000, 1_000, 15_000]);
  for (const status of [502, 503, 504]) {
    const unavailable = () => new Response(hiddenText, { status });
    await run([['post', unavailable], [V, version(4)], ['post', () => Response.json(saved)]],
      [15_000, 1_000], saved);
    await run([['post', unavailable], [V, version(6)]], [15_000], undefined,
      `HTTP_${status}_UNKNOWN_READBACK_UNRESOLVED`);
  }
  await run([['post', () => Response.json({ code: '42501' }, { status: 403 })]], [],
    undefined, 'HTTP_403_42501_UNCLASSIFIED');
  const timeout = () => Response.json({ code: '57014' }, { status: 500 });
  const restarting = () => Response.json({ code: '08006' }, { status: 500 });
  // Replay the actual #613 sequence: statement timeout, a gateway failure,
  // then unavailable database readback. A later exact predecessor permits
  // just one final CAS with the same serialized body.
  await run([['post', timeout], ['post', gateway], [V, restarting],
    [V, version(4)], ['post', () => Response.json(saved)]],
    [45_000, 15_000, 45_000, 1_000], saved);
  await run([['post', timeout], ['post', gateway], [V, version(4)],
    ['post', () => Response.json(saved)]], [45_000, 15_000, 1_000], saved);
  await run([['post', timeout], ['post', gateway], [V, restarting],
    [V, version(5)], [FULL, fullRow(payload)]], [45_000, 15_000, 45_000], receipt);
  await run([['post', timeout], ['post', gateway], [V, restarting],
    [V, restarting]], [45_000, 15_000, 45_000]);
  // A denial or malformed successful read is not a transient DB outage and
  // never authorizes a second read or another write.
  for (const badRead of [
    () => Response.json({code:'42501'}, {status:403}),
    () => Response.json({code:'PGRST301'}, {status:401}),
    () => new Response('invalid JSON', {status:200}),
    () => new Response(hiddenText.padEnd(7_427), {status:200}),
  ]) {
    await run([['post', timeout], ['post', gateway], [V, badRead]], [45_000, 15_000]);
  }
  await run([['post', () => new Response(JSON.stringify({code:'57014',
    message:hiddenText.padEnd(7_427)}), {status:500})]], [], undefined, /exceeds its response bound/);
  await run([['post', timeout], ['post', gateway], [V, version(6)]], [45_000, 15_000]);
  await run([['post', timeout], ['post', gateway], [V, version(5)],
    [FULL, restarting], [V, version(4)]], [45_000, 15_000, 45_000]);
  await run([['post', timeout], ['post', gateway], [V, version(4)],
    ['post', gateway], [V, version(4)]], [45_000, 15_000, 1_000, 15_000]);
  await run([['post', timeout], ['post', gateway], [V, version(4)],
    ['post', () => { throw new Error('synthetic final transport loss'); }]],
    [45_000, 15_000, 1_000, 1_000], undefined, null);
});

test('ordinary RAW capture union retains earlier bank-only DMI and refuses absent original coverage', async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'rr-raw-capture-union-'));
  const file = path.join(directory, 'forecast.json');
  t.after(async () => {
    await fs.unlink(file).catch(error => { if (error.code !== 'ENOENT') throw error; });
    await fs.rmdir(directory);
  });
  const part = { partId: 'SYNTHETIC-RAW-PART', zoneId: 'DK-B01-01',
    waterPoint: [8, 55], landPoint: [8.001, 55], onshoreDirectionDeg: 90 };
  const identity = dmiExpectedIdentityForPart(part);
  const vectorSelection = 'nearest-shared-uv-column-across-dmi-collections-then-deepest-valid-layer';
  const native = {
    provider: 'dmi', fallback: false, collection: 'dkss_nsbs', collectionFamily: 'marine',
    component: 'current', componentKind: 'ocean-current-vector', fieldSet: ['current-u', 'current-v'],
    optionalFieldSet: [], spatialSelection: 'nearest-shared-grid-cell-no-spatial-interpolation',
    vectorSemanticsVersion: 3, vectorSelection, verticalLayer: 'depth:1', verticalLayerRankM: 1,
    ...identity, modelRun: at(-24), nativeValidTime: at(2), leadTimeHours: 26,
    itemId: 'synthetic-native', assetIdentitySha256: sha('asset'), assetSizeBytes: 1234,
    acquiredAt: at(-1), contentLengthBytes: 1234, contentSha256: sha('original bytes'),
    itemCreatedAt: at(-24), itemUpdatedAt: at(-23), gridPoint: part.waterPoint,
    gridDefinitionSha256: sha('grid'), distanceKm: 0, spatialSemanticsVersion: 1,
  };
  const protectedBulk = { generatedAt: at(0), currentVectorSemanticsVersion: 3,
    currentVectorSelection: vectorSelection, currentMaxDistanceKm: 5, timeStrideHours: 3,
    zones: { [identity.entityId]: { ...identity, hourly: {} } } };
  const originalDocument = { ...protectedBulk, zones: { [identity.entityId]: { ...identity, hourly: {
    [at(2)]: { time: at(2), 'current-u': 0.1, 'current-v': 0.2, sources: { current: native } },
  } } } };
  const record = buildPrivateDmiRecoveryRecord({
    properties: { id: identity.entityId, dataPoint: part.waterPoint },
  }, originalDocument, at(0), { startAt: at(0), expectedIdentity: identity });
  const selections = record.hourly.filter(row => Number.isFinite(row.currentUMps)).map(row => ({ part, row }));
  assert(selections.some(({ row }) => row.time === at(2)));
  const bank = buildProtectedDmiNativeCurrentProofs({ selections, contexts: [originalDocument] });
  const lateReserve = { provider: 'copernicus', modelRun: at(-6), sourceResponseSha256: 'sha256:' + sha('response') };
  lateReserve.modelReference = { kind: 'response-forecast-reference-time', modelRun: lateReserve.modelRun,
    payloadSha256: lateReserve.sourceResponseSha256 };
  const contenders = [{ source: native }, { source: lateReserve }];
  const winner = offset => selectQualifiedWeatherComponent(contenders, {
    component: 'current', productionReferenceAt: at(offset), admit: candidate => candidate.source,
  }).candidate.source;
  assert.equal(winner(4), native);
  assert.equal(winner(72), lateReserve);

  const boundary = { datasetId: 'rr-synthetic', productionReferenceAt: at(0),
    bundleContentSha256: sha('B'), checkpointGenerationSha256: sha('S'), conditionsSha256: sha('conditions') };
  let verified = 0;
  const view = {
    registry: { zones: { [part.zoneId]: [part] }, partCount: 1 },
    conditions: { ...boundary, coastalParts: { parts: { [part.partId]: {} } } },
    checkpoint: { ...boundary, generationSha256: boundary.checkpointGenerationSha256,
      states: { [part.partId]: { time: boundary.productionReferenceAt } } },
    boundary, zones: { features: [{ properties: { id: part.zoneId } }] },
    protectedBulk, progressCandidate: null, progressActive: null, historicalBulk: null,
    protectedCompanionContexts: [], transportCaptures: [],
    verify: async () => { verified += 1; },
  };
  const save = async originals => {
    const partContinuity = await packDmiPartContinuity(new Map([[part.partId, record]]), [part],
      boundary.productionReferenceAt, { nativeCurrentProofsByPart: new Map([[part.partId, originals]]) });
    await writeDmiForecastFileAtomic(file, { schemaVersion: 2, zones: {}, partContinuity });
    return inspectDmiForecastFile(file);
  };
  const capture = canonicalSavedDmiOriginalCapture(native);
  const forecast = await save(bank);
  const plan = await collectPublishedRawCurrentCaptureUnion({ ...view, forecast });
  assert.deepEqual(plan, { schemaVersion: 1, kind: 'PUBLISHED_ORDINARY_RAW_CAPTURE_UNION',
    boundary, captures: [capture] });
  assert.equal(verified, 2);
  const reacquired = canonicalSavedDmiOriginalCapture({...capture, acquiredAt: at(-2)});
  assert.notEqual(reacquired.acquiredAt, capture.acquiredAt);
  const samePhysicalFile = await collectPublishedRawCurrentCaptureUnion({
    ...view, forecast, transportCaptures: [capture, reacquired],
  });
  assert.deepEqual(samePhysicalFile.captures, [capture]);

  const missingBank = await save(null);
  await assert.rejects(collectPublishedRawCurrentCaptureUnion({ ...view, forecast: missingBank }),
    /RAW_CAPTURE_UNION_SAVED_ENDPOINT_UNPROVED/);
  const companion = await collectPublishedRawCurrentCaptureUnion({
    ...view, forecast: missingBank, protectedCompanionContexts: [originalDocument],
  });
  assert.deepEqual(companion.captures, [capture]);
  await assert.rejects(collectPublishedRawCurrentCaptureUnion({
    ...view, forecast: missingBank, transportCaptures: undefined,
  }), /RAW_CAPTURE_UNION_ROLE_UNPROVED/);
});
