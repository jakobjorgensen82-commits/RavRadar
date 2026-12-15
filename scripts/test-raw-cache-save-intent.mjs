import assert from 'node:assert/strict';
import test from 'node:test';
import {makeRawCacheSaveIntent, rawCacheMatchesSaveIntent} from './lib/raw-cache-save-intent.mjs';

const head = 'a'.repeat(40);
const key = 'dmi-grib-v4-Linux-2026-W51-1234-1';
const content = {sha256: 'b'.repeat(64), memberCount: 1512, bytes: 3_690_000_000};
const cache = {id: 4567, key, ref: 'refs/heads/main', version: 'c'.repeat(64),
  size_in_bytes: 2_500_000_000, created_at: '2026-12-15T13:02:21Z'};
const producer = {runId: 1234, head,
  saveStartedAt: Date.parse('2026-12-15T13:02:00Z'), saveEndedAt: Date.parse('2026-12-15T13:03:00Z')};
const intent = makeRawCacheSaveIntent({runId: producer.runId, head, key, budget: 3_000_000_000, identity: content});

test('one interrupted RAW save can be admitted only for the same measured input and exact cache', () => {
  const context = {intent, cache, producer, content};
  assert.equal(rawCacheMatchesSaveIntent(context), true);

  for (const patch of [
    {intent: {...intent, attempt: 2}},
    {cache: {...cache, size_in_bytes: intent.budget + 1}},
    {cache: {...cache, key: key.replace('-1234-', '-1235-')}},
    {cache: {...cache, ref: 'refs/heads/other'}},
    {cache: {...cache, created_at: '2026-12-15T13:03:30Z'}},
    {producer: {...producer, head: 'd'.repeat(40)}},
    {content: {...content, sha256: 'e'.repeat(64)}},
    {content: {...content, bytes: content.bytes - 1}},
    {content: {...content, memberCount: content.memberCount - 1}},
  ]) assert.equal(rawCacheMatchesSaveIntent({...context, ...patch}), false);
});

test('a producer cannot sign a different attempt or relax the RAW placement limits', () => {
  const input = {runId: producer.runId, head, key, budget: 3_000_000_000, identity: content};
  for (const patch of [
    {key: key.replace(/-1$/, '-2')},
    {budget: 9_000_000_001},
    {identity: {...content, memberCount: 4098}},
  ]) assert.throws(() => makeRawCacheSaveIntent({...input, ...patch}), /DMI_RAW_SAVE_INTENT_SCOPE/);
});
