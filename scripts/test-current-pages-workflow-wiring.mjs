// Current Pages safety only: raw checkout files, no historical projection or inverse imports.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const rawWorkflow = async relative => (await fs.readFile(new URL(relative, import.meta.url), 'utf8')).replaceAll('\r\n', '\n');

// Check actual full-checkout preparation before the unchanged historical view.
const fullGitPinPreparationSteps = [
  'Prepare exact pinned Candidate G source before source validation',
  'Ensure exact historical Candidate G source is present for full validation',
];
function fullGitPinPreparationStep(source, name) {
  const marker='      - name: '+name+'\n', start=source.indexOf(marker);
  assert.equal(source.split(marker).length,2,'One exact normal pin preparation step');
  const end=source.indexOf('\n      - ',start+marker.length);
  return source.slice(start,end<0?source.length:end);
}
function assertFullGitPinPreparation(source) {
  for(const [index,name]of fullGitPinPreparationSteps.entries()){
    const block=fullGitPinPreparationStep(source,name);
    assert.doesNotMatch(block,/git fetch[^\n]*(?:--depth|--deepen|--unshallow)/,
      'Normal pin preparation must preserve a complete checkout');
    const fetched=index===0?'            test "$(git rev-parse FETCH_HEAD^{commit})" = "$legacy_source_head"\n':'';
    assert.ok(block.includes('          if ! git cat-file -e "${legacy_source_head}^{commit}" 2>/dev/null; then\n'
      +'            git fetch --no-tags origin "$legacy_source_head"\n'+fetched+'          fi\n'),
      'Fetch only a missing pinned commit; preserve fetched identity verification');
    for(const suffix of ['commit','tree'])assert.ok(block.includes(
      '          test "$(git rev-parse "${legacy_source_head}^{'+suffix+'}")" = "$legacy_source_'+(suffix==='commit'?'head':'tree')+'"'),
      'Always verify the exact pinned commit and tree');
    assert.equal((block.match(/^\s+git fetch /gm)??[]).length,index===0?2:1,
      'No additional unguarded pin fetch');
    if(index===0)assert.ok(block.includes('            if ! git cat-file -e "${original_head}^{commit}"; then\n'
      +'              git fetch --no-tags origin "$original_head"\n            fi\n'
      +'            test "$(git rev-parse "${original_head}^{commit}")" = "$original_head"'),
      'Both original readers retain conditional no-depth fetching and exact identities');
  }
}

test('current Pages workflow preserves full Git pin preparation and every original mutation refusal', async () => {
const actualFullGitBuildSource=(await rawWorkflow('../.github/workflows/reusable-weather-build.yml')).replace(/\r\n/g,'\n');
assertFullGitPinPreparation(actualFullGitBuildSource);
for(const name of fullGitPinPreparationSteps){
  const block=fullGitPinPreparationStep(actualFullGitBuildSource,name);
  for(const changed of [
    block.replace('git fetch --no-tags origin','git fetch --no-tags --depth=1 origin'),
    block.replace('if ! git cat-file','if git cat-file'),
    ...['commit','tree'].map(suffix=>block.replace(
      '          test "$(git rev-parse "${legacy_source_head}^{'+suffix+'}")" = "$legacy_source_'+(suffix==='commit'?'head':'tree')+'"','')),
    block+'\n          git fetch --no-tags origin "$legacy_source_head"\n',
  ])assert.throws(()=>assertFullGitPinPreparation(actualFullGitBuildSource.replace(block,()=>changed)));
}
});

const blocks = text => text.split(/(?=^      - (?:name:|uses:))/m).slice(1);
const step = (text, name) => blocks(text).find(block => block.startsWith('      - name: ' + name + '\n'));
function selector(block) {
  const condition = block.match(/^        if: (.+)$/m);
  if (!condition) return 'true';
  if (condition[1] !== '>-') return condition[1];
  const trailing = block.slice(condition.index + condition[0].length + 1);
  const lines = trailing.match(/^(?: {10,}\S[^\n]*\n)+/)?.[0].trim().split('\n');
  assert.ok(lines, 'A folded step condition must have an indented expression');
  return lines.map(line => line.trim()).join(' ');
}
const evaluate = (expression, inputs, overrides = {}) => runInNewContext(expression
  .replace(/^\$\{\{\s*|\s*\}\}$/g, '').replace(/\bsteps\.([a-z][a-z0-9-]*)/g, (_, id) => `steps[${JSON.stringify(id)}]`),
  { inputs, steps: new Proxy(overrides, { get: (o, key) => o[key] ?? { outcome: 'success', outputs: {
    should_run: 'true', action: 'integrated-historical-maintenance', required: 'true', available: 'true',
    disposition: 'MEASURED_WARMUP_PUBLISHED', maintenance_completed: 'true', reused: 'false',
  } } }), github: { ref: 'refs/heads/main', event_name: 'workflow_dispatch' },
  success: () => true, always: () => true, cancelled: () => false, failure: () => false, hashFiles: () => 'synthetic' });
const defaults = { completed_private_runtime: false, checkpoint_only: false, quick_confirmation: false,
  quick_progress_source: '', weather_state_epoch_bootstrap: false, weather_state_epoch_checkpoint_reentry: false,
  native_sampling_identity_original_recovery: false, extended_provider_bootstrap: false, produce_weather_handoff: false };
