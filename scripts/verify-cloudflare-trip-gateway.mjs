import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import { normalizeCloudflareGatewayUrl, tripGatewaySignature } from '../supabase/functions/_shared/trip-storage.js';
import {
  boundedFetch,
  TRIP_STORAGE_NETWORK_TIMEOUT_CODE,
  TRIP_STORAGE_NETWORK_TIMEOUT_MS,
} from './lib/bounded-fetch.mjs';

export const WORKER_HEALTH_RETRY_DELAYS_MS = Object.freeze([0, 1_000, 2_000, 3_000, 5_000, 8_000, 13_000, 21_000]);
export const WORKER_COUNT_RETRY_DELAYS_MS = Object.freeze([0, 250, 750]);
export const WORKER_COUNT_TRANSIENT_HTTP_STATUSES = Object.freeze([429, 502, 503, 504]);
export const WORKER_COUNT_UNSIGNED_PROBE_KIND = 'worker-count-unsigned-boundary';
export const WORKER_COUNT_SIGNED_PROBE_KIND = 'worker-count-signed-read';

const WORKER_COUNT_METHOD = 'POST';
const WORKER_COUNT_PATH = '/v1/trips/count';
const WORKER_COUNT_BODY = '{}';

function sleep(milliseconds) {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}

function validHealth(response, body, preUpgrade, expectedRestoreHold, expectedModelBundleSha256) {
  return response?.ok === true
    && body?.ok === true
    && body?.contract_version === '4.0.311'
    && (expectedModelBundleSha256===undefined||body?.model_bundle_sha256===expectedModelBundleSha256)
    && body?.shards === 10
    && body?.storage_schema_version === 1
    && body?.idempotency_registry_schema_version === 2
    && body?.owner_erasure_tombstone_schema_version === 1
    && (expectedRestoreHold ? body.restore_hold === true : !Object.hasOwn(body, 'restore_hold'))
    && (body?.trip_export_version === 1 || (preUpgrade === true && !Object.hasOwn(body, 'trip_export_version')));
}

export async function waitForWorkerHealth({
  gatewayUrl,
  preUpgrade = false,
  expectedRestoreHold = false,
  expectedModelBundleSha256,
  fetchImpl = fetch,
  retryDelaysMs = WORKER_HEALTH_RETRY_DELAYS_MS,
  fetchTimeoutMs = TRIP_STORAGE_NETWORK_TIMEOUT_MS,
}) {
  if (typeof expectedRestoreHold !== 'boolean') throw new Error('TRIP_STORAGE_WORKER_HOLD_EXPECTATION_INVALID');
  if(expectedModelBundleSha256!==undefined
    &&(typeof expectedModelBundleSha256!=='string'||!/^[a-f0-9]{64}$/.test(expectedModelBundleSha256)))
    throw new Error('TRIP_STORAGE_WORKER_MODEL_EXPECTATION_INVALID');
  let lastResponse = null;
  let lastBody = {};
  for (const delay of retryDelaysMs) {
    if (delay > 0) await sleep(delay);
    try {
      lastResponse = await boundedFetch(`${gatewayUrl}/health`, {
        headers: { accept: 'application/json' },
      }, { fetchImpl, timeoutMs: fetchTimeoutMs });
      lastBody = await lastResponse.json().catch(() => ({}));
      if (validHealth(lastResponse, lastBody, preUpgrade, expectedRestoreHold, expectedModelBundleSha256)) {
        return { verified: true, response: lastResponse, body: lastBody };
      }
    } catch {
      lastResponse = null;
      lastBody = {};
    }
  }
  return { verified: false, response: lastResponse, body: lastBody };
}

function workerCountFailure(code, { attempts = 1, status = null, probeKind = null } = {}) {
  const error = new Error(`Cloudflare Worker count verification failed (${code}).`);
  error.code = code;
  error.attempts = attempts;
  if (Number.isInteger(status)) error.status = status;
  if (probeKind) error.probeKind = probeKind;
  return error;
}

