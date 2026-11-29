import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { test } from 'node:test';
import { stageOperationalWeatherProgressPackSource } from './lib/build-operational-weather-progress-pack.mjs';
import { PRIVATE_WEATHER_COMPONENT_FILES } from './lib/private-weather-component-inventory.mjs';
import { buildPrivateWeatherComponentPack, privateWeatherPackJsonReadsClosed,
  unpackPrivateWeatherComponentPack } from './lib/private-weather-component-pack.mjs';
import { PRIVATE_WEATHER_PROGRESS_ONLY_FILES } from './lib/private-weather-progress-files.mjs';

test('operational source view preserves real Copernicus originals and both DMI sidecar states', async t => {
  const folder = await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()), 'rr-ov-'));
  t.after(() => fs.rm(folder, { recursive: true, force: true }));
  const sourceRoot = path.join(folder, 'source');
  const shadowRoot = path.join(folder, 'shadow');
  const cpFixture = path.join(folder, 'copernicus-fixture');
  const pythonExecutable = process.env.PYTHON ?? 'python';
  await fs.mkdir(sourceRoot, { mode: 0o700 });
  await fs.mkdir(shadowRoot, { mode: 0o700 });
  await promisify(execFile)(pythonExecutable,
    ['scripts/test-copernicus-component-production.py', '--prepare-fixture', cpFixture], { timeout: 30_000 });
  await fs.cp(path.join(cpFixture, 'cache'), path.join(sourceRoot, '.cache/copernicus-components'), { recursive: true });
  await fs.copyFile(path.join(cpFixture, 'bank.json'), path.join(sourceRoot, PRIVATE_WEATHER_COMPONENT_FILES.copernicusBank));
  const candidate = PRIVATE_WEATHER_COMPONENT_FILES.dmiCandidate;
  const forecast = PRIVATE_WEATHER_PROGRESS_ONLY_FILES.dmiForecastStore;
  await fs.writeFile(path.join(sourceRoot, candidate), '{"synthetic":"candidate"}');
  await fs.writeFile(path.join(sourceRoot, '.cache/unrelated.json'), '{}');
  await fs.writeFile(path.join(sourceRoot, '.cache/copernicus-components/receipts/unrelated.json'), '{}');

  const view = await stageOperationalWeatherProgressPackSource({
    sourceRoot, shadowRoot, omittedDmiSidecars: [candidate, forecast],
  });
  assert.deepEqual(view.sidecars.map(row => row.relativePath), [candidate]);
  for (const relative of [candidate, forecast, '.cache/unrelated.json',
    '.cache/copernicus-components/receipts/unrelated.json']) {
    await assert.rejects(fs.lstat(path.join(shadowRoot, relative)), { code: 'ENOENT' });
  }

  async function packEntries(repositoryRoot, name) {
    const outputRoot = path.join(folder, name);
    await fs.mkdir(outputRoot);
    const build = buildPrivateWeatherComponentPack({
      repositoryRoot, outputRoot, conditions: {}, includeOperationalProgress: true, pythonExecutable,
    });
    await build.catch(error => assert.fail(name + ' could not be built: ' + error.message));
    assert.equal(privateWeatherPackJsonReadsClosed(build), true);
    const files = await unpackPrivateWeatherComponentPack({
      restoredRoot: outputRoot, outputRoot: path.join(folder, name + '-r'),
      conditions: {}, includeOperationalProgress: true, pythonExecutable,
    }).catch(error => assert.fail(name + ' could not be unpacked: ' + error.message));
    return files.map(({ relativePath, bytes, sha256 }) => ({ relativePath, bytes, sha256 }));
  }
  const actual = await packEntries(shadowRoot, 'core');
  const full = await packEntries(sourceRoot, 'full');
  assert.deepEqual(actual, full.filter(row => row.relativePath !== candidate));
  const originals = actual.filter(row => row.relativePath.startsWith('.cache/copernicus-components/'));
  assert.equal(originals.filter(row => row.relativePath.includes('/objects/')).length, 2);
  assert.equal(originals.filter(row => row.relativePath.includes('/receipts/')).length, 2);
  assert.equal(originals.filter(row => row.relativePath.includes('/static/')).length, 1);
  await view.assertCurrent();

  const forecastPath = path.join(sourceRoot, forecast);
  await fs.mkdir(path.dirname(forecastPath), { recursive: true });
  await fs.writeFile(forecastPath, '{}');
  await assert.rejects(view.assertCurrent(), { message: 'WEATHER_PROGRESS_SOURCE_VIEW_CHANGED' });
  await fs.rm(forecastPath);
  await fs.rmdir(path.dirname(forecastPath));
  await fs.rmdir(path.join(sourceRoot, 'data'));
  await view.assertCurrent();
  await fs.appendFile(path.join(sourceRoot, candidate), ' ');
  await assert.rejects(view.assertCurrent(), { message: 'WEATHER_PROGRESS_SOURCE_VIEW_CHANGED' });
});
