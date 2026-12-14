import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { PRIVATE_RUNTIME_CONTRACT_FILES } from './private-production-runtime-workflow.mjs';
import { computeRavScorePublicBrowserClosure } from './lib/ravscore-public-browser-closure.mjs';
import { computeRavScoreModelBundle } from './build-ravscore-model-bundle.mjs';
import { copyPublicDeliveryShards } from './copy-public-delivery-shards.mjs';
import { copyPagesPublicDelivery } from './copy-pages-public-delivery.mjs';
import { assertSealedPublicAcquisition, prepareCodeOnlyPublicRuntime, RUNTIME_REUSE_MODES } from './prepare-code-only-public-runtime.mjs';
import { readVerifiedPublicBulkArchive, writePublicBulkArchive } from './lib/public-bulk-details-archive.mjs';
import { gzipPublicationMtimeBytes, writeColdPublicHour } from './lib/public-cold-hour-transport.mjs';
import { readPublicDeliveryJsonBytes } from './lib/public-delivery-json-transport.mjs';
import { assertRepackedPublicDelivery } from './lib/code-only-public-transport.mjs';

await assert.rejects(prepareCodeOnlyPublicRuntime({ publicationGzipMtime: 0 }), /PUBLIC_GZIP_MTIME_INVALID/);
await assert.rejects(prepareCodeOnlyPublicRuntime({
  mode: RUNTIME_REUSE_MODES.SAVED_WEATHER, publicationGzipMtime: Date.parse('2026-12-14T12:19:00Z') / 1000,
}), /PUBLIC_GZIP_MTIME_REQUIRES_CODE_ONLY_TRANSPORT_REUSE/);

await assert.rejects(prepareCodeOnlyPublicRuntime({
  publicAcquisitionReceiptPath: path.join(os.tmpdir(), 'public-acquisition.json'),
}), /PUBLIC_SEALED_ACQUISITION_REQUIRES_GZIP_MTIME/);
const transportFlags = ['RAVRADAR_PLAIN_MAP_HOURS', 'RAVRADAR_PUBLIC_COLD_HOURS', 'RAVRADAR_PUBLIC_BULK_ARCHIVE'];
const originalTransportFlags = transportFlags.map(name => process.env[name]);
try {
  for (const name of transportFlags) process.env[name] = 'true';
  await assert.rejects(prepareCodeOnlyPublicRuntime({
    mode: RUNTIME_REUSE_MODES.CODE_ONLY, publicationGzipMtime: 1,
  }), /PUBLIC_GZIP_MTIME_REQUIRES_SEALED_SOURCE/);
} finally {
  for (const [index, name] of transportFlags.entries()) {
    if (originalTransportFlags[index] === undefined) delete process.env[name];
    else process.env[name] = originalTransportFlags[index];
  }
}
const manifestText = '{"synthetic":true}\n';
const acquisition = {
  schemaVersion: 'ravradar-code-only-public-acquisition-v1',
  mode: 'sealed-active-artifact',
  centralSha256: 'a'.repeat(64),
  manifestSha256: crypto.createHash('sha256').update(manifestText).digest('hex'),
  artifactId: 7,
  artifactDigestSha256: 'b'.repeat(64),
  artifactBytes: 123,
  privatePayloadRead: false,
};
assert.deepEqual(assertSealedPublicAcquisition(acquisition, manifestText), {
  sourceArtifactId: acquisition.artifactId,
  sourceArtifactSha256: acquisition.artifactDigestSha256,
  sourceArtifactBytes: acquisition.artifactBytes,
});
for (const malformed of [
  { ...acquisition, mode: 'existing-public-route' },
  { ...acquisition, artifactId: 0 },
  { ...acquisition, artifactDigestSha256: null },
  { ...acquisition, privatePayloadRead: true },
]) {
  assert.throws(() => assertSealedPublicAcquisition(malformed, manifestText), /PUBLIC_GZIP_MTIME_REQUIRES_SEALED_SOURCE/);
}
assert.throws(() => assertSealedPublicAcquisition(acquisition, manifestText.trim()), /Sealed public transport source manifest digest mismatch/);