const providerNames = ['Update DMI bulk model cache', 'Fill only exact-hour DMI gaps from Copernicus',
  'Fill only the exact remaining current gaps from Open-Meteo', 'Update central weather cache',
  'Prepare only an explicitly requested READY point activation',
  'Advance private point-candidate readiness without public score impact',
  'Atomically promote the validated point candidate in central admin storage',
  'Refuse a point activation without a successful exact-point weather rebuild',
  'Restore encrypted private weather progress only', 'Bind optional progress to the exact protected baseline'];



function currentStepById(source, id) {
  const found = blocks(source).filter(block => block.includes('\n        id: ' + id + '\n'));
  assert.equal(found.length, 1, 'One current step for ' + id);
  return found[0];
}
function evaluateCurrentMode(block, completed, changes = {}, pendingPromotion = false) {
  const rows = {
    preflight: { outputs: { should_run: 'true' } },
    weather: { outcome: completed ? 'skipped' : 'success' },
    'completed-runtime-admission': { outcome: completed ? 'success' : 'skipped' },
    'checkpoint-disposition': { outputs: { disposition: 'READY_PUBLISHED' } },
    'operational-action': { outputs: { action: 'integrated-historical-maintenance' } },
    'private-build-stage-seal': { outcome: 'success' },
    'private-runtime-publish': { outcome: 'success' },
    'private-runtime-install': { outcome: 'success' },
    'weather-source-handoff': { outputs: { reused: 'false' } },
    'targeted-copernicus-cache': { outputs: { source_stage_ready: 'false' } },
    'dmi-bulk': { outcome: 'success' },
    ...changes,
  };
  const expression = selector(block);
  return runInNewContext(expression.replace(/^\$\{\{\s*|\s*\}\}$/g, '')
    .replace(/\bsteps\.([a-z][a-z0-9-]*)/g, (_, id) => 'steps[' + JSON.stringify(id) + ']'), {
    inputs: { ...defaults, current_family_cold_start: false, completed_private_runtime: completed },
    steps: new Proxy(rows, { get(target, key) {
      assert.ok(Object.hasOwn(target, key), 'The current-mode fixture must define ' + String(key));
      return target[key];
    } }),
    always: () => true, success: () => true, cancelled: () => false, failure: () => false,
    github: { ref: 'refs/heads/main', event_name: 'workflow_dispatch' },
    hashFiles: pattern => {
      assert.equal(pattern, '.cache/coastal-point-staging/pending-promotion.json');
      return pendingPromotion ? 'synthetic-pending-promotion' : '';
    },
  });
}
function assertCurrentModeRelations(source) {
  const at = id => source.indexOf(currentStepById(source, id));
  const precedes = (first, second) => assert.ok(at(first) < at(second), first + ' must precede ' + second);
  // Dependency edges, not one historical total ordering. The encrypted
  // unpublished B stage is deliberately allowed before final validation.
  for (const [first, second] of [
    ['private-runtime-bundle-spec', 'private-runtime-bundle-create'],
    ['private-runtime-bundle-create', 'private-build-stage-seal'],
    ['private-build-stage-seal', 'private-build-stage-upload'],
    ['private-build-stage-upload', 'full-validation'],
    ['full-validation', 'checkpoint-build'], ['release-gate', 'checkpoint-build'],
    ['checkpoint-build', 'checkpoint-save'], ['checkpoint-save', 'private-runtime-publish'],
    ['private-runtime-publish', 'checkpoint-publish'],
    ['completed-runtime-admission', 'completed-runtime-target'],
    ['completed-runtime-target', 'private-runtime-publish'],
    ['checkpoint-publish', 'current-grid-pages-target'],
    ['current-grid-pages-target', 'current-grid-pages-upload'],
    ['current-grid-pages-upload', 'current-grid-pages-artifact-seal'],
    ['current-grid-pages-artifact-seal', 'current-grid-edge-publication'],
    ['current-grid-edge-publication', 'current-grid-backend-readiness'],
  ]) precedes(first, second);
  const protectedIds = ['private-runtime-bundle-spec', 'private-runtime-bundle-create',
    'private-build-stage-seal', 'checkpoint-build', 'checkpoint-save',
    'private-runtime-publish', 'checkpoint-publish'];
  for (const completed of [false, true]) {
    for (const id of protectedIds) {
      const block = currentStepById(source, id);
      assert.equal(evaluateCurrentMode(block, completed), true, id + ': valid current mode');
      assert.equal(evaluateCurrentMode(block, completed, { preflight: { outputs: { should_run: 'false' } } }), false,
        id + ': no work without the actual preflight');
      assert.equal(evaluateCurrentMode(block, completed, { weather: { outcome: 'failure' },
        'completed-runtime-admission': { outcome: 'failure' } }), false,
        id + ': neither failed fresh weather nor failed completed admission grants publication');
      assert.doesNotMatch(selector(block), /always\(\)|failure\(\)|cancelled\(\)/,
        id + ': protected work retains the normal preceding-success requirement');
    }
    assert.equal(evaluateCurrentMode(currentStepById(source, 'completed-runtime-target'), completed), completed,
      'Only the selected completed mode enters completed-target admission');
    assert.equal(evaluateCurrentMode(currentStepById(source, 'private-build-stage-seal'), completed, {}, true), false,
      'A pending point promotion cannot authorize sealing a completed build');
    assert.equal(evaluateCurrentMode(currentStepById(source, 'checkpoint-publish'), completed,
      { 'private-runtime-publish': { outcome: 'failure' } }), false,
      'S cannot be published after failed B publication');
    for (const id of ['private-build-stage-seal', 'checkpoint-build', 'checkpoint-save', 'checkpoint-publish'])
      assert.equal(evaluateCurrentMode(currentStepById(source, id), completed,
        { 'checkpoint-disposition': { outputs: { disposition: 'UNKNOWN' } } }), false,
        id + ': an unknown checkpoint disposition cannot enter this mode');
  }
  const stage = currentStepById(source, 'private-build-stage-seal');
  assert.match(stage, /if test -n "\$COMPLETED_STAGE_SOURCE"; then[\s\S]*ordinary-completed-stage-admission\.mjs preserve-cipher[\s\S]*else[\s\S]*staged-private-production-runtime\.mjs seal/);
  assert.match(stage, /--source-head "\$GITHUB_SHA"[\s\S]*--repository "\$GITHUB_REPOSITORY"[\s\S]*--run-id "\$GITHUB_RUN_ID"[\s\S]*--run-attempt "\$GITHUB_RUN_ATTEMPT"/);
  assert.match(currentStepById(source, 'private-runtime-publish'), /if test -n "\$COMPLETED_STAGE_SOURCE"; then[\s\S]*ordinary-completed-stage-admission\.mjs publish[\s\S]*else[\s\S]*publish-private-weather-runtime\.mjs/);
  const beforeB = step(source, 'Prove the whole recreated B manifest and installed originals are unchanged');
  assert.ok(source.indexOf(beforeB) < at('private-runtime-publish'), 'Original B proof precedes protected B publication');
  assert.match(beforeB, /ordinary-completed-stage-admission\.mjs before-publish[\s\S]*else[\s\S]*completed-private-runtime-admission\.mjs before-publish/);
  const disposition = step(source, 'Refuse current-family B publication without a completable checkpoint disposition');
  assert.ok(source.indexOf(disposition) < at('private-runtime-publish'), 'Disposition admission precedes B publication');
  assert.match(disposition, /CHECKPOINT_DISPOSITION: \$\{\{ steps\.checkpoint-disposition\.outputs\.disposition \}\}/);
  assert.match(disposition, /assertPrivateRuntimeCheckpointPublicationDisposition\(descriptor, process\.env\.CHECKPOINT_DISPOSITION\)/);
  const main = currentStepById(source, 'private-runtime-write-authority');
  assert.ok(source.indexOf(main) < at('private-runtime-publish'), 'Current main authority precedes B publication');
  assert.match(main, /test "\$GITHUB_REF" = "refs\/heads\/main"/);
  assert.match(main, /test "\$\(git rev-parse HEAD\)" = "\$GITHUB_SHA"/);
  assert.match(main, /test "\$\(git rev-parse origin\/main\)" = "\$GITHUB_SHA"/);
  assert.match(main, /live_main=\$\(node scripts\/protected-operational-reentry-evidence\.mjs --read-live-main-head\)\n +test "\$live_main" = "\$GITHUB_SHA"/);
  const saved = currentStepById(source, 'pages-repeat-saved-pair');
  assert.match(saved, /if: inputs\.fresh_after_pages_failure == true && steps\.preflight\.outputs\.should_run == 'true'/);
  assert.match(saved, /test "\$\{\{ inputs\.completed_private_runtime \}\}" = false/);
  assert.match(saved, /RAVRADAR_PAGES_REPEAT_ANCHOR: \$\{\{ inputs\.prior_pages_anchor \}\}/);
}