function assertWorkerCountProbeKind(probeKind) {
  if (![WORKER_COUNT_UNSIGNED_PROBE_KIND, WORKER_COUNT_SIGNED_PROBE_KIND].includes(probeKind)) {
    throw workerCountFailure('TRIP_STORAGE_WORKER_COUNT_PROBE_KIND_INVALID', { probeKind });
  }
}

function isTransientWorkerCountTransport(error) {
  return error?.code === TRIP_STORAGE_NETWORK_TIMEOUT_CODE || error instanceof TypeError;
}

async function discardWorkerCountResponse(response) {
  try {
    await response?.body?.cancel();
  } catch {
    // A transient or rejected response body is deliberately never parsed or logged.
  }
}

function nextWorkerCountTimestamp(nowFactory, previousTimestamp) {
  const candidate = Number(nowFactory());
  if (!Number.isSafeInteger(candidate) || candidate < 0) {
    throw workerCountFailure('TRIP_STORAGE_WORKER_COUNT_DESCRIPTOR_FAILURE');
  }
  return Math.max(candidate, previousTimestamp + 1);
}

async function fixedWorkerCountRequestDescriptor({
  gatewayUrl,
  sharedSecret,
  probeKind,
  timestamp,
}) {
  assertWorkerCountProbeKind(probeKind);
  const headers = {
    accept: 'application/json',
    'Content-Type': 'application/json',
    'cache-control': 'no-cache, no-store',
    pragma: 'no-cache',
  };
  if (probeKind === WORKER_COUNT_SIGNED_PROBE_KIND) {
    if (typeof sharedSecret !== 'string' || sharedSecret.length < 32 || !Number.isSafeInteger(timestamp)) {
      throw workerCountFailure('TRIP_STORAGE_WORKER_COUNT_DESCRIPTOR_FAILURE', { probeKind });
    }
    const timestampText = String(timestamp);
    headers['X-RavRadar-Signature'] = await tripGatewaySignature({
      secret: sharedSecret,
      timestamp: timestampText,
      method: WORKER_COUNT_METHOD,
      pathname: WORKER_COUNT_PATH,
      bodyText: WORKER_COUNT_BODY,
    });
    headers['X-RavRadar-Timestamp'] = timestampText;
  }
  return {
    url: `${gatewayUrl}${WORKER_COUNT_PATH}`,
    init: {
      method: WORKER_COUNT_METHOD,
      headers,
      body: WORKER_COUNT_BODY,
      cache: 'no-store',
    },
  };
}

function validSignedWorkerCountBody(body) {
  const bodyKeys = body !== null && typeof body === 'object' && !Array.isArray(body)
    ? Object.keys(body).sort()
    : [];
  return body !== null
    && typeof body === 'object'
    && !Array.isArray(body)
    && bodyKeys.length === 2
    && bodyKeys[0] === 'ok'
    && bodyKeys[1] === 'trip_count'
    && body.ok === true
    && Number.isSafeInteger(body.trip_count)
    && body.trip_count >= 0;
}