const deliveryModule = 'js/core/public-delivery-contract.js';
const copyHelper = 'scripts/copy-public-delivery-shards.mjs';
const privateHourPack = 'scripts/lib/public-hour-delivery-pack.mjs';
for (const file of [deliveryModule, copyHelper, privateHourPack]) {
  assert.ok(PRIVATE_RUNTIME_CONTRACT_FILES.publicProjectionContractSha256.includes(file),
    `${file} must be bound by the private public-projection contract.`);
}
const [browser, model, worker, packageText] = await Promise.all([
  computeRavScorePublicBrowserClosure(), computeRavScoreModelBundle(),
  fs.readFile('service-worker.js', 'utf8'), fs.readFile('package.json', 'utf8'),
]);
assert.ok(browser.manifest.files.some(file => file.path === deliveryModule));
assert.ok(model.manifest.files.some(file => file.path === deliveryModule),
  'The producer import must remain covered by the transitive implementation bundle.');
assert.ok(!browser.manifest.files.some(file => file.path === copyHelper));
assert.match(worker, /\.\/js\/core\/public-delivery-contract\.js\?v=\$\{APP_VERSION\}/);
const scripts = JSON.parse(packageText).scripts;
assert.equal(scripts['test:public-delivery-refresh'], 'node scripts/test-public-delivery-refresh.mjs');
assert.equal(scripts['test:public-delivery-inventory'], 'node scripts/test-public-delivery-inventory.mjs');
assert.equal(scripts['test:weather-component-composition'], 'node scripts/test-weather-component-composition.mjs');
assert.equal(scripts['test:weather-component-selection'], 'node scripts/test-weather-component-selection.mjs');
assert.equal(scripts['test:dmi-native-chain-continuity'], 'python -B scripts/test-dmi-native-chain-continuity.py');
assert.doesNotMatch(scripts['validate:production-artifact'], /public-delivery|weather-component|dmi-native-chain-continuity/,
  'Targeted source tests must not expand the fixed production artifact gate.');

