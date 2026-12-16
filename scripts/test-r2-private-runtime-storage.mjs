import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createR2PrivateRuntimeStorage } from './lib/r2-private-runtime-storage.mjs';
import { createR2PrivateReadDenialStorage } from './lib/r2-private-read-denial-storage.mjs';
import { createLegacyCompactProgressR2, readCompactProgressArchiveReservationBytes,
  retireLegacyCompactProgressArchives } from './lib/operational-evidence-r2-slots.mjs';
import { COMPACT_429_ARCHIVE, COMPACT_462_ARCHIVE, LEGACY_COMPACT_PROGRESS_CIPHER_BYTES, LEGACY_COMPACT_PROGRESS_KEY,
  readSealedLegacyCompactProgress,
  legacyCompactProgressNeedsCompletion, legacyCompactProgressReservedBytes, preserveLegacyCompactProgress }
  from './lib/legacy-compact-weather-progress.mjs';
import { createPrivateWeatherPublicationStorage, assertPrivateWeatherPublicationPolicy,
  PRIVATE_WEATHER_PUBLICATION_POLICY, assertPrivateWeatherPublicationBackend,
  privateWeatherPublicationArguments } from './publish-private-weather-runtime.mjs';

import { PROTECTED_PRIVATE_RUNTIME_POLICY } from './protected-private-production-runtime.mjs';

const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const objects = new Map();
const calls = [];
const accountId = 'a'.repeat(32);
const bucketId = 'ravradar-private-production-runtime';
const object = Buffer.from('exact private runtime test bytes');
const digest = sha256(object);
const objectPath = `bundles/sha256/${digest}/part-000-${digest}.json.gz.part`;
const legacyPath = 'operational-evidence/compact-progress-preservation/v1';
const missingObject = () => new Response('<Error><Code>NoSuchKey</Code></Error>',
  { status: 404, headers: { 'content-type': 'application/xml' } });

function listing() {
  const entries = [...objects].map(([key, bytes]) =>
    `<Contents><Key>${key}</Key><Size>${bytes.length}</Size></Contents>`).join('');
  return `<?xml version="1.0"?><ListBucketResult><KeyCount>${objects.size}</KeyCount>`
    + `${entries}<IsTruncated>false</IsTruncated></ListBucketResult>`;
}

async function fakeFetch(url, options = {}) {
  const address = new URL(url);
  const method = options.method ?? 'GET';
  const headers = new Headers(options.headers);
  calls.push({ address, method, headers });
  assert.equal(address.host, `${accountId}.eu.r2.cloudflarestorage.com`);
  const signed = headers.has('authorization');
  if (signed) {
    assert.match(headers.get('authorization'),
      /^AWS4-HMAC-SHA256 Credential=synthetic-id\/[0-9]{8}\/auto\/s3\/aws4_request, SignedHeaders=.*?, Signature=[0-9a-f]{64}$/);
    assert.match(headers.get('x-amz-content-sha256'), /^[0-9a-f]{64}$/);
  }
  if (method === 'HEAD' && address.pathname === `/${bucketId}`) {
    return new Response(null, { status: 200 });
  }
  if (address.searchParams.get('list-type') === '2') {
    return new Response(listing(), { status: 200 });
  }
  const key = decodeURIComponent(address.pathname.slice(`/${bucketId}/`.length));
  if (!signed) return new Response('', { status: 403 });
  if (method === 'HEAD') {
    return new Response(null, { status: objects.has(key) ? 200 : 404 });
  }
  if (method === 'PUT') {
    assert.equal(headers.get('if-none-match'), '*');
    if (objects.has(key)) return new Response('', { status: 412 });
    objects.set(key, Buffer.from(options.body));
    return new Response('', { status: 200 });
  }
  if (method === 'DELETE') {
    objects.delete(key);
    return new Response(null, { status: 204 });
  }
  if (method === 'GET' && objects.has(key)) {
    const bytes = objects.get(key);
    return new Response(bytes, {
      status: 200, headers: { 'content-length': String(bytes.length) },
    });
  }
  return new Response('', { status: 404 });
}

const client = createR2PrivateRuntimeStorage({
  accountId,
  accessKeyId: 'synthetic-id',
  secretAccessKey: 'synthetic-secret',
  bucketId,
  maximumObjectBytes: 50,
  bucketCeilingBytes: 100,
  fetchImpl: fakeFetch,
  now: () => new Date('2026-09-26T00:00:00.000Z'),
  delayImpl: async () => {},
});
await client.ensurePrivateBucket();
assert.deepEqual(await client.bucketUsage(), { usedBytes: 0, objectCount: 0 });
assert.deepEqual(await client.uploadImmutable(objectPath, object), { created: true });
assert.equal((await client.download(objectPath)).equals(object), true);
assert.deepEqual(await client.uploadImmutable(objectPath, object),
  { created: false, alreadyExists: true });