export async function runWorkerCountReadProbe({
  gatewayUrl,
  sharedSecret = '',
  probeKind,
  expectedRestoreHold = false,
  fetchImpl = globalThis.fetch,
  fetchTimeoutMs = TRIP_STORAGE_NETWORK_TIMEOUT_MS,
  sleepImpl = sleep,
  nowFactory = () => Date.now(),
}) {
  assertWorkerCountProbeKind(probeKind);
  if (typeof expectedRestoreHold !== 'boolean' || (expectedRestoreHold && probeKind !== WORKER_COUNT_SIGNED_PROBE_KIND)) {
    throw workerCountFailure('TRIP_STORAGE_WORKER_COUNT_PROBE_KIND_INVALID', { probeKind });
  }
  let normalizedGatewayUrl;
  try {
    normalizedGatewayUrl = normalizeCloudflareGatewayUrl(gatewayUrl);
  } catch {
    throw workerCountFailure('TRIP_STORAGE_WORKER_COUNT_DESCRIPTOR_FAILURE', { probeKind });
  }
  if (probeKind === WORKER_COUNT_SIGNED_PROBE_KIND
    && (typeof sharedSecret !== 'string' || sharedSecret.length < 32)) {
    throw workerCountFailure('TRIP_STORAGE_WORKER_COUNT_DESCRIPTOR_FAILURE', { probeKind });
  }

  let previousTimestamp = -1;
  for (let attempt = 1; attempt <= WORKER_COUNT_RETRY_DELAYS_MS.length; attempt += 1) {
    const delay = WORKER_COUNT_RETRY_DELAYS_MS[attempt - 1];
    if (delay > 0) {
      try {
        await sleepImpl(delay);
      } catch {
        throw workerCountFailure('TRIP_STORAGE_WORKER_COUNT_DESCRIPTOR_FAILURE', { attempts: attempt, probeKind });
      }
    }

    let timestamp = null;
    let descriptor;
    try {
      if (probeKind === WORKER_COUNT_SIGNED_PROBE_KIND) {
        timestamp = nextWorkerCountTimestamp(nowFactory, previousTimestamp);
        previousTimestamp = timestamp;
      }
      descriptor = await fixedWorkerCountRequestDescriptor({
        gatewayUrl: normalizedGatewayUrl,
        sharedSecret,
        probeKind,
        timestamp,
      });
    } catch {
      throw workerCountFailure('TRIP_STORAGE_WORKER_COUNT_DESCRIPTOR_FAILURE', { attempts: attempt, probeKind });
    }

    let response;
    try {
      response = await boundedFetch(descriptor.url, descriptor.init, { fetchImpl, timeoutMs: fetchTimeoutMs });
    } catch (error) {
      if (isTransientWorkerCountTransport(error)) {
        if (attempt < WORKER_COUNT_RETRY_DELAYS_MS.length) continue;
        throw workerCountFailure('TRIP_STORAGE_WORKER_COUNT_TRANSIENT_EXHAUSTED', { attempts: attempt, probeKind });
      }
      throw workerCountFailure('TRIP_STORAGE_WORKER_COUNT_TRANSPORT_FAILURE', { attempts: attempt, probeKind });
    }

    if (expectedRestoreHold && response.status === 503) {
      const body = await response.json().catch(() => null);
      if (body?.ok !== false || body?.error !== 'TRIP_RESTORE_HOLD' || Object.keys(body).length !== 2) {
        throw workerCountFailure('TRIP_STORAGE_WORKER_COUNT_CONTRACT_MISMATCH', { attempts: attempt, status: 503, probeKind });
      }
      return { ok: true, attempts: attempt, status: 503, restoreHeld: true };
    }

    if (WORKER_COUNT_TRANSIENT_HTTP_STATUSES.includes(response.status)) {
      const status = response.status;
      await discardWorkerCountResponse(response);
      if (attempt < WORKER_COUNT_RETRY_DELAYS_MS.length) continue;
      throw workerCountFailure('TRIP_STORAGE_WORKER_COUNT_TRANSIENT_EXHAUSTED', {
        attempts: attempt,
        status,
        probeKind,
      });
    }

    if (probeKind === WORKER_COUNT_UNSIGNED_PROBE_KIND) {
      const status = response.status;
      await discardWorkerCountResponse(response);
      if (status !== 401) {
        throw workerCountFailure('TRIP_STORAGE_WORKER_COUNT_CONTRACT_MISMATCH', {
          attempts: attempt,
          status,
          probeKind,
        });
      }
      return { ok: true, attempts: attempt, status };
    }

    if (expectedRestoreHold || response.status !== 200) {
      const status = response.status;
      await discardWorkerCountResponse(response);
      throw workerCountFailure('TRIP_STORAGE_WORKER_COUNT_CONTRACT_MISMATCH', {
        attempts: attempt,
        status,
        probeKind,
      });
    }
    const body = await response.json().catch(() => null);
    if (!validSignedWorkerCountBody(body)) {
      throw workerCountFailure('TRIP_STORAGE_WORKER_COUNT_CONTRACT_MISMATCH', {
        attempts: attempt,
        status: response.status,
        probeKind,
      });
    }
    return { ok: true, attempts: attempt, status: response.status, tripCount: body.trip_count };
  }
  throw workerCountFailure('TRIP_STORAGE_WORKER_COUNT_TRANSIENT_EXHAUSTED', { probeKind });
}

