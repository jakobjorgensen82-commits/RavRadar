import {execFileSync} from 'node:child_process';
import {mkdir, realpath, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readRawCacheContentIdentity} from './lib/raw-cache-content-identity.mjs';
import {makeRawCacheSaveIntent} from './lib/raw-cache-save-intent.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = 'jakobjorgensen82-commits/RavRadar';
const WORKFLOW = REPO + '/.github/workflows/run-current-weather-once.yml@refs/heads/main';

async function main(env) {
  if (process.argv.length !== 2 || process.platform !== 'linux' || env.RUNNER_ENVIRONMENT !== 'github-hosted'
      || env.GITHUB_ACTIONS !== 'true' || env.GITHUB_REPOSITORY !== REPO || env.GITHUB_WORKFLOW_REF !== WORKFLOW
      || env.GITHUB_REF !== 'refs/heads/main' || env.GITHUB_EVENT_NAME !== 'workflow_dispatch'
      || env.GITHUB_ACTOR !== 'github-actions[bot]' || env.GITHUB_TRIGGERING_ACTOR !== 'github-actions[bot]'
      || env.GITHUB_RUN_ATTEMPT !== '1' || env.GITHUB_WORKSPACE !== ROOT
      || !/^[1-9][0-9]+$/.test(env.GITHUB_RUN_ID ?? '') || !/^[1-9][0-9]+$/.test(env.RAW_SAVE_BUDGET ?? '')
      || !['initial', 'retry'].includes(env.RAW_SAVE_PHASE)
      || !path.isAbsolute(env.RUNNER_TEMP ?? '') || await realpath(env.RUNNER_TEMP) !== env.RUNNER_TEMP) {
    throw new Error('DMI_RAW_SAVE_INTENT_SCOPE');
  }
  const head = env.GITHUB_SHA;
  for (const ref of ['HEAD', 'origin/main']) {
    if (execFileSync('git', ['rev-parse', ref + '^{commit}'], {cwd: ROOT, encoding: 'utf8'}).trim() !== head) {
      throw new Error('DMI_RAW_SAVE_INTENT_SOURCE');
    }
  }
  const identity = await readRawCacheContentIdentity(path.join(ROOT, '.cache', 'dmi-grib'));
  const intent = makeRawCacheSaveIntent({
    runId: Number(env.GITHUB_RUN_ID), head, key: env.RAW_SAVE_KEY,
    budget: Number(env.RAW_SAVE_BUDGET), identity,
  });
  const output = path.join(env.RUNNER_TEMP, 'ravradar-dmi-raw-save-intent-' + env.RAW_SAVE_PHASE);
  await mkdir(output, {mode: 0o700});
  await writeFile(path.join(output, 'intent.json'), JSON.stringify(intent), {mode: 0o600, flag: 'wx'});
}

try {
  await main(process.env);
} catch {
  console.error('DMI_RAW_SAVE_INTENT_UNAVAILABLE');
  process.exitCode = 2;
}