assert.equal(await client.anonymousStatus(objectPath), 403);
assert.deepEqual(await client.bucketUsage(), {
  usedBytes: object.length, objectCount: 1,
});
assert.equal(calls.some(call => call.method === 'GET'
  && call.headers.get('range') === 'bytes=0-0'
  && !call.headers.has('authorization')), true);
await assert.rejects(client.uploadImmutable('../escape', object), /object path is invalid/);
await assert.rejects(client.uploadImmutable(objectPath, Buffer.alloc(51)), /object bound/);
await client.removeExact(objectPath);
assert.deepEqual(await client.bucketUsage(), { usedBytes: 0, objectCount: 0 });

const fullBucketClient = createR2PrivateRuntimeStorage({
  accountId,
  accessKeyId: 'synthetic-id',
  secretAccessKey: 'synthetic-secret',
  bucketId,
  maximumObjectBytes: 50,
  bucketCeilingBytes: 50,
  fetchImpl: async (url, options) => {
    if (options.method === 'HEAD') return new Response(null, { status: 404 });
    if (options.method === 'GET' && new URL(url).searchParams.has('list-type')) {
      return new Response('<?xml version="1.0"?><ListBucketResult>'
        + '<Contents><Key>existing</Key><Size>49</Size></Contents>'
        + '<KeyCount>1</KeyCount><IsTruncated>false</IsTruncated></ListBucketResult>');
    }
    throw new Error('a full bucket must not reach the upload');
  },
  now: () => new Date('2026-09-26T00:00:00.000Z'),
});
await assert.rejects(fullBucketClient.uploadImmutable(objectPath, object), /safety ceiling/);

let interruptedReadCount = 0;
const interruptedClient = createR2PrivateRuntimeStorage({
  accountId,
  accessKeyId: 'synthetic-id',
  secretAccessKey: 'synthetic-secret',
  bucketId,
  maximumObjectBytes: 50,
  bucketCeilingBytes: 100,
  fetchImpl: async () => {
    interruptedReadCount += 1;
    if (interruptedReadCount === 1) {
      return new Response(new ReadableStream({
        start(controller) {
          controller.enqueue(new Uint8Array([1]));
          controller.error(new Error('synthetic interrupted R2 body'));
        },
      }), { status: 200 });
    }
    return new Response(object, { status: 200 });
  },
  now: () => new Date('2026-09-26T00:00:00.000Z'),
  delayImpl: async () => {},
});
assert.equal((await interruptedClient.download(objectPath)).equals(object), true);
assert.equal(interruptedReadCount, 2);
// Actual bounded R2 error-envelope shape; contains no object bytes or account data.
const authorizationXml = '<?xml version="1.0" encoding="UTF-8"?><Error><Code>InvalidArgument</Code><Message>Authorization</Message></Error>';
async function probeDenial({status=400,body=Buffer.from(authorizationXml),headers={'content-type':'application/xml'},legacy=false}={}) {
  let requests=0,pulls=0,cancels=0,delays=0;
  const storage=createR2PrivateReadDenialStorage({accountId,accessKeyId:'synthetic-id',secretAccessKey:'synthetic-secret',bucketId,
    maximumObjectBytes:50,bucketCeilingBytes:100,delayImpl:async()=>{delays++;},fetchImpl:async(url,options)=>{
      requests++;assert.equal(options.method,'GET');assert.equal(options.redirect,'manual');
      assert.equal(new Headers(options.headers).get('range'),'bytes=0-0');assert.equal(new Headers(options.headers).has('authorization'),false);
      assert.equal(new URL(url).pathname,`/${bucketId}/${objectPath}`);
      let sent=false;const stream=new ReadableStream({pull(controller){pulls++;if(!sent){sent=true;controller.enqueue(body);}else controller.close();},cancel(){cancels++;}},{highWaterMark:0});
      return new Response(stream,{status,headers});
    }});
  const result=legacy?await storage.anonymousStatus(objectPath):await storage.anonymousReadDenial(objectPath);
  return{result,requests,pulls,cancels,delays};
}
assert.equal(Buffer.byteLength(authorizationXml),113);
const qualified=await probeDenial();assert.deepEqual(qualified.result,{kind:'R2_ANONYMOUS_READ_DENIAL_V1',httpStatus:400,denied:true,reason:'R2_S3_AUTHORIZATION_REQUIRED'});
const legacy400=await probeDenial({legacy:true});assert.equal(legacy400.result,400);assert.equal(legacy400.pulls,0);assert.equal(legacy400.cancels,1);
for(const status of [401,403,404]){const p=await probeDenial({status});assert.equal(p.result.denied,true);assert.equal(p.result.httpStatus,status);assert.equal(p.pulls,0);assert.equal(p.cancels,1);}
for(const status of [200,206,302,500,503]){const p=await probeDenial({status});assert.equal(p.result.denied,false);assert.equal(p.result.httpStatus,status);assert.equal(p.pulls,0);assert.equal(p.cancels,status===503?2:1);assert.equal(p.requests,status===503?2:1);assert.equal(p.delays,status===503?1:0);}
for(const body of [
  authorizationXml.replace('Authorization','Other'),authorizationXml.replace('</Error>','<Extra/></Error>'),
  authorizationXml.replace('<Message>','<Code>InvalidArgument</Code><Message>'),
  '<!DOCTYPE Error [<!ENTITY x "Authorization">]><Error><Code>InvalidArgument</Code><Message>&x;</Message></Error>',
  authorizationXml+'garbage',Buffer.from([0xff]),Buffer.alloc(4097,32),
  '\ufeff'+authorizationXml,authorizationXml.replace('<Code>','\u00a0<Code>'),
]){const p=await probeDenial({body:Buffer.isBuffer(body)?body:Buffer.from(body)});assert.equal(p.result.denied,false);assert.equal(p.result.httpStatus,400);}
for(const headers of [{'content-type':'text/plain'},{'content-type':'application/xml','content-length':'4097'}]){const p=await probeDenial({headers});assert.equal(p.result.denied,false);assert.equal(p.pulls,0);assert.equal(p.cancels,1);}
console.log('Private EU R2 object, immutability, typed bounded read denial, legacy status and quota ceiling: passed.');

