import fs from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import path from 'node:path';
import { PRIVATE_WEATHER_COMPONENT_FILES } from './private-weather-component-inventory.mjs';
import { PRIVATE_WEATHER_PROGRESS_ONLY_FILES } from './private-weather-progress-files.mjs';

const DMI_SIDECARS = [
  PRIVATE_WEATHER_COMPONENT_FILES.dmiCandidate,
  PRIVATE_WEATHER_PROGRESS_ONLY_FILES.dmiForecastStore,
];
const FIXED_FILES = [
  ...Object.values(PRIVATE_WEATHER_COMPONENT_FILES),
  ...Object.values(PRIVATE_WEATHER_PROGRESS_ONLY_FILES),
];
const CP_ROOT = '.cache/copernicus-components';
const CP_NAMES = new Map([
  ['objects', /^[0-9a-f]{64}\.nc$/],
  ['receipts', /^[0-9a-f]{64}-[0-9a-f]{64}\.json$/],
  ['static', /^[0-9a-f]{64}\.json$/],
]);
const MAX_CP_ENTRIES = 65_536;
const MAX_FILE_BYTES = 768n * 1024n * 1024n;
const MAX_CP_BYTES = 16n * 1024n * 1024n;
const IDENTITY = ['dev', 'ino', 'mode'];
const ENTRY = [...IDENTITY, 'size', 'mtimeNs', 'nlink', 'ctimeNs'];
const same = (left, right, keys) => keys.every(key => left[key] === right[key]);
const within = (root, candidate) => {
  const relative = path.relative(root, candidate);
  return !relative || relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
};
const fail = (code = 'WEATHER_PROGRESS_SOURCE_VIEW_CHANGED') => { throw new Error(code); };
const invalid = () => fail('WEATHER_PROGRESS_SOURCE_VIEW_INVALID');
const entry = file => fs.lstat(file, { bigint: true }).catch(error => {
  if (error.code === 'ENOENT') return null;
  throw error;
});

function assertEntry(actual, expected, keys) {
  if (actual === null || expected === null) {
    if (actual !== expected) fail();
  } else if (!same(actual, expected, keys)) fail();
}

