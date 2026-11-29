import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { createReadStream, createWriteStream } from 'node:fs';
import path from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { ownFileDescriptorIdentity, ownedFileDescriptorClosed } from './private-weather-component-pack.mjs';
import { PRIVATE_WEATHER_COMPONENT_FILES } from './private-weather-component-inventory.mjs';
import { PRIVATE_WEATHER_PROGRESS_ONLY_FILES } from './private-weather-progress-files.mjs';

export const WEATHER_PROGRESS_COMPACT_MAX_BYTES = 1024 * 1024 * 1024;
const MAX_MEMBER_BYTES = 768 * 1024 * 1024;
export const WEATHER_PROGRESS_SIDECARS = Object.freeze([
  PRIVATE_WEATHER_COMPONENT_FILES.dmiCandidate,
  PRIVATE_WEATHER_PROGRESS_ONLY_FILES.dmiForecastStore,
]);
const retainedHandles = new Set();

function fail() {
  const error = new Error('SNAPSHOT_COMPACT_LAYOUT_INVALID');
  error.progressCode = error.message;
  throw error;
}

// The header is authenticated by the existing envelope. Each position has
// exactly one fixed role. There is no path or optional member list to parse.
export function weatherProgressLayout({ coreBytes, candidateBytes, forecastBytes }) {
  const lengths = [coreBytes, candidateBytes, forecastBytes];
  if (lengths.some(bytes => !Number.isSafeInteger(bytes) || bytes < 0 || bytes > MAX_MEMBER_BYTES)
    || candidateBytes + forecastBytes === 0
    || coreBytes + candidateBytes + forecastBytes > WEATHER_PROGRESS_COMPACT_MAX_BYTES) fail();
  return { coreBytes, candidateBytes, forecastBytes };
}

async function* readClosed(source, lifetime, range) {
  const stream = createReadStream(source, range);
  let fd;
  let identity;
  stream.once('open', number => { fd = number; identity = ownFileDescriptorIdentity(fd); });
  const closed = new Promise(resolve => stream.once('close', resolve));
  try {
    for await (const chunk of stream) yield chunk;
  } finally {
    await closed;
    if (fd !== undefined && !await ownedFileDescriptorClosed(fd, identity)) {
      lifetime.closed = false;
      retainedHandles.add(stream);
      fail();
    }
  }
}

export async function* compactWeatherProgressBytes(members, lifetime) {
  for (const { sourcePath, bytes } of members) {
    let readBytes = 0;
    for await (const chunk of readClosed(sourcePath, lifetime)) {
      readBytes += chunk.length;
      if (readBytes > bytes) fail();
      yield chunk;
    }
    if (readBytes !== bytes) fail();
  }
}

async function copyAuthenticatedRange(file, destination, offset, bytes, lifetime) {
  const hash = crypto.createHash('sha256');
  let copied = 0;
  const output = createWriteStream(destination, { flags: 'wx', mode: 0o600 });
  let fd;
  let identity;
  output.once('open', number => { fd = number; identity = ownFileDescriptorIdentity(fd); });
  const closed = new Promise(resolve => output.once('close', resolve));
  try {
    await pipeline(readClosed(file, lifetime, { start: offset, end: offset + bytes - 1 }),
      new Transform({
        transform(chunk, _encoding, callback) {
          copied += chunk.length;
          hash.update(chunk);
          callback(null, chunk);
        },
      }), output);
  } finally {
    await closed;
    if (fd !== undefined && !await ownedFileDescriptorClosed(fd, identity)) {
      lifetime.closed = false;
      retainedHandles.add(output);
      fail();
    }
  }
  if (copied !== bytes) fail();
  return hash.digest('hex');
}

export async function splitAuthenticatedWeatherProgress({
  file, layout, corePath, verifiedRoot, lifetime, unpackCore,
}) {
  const { coreBytes, candidateBytes, forecastBytes } = weatherProgressLayout(layout);
  if ((await fs.stat(file)).size !== coreBytes + candidateBytes + forecastBytes) fail();
  if (coreBytes) await copyAuthenticatedRange(file, corePath, 0, coreBytes, lifetime);
  const files = coreBytes ? await unpackCore() : [];
  let offset = coreBytes;
  for (const [index, bytes] of [candidateBytes, forecastBytes].entries()) {
    if (!bytes) continue;
    const relativePath = WEATHER_PROGRESS_SIDECARS[index];
    if (files.some(entry => entry.relativePath === relativePath)) fail();
    const sourcePath = path.join(verifiedRoot, relativePath);
    await fs.mkdir(path.dirname(sourcePath), { recursive: true, mode: 0o700 });
    const sha256 = await copyAuthenticatedRange(file, sourcePath, offset, bytes, lifetime);
    files.push({ relativePath, sourcePath, bytes, sha256 });
    offset += bytes;
  }
  return files;
}