test('weather publication has one internal weather-only budget and no override route', () => {
  assert.deepEqual(PRIVATE_WEATHER_PUBLICATION_POLICY, { bucketCeilingBytes: 2_800_000_000, reserveBytes: 100_000_000 });
  assert(Object.isFrozen(PRIVATE_WEATHER_PUBLICATION_POLICY));
  for (const policy of [null, {}, { bucketCeilingBytes: null, reserveBytes: 100_000_000 },
    { bucketCeilingBytes: 2_800_000_000.5, reserveBytes: 100_000_000 },
    { bucketCeilingBytes: 3_000_000_001, reserveBytes: 100_000_000 },
    { bucketCeilingBytes: 400_000_000, reserveBytes: 100_000_000 },
    { bucketCeilingBytes: 2_800_000_000, reserveBytes: -1 },
    { ...PRIVATE_WEATHER_PUBLICATION_POLICY, extra: true }]) {
    assert.throws(() => assertPrivateWeatherPublicationPolicy(policy), { code: 'PRIVATE_WEATHER_PUBLICATION_POLICY_INVALID' });
  }
  for (const key of ['bucketCeilingBytes', 'bucketId', 'maximumObjectBytes', 'policy']) {
    assert.throws(() => createPrivateWeatherPublicationStorage({ [key]: 'override' }),
      { code: 'PRIVATE_WEATHER_PUBLICATION_OPTION_INVALID' });
  }
  for (const backend of ['supabase', '', 'other', null]) assert.throws(() => assertPrivateWeatherPublicationBackend(backend),
    { code: 'PRIVATE_WEATHER_PUBLICATION_BACKEND_MISMATCH' });
  assertPrivateWeatherPublicationBackend('r2');
  const argv = ['--publish', '--private-root', '/private', '--bundle', '/private/bundle',
    '--repository-root', '/repository', '--expected', '/expected.json', '--source-head', 'a'.repeat(40)];
  const parsed = privateWeatherPublicationArguments(argv);
  assert.deepEqual(parsed, { privateRoot: '/private', bundlePath: '/private/bundle',
    repositoryRoot: '/repository', expectedPath: '/expected.json', sourceHead: 'a'.repeat(40) });
  assert.deepEqual(privateWeatherPublicationArguments([...argv, '--same-reference-migration-report', '/migration.json',
    '--same-reference-predecessor-manifest', '/predecessor.json']),
  { ...parsed, migrationReportPath: '/migration.json', predecessorManifestPath: '/predecessor.json' });
  for (const values of [[], argv.slice(0, -2), [...argv, '--source-head', 'b'.repeat(40)],
    [...argv, '--bucket-ceiling-bytes', '9000000000'], [...argv, '--same-reference-migration-report', '/migration.json']])
    assert.throws(() => privateWeatherPublicationArguments(values), { code: 'PRIVATE_WEATHER_PUBLICATION_ARGUMENT_INVALID' });
});