export function assertCurrentCompletedRuntimeWorkflow(actualBuild, actualOnce) {
  assert.equal((actualOnce.match(/^      completed_private_runtime:/gm) ?? []).length, 3,
    'One manual declaration, one checked job output and one actual build forwarding');
  assert(actualOnce.includes('target_hour: ${{ steps.target-selection.outputs.target_hour }}'));
  assert(actualOnce.includes('completed_private_runtime: ${{ steps.target-selection.outputs.completed_private_runtime }}'));
  assert(actualOnce.includes("completed_private_runtime: ${{ needs.current-main-target.outputs.completed_private_runtime == 'true' }}"));
  const cacheLock = step(actualOnce, 'Lock the canonical UTC production hour');
  assert(cacheLock.includes("inputs.checkpoint_target_hour == '' && inputs.completed_private_runtime != true &&"));
  assert(cacheLock.includes("steps.automatic-completed-target.outcome == 'skipped' ||"));
  assert(cacheLock.includes("steps.automatic-completed-target.outputs.completed_private_runtime == 'false'"));
  assert(actualOnce.includes('COMPLETED_RUNTIME_OUTCOME: ${{ needs.build-and-prepare.outputs.completed_runtime_outcome }}'));
  assert(actualBuild.includes('weather_outcome: ${{ steps.weather.outcome }}'));
  assert(actualBuild.includes('completed_runtime_outcome: ${{ steps.completed-runtime-target.outcome }}'));
  for (const name of providerNames) {
    for (const completed of [false, true])
      assert.equal(evaluateCurrentMode(step(actualBuild, name), completed), !completed,
        name + ': fresh work only in the actual fresh mode');
  }
  for (const name of ['Restore newest compatible private runtime from protected storage',
    'Describe the exact restored private generation',
    'Install only the allowlisted restored private runtime files']) {
    const block = step(actualBuild, name);
    assert(block, name);
    assert.equal(evaluate(selector(block), { ...defaults, completed_private_runtime: true }, {
      'assistant-later-h0-source': { outputs: { required: 'false' } },
    }), true, name);
  }
  assertCurrentModeRelations(actualBuild);
  const target = step(actualBuild, 'Preserve the exact current-grid Pages target before remote upload');
  for (const proof of ['steps.full-validation.outcome', 'steps.release-gate.outcome',
    'steps.checkpoint-save.outcome', 'steps.checkpoint-publish.outcome',
    'steps.private-runtime-publish.outcome', 'steps.ravscore-integrated-runtime-audit.outputs.runtime_audit_outcome'])
    assert(target.includes('test "${{ ' + proof + ' }}" = success'), proof);
  assert(target.includes('steps.completed-runtime-target.outcome || steps.weather.outcome'));
  const completedTarget = step(actualBuild, 'Refuse completed-runtime target or calibration mismatch before any new S or B publication');
  assert(completedTarget.includes('validate-completed-runtime-target'));
  assert(completedTarget.includes('test "${{ steps.ravscore-integrated-runtime-audit.outputs.runtime_audit_outcome }}" = success'));
  assert.equal(evaluate(selector(step(actualBuild, 'Restore newest compatible private runtime from protected storage')),
    { ...defaults, completed_private_runtime: true }, { 'assistant-later-h0-source': { outputs: { required: 'true' } } }), false,
    'The actual assistant source branch must retain its separate restore exclusion');
  assert(step(actualBuild, 'Prove the whole recreated B manifest and installed originals are unchanged')
    .includes('completed-private-runtime-admission.mjs before-publish'));
  assert.equal(actualBuild.split("      - uses: actions/checkout@v7\n        with:\n          fetch-depth: 0\n").length, 2, 'One full-history checkout on the current ordinary route');
  assert.equal(actualBuild.includes("          fetch-depth: ${{ inputs.completed_private_runtime && '0' || '1' }}"), false, 'The old conditional depth remains historical only');
}

