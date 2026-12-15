import { createHash } from 'node:crypto';
import { constants, promises as fs } from 'node:fs';
import path from 'node:path';

const MANIFEST = 'asset-manifest.json';
const MAX_MEMBERS = 4097;
const MAX_RAW_BYTES = 4096 * 1024 * 1024; // Includes the manifest in the ordinary producer's budget.
const HASH_DOMAIN = 'RAVRADAR_RAW_CACHE_CONTENT_V1\n';
const FILE_FLAGS = constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0);
const IDENTITY_FIELDS = ['dev', 'ino', 'mode', 'nlink', 'size', 'mtimeNs', 'ctimeNs'];

const sameIdentity = (before, after) => IDENTITY_FIELDS.every(field => before[field] === after[field]);

function refuse() {
  // OS errors can include the private cache location and member names.
  throw new Error('RAW_CACHE_CONTENT_IDENTITY_UNPROVED');
}

async function directoryIdentity(directory) {
  const stat = await fs.lstat(directory, { bigint: true });
  if (!stat.isDirectory() || await fs.realpath(directory) !== directory) refuse();
  return stat;
}

async function memberNames(directory) {
  const names = [];
  const handle = await fs.opendir(directory, { encoding: 'buffer' });
  for await (const entry of handle) {
    if (names.length === MAX_MEMBERS) refuse();
    names.push(entry.name);
  }
  return names.sort(Buffer.compare).map(rawName => {
    const name = rawName.toString('utf8');
    // Keep the actual leaf name, including any DMI suffix. Reject invalid
    // encodings and names that path.join would interpret as a different path.
    if (!rawName.equals(Buffer.from(name)) || name === '.' || name === '..'
        || path.basename(name) !== name) refuse();
    return name;
  });
}

async function memberDigest(filename, identity, buffer) {
  const handle = await fs.open(filename, FILE_FLAGS);
  try {
    if (!sameIdentity(identity, await handle.stat({ bigint: true }))) refuse();
    const digest = createHash('sha256');
    const size = Number(identity.size);
    let offset = 0;
    while (offset < size) {
      const expected = Math.min(buffer.length, size - offset);
      const { bytesRead } = await handle.read(buffer, 0, expected, offset);
      if (bytesRead === 0) refuse();
      digest.update(buffer.subarray(0, bytesRead));
      offset += bytesRead;
    }
    const eof = await handle.read(buffer, 0, 1, size);
    if (eof.bytesRead !== 0 || !sameIdentity(identity, await handle.stat({ bigint: true }))) refuse();
    return digest.digest('hex');
  } finally {
    await handle.close();
  }
}

export async function readRawCacheContentIdentity(rawDirectory) {
  try {
    const directory = path.resolve(rawDirectory);
    const before = await directoryIdentity(directory);
    const names = await memberNames(directory);
    if (!names.includes(MANIFEST)) refuse();

    const members = [];
    let bytes = 0;
    for (const name of names) {
      const filename = path.join(directory, name);
      const stat = await fs.lstat(filename, { bigint: true });
      if (!stat.isFile() || stat.nlink !== 1n || stat.size > BigInt(MAX_RAW_BYTES - bytes)) refuse();
      bytes += Number(stat.size);
      members.push({ name, filename, stat });
    }

    const buffer = Buffer.allocUnsafe(1024 * 1024);
    const digests = [];
    for (const { name, filename, stat } of members) {
      digests.push([name, Number(stat.size), await memberDigest(filename, stat, buffer)]);
    }

    // Reobserve the names and every pathname after all descriptors are read.
    // The local stat metadata guards the read, but never enters the portable digest.
    const finalNames = await memberNames(directory);
    if (names.length !== finalNames.length || names.some((name, index) => name !== finalNames[index])) refuse();
    for (const { filename, stat } of members) {
      if (!sameIdentity(stat, await fs.lstat(filename, { bigint: true }))) refuse();
    }
    if (!sameIdentity(before, await directoryIdentity(directory))) refuse();

    const sha256 = createHash('sha256').update(HASH_DOMAIN).update(JSON.stringify(digests)).digest('hex');
    return { sha256, memberCount: members.length, bytes };
  } catch {
    refuse();
  }
}