test('weather publication admits the whole generation before first PUT and keeps idempotent HEAD/readback', async () => {
  const make = ({ used, existing = false, loseFirstPut = false, legacyUnavailable = false, compact429Unavailable = false,
    compact462Unavailable = false }) => {
    const store = new Map(existing ? [[objectPath, object]] : []), observed = [];
    let puts = 0;
    const fetchImpl = async (url, request) => {
      const u = new URL(url), headers = new Headers(request.headers);
      assert.equal(u.host, `${accountId}.eu.r2.cloudflarestorage.com`);
      assert.equal(request.redirect, 'manual');
      observed.push({ url, request });
      if (request.method === 'GET' && u.searchParams.get('list-type') === '2') {
        const bytes = used + [...store.values()].reduce((n, value) => n + value.length, 0);
        return new Response(`<ListBucketResult><Contents><Key>preserved</Key><Size>${bytes}</Size></Contents><KeyCount>1</KeyCount><IsTruncated>false</IsTruncated></ListBucketResult>`);
      }
      const key = decodeURIComponent(u.pathname.slice(`/${bucketId}/`.length));
      if (request.method === 'GET' && key === `${legacyPath}/catalog.json`) {
        return legacyUnavailable ? new Response(null, { status: 503 }) : missingObject();
      }
      if (request.method === 'GET' && key === COMPACT_429_ARCHIVE.prefix + '/catalog.json') {
        return compact429Unavailable ? new Response(null, { status: 404 }) : missingObject();
      }
      if (request.method === 'GET' && key === COMPACT_462_ARCHIVE.prefix + '/catalog.json') {
        return compact462Unavailable ? new Response(null, { status: 404 }) : missingObject();
      }
      if (request.method === 'HEAD') return new Response(null, { status: store.has(key) ? 200 : 404 });
      if (request.method === 'PUT') {
        puts++;
        assert.equal(key, objectPath);
        assert.equal(request.body, object, 'The same caller Buffer reaches the unchanged immutable transport.');
        assert.equal(headers.get('if-none-match'), '*');
        assert.equal(headers.get('x-amz-content-sha256'), digest);
        if (store.has(key)) return new Response(null, { status: 412 });
        store.set(key, Buffer.from(request.body));
        if (loseFirstPut) throw new Error('synthetic lost PUT response after immutable commit');
        return new Response(null, { status: 200 });
      }
      if (request.method === 'GET' && store.has(key)) return new Response(store.get(key));
      throw new Error('unexpected synthetic R2 operation');
    };
    const storage = createPrivateWeatherPublicationStorage({ storageBackend: 'r2', accountId, accessKeyId: 'synthetic-id',
      secretAccessKey: 'synthetic-secret', fetchImpl, now: () => new Date('2026-11-14T00:00:00Z'), delayImpl: async () => {} });
    return { storage, observed, puts: () => puts };
  };
  for (const used of [1_734_856_529, 2_350_000_000]) {
    const probe = make({ used });
    assert.deepEqual(await probe.storage.uploadImmutable(objectPath, object), { created: true });
    assert.equal(probe.puts(), 1);
    assert.deepEqual(await probe.storage.download(objectPath), object);
    const firstPut = probe.observed.findIndex(row => row.request.method === 'PUT');
    assert.equal(probe.observed.slice(0, firstPut).filter(row => new URL(row.url).searchParams.has('list-type')).length, 2,
      'The frozen per-part check and the one whole-generation admission both precede PUT.');
    const lists = probe.observed.filter(row => new URL(row.url).searchParams.has('list-type')).length;
    assert.deepEqual(await probe.storage.uploadImmutable(objectPath, object), { created: false, alreadyExists: true });
    assert.equal(probe.observed.filter(row => new URL(row.url).searchParams.has('list-type')).length, lists);
  }
  const held = make({ used: 2_350_000_001 });
  await assert.rejects(held.storage.uploadImmutable(objectPath, object), error =>
    error.cause?.code === 'PRIVATE_WEATHER_PUBLICATION_GENERATION_CAPACITY');
  assert.equal(held.puts(), 0);
  assert.equal(held.observed.filter(row => new URL(row.url).searchParams.has('list-type')).length, 2,
    'Rejected admission is latched across the frozen adapter retry; no extra scan or PUT.');
  const unseenLegacy = make({ used: 2_350_000_000 - LEGACY_COMPACT_PROGRESS_CIPHER_BYTES + 1, legacyUnavailable: true });
  await assert.rejects(unseenLegacy.storage.uploadImmutable(objectPath, object), error =>
    error.cause?.code === 'PRIVATE_WEATHER_PUBLICATION_GENERATION_CAPACITY');
  assert.equal(unseenLegacy.puts(), 0);
  const roomForUnseenLegacy = make({ used: 2_350_000_000 - LEGACY_COMPACT_PROGRESS_CIPHER_BYTES, legacyUnavailable: true });
  assert.deepEqual(await roomForUnseenLegacy.storage.uploadImmutable(objectPath, object), { created: true });
  const unseen429 = make({ used: 2_350_000_000 - COMPACT_429_ARCHIVE.maxCipherBytes + 1, compact429Unavailable: true });
  await assert.rejects(unseen429.storage.uploadImmutable(objectPath, object), error =>
    error.cause?.code === 'PRIVATE_WEATHER_PUBLICATION_GENERATION_CAPACITY');
  assert.equal(unseen429.puts(), 0);
  const roomForUnseen429 = make({ used: 2_350_000_000 - COMPACT_429_ARCHIVE.maxCipherBytes, compact429Unavailable: true });
  assert.deepEqual(await roomForUnseen429.storage.uploadImmutable(objectPath, object), { created: true });
  const unseen462 = make({ used: 2_350_000_000 - COMPACT_462_ARCHIVE.maxCipherBytes + 1, compact462Unavailable: true });
  await assert.rejects(unseen462.storage.uploadImmutable(objectPath, object), error =>
    error.cause?.code === 'PRIVATE_WEATHER_PUBLICATION_GENERATION_CAPACITY');
  assert.equal(unseen462.puts(), 0);
  const roomForUnseen462 = make({ used: 2_350_000_000 - COMPACT_462_ARCHIVE.maxCipherBytes, compact462Unavailable: true });
  assert.deepEqual(await roomForUnseen462.storage.uploadImmutable(objectPath, object), { created: true });
  const reused = make({ used: 2_490_000_000, existing: true });
  assert.deepEqual(await reused.storage.uploadImmutable(objectPath, object), { created: false, alreadyExists: true });
  assert.deepEqual(await reused.storage.download(objectPath), object);
  assert.equal(reused.puts(), 0);
  assert.equal(reused.observed.some(row => new URL(row.url).searchParams.has('list-type')), false);
  const unknown = make({ used: 1_734_856_529, loseFirstPut: true });
  assert.deepEqual(await unknown.storage.uploadImmutable(objectPath, object), { created: false, alreadyExists: true });
  assert.deepEqual(await unknown.storage.download(objectPath), object);
  assert.equal(unknown.puts(), 2, 'Only the frozen adapter\'s existing immutable retry is retained; no outer retry.');
  assert.equal(unknown.observed.filter(row => new URL(row.url).searchParams.has('list-type')).length, 2);
});