// Tiny complete inventory: 118 hour documents and one zone document. Only
// manifest-listed immutable files may cross into the public artifact.
const tempParent = path.resolve(os.tmpdir());
const temporary = await fs.mkdtemp(path.join(tempParent, 'ravradar-public-delivery-test-'));
assert.equal(path.dirname(path.resolve(temporary)), tempParent);
assert.ok(path.basename(temporary).startsWith('ravradar-public-delivery-test-'));
try {
  const source = path.join(temporary, 'source');
  const target = path.join(temporary, 'target');
  await fs.mkdir(path.join(source, 'forecast'), { recursive: true });
  const reference = '2026-09-19T00:00:00.000Z';
  const times = Array.from({ length: 118 }, (_, i) => new Date(Date.parse(reference) + i * 3600000).toISOString());
  const details = Buffer.from('{"test":"synthetic logical public details"}\n');
  const detailsName = 'public-condition-details.json';
  const manifest = { datasetId: 'inventory-test', generatedAt: reference, productionReferenceAt: reference,
    publicConditionDetailsSha256: crypto.createHash('sha256').update(details).digest('hex'),
    publicConditionDetailsBytes: details.length, zoneCount: 1, coastalPartCount: 1, ravScoreModelBinding: {} };
  manifest.detailDelivery = { schemaVersion: 1, forecastHours: 118,
    sourceDetailsSha256: manifest.publicConditionDetailsSha256, hours: {}, zones: {} };
  for (const [kind, keys] of [['hour', times], ['zone', ['z1']]]) {
    for (const key of keys) {
      const selected = kind === 'hour' ? [key] : times;
      const document = { datasetId: manifest.datasetId, generatedAt: reference, productionReferenceAt: reference,
        delivery: { schemaVersion: 1, kind, key, modelBinding: {}, sourceDetailsSha256: manifest.publicConditionDetailsSha256 },
        zones: { z1: { forecast: { hourly: selected.map(time => ({ time })) } } },
        coastalParts: { zones: { z1: { expectedPartCount: 1, hourly: selected.map(time => ({ time })) } },
          parts: { p1: { zoneId: 'z1' } } } };
      const text = `${JSON.stringify(document)}\n`;
      const sha256 = crypto.createHash('sha256').update(text).digest('hex');
      const descriptor = { path: `./forecast/${sha256}.json`, sha256, bytes: Buffer.byteLength(text) };
      manifest.detailDelivery[kind === 'hour' ? 'hours' : 'zones'][key] = descriptor;
      await fs.writeFile(path.join(source, descriptor.path), text);
    }
  }
  await fs.writeFile(path.join(source, 'manifest.json'), JSON.stringify(manifest));
  await fs.writeFile(path.join(source, 'forecast', 'private-cache.json'), '{"privatePayload":"not-public"}');
  assert.deepEqual(await copyPublicDeliveryShards({ source, target }), { files: 119 });
  assert.equal((await fs.readdir(path.join(target, 'forecast'))).length, 119);
  await assert.rejects(fs.access(path.join(target, 'forecast', 'private-cache.json')), /ENOENT/);

  const pages = path.join(temporary, 'pages');
  assert.deepEqual(await copyPagesPublicDelivery({ source, target: pages }), { files: 119 });
  assert.deepEqual(await fs.readdir(path.join(pages, 'forecast')), await fs.readdir(path.join(target, 'forecast')));
  await fs.writeFile(path.join(source, detailsName), details);
  const archive = await writePublicBulkArchive({ liveDirectory: source, manifest });
  const publicationGzipMtime = Date.parse('2026-12-14T12:19:00Z') / 1000;
  const normalArchiveBytes = await fs.readFile(path.join(source, archive.path));
  assert.deepEqual(normalArchiveBytes, gzipSync(details, { level: 6 }), 'The ordinary bulk writer matches unmodified gzip');
  function publishedGzip(bytes) {
    const expected = Buffer.from(bytes);
    expected.writeUInt32LE(publicationGzipMtime, 4);
    return expected;
  }
  for (const invalid of [0, -1, 0x100000000, 1.5, '1', null]) {
    assert.throws(() => gzipPublicationMtimeBytes(invalid), /PUBLIC_GZIP_MTIME_INVALID/);
  }
  assert.equal(gzipPublicationMtimeBytes(0xffffffff).readUInt32LE(0), 0xffffffff);
  const repackedArchive = await writePublicBulkArchive({ liveDirectory: source, manifest, publicationGzipMtime });
  const repackedArchiveBytes = await fs.readFile(path.join(source, repackedArchive.path));
  assert.notEqual(repackedArchive.path, archive.path);
  assert.notEqual(repackedArchive.sha256, archive.sha256);
  assert.deepEqual(repackedArchiveBytes, publishedGzip(normalArchiveBytes));
  assert.deepEqual(await readVerifiedPublicBulkArchive({
    manifest: { ...manifest, publicConditionDetailsArchive: repackedArchive }, archiveBytes: repackedArchiveBytes,
  }), details);

  const raw = Buffer.from(JSON.stringify({ fixture: 'synthetic cold-hour bytes '.repeat(400) }) + '\n');
  const entry = { kind: 'hour', key: times[12], bytes: raw.length, sha256: crypto.createHash('sha256').update(raw).digest('hex') };
  const cold = await writeColdPublicHour({ liveDirectory: source, entry, raw });
  const normalColdBytes = await fs.readFile(path.join(source, cold.path));
  const compressed = Buffer.from(JSON.parse(normalColdBytes).dataBase64, 'base64');
  assert.deepEqual(compressed, gzipSync(raw, { level: 6 }), 'The ordinary cold writer matches unmodified gzip');
  const repackedCold = await writeColdPublicHour({ liveDirectory: source, entry, raw, publicationGzipMtime });
  const repackedColdBytes = await fs.readFile(path.join(source, repackedCold.path));
  assert.notEqual(repackedCold.path, cold.path);
  assert.notEqual(repackedCold.sha256, cold.sha256);
  assert.equal(repackedCold.rawSha256, cold.rawSha256);
  assert.equal(repackedCold.rawBytes, cold.rawBytes);
  assert.deepEqual(Buffer.from(JSON.parse(repackedColdBytes).dataBase64, 'base64'), publishedGzip(compressed));
  const decoded = await readPublicDeliveryJsonBytes(repackedColdBytes, repackedCold, true, { includeLogicalPayload: true });
  assert.deepEqual(decoded.logicalPayload, raw);
  assert.deepEqual(await writeColdPublicHour({ liveDirectory: source, entry, raw, publicationGzipMtime }), repackedCold);
  assert.ok(!(await fs.readdir(path.join(source, 'forecast'))).some(file => file.endsWith('.stage')));
  const oldTransportManifest = structuredClone(manifest);
  oldTransportManifest.detailDelivery.mapHoursLandingSchema = 1;
  oldTransportManifest.detailDelivery.mapHours = Object.fromEntries(times.map(key => {
    const sha256 = crypto.createHash('sha256').update('compact-map-' + key).digest('hex');
    return [key, { path: './forecast/' + sha256 + '.json', bytes: 42, sha256 }];
  }));
  oldTransportManifest.detailDelivery.coldHoursSchema = 1;
  oldTransportManifest.publicConditionDetailsArchive = archive;
  const newTransportManifest = structuredClone(oldTransportManifest);
  newTransportManifest.publicConditionDetailsArchive = repackedArchive;
  for (const key of times.slice(12)) {
    const logical = Buffer.from(JSON.stringify({ time: key, fixture: 'synthetic cold-hour bytes '.repeat(400) }) + '\n');
    const original = {
      kind: 'hour', key, bytes: logical.length, sha256: crypto.createHash('sha256').update(logical).digest('hex'),
    };
    oldTransportManifest.detailDelivery.hours[key] = await writeColdPublicHour({ liveDirectory: source, entry: original, raw: logical });
    newTransportManifest.detailDelivery.hours[key] = await writeColdPublicHour({
      liveDirectory: source, entry: original, raw: logical, publicationGzipMtime,
    });
  }
  assert.doesNotThrow(() => assertRepackedPublicDelivery(oldTransportManifest, newTransportManifest));

  let changed = structuredClone(newTransportManifest);
  changed.detailDelivery.hours[times[12]].rawSha256 = 'f'.repeat(64);
  assert.throws(() => assertRepackedPublicDelivery(oldTransportManifest, changed), /CODE_ONLY_REPACK_CHANGED_PUBLIC_DATA/);
  changed = structuredClone(newTransportManifest);
  changed.generatedAt = times[1];
  assert.throws(() => assertRepackedPublicDelivery(oldTransportManifest, changed), /CODE_ONLY_REPACK_CHANGED_PUBLIC_DATA/);
  changed = structuredClone(newTransportManifest);
  changed.detailDelivery.mapHours[times[0]].bytes++;
  assert.throws(() => assertRepackedPublicDelivery(oldTransportManifest, changed), /CODE_ONLY_REPACK_CHANGED_PUBLIC_DATA/);
  changed = structuredClone(newTransportManifest);
  changed.detailDelivery.hours[times[12]] = oldTransportManifest.detailDelivery.hours[times[12]];
  assert.throws(() => assertRepackedPublicDelivery(oldTransportManifest, changed), /CODE_ONLY_REPACK_REUSED_PUBLIC_ADDRESS/);
  changed = structuredClone(newTransportManifest);
  changed.publicConditionDetailsArchive = archive;
  assert.throws(() => assertRepackedPublicDelivery(oldTransportManifest, changed), /CODE_ONLY_REPACK_REUSED_PUBLIC_ADDRESS/);

  manifest.detailDelivery.mapHoursLandingSchema = 1;
  manifest.publicConditionDetailsArchive = archive;
  await fs.writeFile(path.join(source, 'manifest.json'), JSON.stringify(manifest));
  const stagedDetails = path.join(pages, detailsName);
  const wrong = Buffer.from(details);
  wrong[0] = 0x20;
  await fs.writeFile(stagedDetails, wrong);
  await assert.rejects(copyPagesPublicDelivery({ source, target: pages }), /PUBLIC_BULK_LOGICAL_DIGEST/);
  assert.deepEqual(await fs.readFile(stagedDetails), wrong);
  await assert.rejects(fs.access(path.join(pages, archive.path)), /ENOENT/);
  await fs.writeFile(stagedDetails, details);
  assert.deepEqual(await copyPagesPublicDelivery({ source, target: pages }), { files: 119 });
  await assert.rejects(fs.access(stagedDetails), /ENOENT/);
  assert.deepEqual(await fs.readFile(path.join(pages, archive.path)), await fs.readFile(path.join(source, archive.path)));
  assert.deepEqual(await fs.readFile(path.join(source, detailsName)), details);
  assert.deepEqual(await fs.readdir(path.join(pages, 'forecast')), await fs.readdir(path.join(target, 'forecast')));

  const first = manifest.detailDelivery.hours[times[0]];
  await fs.writeFile(path.join(source, first.path), 'tampered');
  await assert.rejects(copyPublicDeliveryShards({ source, target }), /size\/type|hash mismatch/);
  await fs.writeFile(path.join(source, 'manifest.json'), JSON.stringify({
    ...manifest, detailDelivery: undefined, publicConditionDetailsArchive: undefined,
  }));
  assert.deepEqual(await copyPublicDeliveryShards({ source, target }), { files: 0 }, 'Legacy four-file sources remain readable.');
  assert.deepEqual(await copyPagesPublicDelivery({ source, target: pages }), { files: 0 });
} finally {
  await fs.rm(temporary, { recursive: true, force: true });
}
console.log(`OK: public delivery inventory, browser/model import graphs (${browser.manifest.files.length}/${model.manifest.files.length}), immutable copy and legacy compatibility.`);