async function readWorkerMetadata(url, { apiToken, fetchImpl, timeoutMs }, failure) {
  const controller = new AbortController();
  let timer, reader;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => { controller.abort(); reject(failure()); }, timeoutMs);
  });
  try {
    const response = await Promise.race([boundedFetch(
      url, {
        method: 'GET', redirect: 'error', cache: 'no-store', signal: controller.signal,
        headers: { Authorization: `Bearer ${apiToken}`, accept: 'application/json' },
      }, { fetchImpl, timeoutMs }), deadline]);
    reader = response?.body?.getReader();
    if (response?.status !== 200 || response?.ok !== true || !reader) throw failure();
    const length = response.headers.get('content-length');
    if (length !== null && (!/^\d+$/.test(length) || Number(length) > 65_536)) throw failure();
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let bytes = 0, text = '';
    for (;;) {
      const { value, done } = await Promise.race([reader.read(), deadline]);
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 65_536) throw failure();
      text += decoder.decode(value, { stream: true });
    }
    const body = JSON.parse(text + decoder.decode());
    return body;
  } catch {
    throw failure();
  } finally {
    clearTimeout(timer);
    controller.abort();
    // Request cancellation without awaiting an unbounded underlying cancel operation.
    try { reader?.cancel().catch(() => {}); } catch { /* Never replace the verification result. */ }
    try { reader?.releaseLock(); } catch { /* Cleanup must not replace the verification result. */ }
  }
}