test('exact 429 has a separate durable journal and resumes after lost PUT acknowledgement', async () => {
  const profile = COMPACT_429_ARCHIVE;
  const cipher = Buffer.from('synthetic encrypted checkpoint 429');
  const comparison = { snapshotKey: profile.snapshotKey, cipherBytes: cipher.length, cipherSha256: sha256(cipher),
    originalBaselineBundle: 'c'.repeat(64), members: profile.members };
  const oldObject = '/' + bucketId + '/' + legacyPath + '/catalog.json';
  const base = '/' + bucketId + '/' + profile.prefix + '/';
  const catalogKey = base + 'catalog.json', partKey = base + 'part-0.bin', stored = new Map();
  let puts = 0, expires = false, storageClass;
  const options = { accountId, accessKeyId: 'synthetic-id', secretAccessKey: 'synthetic-secret', async fetchImpl(url, request) {
    const key = new URL(url).pathname, headers = new Headers(request.headers);
    if (key === oldObject || key === '/' + bucketId + '/' + COMPACT_462_ARCHIVE.prefix + '/catalog.json') {
      assert.equal(request.method, 'GET');
      return missingObject();
    }
    assert.ok(key === catalogKey || key === partKey);
    if (!headers.has('authorization')) {
      assert.equal(request.method, 'GET');
      assert.equal(key, partKey);
      return new Response(null, { status: 403 });
    }
    const before = stored.get(key);
    if (request.method === 'GET') return before ? new Response(before.bytes, { headers: {
      etag: before.etag, ...(expires && key === partKey ? { 'x-amz-expiration': 'test' } : {}),
      ...(storageClass && key === partKey ? { 'x-amz-storage-class': storageClass } : {}),
    } }) : missingObject();
    assert.equal(request.method, 'PUT');
    assert.equal(headers.get(before ? 'if-match' : 'if-none-match'), before?.etag ?? '*');
    const bytes = Buffer.from(request.body);
    stored.set(key, { bytes, etag: '"' + sha256(bytes) + '"' });
    if (key === partKey) {
      assert.ok(stored.has(catalogKey), 'a durable catalogue precedes every new part');
      if (++puts === 1) throw new Error('test interrupted after accepted PUT');
    }
    return new Response(null, { status: 200 });
  } };
  const archive = createLegacyCompactProgressR2(options, profile);
  const save = reserveCapacity => preserveLegacyCompactProgress({ profile, cipher, comparison, archive, reserveCapacity });
  assert.equal(await readCompactProgressArchiveReservationBytes(options), 0);
  await assert.rejects(save(async () => { throw new Error('no room'); }), /no room/);
  assert.equal(stored.size, 0);
  await assert.rejects(save(async bytes => assert.equal(bytes, cipher.length)), /test interrupted/);
  assert.equal(await readCompactProgressArchiveReservationBytes(options), cipher.length);
  assert.equal(await readCompactProgressArchiveReservationBytes(options, profile), 0);
  assert.deepEqual(await save(() => assert.fail('known persisted part needs no second PUT')), comparison);
  assert.equal(puts, 1);
  assert.equal(await readCompactProgressArchiveReservationBytes(options), 0);
  const recovered = [];
  const sealed = await readSealedLegacyCompactProgress(archive, part => recovered.push(part), profile);
  assert.equal(sealed.cipherSha256, comparison.cipherSha256);
  assert.deepEqual(Buffer.concat(recovered), cipher);
  expires = true;
  await assert.rejects(save(() => assert.fail('an expiring part must never be replaced')), /EXPIRATION_PRESENT/);
  await assert.rejects(readSealedLegacyCompactProgress(archive, () => {}, profile), /EXPIRATION_PRESENT/);
  expires = false;
  storageClass = 'STANDARD';
  assert.equal((await readSealedLegacyCompactProgress(archive, () => {}, profile)).cipherSha256, comparison.cipherSha256);
  storageClass = 'STANDARD_IA';
  await assert.rejects(readSealedLegacyCompactProgress(archive, () => {}, profile), /STORAGE_CLASS_UNVERIFIED/);
});

