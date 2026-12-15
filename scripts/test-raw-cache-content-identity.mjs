import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { readRawCacheContentIdentity } from './lib/raw-cache-content-identity.mjs';

const manifest = '{"schemaVersion":2,"assets":{}}';
const original = Buffer.from([0, 1, 2, 255]);
const rejected = { message: 'RAW_CACHE_CONTENT_IDENTITY_UNPROVED' };

async function fixture(t) {
  const temp = await fs.realpath(tmpdir());
  const directory = await fs.mkdtemp(path.join(temp, 'ravradar-raw-cache-content-'));
  t.after(async () => {
    assert.equal(path.dirname(await fs.realpath(directory)), temp);
    await fs.rm(directory, { recursive: true, force: true });
  });
  return directory;
}

const sha256 = value => createHash('sha256').update(value).digest('hex');

test('portable SHA uses ordered names, lengths and file bytes only', async t => {
  const first = await fixture(t);
  const second = await fixture(t);
  const name = '1c78d8cd590f4e3e44b6bc72.grb2';
  await fs.writeFile(path.join(first, 'asset-manifest.json'), manifest);
  await fs.writeFile(path.join(first, name), original);
  await fs.writeFile(path.join(second, name), original);
  await fs.writeFile(path.join(second, 'asset-manifest.json'), manifest);
  await fs.utimes(path.join(second, name), new Date(0), new Date(0));
  const members = [[name, original.length, sha256(original)],
    ['asset-manifest.json', manifest.length, sha256(manifest)]];
  const expected = {
    sha256: sha256('RAVRADAR_RAW_CACHE_CONTENT_V1\n' + JSON.stringify(members)),
    memberCount: 2,
    bytes: original.length + manifest.length,
  };
  assert.deepEqual(await readRawCacheContentIdentity(first), expected);
  assert.deepEqual(await readRawCacheContentIdentity(second), expected);

  const changed = path.join(second, name);
  await fs.writeFile(changed, Buffer.from([0, 1, 3, 255]));
  const differentBytes = await readRawCacheContentIdentity(second);
  assert.notEqual(differentBytes.sha256, expected.sha256);
  assert.equal(differentBytes.bytes, expected.bytes);

  const renamed = path.join(second, '59e532727d952e4dac3e0a32.bin');
  await fs.rename(changed, renamed);
  const differentName = await readRawCacheContentIdentity(second);
  assert.notEqual(differentName.sha256, differentBytes.sha256);
  assert.equal(differentName.bytes, differentBytes.bytes);
});

test('rejects a missing manifest, a nested member and a hard-linked member', async t => {
  const directory = await fixture(t);
  await assert.rejects(readRawCacheContentIdentity(directory), rejected);
  const manifestPath = path.join(directory, 'asset-manifest.json');
  await fs.writeFile(manifestPath, manifest);
  const nested = path.join(directory, 'nested');
  await fs.mkdir(nested);
  await assert.rejects(readRawCacheContentIdentity(directory), rejected);
  await fs.rmdir(nested);

  const linked = path.join(directory, 'asset.grib');
  await fs.link(manifestPath, linked);
  await assert.rejects(readRawCacheContentIdentity(directory), rejected);
});

test('rejects a linked location and a symlink member', async t => {
  const temp = await fixture(t);
  const directory = path.join(temp, 'owned');
  await fs.mkdir(directory);
  const manifestPath = path.join(directory, 'asset-manifest.json');
  await fs.writeFile(manifestPath, manifest);
  const alias = path.join(temp, 'linked');
  await fs.symlink(directory, alias, process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(readRawCacheContentIdentity(alias), rejected);

  try {
    await fs.symlink(manifestPath, path.join(directory, 'asset.grib'), 'file');
  } catch (error) {
    if (process.platform !== 'win32' || !['EPERM', 'EACCES'].includes(error.code)) throw error;
    t.diagnostic('File symlink requires additional Windows privileges; the junction was rejected.');
    return;
  }
  await assert.rejects(readRawCacheContentIdentity(directory), rejected);
});

async function duringFirstReadOf(t, file, change) {
  const expected = await fs.lstat(file, { bigint: true });
  const exemplar = await fs.open(file, 'r');
  const prototype = Object.getPrototypeOf(exemplar);
  await exemplar.close();
  const actualRead = prototype.read;
  let changed = false;
  prototype.read = async function (...args) {
    const result = await actualRead.apply(this, args);
    if (!changed) {
      const current = await this.stat({ bigint: true });
      if (current.dev === expected.dev && current.ino === expected.ino) {
        changed = true;
        await change();
      }
    }
    return result;
  };
  t.after(() => {
    prototype.read = actualRead;
    assert.equal(changed, true);
  });
}

test('rejects truncation during a descriptor read', async t => {
  const directory = await fixture(t);
  const file = path.join(directory, 'asset.grib');
  await fs.writeFile(path.join(directory, 'asset-manifest.json'), manifest);
  await fs.writeFile(file, Buffer.alloc(1024 * 1024 + 1, 0x9f));
  await duringFirstReadOf(t, file, () => fs.truncate(file, 1));

  await assert.rejects(readRawCacheContentIdentity(directory), rejected);
});

test('rechecks already hashed members before returning', async t => {
  const directory = await fixture(t);
  const earlier = path.join(directory, 'a.grib');
  const later = path.join(directory, 'z.grib');
  await fs.writeFile(path.join(directory, 'asset-manifest.json'), manifest);
  await fs.writeFile(earlier, original);
  await fs.writeFile(later, original);
  await duringFirstReadOf(t, later, async () => {
    await fs.writeFile(earlier, Buffer.from([0, 1, 3, 255]));
    await fs.utimes(earlier, new Date(0), new Date(0));
  });

  await assert.rejects(readRawCacheContentIdentity(directory), rejected);
});