export async function verifyActiveWorkerDeployment({
  accountId, apiToken, workerName, expectedVersion, discoverVersion = false,
  fetchImpl = globalThis.fetch, timeoutMs = TRIP_STORAGE_NETWORK_TIMEOUT_MS,
}) {
  const failure = () => new Error('TRIP_STORAGE_WORKER_DEPLOYMENT_UNVERIFIED');
  const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
  if (typeof accountId !== 'string' || !/^[a-f0-9]{32}$/i.test(accountId) || typeof apiToken !== 'string' || !apiToken.trim()
    || workerName !== 'ravradar-trip-gateway' || typeof discoverVersion !== 'boolean'
    || (discoverVersion ? expectedVersion !== undefined : (typeof expectedVersion !== 'string' || !uuid.test(expectedVersion)))
    || typeof fetchImpl !== 'function' || !Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > TRIP_STORAGE_NETWORK_TIMEOUT_MS) throw failure();
  const body = await readWorkerMetadata(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/workers/scripts/${workerName}/deployments?page=1&per_page=1`,
    { apiToken, fetchImpl, timeoutMs }, failure);
  try {
    const deployments = body?.result?.deployments;
    const info = body?.result_info;
    if (body?.success !== true || !body.result || typeof body.result !== 'object' || Array.isArray(body.result)
      || !Array.isArray(deployments) || deployments.length !== 1
      || (info !== undefined && (!info || typeof info !== 'object' || Array.isArray(info)
        || (info.page !== undefined && info.page !== 1)
        || (info.per_page !== undefined && info.per_page !== 1)
        || (info.count !== undefined && info.count !== 1)))) throw failure();
    const current = deployments[0], versions = current?.versions;
    if (!current || typeof current !== 'object' || Array.isArray(current) || typeof current.id !== 'string' || !uuid.test(current.id)
      || current.strategy !== 'percentage' || !Array.isArray(versions) || versions.length !== 1
      || !versions[0] || typeof versions[0] !== 'object' || Array.isArray(versions[0])
      || versions[0].percentage !== 100 || typeof versions[0].version_id !== 'string'
      || !uuid.test(versions[0].version_id) || (!discoverVersion && versions[0].version_id.toLowerCase() !== expectedVersion.toLowerCase())) throw failure();
    return { deploymentId: current.id, versionId: versions[0].version_id };
  } catch { throw failure(); }
}

export async function verifyExistingWorkerBindings({
  accountId, apiToken, workerName, expectedVersion, expectedBindings, expectedPlainTextBindings,
  allowUnsetAggregateOff = false, requireUnheld = false,
  fetchImpl = globalThis.fetch, timeoutMs = TRIP_STORAGE_NETWORK_TIMEOUT_MS,
}) {
  const failure = () => new Error('TRIP_STORAGE_WORKER_BINDINGS_UNVERIFIED');
  const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  if (expectedPlainTextBindings !== undefined
    && (!object(expectedPlainTextBindings) || Object.keys(expectedPlainTextBindings).join(',') !== 'TRIP_AGGREGATE_ENABLED'
      || !['false', 'true'].includes(expectedPlainTextBindings.TRIP_AGGREGATE_ENABLED))) throw failure();
  if (typeof allowUnsetAggregateOff !== 'boolean'
    || (allowUnsetAggregateOff && (!uuid.test(expectedVersion ?? '')
      || expectedPlainTextBindings?.TRIP_AGGREGATE_ENABLED !== 'false'))) throw failure();
  if (typeof requireUnheld !== 'boolean' || !Array.isArray(expectedBindings) || expectedBindings.length !== 10
    || expectedBindings.some((row, index) => !object(row) || row.binding !== `TRIP_DB_${index}`
      || row.database_name !== `ravradar-trips-${index}` || typeof row.database_id !== 'string' || !uuid.test(row.database_id))
    || new Set(expectedBindings.map(row => row.database_id.toLowerCase())).size !== 10) throw failure();
  try {
    const options = { accountId, apiToken, workerName, fetchImpl, timeoutMs };
    const current = await verifyActiveWorkerDeployment({ ...options, expectedVersion, discoverVersion: expectedVersion === undefined });
    const body = await readWorkerMetadata(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/workers/scripts/${workerName}/versions/${current.versionId}`,
      { apiToken, fetchImpl, timeoutMs }, failure);
    const result = body?.result, bindings = result?.resources?.bindings;
    // Exact wrangler@4.28.1 ApiVersion.resources.bindings: WorkerMetadataBinding[].
    // D1 metadata uses type/name/id, not the different current-settings schema.
    if (body?.success !== true || !object(result) || result.id !== current.versionId
      || !object(result.resources) || !Array.isArray(bindings) || bindings.length > 100
      || bindings.some(row => !object(row) || typeof row.name !== 'string' || typeof row.type !== 'string')
      || new Set(bindings.map(row => row.name)).size !== bindings.length) throw failure();
    const d1 = bindings.filter(row => row.type === 'd1');
    if (d1.length !== 10 || expectedBindings.some(expected => {
      const row = d1.find(binding => binding.name === expected.binding);
      return !row || typeof row.id !== 'string' || row.id.toLowerCase() !== expected.database_id.toLowerCase();
    })) throw failure();
    if (requireUnheld && bindings.some(row => row.name === 'TRIP_RESTORE_HOLD')) throw failure();
    const setting = bindings.find(row => row.name === 'TRIP_AGGREGATE_ENABLED');
    const aggregateSetting = !setting ? null
      : setting.type === 'plain_text' && ['true', 'false'].includes(setting.text) ? setting.text : 'unverified';
    if (expectedPlainTextBindings !== undefined
      && aggregateSetting !== expectedPlainTextBindings.TRIP_AGGREGATE_ENABLED
      && !(allowUnsetAggregateOff && aggregateSetting === null)) throw failure();
    const after = await verifyActiveWorkerDeployment({ ...options, expectedVersion: current.versionId });
    if (after.deploymentId !== current.deploymentId) throw failure();
    // Do not retain settings, author, annotations or unrelated/secret bindings.
    return { ...current, aggregateSetting,
      bindings: expectedBindings.map(row => ({ binding: row.binding, database_name: row.database_name, database_id: row.database_id })) };
  } catch { throw failure(); }
}