test('historical compact retirement verifies parts, deletes exact keys and safely resumes', async () => {
  const profile = COMPACT_429_ARCHIVE;
  const part = Buffer.from('retired weather work in progress');
  const catalogKey = `/${bucketId}/${profile.prefix}/catalog.json`;
  const partKey = `/${bucketId}/${profile.prefix}/part-0.bin`;
  const protectedKey = `/${bucketId}/${objectPath}`;
  const catalog = Buffer.from(JSON.stringify({ schemaVersion: 1, kind: 'RAVRADAR_LEGACY_COMPACT_WEATHER_PROGRESS',
    snapshotKey: profile.snapshotKey, originalBaselineBundle: 'c'.repeat(64), members: profile.members,
    cipherBytes: part.length, cipherSha256: sha256(part), confirmedParts: 1, sealed: true,
    parts: [{ bytes: part.length, sha256: sha256(part) }] }));
  const stored = new Map([[catalogKey, catalog], [partKey, Buffer.alloc(part.length)], [protectedKey, object]]);
  const deletes = [];
  let rejectCatalogDelete = true;
  const options = { accountId, accessKeyId: 'synthetic-id', secretAccessKey: 'synthetic-secret',
    requireCurrentMain: () => { throw new Error('test main moved'); },
    async fetchImpl(url, request) {
      assert.ok(new Headers(request.headers).has('authorization'));
      const key = new URL(url).pathname;
      const bytes = stored.get(key);
      if (request.method === 'GET') return bytes ? new Response(bytes, { headers: { etag: '"same"' } }) : missingObject();
      assert.equal(request.method, 'DELETE');
      deletes.push(key);
      if (key === catalogKey && rejectCatalogDelete) return new Response(null, { status: 503 });
      stored.delete(key);
      return new Response(null, { status: 204 });
    } };
  await assert.rejects(retireLegacyCompactProgressArchives(options), /PRESERVATION_REFUSED/);
  assert.deepEqual(deletes, []);

  stored.set(partKey, part);
  await assert.rejects(retireLegacyCompactProgressArchives(options), /test main moved/);
  assert.deepEqual(deletes, []);
  options.requireCurrentMain = () => {};
  await assert.rejects(retireLegacyCompactProgressArchives(options), /DELETE_UNVERIFIED/);
  assert.deepEqual(deletes, [partKey, catalogKey]);
  assert.equal(stored.has(catalogKey), true);

  rejectCatalogDelete = false;
  assert.deepEqual(await retireLegacyCompactProgressArchives(options), {
    removedArchives: 1, removedObjects: 1, removedBytes: catalog.length,
  });
  assert.deepEqual(await retireLegacyCompactProgressArchives(options), { removedArchives: 0, removedObjects: 0, removedBytes: 0 });
  assert.deepEqual([...stored], [[protectedKey, object]]);
});

