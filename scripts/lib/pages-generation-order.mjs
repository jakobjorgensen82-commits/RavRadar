import crypto from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { sha256CanonicalJson } from '../ravscore-operational-pages-recovery.mjs';

const hash = text => crypto.createHash('sha256').update(text).digest('hex');
const transientManifestStatuses = new Set([408, 429, 500, 502, 503, 504, 522, 524]);

async function readBoundedPublicManifestBytes(response, maxBytes) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error('Public manifest response has no readable body');
  const chunks = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error('Public manifest exceeds generation admission bound');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, total);
}

export async function readBoundedPublicManifest(response, maxBytes = 1024 * 1024) {
  const bytes = await readBoundedPublicManifestBytes(response, maxBytes);
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

// These cache keys address the same decoded path. Apply them only after a real
// empty response, never to recover from invalid bytes or an older generation.
export function nextPublicPagesEmptyRead(url, request, emptyReads, observationKey = 'ravscore-observation') {
  if (emptyReads === 0) {
    return { url: String(url), request: { ...request, headers: {
      ...request.headers, 'accept-encoding': 'identity', connection: 'close',
    } } };
  }
  const refreshed = new URL(url);
  const extension = refreshed.pathname.match(/\.(json|geojson|gz|html|js)$/)?.[1];
  if (!extension && emptyReads === 2) return null;
  if (extension) {
    const alias = emptyReads === 1 ? '%2e' + extension
      : '.' + Array.from(extension, letter => '%' + letter.charCodeAt(0).toString(16)).join('');
    refreshed.pathname = refreshed.pathname.slice(0, -extension.length - 1) + alias;
  }
  const nonce = refreshed.searchParams.get(observationKey);
  refreshed.searchParams.set(observationKey, nonce + '-empty'.repeat(emptyReads));
  return { url: refreshed.toString(), request };
}

export async function fetchBoundedPublicManifestBytes(url, {
  fetchImpl = globalThis.fetch, signal = AbortSignal.timeout(30_000),
  maxBytes = 1024 * 1024, observationKey = 'ravscore-observation', retryTransientStatus = false,
} = {}) {
  const canonical = new URL(url);
  if (canonical.protocol !== 'https:' || canonical.username || canonical.password
    || canonical.hash || !canonical.pathname.endsWith('/data/live/manifest.json')) {
    throw new Error('Public generation manifest URL is invalid');
  }
  let next = { url: canonical.toString(), request: {
    redirect: 'error', cache: 'no-store', signal,
    headers: { accept: 'application/json', 'Cache-Control': 'no-cache' },
  } };
  let transientRetries = 0;
  let emptyReads = 0;
  while (true) {
    const response = await fetchImpl(next.url, next.request);
    if (response.status !== 200 || response.redirected) {
      await response.body?.cancel();
      if (retryTransientStatus && !response.redirected && transientRetries < 3
        && transientManifestStatuses.has(response.status)) {
        await delay(1000 * 2 ** transientRetries, undefined, { signal });
        transientRetries += 1;
        continue;
      }
      throw new Error(`Public generation could not be observed (${response.status})`);
    }
    const bytes = response.body === null ? Buffer.alloc(0) : await readBoundedPublicManifestBytes(response, maxBytes);
    if (bytes.length > 0) return bytes;
    if (emptyReads === 3) break;
    next = nextPublicPagesEmptyRead(canonical, next.request, emptyReads, observationKey);
    emptyReads += 1;
  }
  throw new Error('Public generation manifest remained empty after bounded Pages observations');
}

export async function fetchBoundedPublicManifest(url, options) {
  const bytes = await fetchBoundedPublicManifestBytes(url, options);
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

function reference(manifest) {
  const value = manifest?.productionReferenceAt;
  if (manifest?.complete !== true || manifest?.zoneCount !== 210
    || typeof manifest?.datasetId !== 'string' || !manifest.datasetId
    || !/^\d{4}-\d\d-\d\dT\d\d:00:00(?:\.000)?Z$/.test(value ?? '')
    || !Number.isFinite(Date.parse(value))) throw new Error('Invalid public generation identity');
  return Date.parse(value);
}

// Admission is performed while the caller owns the shared production lock,
// before durable begin and again directly before Pages, never after publication.
export function assertMonotonicPagesGeneration({ targetText, publicText, reuseReport = null,
  recoverySourceSha256 = null }) {
  const target = JSON.parse(targetText), current = JSON.parse(publicText);
  const nextTime = reference(target), priorTime = reference(current);
  if (nextTime < priorTime) throw new Error('Pages target is older than the public weather generation');
  if (recoverySourceSha256 !== null) {
    if (!/^[a-f0-9]{64}$/.test(recoverySourceSha256)
      || (sha256CanonicalJson(current) !== recoverySourceSha256
        && sha256CanonicalJson(current) !== sha256CanonicalJson(target))) {
      throw new Error('Recovery no longer has its sealed public predecessor or target');
    }
    return 'EXACT_RECOVERY_GENERATION';
  }
  if (reuseReport) {
    if (reuseReport.sourcePublicManifestSha256 !== hash(publicText)
      || reuseReport.generatedPublicManifestSha256 !== hash(targetText)
      || reuseReport.sourceDatasetId !== current.datasetId
      || reuseReport.datasetId !== target.datasetId
      || reuseReport.productionReferenceAt !== target.productionReferenceAt
      || reuseReport.providerRequestsPerformed !== false
      || reuseReport.privatePayloadIncluded !== false) {
      throw new Error('Pages reuse no longer has its exact public predecessor');
    }
    if (nextTime === priorTime && reuseReport.publicRuntimeAdvanced !== false) {
      throw new Error('Saved weather must advance the production hour');
    }
    return 'EXACT_REUSE_PREDECESSOR';
  }
  if (nextTime === priorTime) {
    const nextGenerated = Date.parse(target.generatedAt), priorGenerated = Date.parse(current.generatedAt);
    if (!Number.isFinite(nextGenerated) || !Number.isFinite(priorGenerated)
      || nextGenerated <= priorGenerated || target.datasetId === current.datasetId) {
      throw new Error('Same-hour weather must be a strictly newer generation; code-only needs exact reuse proof');
    }
  }
  return 'FORWARD_WEATHER_GENERATION';
}