async function main() {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--before-replace') {
    const configPath = process.env.TRIP_WRANGLER_CONFIG_PATH;
    const configuration = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    const { aggregateSetting } = await verifyExistingWorkerBindings({
      accountId: process.env.CLOUDFLARE_ACCOUNT_ID, apiToken: process.env.CLOUDFLARE_API_TOKEN,
      workerName: configuration.name, expectedBindings: configuration.d1_databases, requireUnheld: true,
    });
    const configured = configuration.vars?.TRIP_AGGREGATE_ENABLED;
    if (aggregateSetting === 'unverified' || (configured !== undefined && configured !== aggregateSetting)) {
      throw new Error('TRIP_STORAGE_WORKER_AGGREGATE_SETTING_UNVERIFIED');
    }
    if (aggregateSetting !== null && configured === undefined) {
      // Wrangler replaces plain-text variables. Keep the verified setting on ordinary repairs.
      configuration.vars = { ...configuration.vars, TRIP_AGGREGATE_ENABLED: aggregateSetting };
      fs.writeFileSync(configPath, JSON.stringify(configuration, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 });
    }
    return;
  }
  if (args.length !== 0) throw new Error('TRIP_STORAGE_WORKER_VERIFY_ARGUMENTS_INVALID');
  const gatewayUrl = normalizeCloudflareGatewayUrl(process.env.CLOUDFLARE_TRIP_GATEWAY_URL || '');
  const sharedSecret = process.env.TRIP_GATEWAY_SHARED_SECRET || '';
  if (sharedSecret.length < 32) throw new Error('Worker-verifikationens delte hemmelighed mangler.');

  const preUpgrade = process.env.TRIP_STORAGE_UPGRADE_PREFLIGHT === '1'
    && !Object.hasOwn(process.env, 'EXPECTED_TRIP_WORKER_VERSION');
  const health = await waitForWorkerHealth({ gatewayUrl, preUpgrade });
  if (health.verified !== true) {
    throw new Error('Workerens offentlige, datasikre health-kontrakt fejlede efter afgrænset udbredelsesventetid.');
  }

  await runWorkerCountReadProbe({
    gatewayUrl,
    probeKind: WORKER_COUNT_UNSIGNED_PROBE_KIND,
  });
  const count = await runWorkerCountReadProbe({
    gatewayUrl,
    sharedSecret,
    probeKind: WORKER_COUNT_SIGNED_PROBE_KIND,
  });
  if (Object.hasOwn(process.env, 'EXPECTED_TRIP_WORKER_VERSION')) {
    let configuration;
    try { configuration = JSON.parse(fs.readFileSync(process.env.TRIP_WRANGLER_CONFIG_PATH, 'utf8')); }
    catch { throw new Error('TRIP_STORAGE_WORKER_DEPLOYMENT_UNVERIFIED'); }
    const requireUnheld = process.env.TRIP_STORAGE_REQUIRE_UNHELD_BINDINGS === '1';
    const aggregateSetting = configuration?.vars?.TRIP_AGGREGATE_ENABLED;
    const expectedPlainTextBindings = aggregateSetting === undefined
      ? undefined : { TRIP_AGGREGATE_ENABLED: aggregateSetting };
    const verify = requireUnheld || process.env.TRIP_STORAGE_OWNER_EXPORT_UPGRADE === '1' || expectedPlainTextBindings
      ? verifyExistingWorkerBindings : verifyActiveWorkerDeployment;
    await verify({
      expectedBindings: configuration?.d1_databases, requireUnheld, expectedPlainTextBindings,
      accountId: process.env.CLOUDFLARE_ACCOUNT_ID, apiToken: process.env.CLOUDFLARE_API_TOKEN,
      workerName: configuration?.name, expectedVersion: process.env.EXPECTED_TRIP_WORKER_VERSION,
    });
  }
  console.log(`Cloudflare-gatewayen er grøn: privat HMAC-grænse, 10 shards og ${count.tripCount} samlede poster.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