test('confirmed compact parts are rechecked concurrently and hashed in original order', async () => {
  const partLimit = PROTECTED_PRIVATE_RUNTIME_POLICY.maximumArchivePartBytes;
  const parts = [Buffer.alloc(partLimit, 7), Buffer.from('second part')];
  const cipher = Buffer.concat(parts);
  const comparison = { snapshotKey: LEGACY_COMPACT_PROGRESS_KEY, cipherBytes: cipher.length, cipherSha256: sha256(cipher),
    originalBaselineBundle: 'c'.repeat(64), members: 7111 };
  const catalog = Buffer.from(JSON.stringify({
    schemaVersion: 1, kind: 'RAVRADAR_LEGACY_COMPACT_WEATHER_PROGRESS', ...comparison,
    confirmedParts: parts.length, sealed: true,
    parts: parts.map(bytes => ({ bytes: bytes.length, sha256: sha256(bytes) })),
  }));
  const issued = new Set();
  const privacyReads = [];
  const archive = {
    readCatalog: async () => ({ bytes: catalog, etag: '"sealed"' }),
    async readPart(index) {
      issued.add(index);
      await new Promise(resolve => setImmediate(resolve));
      assert.equal(issued.size, 2, 'confirmed parts must be read without waiting on the preceding part');
      return { bytes: parts[index] };
    },
    async anonymousPartDenied(index) {
      privacyReads.push(index);
      return true;
    },
    createPart: () => assert.fail('an existing immutable part must not be put again'),
    writeCatalog: () => assert.fail('a sealed catalog must not be rewritten'),
  };
  assert.deepEqual(await preserveLegacyCompactProgress({ cipher, comparison, archive,
    reserveCapacity: () => assert.fail('the sealed archive needs no new reservation') }), comparison);
  assert.deepEqual(privacyReads.sort(), [0, 1]);
});

test('legacy compact archive reserves bytes before writing and recovers an ambiguous part upload', async () => {
  const cipher = Buffer.from('synthetic encrypted checkpoint bytes');
  const comparison = { snapshotKey: LEGACY_COMPACT_PROGRESS_KEY, cipherBytes: cipher.length, cipherSha256: sha256(cipher),
    originalBaselineBundle: 'c'.repeat(64), members: 7111 };
  const remote = new Map();
  let partPuts = 0;
  let anonymousReplyStatus = 400;
  let anonymousReplyBody = authorizationXml;
  const fetchImpl = async (url, request) => {
    const root = `/${bucketId}/${legacyPath}/`;
    const { pathname, host } = new URL(url);
    assert.equal(host, `${accountId}.eu.r2.cloudflarestorage.com`);
    assert.equal(request.redirect, 'manual');
    assert.ok(pathname.startsWith(root));
    const key = pathname.slice(root.length);
    assert.ok(['catalog.json', 'part-0.bin'].includes(key));
    const headers = new Headers(request.headers);
    const before = remote.get(key);
    if (!headers.has('authorization')) {
      assert.equal(request.method, 'GET');
      assert.equal(key, 'part-0.bin');
      assert.equal(headers.get('range'), 'bytes=0-0');
      return new Response(anonymousReplyBody, { status: anonymousReplyStatus, headers: { 'content-type': 'application/xml' } });
    }
    if (request.method === 'GET') return before ? new Response(before.bytes, { headers: { etag: before.etag } }) : missingObject();
    assert.equal(request.method, 'PUT');
    assert.equal(headers.get(before ? 'if-match' : 'if-none-match'), before?.etag ?? '*');
    const bytes = Buffer.from(request.body);
    remote.set(key, { bytes, etag: `"${sha256(bytes)}"` });
    if (key === 'part-0.bin' && ++partPuts === 1) throw new Error('lost synthetic PUT acknowledgement');
    return new Response(null, { status: 200 });
  };
  const archive = createLegacyCompactProgressR2({ accountId, accessKeyId: 'synthetic-id',
    secretAccessKey: 'synthetic-secret', fetchImpl });
  const run = reserveCapacity => preserveLegacyCompactProgress({ cipher, comparison, archive, reserveCapacity });
  await assert.rejects(run(async () => { throw new Error('no room'); }), /no room/);
  assert.equal(remote.size, 0);
  assert.equal(await legacyCompactProgressNeedsCompletion(archive.readCatalog), false);
  await assert.rejects(run(async bytes => { assert.equal(bytes, cipher.length); assert.equal(remote.size, 0); }),
    /lost synthetic PUT acknowledgement/);
  assert.equal(await legacyCompactProgressReservedBytes(archive.readCatalog), cipher.length);
  assert.equal(await legacyCompactProgressNeedsCompletion(archive.readCatalog), true);
  assert.deepEqual(await run(() => assert.fail('the existing reservation must be reused')), comparison);
  assert.equal(partPuts, 1);
  assert.equal(await legacyCompactProgressReservedBytes(archive.readCatalog), 0);
  assert.equal(await legacyCompactProgressNeedsCompletion(archive.readCatalog), false);
  await assert.rejects(legacyCompactProgressNeedsCompletion(async () => { throw new Error('catalog unavailable'); }),
    /catalog unavailable/);
  assert.equal(await legacyCompactProgressReservedBytes(async () => { throw new Error('catalog unavailable'); }),
    LEGACY_COMPACT_PROGRESS_CIPHER_BYTES);
  anonymousReplyBody = authorizationXml.replace('Authorization', 'Other');
  await assert.rejects(run(() => assert.fail('the existing reservation must be reused')), /PRESERVATION_REFUSED/);
  anonymousReplyStatus = 206;
  anonymousReplyBody = null;
  await assert.rejects(run(() => assert.fail('the existing reservation must be reused')), /PRESERVATION_REFUSED/);
  assert.equal(partPuts, 1);
});