// Called only with the ordinary providers closed. The caller owns shadowRoot,
// the pack invocation and cleanup. Keep the shadow until filename, CP child
// and pack readers have closed. The source and shadow are never output roots.
export async function stageOperationalWeatherProgressPackSource({ sourceRoot, shadowRoot, omittedDmiSidecars }) {
  if (![sourceRoot, shadowRoot].every(root => typeof root === 'string'
    && path.isAbsolute(root) && path.resolve(root) === root)
    || within(sourceRoot, shadowRoot) || within(shadowRoot, sourceRoot)
    || !Array.isArray(omittedDmiSidecars) || omittedDmiSidecars.length !== DMI_SIDECARS.length
    || !DMI_SIDECARS.every(relative => omittedDmiSidecars.includes(relative))) invalid();

  const [source, shadow] = await Promise.all([entry(sourceRoot), entry(shadowRoot)]);
  if (!source?.isDirectory() || !shadow?.isDirectory()
    || source.ino <= 0n || shadow.ino <= 0n || (source.dev === shadow.dev && source.ino === shadow.ino)
    || await fs.realpath(sourceRoot) !== sourceRoot || await fs.realpath(shadowRoot) !== shadowRoot
    || (typeof process.getuid === 'function'
      && (shadow.uid !== BigInt(process.getuid()) || (shadow.mode & 0o777n) !== 0o700n))) invalid();
  const shadowEntries = await fs.opendir(shadowRoot);
  try { if (await shadowEntries.read() !== null) invalid(); }
  finally { await shadowEntries.close(); }
  await Promise.all([assertDirectory(sourceRoot, source), assertDirectory(shadowRoot, shadow)]);

  const sourceDirectories = new Map([[sourceRoot, { stat: source, stable: false }]]);
  const shadowDirectories = new Map([[shadowRoot, { stat: shadow, names: new Set() }]]);
  const inputs = [];
  const sidecars = [];
  const sourceInodes = new Set();
  let cpEntries = 0, stagedBytes = 0n;

  async function assertDirectory(directory, original, keys = IDENTITY) {
    assertEntry(await entry(directory), original, keys);
  }

  async function rememberSourceDirectory(relative, stable = false) {
    const directory = path.join(sourceRoot, relative);
    const remembered = sourceDirectories.get(directory);
    if (remembered) return remembered.stat;
    const stat = await entry(directory);
    if (stat && (!stat.isDirectory() || stat.dev !== source.dev || stat.ino <= 0n)) invalid();
    sourceDirectories.set(directory, { stat, stable });
    return stat;
  }

  async function ensureShadowParent(directory) {
    const known = shadowDirectories.get(directory);
    if (known) return known.stat;
    const parent = path.dirname(directory);
    await assertDirectory(parent, await ensureShadowParent(parent));
    await fs.mkdir(directory, { mode: 0o700 });
    const stat = await entry(directory);
    if (!stat?.isDirectory() || stat.dev !== shadow.dev || stat.ino <= 0n) fail();
    shadowDirectories.get(parent).names.add(path.basename(directory));
    shadowDirectories.set(directory, { stat, names: new Set() });
    return stat;
  }

  async function stageFile(relative, { optional = false, sidecar = false, maximum = MAX_FILE_BYTES } = {}) {
    const original = path.join(sourceRoot, relative);
    const sourceParent = path.dirname(original);
    const parent = sourceDirectories.get(sourceParent);
    await assertDirectory(sourceParent, parent.stat);
    const before = await entry(original);
    if (!before) {
      if (!optional) fail();
      inputs.push({ original, stat: null });
      return;
    }
    if (!before.isFile() || before.ino <= 0n || before.dev !== source.dev
      || before.size < 1n || before.size > maximum || sourceInodes.has(before.ino)) invalid();
    sourceInodes.add(before.ino);
    if (sidecar) {
      inputs.push({ original, stat: before });
      sidecars.push({ relativePath: relative, sourcePath: original, bytes: Number(before.size) });
      return;
    }
    const alias = path.join(shadowRoot, relative);
    const shadowParent = path.dirname(alias);
    await assertDirectory(shadowParent, await ensureShadowParent(shadowParent));
    stagedBytes += before.size;
    if (stagedBytes > MAX_FILE_BYTES) fail('WEATHER_PROGRESS_SOURCE_VIEW_CAPACITY');
    // An ordinary copy or a filesystem clone keeps the original inode free
    // of aliases when a runner stops or temporary cleanup fails.
    await fs.copyFile(original, alias, fsConstants.COPYFILE_EXCL | fsConstants.COPYFILE_FICLONE);
    const [after, copied] = await Promise.all([entry(original), entry(alias)]);
    assertEntry(after, before, ENTRY);
    if (!copied?.isFile() || copied.size !== before.size || copied.nlink !== 1n
      || (copied.dev === before.dev && copied.ino === before.ino)) fail();
    shadowDirectories.get(shadowParent).names.add(path.basename(alias));
    inputs.push({ original, alias, stat: before, aliasStat: copied });
  }

  async function assertInputs() {
    for (const [directory, { stat, stable }] of sourceDirectories) {
      await assertDirectory(directory, stat, stable ? ENTRY : IDENTITY);
    }
    for (const [directory, { stat }] of shadowDirectories) await assertDirectory(directory, stat, ENTRY);
    for (const { original, alias, stat, aliasStat } of inputs) {
      assertEntry(await entry(original), stat, ENTRY);
      if (alias) assertEntry(await entry(alias), aliasStat, ENTRY);
    }
  }

  try {
    for (const relative of FIXED_FILES) {
      const parent = path.dirname(relative);
      const ancestor = path.dirname(parent);
      if (ancestor !== '.') await rememberSourceDirectory(ancestor);
      await rememberSourceDirectory(parent);
      await stageFile(relative, { optional: true, sidecar: DMI_SIDECARS.includes(relative) });
    }
    if (await rememberSourceDirectory(CP_ROOT, true)) {
      for (const [name, pattern] of CP_NAMES) {
        const relative = `${CP_ROOT}/${name}`;
        if (!await rememberSourceDirectory(relative, true)) continue;
        for await (const candidate of await fs.opendir(path.join(sourceRoot, relative))) {
          if (++cpEntries > MAX_CP_ENTRIES) fail('WEATHER_PROGRESS_SOURCE_VIEW_LIMIT');
          if (pattern.test(candidate.name)) await stageFile(`${relative}/${candidate.name}`, { maximum: MAX_CP_BYTES });
        }
      }
    }
    for (const [directory, contents] of shadowDirectories) {
      const current = await entry(directory);
      assertEntry(current, contents.stat, IDENTITY);
      let count = 0;
      for await (const item of await fs.opendir(directory)) {
        if (!contents.names.has(item.name)) fail();
        count += 1;
      }
      if (count !== contents.names.size) fail();
      contents.stat = current;
    }
    await assertInputs();
  } catch (error) {
    if (error instanceof Error && /^WEATHER_PROGRESS_SOURCE_VIEW_(CHANGED|INVALID|LIMIT)$/.test(error.message)) throw error;
    fail();
  }
  return { sidecars, assertCurrent: assertInputs };
}