test('current weather publisher preserves protected authority and refuses caller replacement', async () => {
  const { publishPrivateWeatherRuntime } = await import('./publish-private-weather-runtime.mjs');
  for (const key of ['storage', 'policy']) {
    await assert.rejects(publishPrivateWeatherRuntime({ [key]: {} }), {
      code: 'PRIVATE_WEATHER_PUBLICATION_OPTION_INVALID',
    });
  }

  const forbiddenTransport = () => {
    throw new Error('Transport must not run for an invalid source head');
  };
  await assert.rejects(publishPrivateWeatherRuntime({
    sourceHead: 'invalid-source-head',
    request: forbiddenTransport,
  }, {
    storageBackend: 'r2',
    accountId: 'a'.repeat(32),
    accessKeyId: 'synthetic-id',
    secretAccessKey: 'synthetic-secret',
    fetchImpl: forbiddenTransport,
  }), { message: 'Private runtime archive requires an exact source head' });
});

test('current Pages workflow keeps completed-runtime B S gates and provider exclusion on raw callers', async () => {
  const [build, once] = await Promise.all(['../.github/workflows/reusable-weather-build.yml', '../.github/workflows/run-current-weather-once.yml'].map(rawWorkflow));
  assertCurrentCompletedRuntimeWorkflow(build, once);

  const changeStep = (name, original, replacement) => {
    const current = step(build, name);
    assert.ok(current, 'An actual named current step is required: ' + name);
    assert.equal(current.split(original).length, 2, 'One exact mutation operand in ' + name);
    return build.replace(current, () => current.replace(original, replacement));
  };
  const changeOutput = (original, replacement) => {
    assert.equal(build.split(original).length, 2, 'One exact actual output declaration');
    return build.replace(original, replacement);
  };
  const pagesTarget = 'Preserve the exact current-grid Pages target before remote upload';
  const mutations = [
    ['completed-mode provider exclusion', changeStep('Update DMI bulk model cache',
      'inputs.completed_private_runtime != true', 'true')],
    ['restored original installation', changeStep('Install only the allowlisted restored private runtime files',
      'id: private-runtime-install\n', 'id: private-runtime-install\n        if: false\n')],
    ['full validation before Pages target', changeStep(pagesTarget,
      'test "${{ steps.full-validation.outcome }}" = success', 'true')],
    ['release gate before Pages target', changeStep(pagesTarget,
      'test "${{ steps.release-gate.outcome }}" = success', 'true')],
    ['protected S publication before Pages target', changeStep(pagesTarget,
      'test "${{ steps.checkpoint-publish.outcome }}" = success', 'true')],
    ['completed-target runtime audit', changeStep('Refuse completed-runtime target or calibration mismatch before any new S or B publication',
      'test "${{ steps.ravscore-integrated-runtime-audit.outputs.runtime_audit_outcome }}" = success', 'true')],
    ['actual Pages upload identity', changeStep('Current-grid pre-Edge - Upload GitHub Pages artifact',
      'id: current-grid-pages-upload\n', 'id: moved-pages-upload\n')],
    ['authenticated completed outcome', changeOutput(
      'completed_runtime_outcome: ${{ steps.completed-runtime-target.outcome }}', 'completed_runtime_outcome: success')],
    ['unchanged installed originals before B publication', changeStep('Prove the whole recreated B manifest and installed originals are unchanged',
      'completed-private-runtime-admission.mjs before-publish', 'true')],
    ['actual fresh weather outcome', changeOutput(
      'weather_outcome: ${{ steps.weather.outcome }}', 'weather_outcome: success')],
  ];
  for (const [contract, changed] of mutations) {
    assert.notEqual(changed, build, contract);
    assert.throws(() => assertCurrentCompletedRuntimeWorkflow(changed, once), contract);
  }

});