test('weather publication CLI rejects backend mismatch and metadata failures without raw error text', async t => {
  const parent = await fs.realpath(os.tmpdir());
  const root = await fs.mkdtemp(path.join(parent, 'rr-weather-publication-metadata-'));
  t.after(async () => {
    assert.equal(path.dirname(root), parent);
    assert(path.basename(root).startsWith('rr-weather-publication-metadata-'));
    assert((await fs.lstat(root)).isDirectory());
    await fs.rm(root, { recursive: true, force: false });
  });
  const expected = path.join(root, 'expected.json'), migration = path.join(root, 'migration.json'), predecessor = path.join(root, 'predecessor.json');
  const args = [fileURLToPath(new URL('./publish-private-weather-runtime.mjs', import.meta.url)), '--publish',
    '--private-root', root, '--bundle', path.join(root, 'bundle'), '--repository-root', root,
    '--expected', expected, '--source-head', 'a'.repeat(40)];
  const env = Object.fromEntries(['PATH', 'Path', 'SystemRoot', 'WINDIR', 'HOME', 'USERPROFILE', 'TEMP', 'TMP']
    .filter(key => typeof process.env[key] === 'string').map(key => [key, process.env[key]]));
  const run = (backend, extra = []) => spawnSync(process.execPath, [...args, ...extra],
    { env: { ...env, RAVRADAR_PRIVATE_RUNTIME_STORAGE_BACKEND: backend }, encoding: 'utf8', windowsHide: true });
  let result = run('supabase');
  assert.equal(result.status, 1);
  assert.equal(result.stderr.trim(), 'Protected private production runtime failed closed: PRIVATE_WEATHER_PUBLICATION_BACKEND_MISMATCH');
  const malformed = '{"SYNTHETIC_PRIVATE_MARKER":';
  for (const [file, role] of [[expected, 'EXPECTED'], [migration, 'MIGRATION_REPORT'], [predecessor, 'PREDECESSOR_MANIFEST']]) {
    for (const target of [expected, migration, predecessor]) await fs.writeFile(target, '{}');
    await fs.writeFile(file, malformed);
    result = run('r2', file === expected ? [] : ['--same-reference-migration-report', migration,
      '--same-reference-predecessor-manifest', predecessor]);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr.trim(), `Protected private production runtime failed closed: PRIVATE_WEATHER_PUBLICATION_${role}_INVALID`);
    assert.equal(await fs.readFile(file, 'utf8'), malformed);
  }
});

test('weather publication normal request and GCM/B/atomic install/recreated B and parent CAS', () => {
  const target = fileURLToPath(new URL('./test-ordinary-completed-stage-admission.mjs', import.meta.url));
  const selected = spawnSync(process.execPath, ['--test',
    '--test-name-pattern=^(explicit stage request|normal GCM/B/|normal protected parent checkpoint)', target], {
    cwd: path.dirname(path.dirname(target)), encoding: 'utf8', timeout: 60_000,
    maxBuffer: 1024 * 1024, windowsHide: true,
  });
  assert.equal(selected.error, undefined);
  assert.equal(selected.signal, null);
  assert.equal(selected.status, 0, selected.stderr || selected.stdout);
  assert.match(selected.stdout, /normalGcm.*true/);
  assert.match(selected.stdout, /pass 3/);
  console.log(selected.stdout);
});
