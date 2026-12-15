import {isRawCacheKey} from './github-actions-cache-stock.mjs';

const SHA40 = /^[a-f0-9]{40}$/;
const SHA256 = /^[a-f0-9]{64}$/;
const MAX_COMPRESSED_BYTES = 9_000_000_000;
const MAX_RAW_MEMBERS = 4097;

function isPositiveInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

export function makeRawCacheSaveIntent({runId, head, key, budget, identity}) {
  if (!isPositiveInteger(runId) || !SHA40.test(head ?? '') || !isRawCacheKey(key)
      || !key.endsWith(`-${runId}-1`) || !isPositiveInteger(budget) || budget > MAX_COMPRESSED_BYTES
      || !identity || !SHA256.test(identity.sha256 ?? '') || !isPositiveInteger(identity.bytes)
      || !isPositiveInteger(identity.memberCount) || identity.memberCount > MAX_RAW_MEMBERS) {
    throw new Error('DMI_RAW_SAVE_INTENT_SCOPE');
  }
  return {
    schemaVersion: 1,
    kind: 'DMI_RAW_SAVE_INTENT',
    runId,
    attempt: 1,
    head,
    key,
    budget,
    content: {sha256: identity.sha256, memberCount: identity.memberCount, bytes: identity.bytes},
  };
}

// A producer's intent does not prove a cache was uploaded. The receiver still
// needs the authenticated producer's save window and actual identical bytes.
export function rawCacheMatchesSaveIntent({intent, cache, producer, content}) {
  try {
    if (!intent || !cache || !producer || !content) return false;
    const expected = makeRawCacheSaveIntent({
      runId: producer.runId,
      head: producer.head,
      key: cache.key,
      budget: intent.budget,
      identity: content,
    });
    const createdAt = Date.parse(cache.created_at);
    return intent.schemaVersion === expected.schemaVersion && intent.kind === expected.kind
      && intent.runId === expected.runId && intent.attempt === expected.attempt && intent.head === expected.head
      && intent.key === expected.key && Object.keys(intent).length === Object.keys(expected).length
      && intent.content && Object.keys(intent.content).length === 3
      && intent.content.sha256 === expected.content.sha256 && intent.content.memberCount === expected.content.memberCount
      && intent.content.bytes === expected.content.bytes
      && cache.ref === 'refs/heads/main' && isPositiveInteger(cache.id) && SHA256.test(cache.version ?? '')
      && isPositiveInteger(cache.size_in_bytes) && cache.size_in_bytes <= expected.budget
      && Number.isFinite(producer.saveStartedAt) && Number.isFinite(producer.saveEndedAt)
      && producer.saveStartedAt - 1000 <= createdAt && createdAt <= producer.saveEndedAt + 2000;
  } catch {
    return false;
  }
}