test('current Pages workflow guards both weather bases before publication', async () => {
  const raw = await rawWorkflow('../.github/workflows/reusable-weather-build.yml');
  assert.match(raw, /      fresh_after_pages_failure:\n        required: false\n        type: boolean\n        default: false\n/);
  assert.match(raw, /      prior_pages_anchor:\n        required: false\n        type: string\n        default: ''\n/);
  const admit = 'node scripts/pages-cancelled-replay-continuity.mjs admit';
  const compare = 'node scripts/pages-cancelled-replay-continuity.mjs compare';
  const savedNoLoss = 'node scripts/check-public-weather-continuity.mjs';
  const privatePublish = '      - name: Publish bounded private runtime with one protected rollback generation';
  const checkpointPublish = '      - name: Publish atomic RavScore checkpoint to protected admin storage';
  const order = [admit, '      - name: Update central weather cache', savedNoLoss, compare, privatePublish, checkpointPublish];
  assert.deepEqual(order.map(marker => raw.indexOf(marker)), order.map(marker => raw.indexOf(marker)).sort((a,b) => a-b));
  for (const marker of order) assert.ok(raw.includes(marker), marker);
});

test('fresh weather after a closed Pages failure accepts only an attested paired route', async () => {
  const raw = await rawWorkflow('../.github/workflows/reusable-weather-build.yml');
  const step = coldStep(raw, 'Verify the exact saved pair before fresh weather after a closed Pages failure');
  const bindings = {
    PAIRED_ROUTE_REQUIRED: 'steps.paired-checkpoint-route.outputs.required',
    PAIRED_ROUTE_OUTCOME: 'steps.paired-checkpoint-route.outcome',
    PAIRED_RECONCILE_OUTCOME: 'steps.paired-checkpoint-reconcile.outcome',
    PAIRED_RECONCILE_PROVED: 'steps.paired-checkpoint-reconcile.outputs.paired',
  };
  for (const [name, expression] of Object.entries(bindings)) {
    assert.ok(step.includes('          ' + name + ': ${{ ' + expression + ' }}'));
  }
  const { isPagesOnlyWeatherBuildChange } = await import('./source-current-contract-plan.mjs');
  const earlierStep = step.replace(/^          PAIRED_(?:ROUTE|RECONCILE)_[A-Z]+: .*\n/gm, '')
    .replace(/          case "\$PAIRED_ROUTE_REQUIRED:\$PAIRED_ROUTE_OUTCOME" in\n[\s\S]*?          esac\n/,
      '          test "${{ steps.paired-checkpoint-route.outputs.required }}" != true\n');
  const earlierWorkflow = raw.replace(step, earlierStep);
  assert.notEqual(earlierWorkflow, raw);
  assert.equal(isPagesOnlyWeatherBuildChange(earlierWorkflow, raw), true);
  assert.equal(isPagesOnlyWeatherBuildChange(raw, earlierWorkflow), false);
  const weakened = raw.replace(step, step.replace('= success:true', '= success:false'));
  assert.equal(isPagesOnlyWeatherBuildChange(earlierWorkflow, weakened), false);
  const differentCommand = raw.replace(step, step.replace('pages-cancelled-replay-continuity.mjs admit',
    'pages-cancelled-replay-continuity.mjs compare'));
  assert.equal(isPagesOnlyWeatherBuildChange(earlierWorkflow, differentCommand), false);
  const normalGuards = {
    'inputs.completed_private_runtime': 'false',
    'steps.private-runtime-install.outcome': 'success',
    'steps.exact-weather-recovery.outputs.required': 'false',
    'steps.historical-wave-predecessor.outputs.required': '',
  };
  const program = step.split('        run: |\n')[1].replace(/^ {10}/gm, '')
    .replace(/\$\{\{ ([a-z_.-]+) \}\}/g, (_, key) => {
      assert.ok(Object.hasOwn(normalGuards, key), key);
      return normalGuards[key];
    });
  const shell = process.platform === 'win32'
    ? path.resolve(execFileSync('git', ['--exec-path'], { encoding: 'utf8' }).trim(), '../../../usr/bin/sh.exe')
    : 'bash';
  const sentinel = 'node(){ test "$*" = "scripts/pages-cancelled-replay-continuity.mjs admit" && echo ADMITTED; };\n';
  for (const [required, route, reconciled, proved, allowed] of [
    ['true', 'success', 'success', 'true', true],
    ['true', 'success', 'success', '', false],
    ['true', 'success', 'skipped', '', false],
    ['true', 'success', 'failure', 'true', false],
    ['true', 'skipped', 'success', 'true', false],
    ['false', 'success', 'skipped', '', true],
    ['', 'skipped', 'skipped', '', true],
    ['', 'success', 'skipped', '', false],
    ['unknown', 'success', 'skipped', '', false],
  ]) {
    const env = { ...process.env, PAIRED_ROUTE_REQUIRED: required, PAIRED_ROUTE_OUTCOME: route,
      PAIRED_RECONCILE_OUTCOME: reconciled, PAIRED_RECONCILE_PROVED: proved };
    const execute = () => execFileSync(shell, ['-c', sentinel + program], { env, encoding: 'utf8', stdio: 'pipe' });
    if (allowed) assert.equal(execute().trim(), 'ADMITTED');
    else assert.throws(execute, error => error.status === 1 && error.stdout === '');
  }
});

