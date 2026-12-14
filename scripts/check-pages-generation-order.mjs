import fs from 'node:fs/promises';
import { assertMonotonicPagesGeneration, fetchBoundedPublicManifestBytes } from './lib/pages-generation-order.mjs';

const args = process.argv.slice(2);
const option = name => { const at = args.indexOf(name); return at < 0 ? null : args[at + 1]; };
const handoff = option('--handoff');
const output = option('--write-public-source');
if (Boolean(handoff) === Boolean(output)) throw new Error('Generation observation requires one exact handoff or destination');
const recoverySourceSha256 = option('--recovery-source-sha256');
const base = option('--base-url')?.replace(/\/$/, '');
const url = new URL(base === 'https://jakobjorgensen82-commits.github.io/RavRadar'
  ? 'https://ravradar.dk' : base);
url.pathname = `${url.pathname.replace(/\/$/, '')}/data/live/manifest.json`;
url.searchParams.set('ravscore-observation', `generation-admission-${process.env.GITHUB_RUN_ID}-${process.env.GITHUB_RUN_ATTEMPT}-${Date.now()}`);
const publicBytes = await fetchBoundedPublicManifestBytes(url, { retryTransientStatus: Boolean(output) });
const publicText = new TextDecoder('utf-8', { fatal: true }).decode(publicBytes);
if (output) {
  JSON.parse(publicText);
  await fs.writeFile(output, publicBytes, { mode: 0o600 });
} else {
  const targetText = await fs.readFile(`${handoff}/manifest.json`, 'utf8');
  const reuseReport = await fs.readFile(`${handoff}/code-only-reuse.json`, 'utf8').then(JSON.parse)
    .catch(error => { if (error.code === 'ENOENT') return null; throw error; });
  console.log(assertMonotonicPagesGeneration({ targetText, publicText, reuseReport, recoverySourceSha256 }));
}
