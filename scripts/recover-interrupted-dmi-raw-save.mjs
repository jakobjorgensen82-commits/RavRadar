import {mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {downloadRawRotationReceipt, readInterruptedRawSaveIntentOnce, readRecoveredRawReadbackOnce}
  from './find-raw-rotation-artifact.mjs';
import {readRawCacheContentIdentity} from './lib/raw-cache-content-identity.mjs';
import {isMainRawCache} from './lib/github-actions-cache-stock.mjs';
import {rawCacheMatchesSaveIntent} from './lib/raw-cache-save-intent.mjs';

const REPO = 'jakobjorgensen82-commits/RavRadar';
const SHA40 = /^[a-f0-9]{40}$/;
const SHA256 = /^[a-f0-9]{64}$/;
const parse = ({bytes}) => JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes));

function recoveredReceipt(cache, saved, adopter, coverageSha256) {
  return {
    schemaVersion: 1,
    kind: 'DMI_RAW_SAVE_READBACK',
    cache: {id: cache.id, key: cache.key, version: cache.version, bytes: cache.size_in_bytes},
    origin: {
      runId: saved.runId,
      head: saved.head,
      intentId: saved.artifactId,
      intentDigest: saved.digest,
    },
    adopter: {runId: adopter.runId, head: adopter.head},
    coverageSha256,
    content: saved.intent.content,
  };
}

export function createInterruptedRawSaveReader({repositoryId, getJson, token, local, fetchImpl = fetch, python, now}) {
  // This reader is used only when the normal successful-save receipt is missing.
  // Each rotation still has to recheck the complete inventory, owner and readers.
  return async (cache, localCoverage) => {
    if (!isMainRawCache(cache) || !Number.isSafeInteger(cache.id) || cache.id < 1
        || !SHA256.test(cache.version ?? '')) return null;
    const [runId, attempt] = cache.key.split('-').slice(-2).map(Number);
    if (!Number.isSafeInteger(runId) || runId < 1 || attempt !== 1) return null;
    const recovered = await readRecoveredRawReadbackOnce({repositoryId, cacheId: cache.id, getJson, now});
    if (recovered.status !== 'FOUND' && (!localCoverage || !local || recovered.status !== 'ABSENT')) return null;

    const previous = await getJson(`/repos/${REPO}/actions/runs/${runId}/attempts/1`);
    const head = previous?.head_sha;
    if (!SHA40.test(head ?? '')) return null;
    const observed = await readInterruptedRawSaveIntentOnce({repositoryId, runId, attempt, head, getJson, now});
    if (observed.status !== 'FOUND') return null;
    const intent = parse(await downloadRawRotationReceipt({kind: 'save-intent',
      artifactId: observed.artifactId, digest: observed.digest, token, fetchImpl, python}));
    const saved = {...observed, runId, head, intent};
    if (!rawCacheMatchesSaveIntent({intent, cache, producer: saved, content: intent?.content})) return null;

    if (recovered.status === 'FOUND') {
      if (recovered.runId <= runId || !(recovered.runStartedAt >= observed.runEndedAt)) return null;
      const readback = parse(await downloadRawRotationReceipt({kind: 'save-readback',
        artifactId: recovered.artifactId, digest: recovered.digest, token, fetchImpl, python}));
      if (!SHA256.test(readback?.coverageSha256 ?? '')
          || !isDeepStrictEqual(readback, recoveredReceipt(cache, saved, recovered, readback.coverageSha256))) return null;
    } else {
      const {cachePath, temp, scope, matchedKey} = local;
      if (matchedKey !== cache.key || Number(scope.runId) <= runId
          || !SHA256.test(localCoverage.privateProofSha256 ?? '')) return null;
      const live = await getJson(`/repos/${REPO}/actions/runs/${scope.runId}/attempts/1`);
      if (live?.id !== Number(scope.runId) || live.head_sha !== scope.sourceHead || live.status !== 'in_progress'
          || !(Date.parse(live.run_started_at) >= observed.runEndedAt)) return null;
      const restoredContent = await readRawCacheContentIdentity(cachePath);
      if (!rawCacheMatchesSaveIntent({intent, cache, producer: saved, content: restoredContent})) return null;
      const receipt = recoveredReceipt(cache, saved, {
        runId: Number(scope.runId), head: scope.sourceHead,
      }, localCoverage.privateProofSha256);
      const output = path.join(temp, 'ravradar-dmi-raw-save-readback');
      await mkdir(output, {mode: 0o700});
      await writeFile(path.join(output, 'readback.json'), JSON.stringify(receipt), {mode: 0o600, flag: 'wx'});
      local.onNewReadback(cache.id);
    }

    return {id: cache.id, key: cache.key, ref: cache.ref, version: cache.version};
  };
}