function coldBlock(source, header) {
  const marker = header + '\n', at = source.indexOf(marker);
  assert(at >= 0, 'Actual C workflow block: ' + header);
  const indent = header.match(/^ */)[0].length, kept = [];
  for (const line of source.slice(at + marker.length).split('\n')) {
    if (line.trim() && line.match(/^ */)[0].length <= indent) break;
    kept.push(line);
  }
  return kept.join('\n');
}
const coldStep = (source, name) => coldBlock(source, '      - name: ' + name);

function coldEvaluate(expression, context) {
  return runInNewContext(expression.replace(/^\$\{\{\s*|\s*\}\}$/g, '')
    .replace(/\b(needs|steps)\.([a-zA-Z0-9_-]+)/g, (_, root, key) => root + '[' + JSON.stringify(key) + ']'),
  { inputs: {}, always: () => true, cancelled: () => false, ...context });
}

test('scheduled weather keeps its fresh hour and uses one exclusive immediate-retry route', async () => {
  const [once, deploy, action, retryCli] = await Promise.all([
    '../.github/workflows/run-current-weather-once.yml',
    '../.github/workflows/reusable-pages-deploy.yml',
    '../.github/actions/deploy-ravradar-pages/action.yml',
    './deploy-ordinary-pages-with-immediate-retry.mjs',
  ].map(rawWorkflow));
  const currentMain = coldBlock(once, '  current-main-target:');
  const select = coldStep(currentMain, 'Require one canonical target hour and completed-runtime decision');
  assert.match(currentMain, /id: cache-state[\s\S]*check-copernicus-current-hour\.py/);
  assert.doesNotMatch(select, /success:true\)|completed=true\s*\n\s*target="\$AUTO_TARGET"/);
  assert.match(select, /target="\$\{CHECKPOINT_TARGET:-\$CACHE_TARGET\}"/);
  assert.match(once, /ordinary_immediate_retry: \$\{\{ needs\.current-main-target\.outputs\.ordinary_scheduled == 'true' \}\}/);
  assert.match(deploy, /id: deployment\n        uses: \.\/\.github\/actions\/deploy-ravradar-pages/);
  assert.match(deploy, /id: public-verification[\s\S]*--base-url "\$\{\{ steps\.deployment\.outputs\.page_url \}\}"/);
  assert.match(deploy, /steps\.deployment\.outcome == 'failure' && steps\.deployment\.outputs\.closed_unpublished == 'true'/);
  const standard = coldBlock(action, '    - name: Deploy with the standard Pages action');
  const scheduled = coldBlock(action, '    - name: Deploy ordinary weather with one bounded immediate retry');
  assert.match(standard, /^      uses: actions\/deploy-pages@v5$/m);
  assert.match(standard, /^      if: \$\{\{ inputs\.immediate_retry != 'true' \}\}$/m);
  assert.match(scheduled, /^      if: \$\{\{ inputs\.immediate_retry == 'true' \}\}$/m);
  for (const immediate_retry of ['false', 'true']) {
    const context = { inputs: { immediate_retry } };
    assert.equal(coldEvaluate(scheduled.match(/^      if: (.+)$/m)[1], context), immediate_retry === 'true');
    assert.equal(coldEvaluate(standard.match(/^      if: (.+)$/m)[1], context), immediate_retry !== 'true');
  }
  assert.match(standard, /artifact_name: \$\{\{ inputs\.artifact_name \}\}/);
  assert.match(standard, /token: \$\{\{ inputs\.github_token \}\}/);
  assert.doesNotMatch(standard,/SUPABASE|supabase/);
  assert.match(scheduled,/SUPABASE_URL: \$\{\{ inputs\.supabase_url \}\}/);
  assert.match(scheduled,/SUPABASE_SERVICE_ROLE_KEY: \$\{\{ inputs\.supabase_service_role_key \}\}/);
  assert.match(deploy,/supabase_url: \$\{\{ secrets\.SUPABASE_URL \}\}/);
  assert.match(deploy,/supabase_service_role_key: \$\{\{ secrets\.SUPABASE_SERVICE_ROLE_KEY \}\}/);
  assert.match(action, /run: node scripts\/deploy-ordinary-pages-with-immediate-retry\.mjs/);
  // The actual CLI closure program is behavior-tested in test-ordinary-pages-immediate-retry.
  // This workflow check owns only the output name consumed above.
  assert.match(retryCli, /closed_unpublished=true/);
  assert.match(retryCli, /const first = deliveries\[0\];[\s\S]*!hasSealedPagesRetryEvidence\(first\)/);
  assert.match(retryCli,/readProtectedPagesWriterSnapshot\([\s\S]*expectedSnapshot:writerSnapshot/);
  assert.match(retryCli,/beforeCreate: async intent =>[\s\S]*currentSeal[\s\S]*if \(!await revalidateWriter\(\)\) return false;[\s\S]*fs\.writeFile\(file/);
  assert.doesNotMatch(retryCli,/console\.(?:log|error).*SUPABASE|console\.(?:log|error).*serviceRoleKey/);
});


test('current weather support contains only bounded run metadata', async () => {
  const source = await rawWorkflow('../.github/workflows/reusable-weather-build.yml');
  const start = source.indexOf('      - name: Build RavRadar support package');
  const end = source.indexOf('      - name: Upload RavRadar support package', start);
  assert(start >= 0 && end > start);
  const supportBlock = source.slice(start, end);
  assert.doesNotMatch(supportBlock, /\brsync\b|_support\/project|\bcp\s/,
    'Support must write only fixed metadata instead of copying the working project');
  assert.match(supportBlock, /node scripts\/write-support-run-metadata\.mjs\n/);
  const supportWriter = new URL('./write-support-run-metadata.mjs', import.meta.url);
  const supportRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'rr-support-metadata-'));
  try {
    await fs.mkdir(path.join(supportRoot, '_support/run-metadata'), { recursive: true });
    for (const directory of ['data/live', '.cache']) {
      await fs.mkdir(path.join(supportRoot, directory), { recursive: true });
      await fs.writeFile(path.join(supportRoot, directory, 'never-copy.json'), '{"privateMarker":"MUST_NOT_COPY"}');
    }
    await fs.writeFile(path.join(supportRoot, 'never-copy-project.txt'), 'MUST_NOT_COPY');
      const environment = { GITHUB_REPOSITORY: 'owner/repository', GITHUB_RUN_NUMBER: '7',
      GITHUB_SHA: 'a'.repeat(40), GITHUB_REF: 'refs/heads/main' };
    const execute = env => execFileSync(process.execPath, [fileURLToPath(supportWriter)],
      { cwd: supportRoot, env, stdio: ['ignore', 'pipe', 'pipe'], timeout: 10000 });
    execute(environment);
    assert.deepEqual(await fs.readdir(path.join(supportRoot, '_support')), ['run-metadata']);
    const metadata = path.join(supportRoot, '_support/run-metadata');
    assert.deepEqual((await fs.readdir(metadata)).sort(), ['github-run.txt', 'support-format.json']);
    const runText = await fs.readFile(path.join(metadata, 'github-run.txt'), 'utf8');
    assert.match(runText, /^repository=owner\/repository\nrun_number=7\nsha=a{40}\nref=refs\/heads\/main\ngenerated_at=[^\n]+\n$/);
    const descriptorText = await fs.readFile(path.join(metadata, 'support-format.json'), 'utf8');
    assert.deepEqual(JSON.parse(descriptorText), {
      schemaVersion: 'ravradar-support-metadata-v1', kind: 'RUN_IDENTITY_ONLY',
      sourceCommit: environment.GITHUB_SHA,
      sourceUrl: 'https://github.com/owner/repository/tree/' + environment.GITHUB_SHA,
      projectSnapshotIncluded: false, weatherPayloadIncluded: false,
      privatePayloadIncluded: false, recoveryArtifact: false,
    });
    assert(Buffer.byteLength(runText) + Buffer.byteLength(descriptorText) <= 8192);
    assert(!runText.includes('MUST_NOT_COPY') && !descriptorText.includes('MUST_NOT_COPY'));
    assert.throws(() => execFileSync(process.execPath, [fileURLToPath(supportWriter), '--private-input'],
    { cwd: supportRoot, env: environment, stdio: ['ignore', 'pipe', 'pipe'], timeout: 10000 }));
  assert.throws(() => execute({ ...environment, GITHUB_SHA: 'unknown' }));
    assert.throws(() => execute({ ...environment, GITHUB_REF: 'refs/heads/main\nprivate=value' }));
    assert.throws(() => execute({ ...environment, GITHUB_REF: 'r'.repeat(257) }));
  } finally {
    assert.equal(path.dirname(supportRoot), path.resolve(os.tmpdir()));
    assert(path.basename(supportRoot).startsWith('rr-support-metadata-'));
    await fs.rm(supportRoot, { recursive: true, force: true });
  }
});


test('current support-only scope rejects other workflow authority changes', async () => {
  const { isSupportOnlyWeatherBuildChange, isPagesAndSupportOnlyWeatherBuildChange } = await import('./source-current-contract-plan.mjs');
  const after = await rawWorkflow('../.github/workflows/reusable-weather-build.yml');
  const before = after.replace('          node scripts/write-support-run-metadata.mjs\n',
    '          rsync -a ./ _support/project/\n');
  assert.equal(isSupportOnlyWeatherBuildChange(before, after), true);
  assert.equal(isSupportOnlyWeatherBuildChange(after, after), false);
  let cumulativeBefore = before;
  for (const name of [
    'Current-grid pre-activation - Backfill the exact active source into durable protected evidence',
    'Preserve durable incomplete current-grid publication before any Edge write',
  ]) {
    const start = cumulativeBefore.indexOf('      - name: ' + name + '\n');
    const end = cumulativeBefore.indexOf('\n      - ', start + 1);
    assert(start >= 0 && end > start);
    const step = cumulativeBefore.slice(start, end);
    const token = '          GH_TOKEN: ${{ github.token }}\n';
    assert.equal(step.split(token).length, 2);
    cumulativeBefore = cumulativeBefore.slice(0, start) + step.replace(token, '') + cumulativeBefore.slice(end);
  }
  assert.equal(isSupportOnlyWeatherBuildChange(cumulativeBefore, after), false);
  assert.equal(isPagesAndSupportOnlyWeatherBuildChange(cumulativeBefore, after), true);
  const mutations = [
    after.replace('node scripts/write-support-run-metadata.mjs', 'node scripts/update-weather.mjs'),
    after.replace('node scripts/write-support-run-metadata.mjs', 'node scripts/write-support-run-metadata.mjs --private-input'),
    after.replace('node scripts/write-support-run-metadata.mjs', 'echo "$SUPABASE_SERVICE_ROLE_KEY"'),
    after.replace('node scripts/write-support-run-metadata.mjs', 'curl https://provider.invalid'),
    after.replace('zip -qr', 'zip -qr --encrypt'),
    after.replace('retention-days: 14', 'retention-days: 90'),
    after.replace('path: RavRadar-support-${{ github.run_number }}.zip\n          retention-days: 14',
      'path: RavRadar-support-${{ github.run_number }}.zip\n          retention-days: 90'),
    after.replace('name: RavRadar-support-${{ github.run_number }}', 'name: Other-support-${{ github.run_number }}'),
    after.replace('GH_TOKEN: ${{ github.token }}', 'GH_TOKEN: ${{ secrets.OTHER_TOKEN }}'),
    after.replace('          rm -rf _support', '        env:\n          PRIVATE: value\n        run: |\n          rm -rf _support'),
    after + '\n# Another workflow change\n',
  ];
  for (const changed of mutations) {
    assert.notEqual(changed, after);
    assert.equal(isSupportOnlyWeatherBuildChange(before, changed), false);
    assert.equal(isPagesAndSupportOnlyWeatherBuildChange(cumulativeBefore, changed), false);
  }
});

test('weather startup and protected writes use the bounded live main reader and require the expected head', async () => {
  const cadence = await rawWorkflow('../.github/workflows/watch-missed-weather-schedule.yml');
  const once = await rawWorkflow('../.github/workflows/run-current-weather-once.yml');
  const build = await rawWorkflow('../.github/workflows/reusable-weather-build.yml');
  const pages = await rawWorkflow('../.github/workflows/reusable-pages-deploy.yml');
  const repair = await rawWorkflow('../.github/workflows/deploy-code-only-repair.yml');
  const sourceGate = step(cadence, 'Run actual exact-main source gate without production');
  assert.match(sourceGate, /npm run validate:source/);
  assert.doesNotMatch(sourceGate, /GH_TOKEN|GITHUB_TOKEN|github\.token/);
  assert.ok(cadence.indexOf('Reconfirm exact main before isolated source validation') < cadence.indexOf(sourceGate));
  const firstCheck = 'Require checked-out HEAD to equal current origin/main';
  for (const [source, names] of [[cadence, [
    'Require exact current main before source admission',
    'Reconfirm exact main before isolated source validation',
    'Reconfirm exact main after any completed source job',
  ]], [once, [firstCheck]], [build, [
    firstCheck,
    'Select current-family paired checkpoint restoration before any S restore',
    'Reconcile only authenticated CURRENT B to its exact protected S before providers',
    'Reconfirm exact main before shared DMI GRIB cache',
    'Remeasure RAW capacity after a proven local refusal',
    'Reconfirm exact main before sealing normal verified weather source handoff',
    'Reconfirm current origin/main before protected writes and Pages artifact',
    'Reconfirm current main before protected private-runtime write',
    'Reconfirm current main before protected RavScore write',
    'Reconfirm current origin/main immediately before protected admin sync',
    'Deploy the three exact current-grid Edges only after new-generation gates',
  ]], [repair, [
    'Reconfirm current main before protected writes',
  ]]]) for (const name of names) {
    const current = step(source, name);
    assert.ok(current, name);
    const expected = current.includes('EXPECTED_HEAD_SHA:') ? '$EXPECTED_HEAD_SHA' : '$GITHUB_SHA';
    assert.ok(current.includes('GH_TOKEN: $' + '{{ github.token }}'), name);
    assert.ok(current.includes('set -euo pipefail'), name);
    const headCheck = 'test "$(git rev-parse HEAD' + (current.includes('HEAD^{commit}') ? '^{commit}' : '') + ')" = "' + expected + '"';
    const localMain = headCheck.replace('HEAD', 'origin/main');
    const remoteRead = 'live_main=$(node scripts/protected-operational-reentry-evidence.mjs --read-live-main-head)';
    const remoteCheck = 'test "$live_main" = "' + expected + '"';
    assert.ok(current.includes(headCheck) && current.includes(localMain), name);
    assert.ok(current.indexOf(localMain) < current.indexOf(remoteRead), name);
    assert.ok(current.indexOf(remoteRead) >= 0 && current.indexOf(remoteCheck) > current.indexOf(remoteRead), name);
    assert.ok(!current.includes('git fetch'), name);
  }
  for (const name of [
    'Reconfirm prepared SHA before any activation CAS',
    'Reconfirm exact main immediately before Pages deployment',
    'Reconfirm exact main before activation completion',
    'Reconcile an ambiguous failed transition from observed public identity',
  ]) {
    const current = step(pages, name);
    assert.ok(current.includes('GH_TOKEN: $' + '{{ github.token }}'), name);
    assert.ok(current.includes('set -euo pipefail'), name);
    const remoteRead = 'current_main=$(node scripts/protected-operational-reentry-evidence.mjs --read-live-main-head)';
    assert.ok(current.includes(remoteRead), name);
    assert.ok(current.indexOf('test "$GITHUB_SHA" = "$current_main"') > current.indexOf(remoteRead), name);
  }
  const remote = step(pages, 'Reconfirm exact main immediately before Pages deployment');
  const local = step(pages, 'Require checked-out HEAD to equal current origin/main');
  assert.ok(pages.indexOf(remote) < pages.indexOf(local));
  assert.ok(local.includes('test "$(git rev-parse HEAD^{commit})" = "$EXPECTED_HEAD_SHA"'));
  assert.ok(local.includes('test "$(git rev-parse origin/main^{commit})" = "$EXPECTED_HEAD_SHA"'));
  assert.ok(!local.includes('git fetch'));
});
