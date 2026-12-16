import { B272_WATER_LEVEL_AUDIT, projectB272WaterLevelSeries, assertB272WaterLevelArtifactPins, auditB272WaterLevelBasis } from './audit-saved-weather-inputs.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import test from 'node:test';
import { readHistoricalSavedWeatherAuditWorkflowSource } from './lib/pages-closure-historical-test-input.mjs';
import * as normal from './lib/water-source-forecast-routing.mjs';
import { dmiMarineCollectionAllowedForZone as allowed } from './lib/dmi-marine-zone-exclusions.mjs';
import { dmiWaterSourceFixture } from './test-helpers/dmi-water-source-fixture.mjs';
import { buildDmiForecastHourly } from './lib/dmi-forecast-store.mjs';
import * as directWaterAdapter from './lib/ravscore-production-adapters.mjs';
import { B358_ARTIFACT, createB358ArtifactFetch, projectSourcePairs, qualifyLf7Reconstruction,
  projectSibirienDirectWater, b412CopernicusTemperature, b412OpenMeteoTemperature, readB412TemperatureBankMetadata } from './audit-b358-water-level-trend.mjs';

const currentSavedWeatherAuditSource = () => fs.readFileSync(
  new URL('../.github/workflows/audit-saved-weather-inputs.yml', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const auditWorkflowJob = (workflow, id) => workflow.split('\n  ' + id + ':\n')[1]?.split(/\n  [\w-]+:\n/)[0];

const b272WorkflowReview = Object.freeze({"after":{"bytes":50595,"sha256":"27199a1f676e48c458ba3540d84172b0d381aa7045b9973a73e7bcf4f3786e8b"},"before":{"bytes":45655,"sha256":"96c5f679fad34027b162d7abae8b05ed37cccf71db328447dba34a1fef5bf7f8"},"input":"      water_level_basis_272_only:\n        description: \"Fixed B272 WL provenance metadata only; one archived artifact, no providers or production\"\n        required: false\n        default: false\n        type: boolean\n\n","job":{"bytes":4582,"sha256":"924dc719b9cbfefc9916e532c3ec58a4ec9eb74906d1c9a29bac450ef773197c"},"ifPairs":[["    if: inputs.wam_raw_manifest_245_only == true || (inputs.component_summary_only != true && inputs.water_level_voersaa_trace_20261101 != true)","    if: inputs.water_level_basis_272_only != true && (inputs.wam_raw_manifest_245_only == true || (inputs.component_summary_only != true && inputs.water_level_voersaa_trace_20261101 != true))"],["    if: inputs.component_summary_only == true && inputs.water_level_voersaa_trace_20261101 != true && inputs.wam_raw_manifest_245_only != true","    if: inputs.water_level_basis_272_only != true && (inputs.component_summary_only == true && inputs.water_level_voersaa_trace_20261101 != true && inputs.wam_raw_manifest_245_only != true)"],["    if: inputs.water_level_voersaa_trace_20261101 == true && inputs.wam_raw_manifest_245_only != true","    if: inputs.water_level_basis_272_only != true && (inputs.water_level_voersaa_trace_20261101 == true && inputs.wam_raw_manifest_245_only != true)"]]});
function beforeB272WaterLevelWorkflow(value){
  const sha=value=>crypto.createHash('sha256').update(value).digest('hex'),r=b272WorkflowReview;
  if(sha(value)!==r.after.sha256)return value; // Unknown bytes keep every old strict refusal.
  assert.equal(Buffer.byteLength(value),r.after.bytes,'B272_WORKFLOW_WHOLE_AFTER');
  const marker='\n  water-level-basis-272:';assert.equal(value.split(marker).length,2,'B272_WORKFLOW_SINGLE_JOB');
  const at=value.indexOf(marker),job=value.slice(at);assert.equal(Buffer.byteLength(job),r.job.bytes,'B272_WORKFLOW_JOB_SIZE');
  assert.equal(sha(job),r.job.sha256,'B272_WORKFLOW_JOB_SHA');value=value.slice(0,at);
  assert.equal(value.split(r.input).length,2,'B272_WORKFLOW_SINGLE_INPUT');value=value.replace(r.input,'');
  for(const [before,after]of r.ifPairs){assert.equal(value.split(after).length,2,'B272_WORKFLOW_EXACT_IF');value=value.replace(after,before);}
  assert.equal(Buffer.byteLength(value),r.before.bytes,'B272_WORKFLOW_WHOLE_BEFORE_SIZE');
  assert.equal(sha(value),r.before.sha256,'B272_WORKFLOW_GENUINE_52D_BEFORE');return value;
}

const completeWorkflow = beforeB272WaterLevelWorkflow(readHistoricalSavedWeatherAuditWorkflowSource());
const wam245WorkflowReview = {"beforeSha256": "d1a80ed4acaea23779fb55e6af54a6a64b526b33b8014c0005e8ec3f829a1c75", "afterSha256": "96c5f679fad34027b162d7abae8b05ed37cccf71db328447dba34a1fef5bf7f8", "hunks": [{"before": "      component_summary_only:\n", "after": "      wam_raw_manifest_245_only:\n        description: \"Fixed245 RAW manifest metadata only; no B/progress/RAW open/decode\"\n        required: false\n        default: false\n        type: boolean\n\n      component_summary_only:\n", "count": 1}, {"before": "    if: inputs.component_summary_only != true && inputs.water_level_voersaa_trace_20261101 != true\n", "after": "    if: inputs.wam_raw_manifest_245_only == true || (inputs.component_summary_only != true && inputs.water_level_voersaa_trace_20261101 != true)\n", "count": 1}, {"before": "          INCLUDE_RAW_MANIFEST: ${{ inputs.include_raw_manifest }}\n          RAW_MANIFEST_CACHE_KEY:", "after": "          WAM_RAW_MANIFEST_245_ONLY: ${{ inputs.wam_raw_manifest_245_only }}\n          COMPONENT_SUMMARY_ONLY: ${{ inputs.component_summary_only }}\n          WATER_LEVEL_TRACE: ${{ inputs.water_level_voersaa_trace_20261101 }}\n          INCLUDE_RAW_MANIFEST: ${{ inputs.include_raw_manifest }}\n          RAW_MANIFEST_CACHE_KEY:", "count": 1}, {"before": "          [[ \"$INCLUDE_RAW_MANIFEST\" == true || \"$INCLUDE_RAW_MANIFEST\" == false ]]\n", "after": "          [[ \"$WAM_RAW_MANIFEST_245_ONLY\" == true || \"$WAM_RAW_MANIFEST_245_ONLY\" == false ]]\n          [[ \"$INCLUDE_RAW_MANIFEST\" == true || \"$INCLUDE_RAW_MANIFEST\" == false ]]\n", "count": 1}, {"before": "          test \"$GITHUB_SHA\" = \"$EXPECTED_MAIN_HEAD\"\n", "after": "          if test \"$WAM_RAW_MANIFEST_245_ONLY\" = true; then\n            test \"$SOURCE_RUN_ID\" = 41577449483\n            test \"$SOURCE_RUN_ATTEMPT\" = 1\n            test \"$RAW_MANIFEST_CACHE_KEY\" = dmi-grib-v4-Linux-2026-W45-41577449483-1\n            test \"$COMPONENT_SUMMARY_ONLY\" = false\n            test \"$WATER_LEVEL_TRACE\" = false\n            test \"$INCLUDE_RAW_MANIFEST\" = false\n            test \"$INCLUDE_RAW_FILE_PRESENCE\" = false\n            test \"$INCLUDE_SELECTED_CURRENT_PREFLIGHT\" = false\n            test \"$INCLUDE_CURRENT_WINDOW_DIAGNOSTIC\" = false\n            test \"$INCLUDE_CURRENT586_ENDPOINTS\" = false\n            test \"$INCLUDE_CURRENT586_CACHED_ORIGINALS\" = false\n            test -z \"$RAW_MANIFEST_SOURCE\"\n            test -z \"$PROGRESS_BASELINE_TARGET_HOUR\"\n          fi\n          test \"$GITHUB_SHA\" = \"$EXPECTED_MAIN_HEAD\"\n", "count": 1}, {"before": "          source_head=\"$(jq -er '.head_sha' \"$RUNNER_TEMP/saved-input-source-run.json\")\"\n", "after": "          source_head=\"$(jq -er '.head_sha' \"$RUNNER_TEMP/saved-input-source-run.json\")\"\n          if test \"$WAM_RAW_MANIFEST_245_ONLY\" = true; then\n            test \"$source_head\" = 6fb3fc1682b68bcf51b5ed73c14a84ead7676371\n            jq -e '.conclusion == \"success\"' \"$RUNNER_TEMP/saved-input-source-run.json\" >/dev/null\n          fi\n", "count": 1}, {"before": "          if test \"$INCLUDE_RAW_MANIFEST\" = true; then\n", "after": "          if test \"$INCLUDE_RAW_MANIFEST\" = true || test \"$WAM_RAW_MANIFEST_245_ONLY\" = true; then\n", "count": 1}, {"before": "      - uses: actions/setup-python@v7\n", "after": "      - uses: actions/setup-python@v7\n        if: inputs.wam_raw_manifest_245_only != true\n", "count": 1}, {"before": "      - name: Install only existing offline reader dependencies\n", "after": "      - name: Install only existing offline reader dependencies\n        if: inputs.wam_raw_manifest_245_only != true\n", "count": 1}, {"before": "        if: inputs.include_current586_endpoints != true && inputs.include_current586_cached_originals != true\n", "after": "        if: inputs.include_current586_endpoints != true && inputs.include_current586_cached_originals != true && inputs.wam_raw_manifest_245_only != true\n", "count": 3}, {"before": "        if: inputs.include_raw_manifest == true\n", "after": "        if: inputs.include_raw_manifest == true || inputs.wam_raw_manifest_245_only == true\n", "count": 2}, {"before": "      - name: Read the current protected source identity without storage writes\n", "after": "      - name: Read the current protected source identity without storage writes\n        if: inputs.wam_raw_manifest_245_only != true\n", "count": 1}, {"before": "      - name: Materialize exact original producer code without running it\n", "after": "      - name: Materialize exact original producer code without running it\n        if: inputs.wam_raw_manifest_245_only != true\n", "count": 1}, {"before": "      - name: Read the current protected source identity without storage writes\n", "after": "      - name: Read only the fixed245 RAW manifest metadata\n        if: inputs.wam_raw_manifest_245_only == true\n        id: wam-raw-metadata\n        shell: bash\n        env:\n          GH_TOKEN: ${{ github.token }}\n          EXACT_KEY: ${{ steps.authority.outputs.raw_cache_key }}\n        run: |\n          set -euo pipefail\n          test \"$(gh api \"repos/$GITHUB_REPOSITORY/git/ref/heads/main\" --jq '.object.sha')\" = \"$GITHUB_SHA\"\n          mkdir \"$RUNNER_TEMP/ravradar-saved-input-audit\"\n          node scripts/audit-saved-weather-inputs.mjs wam-raw-manifest-245 --private-root \"$RUNNER_TEMP/ravradar-saved-input-audit\" --raw-cache-key \"$EXACT_KEY\" --output \"$RUNNER_TEMP/ravradar-saved-input-audit/summary-safe.json\"\n          test \"$(gh api \"repos/$GITHUB_REPOSITORY/git/ref/heads/main\" --jq '.object.sha')\" = \"$GITHUB_SHA\"\n\n      - name: Read the current protected source identity without storage writes\n", "count": 1}, {"before": "        if: always() && (steps.input-audit.outcome == 'success'", "after": "        if: always() && (steps.wam-raw-metadata.outcome == 'success' || steps.wam-raw-metadata.outcome == 'failure' || steps.input-audit.outcome == 'success'", "count": 1}, {"before": "    if: inputs.component_summary_only == true && inputs.water_level_voersaa_trace_20261101 != true\n", "after": "    if: inputs.component_summary_only == true && inputs.water_level_voersaa_trace_20261101 != true && inputs.wam_raw_manifest_245_only != true\n", "count": 1}, {"before": "    if: inputs.water_level_voersaa_trace_20261101 == true\n", "after": "    if: inputs.water_level_voersaa_trace_20261101 == true && inputs.wam_raw_manifest_245_only != true\n", "count": 1}], "wholeInverseExact": true};

function beforeWam245MetadataWorkflow(value){
  const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
  if(sha(value)!==wam245WorkflowReview.afterSha256)return value;
  for(const h of [...wam245WorkflowReview.hunks].reverse()){
    assert.equal(value.split(h.after).length-1,h.count,'WAM245_WORKFLOW_EXACT_HUNK');
    value=value.split(h.after).join(h.before);
  }
  assert.equal(sha(value),wam245WorkflowReview.beforeSha256,'WAM245_WORKFLOW_WHOLE_INVERSE');
  return value;
}

function beforeVoersaaWaterTrace(value){
  value=beforeWam245MetadataWorkflow(value);
  const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
  if(sha(value)==='d1a80ed4acaea23779fb55e6af54a6a64b526b33b8014c0005e8ec3f829a1c75'){
    const marker='\n  voersaa-water-trace:';
    assert.equal(value.split(marker).length,2,'VOERSAA_MASTER_SECRET_JOB_NON_UNIQUE');
    const at=value.indexOf(marker),job=value.slice(at);
    const binding='          WEATHER_PROGRESS_MASTER_SECRET: ${{ secrets.SUPABASE_SERVICE_ROLE_KEY }}\n';
    assert.equal(job.split(binding).length,2,'VOERSAA_MASTER_SECRET_BINDING_NON_UNIQUE');
    value=value.slice(0,at)+job.replace(binding,'          WEATHER_PROGRESS_MASTER_SECRET: ${{ secrets.WEATHER_PROGRESS_MASTER_SECRET }}\n');
    assert.equal(sha(value),'4914d1497204b37dbf0407b2d3d2c98a638054b8f11ee070dc2afd7e33aa7b28','VOERSAA_MASTER_SECRET_MAPPING_INVERSE_CHANGED');
  }
  if(sha(value)==='4914d1497204b37dbf0407b2d3d2c98a638054b8f11ee070dc2afd7e33aa7b28'){
    assert.equal(value.split("and .path==$workflow and .status==\"completed\"").length,2);value=value.replace("and .path==$workflow and .status==\"completed\"","and .path==\".github/workflows/run-current-weather-once.yml\" and .status==\"completed\"");
    assert.equal(value.split("jq -e --arg repo \"$GITHUB_REPOSITORY\" --arg run \"$run\" --arg head \"$head\" --arg workflow \"$workflow\" '").length,2);value=value.replace("jq -e --arg repo \"$GITHUB_REPOSITORY\" --arg run \"$run\" --arg head \"$head\" --arg workflow \"$workflow\" '","jq -e --arg repo \"$GITHUB_REPOSITORY\" --arg run \"$run\" --arg head \"$head\" '");
    assert.equal(value.split("read -r run head workflow <<< \"$pair\"").length,2);value=value.replace("read -r run head workflow <<< \"$pair\"","read -r run head <<< \"$pair\"");
    assert.equal(value.split("for pair in '41231144384 7a08f6a8dfb2131898e7270a2429c3f4f810a842 .github/workflows/update-and-deploy.yml' '41256251412 37a34703d9ae8bfb2c28056f21a7ea73944033ae .github/workflows/run-current-weather-once.yml'; do").length,2);value=value.replace("for pair in '41231144384 7a08f6a8dfb2131898e7270a2429c3f4f810a842 .github/workflows/update-and-deploy.yml' '41256251412 37a34703d9ae8bfb2c28056f21a7ea73944033ae .github/workflows/run-current-weather-once.yml'; do","for pair in '41231144384 7a08f6a8dfb2131898e7270a2429c3f4f810a842' '41256251412 37a34703d9ae8bfb2c28056f21a7ea73944033ae'; do");
    assert.equal(sha(value),'7ab179fa390a7921af2d4d87a5bd562c4d43ab8d68d25eb570540ef34852aa0d','VOERSAA_EXACT_RUN_WORKFLOW_INVERSE_CHANGED');
  }
  if(sha(value)==='c0b58c930ff808e196790dacc30eb6caa3cd0905e87da89c25ac2f3d517f2832')return value;
  assert.equal(sha(value),'7ab179fa390a7921af2d4d87a5bd562c4d43ab8d68d25eb570540ef34852aa0d','VOERSAA_WHOLE_WORKFLOW_INPUT_CHANGED');
  const sibling=value.slice(value.indexOf('\n  voersaa-water-trace:'));
  assert.equal(sibling.length,6353);assert.equal(sha(sibling),'6d759d286001d06ff1faf31222f1e1c0e97b5da8ccd99aa0b399d49f67855531');
  value=value.slice(0,-sibling.length);
  const start=value.indexOf('\n      water_level_voersaa_trace_20261101:'),end=value.indexOf('\npermissions:',start);
  const input=value.slice(start,end);assert.equal(input.length,226);assert.equal(sha(input),'8a27fd5be0134567f6bbe59aec0aefc373612b92ba70e2f36372cf6a9b3ce590');
  value=value.slice(0,start)+value.slice(end);
  for(const operator of ['!=','==']){const from='    if: inputs.component_summary_only '+operator+' true && inputs.water_level_voersaa_trace_20261101 != true\n';
    assert.equal(value.split(from).length,2);value=value.replace(from,'    if: inputs.component_summary_only '+operator+' true\n');}
  assert.equal(sha(value),'c0b58c930ff808e196790dacc30eb6caa3cd0905e87da89c25ac2f3d517f2832','VOERSAA_WHOLE_WORKFLOW_INVERSE_CHANGED');return value;
}
const actualWorkflow = beforeVoersaaWaterTrace(completeWorkflow);
const workflowSha = value => crypto.createHash('sha256').update(value).digest('hex');
const oldWorkflowSha = '2772625366db6c0425b6e7a42ad2d09f16cd0d60ddd9eeb90a6efba524b8e53f';
const summaryWorkflowSha = 'c0b58c930ff808e196790dacc30eb6caa3cd0905e87da89c25ac2f3d517f2832';
// A finite, whole-file inverse preserves every older assertion below. No
// unknown workflow, broad regex stripping or new job can pass as the old job.
function legacyAuditWorkflow(value) {
  if (workflowSha(value) === oldWorkflowSha) return value;
  assert.equal(workflowSha(value), summaryWorkflowSha, 'B_ONLY_WORKFLOW_INPUT_CHANGED');
  const once = needle => {
    assert.equal(value.split(needle).length, 2, 'B_ONLY_WORKFLOW_INVERSE_NON_UNIQUE');
    value = value.replace(needle, '');
  };
  const marker = '\n  component-summary:';
  assert.equal(value.split(marker).length, 2, 'B_ONLY_WORKFLOW_SIBLING_NON_UNIQUE');
  const sibling = value.slice(value.indexOf(marker));
  assert.equal(sibling.length, 7426);
  once(sibling);
  const inputStart = '\n      component_summary_only:';
  assert.equal(value.split(inputStart).length, 2, 'B_ONLY_WORKFLOW_INPUT_NON_UNIQUE');
  const inputAt = value.indexOf(inputStart), inputEnd = value.indexOf('\npermissions:', inputAt);
  assert.ok(inputEnd > inputAt);
  const inputs = value.slice(inputAt, inputEnd);
  assert.equal(inputs.length, 593);
  once(inputs);
  once('    if: inputs.component_summary_only != true\n');
  once('          COMPONENT_SUMMARY_DATASET: ${{ inputs.component_summary_dataset_id }}\n'
    + '          COMPONENT_SUMMARY_REFERENCE: ${{ inputs.component_summary_reference_at }}\n');
  once('          test -z "$COMPONENT_SUMMARY_DATASET"\n          test -z "$COMPONENT_SUMMARY_REFERENCE"\n');
  assert.equal(workflowSha(value), oldWorkflowSha, 'B_ONLY_WORKFLOW_WHOLE_INVERSE_CHANGED');
  return value;
}
const text = legacyAuditWorkflow(actualWorkflow);
const gh = value => '${{ ' + value + ' }}';

test('B-only summary workflow: exact finite inverse preserves the entire old audit and rejects any drift', () => {
  assert.equal(workflowSha(text), oldWorkflowSha);
  assert.equal(legacyAuditWorkflow(text), text);
  for (const changed of [actualWorkflow + '\n# unknown drift\n',
    actualWorkflow.replace('component_summary_only != true', 'component_summary_only == true'),
    actualWorkflow.replace('default: false\n        type: boolean\n      component_summary_dataset_id:',
      'default: true\n        type: boolean\n      component_summary_dataset_id:'),
    actualWorkflow.replace('  component-summary:\n', ''),
    actualWorkflow + actualWorkflow.slice(actualWorkflow.indexOf('\n  component-summary:'))]) {
    assert.notEqual(changed, actualWorkflow);
    assert.throws(() => legacyAuditWorkflow(changed), /B_ONLY_WORKFLOW_INPUT_CHANGED/);
  }
});

test('B-only summary workflow: default OFF has exclusive read-only jobs and exact expected-generation pins', () => {
  const job = actualWorkflow.split('\n  component-summary:')[1];
  assert.ok(job);
  assert.match(actualWorkflow, /component_summary_only:\n[^\n]*\n        required: false\n        default: false\n        type: boolean/);
  assert.match(actualWorkflow, /audit:\n    if: inputs\.component_summary_only != true/);
  assert.match(job, /if: inputs\.component_summary_only == true/);
  assert.match(actualWorkflow, /permissions:\n  contents: read\n  actions: read\n  pull-requests: read/);
  assert.match(actualWorkflow, /group: ravradar-weather-production-v2\n  queue: max\n  cancel-in-progress: false/);
  assert.match(job, /timeout-minutes: 30/);
  for (const check of ['test "$GITHUB_EVENT_NAME" = workflow_dispatch', 'test "$GITHUB_REF" = refs/heads/main',
    'test "$CONFIRMATION" = AUDIT-SAVED-WEATHER-INPUTS', 'test "$GITHUB_SHA" = "$EXPECTED_MAIN_HEAD"',
    '.status=="completed"', '.head_branch=="main"', '.event=="workflow_dispatch"',
    '.path==".github/workflows/run-current-weather-once.yml"',
    'git merge-base --is-ancestor "$source_head" "$GITHUB_SHA"',
    'git merge-base --is-ancestor "$producer_head" "$GITHUB_SHA"']) assert.ok(job.includes(check), check);
  assert.equal((job.match(/git\/ref\/heads\/main/g) ?? []).length, 2);
  assert.match(job, /node scripts\/weather-source-gate\.mjs check/);
  assert.match(job, /test "\$SOURCE_REQUIRED" = false/);
  assert.ok(job.indexOf('test "$SOURCE_REQUIRED" = false') < job.indexOf(gh('secrets.SUPABASE_URL')));
  const beforeSecrets = job.slice(0, job.indexOf(gh('secrets.SUPABASE_URL')));
  for (const flag of ['INCLUDE_RAW_MANIFEST', 'INCLUDE_RAW_FILE_PRESENCE', 'INCLUDE_SELECTED_CURRENT_PREFLIGHT',
    'INCLUDE_CURRENT_WINDOW_DIAGNOSTIC', 'INCLUDE_CURRENT586_ENDPOINTS', 'INCLUDE_CURRENT586_CACHED_ORIGINALS']) {
    assert.ok(beforeSecrets.includes('"$' + flag + '"'), flag);
  }
  assert.match(beforeSecrets, /test "\$flag" = false/);
  for (const flag of ['RAW_MANIFEST_CACHE_KEY', 'RAW_MANIFEST_SOURCE', 'PROGRESS_BASELINE_TARGET_HOUR']) {
    assert.ok(beforeSecrets.includes('test -z "$' + flag + '"'), flag);
  }
  assert.match(beforeSecrets, /new Date\(reference\)\.toISOString\(\)!==reference/);
  assert.match(job, /--expected-dataset "\$EXPECTED_DATASET_ID"/);
  assert.match(job, /--expected-reference "\$EXPECTED_REFERENCE_AT"/);
  assert.match(job, /EXPECTED_DATASET_ID: \$\{\{ inputs\.component_summary_dataset_id \}\}/);
  assert.match(job, /EXPECTED_REFERENCE_AT: \$\{\{ inputs\.component_summary_reference_at \}\}/);
});

test('B-only summary workflow: archived normal B reader has no progress, RAW, provider or production branch', () => {
  const job = actualWorkflow.split('\n  component-summary:')[1];
  assert.match(job, /git archive "\$producer_head" \| tar -x -C "\$RUNNER_TEMP\/ravradar-saved-input-predecessor"/);
  assert.match(job, /audit-saved-weather-inputs\.mjs describe/);
  assert.match(job, /audit-saved-weather-inputs\.mjs component-summary/);
  assert.doesNotMatch(job, /audit-saved-weather-inputs\.mjs audit(?:\s|$)/);
  assert.doesNotMatch(job, /actions\/cache|setup-python|pip install|WEATHER_PROGRESS_MASTER_SECRET|progress\.encrypted|dmi-grib-v4|restore-keys:/);
  assert.doesNotMatch(job, /secrets\.(?:DMI|COPERNICUS|OPEN_METEO)|secrets: inherit|set -x|npm run|gh workflow run|--publish|--migrate/);
  assert.doesNotMatch(job, /node scripts\/(?:update-weather|build-|release-|protected-private-production-runtime|private-production-runtime-workflow)/);
  assert.doesNotMatch(actualWorkflow, /(?:contents|actions|pull-requests|pages|id-token): write/);
  const uploads = [...job.matchAll(/uses: actions\/upload-artifact@[^\n]+([\s\S]*?)(?=\n      - |$)/g)];
  assert.equal(uploads.length, 1);
  assert.match(uploads[0][1], /name: saved-weather-component-summary-safe-/);
  assert.match(uploads[0][1], /path: \$\{\{ runner\.temp \}\}\/ravradar-saved-input-audit\/summary-safe\.json/);
  assert.match(uploads[0][1], /if-no-files-found: error/);
  assert.doesNotMatch(uploads[0][1], /\*|descriptor|source\.json|progress\.encrypted|bundle|payload/);
});

test('sealed-source diagnosis is fixed-artifact, source-gated, read-only and secret-separated', () => {
  const full = fs.readFileSync('.github/workflows/audit-sealed-current-source.yml', 'utf8').replace(/\r\n/g, '\n');
  const sealed = full.split('\n  inspect-oct8-arrow-score:')[0];
  assert.equal(full.split('\n  inspect-oct8-arrow-score:').length, 2, 'new fixed scope must be one isolated sibling job');
  const producer = fs.readFileSync('.github/workflows/reusable-weather-build.yml', 'utf8').replace(/\r\n/g, '\n');
  const masterBinding = /^\s+STAGED_PRIVATE_BUILD_MASTER_SECRET: (\$\{\{ secrets\.[A-Z_]+ \}\})$/m;
  const producerBinding = producer.match(masterBinding)?.[1];
  assert.equal(producerBinding, gh('secrets.SUPABASE_SERVICE_ROLE_KEY'));
  assert.equal(sealed.match(masterBinding)?.[1], producerBinding, 'reader must use the same existing master key as the actual seal producer');
  assert.doesNotMatch(sealed, /secrets\.STAGED_PRIVATE_BUILD_MASTER_SECRET/);
  assert.match(sealed, /group: ravradar-weather-production-v2/);
  assert.match(sealed, /cancel-in-progress: false/);
  assert.match(sealed, /test "\$GITHUB_SHA" = "\$EXPECTED_MAIN_HEAD"/);
  assert.match(sealed, /test "\$GITHUB_REF" = refs\/heads\/main/);
  assert.match(sealed, /git diff --quiet bbc3c79fe555dffbff4a88af8cdf54573953efdb/);
  assert.match(sealed, /actions\/artifacts\/11281483201\/zip/);
  assert.match(sealed, /sha256sum --check --status/);
  assert.ok(sealed.indexOf('sha256sum --check --status') < sealed.indexOf(producerBinding));
  assert.ok(sealed.indexOf('test "$SOURCE_REQUIRED" = false') < sealed.indexOf(producerBinding));
  assert.equal((sealed.match(/secrets\./g) ?? []).length, 1);
  assert.doesNotMatch(sealed, /(?:contents|actions|pull-requests|pages|id-token): write|secrets: inherit|actions\/cache|restore-keys:/);
  assert.doesNotMatch(sealed, /node scripts\/(?:update-weather|protected-private-production-runtime|private-production-runtime-workflow)\.mjs|npm run|gh workflow run|\/logs|--publish|--migrate/);
  assert.match(sealed, /path: \$\{\{ runner.temp \}\}\/sealed-current-source-report.json/);
  assert.match(sealed, /default: LYNGBY_NEIGHBORS/);
  assert.match(sealed, /LYNGBY_NEIGHBORS\) test "\$CONFIRMATION" = READ-SEALED-LYNGBY-11281483201/);
  assert.match(sealed, /NATIONAL_210_673\) test "\$CONFIRMATION" = READ-SEALED-NATIONAL-11281483201/);
  assert.match(sealed, /\*\) exit 1/);
  assert.match(sealed, /--scope "\$INSPECTION_SCOPE"/);
  assert.match(sealed, /target.parent != root or target.is_symlink\(\)/);
});

test('new owner-approved Oct8 job is fixed-target, original-reader and secret-separated, not an old-target override', () => {
  const full = fs.readFileSync('.github/workflows/audit-sealed-current-source.yml', 'utf8').replace(/\r\n/g, '\n');
  const fresh = full.split('\n  inspect-oct8-arrow-score:')[1];
  assert.ok(fresh);
  assert.match(full, /inspect:\n    if: inputs.inspection_scope != 'OCT8_ARROW_SCORE_210_673'/);
  assert.match(fresh, /if: inputs.inspection_scope == 'OCT8_ARROW_SCORE_210_673'/);
  assert.match(fresh, /READ-SEALED-ARROW-SCORE-11558849419/);
  assert.match(fresh, /test "\$GITHUB_REF" = refs\/heads\/main/);
  assert.match(fresh, /test "\$GITHUB_SHA" = "\$EXPECTED_MAIN_HEAD"/);
  assert.match(fresh, /actions\/runs\/37776075804\/attempts\/1/);
  assert.match(fresh, /actions\/artifacts\/11558849419\/zip/);
  assert.match(fresh, /stat -c %s .* = 213787612/);
  assert.match(fresh, /772b08cdcb97e22f4c39c5ed25cbf00aff0c971917e5679969b593dbc09e3b4a/);
  assert.match(fresh, /git archive e6b34db2d82d18b69fdeec21a63b8b10a6f6fa3d \| tar -x/);
  const secret = gh('secrets.SUPABASE_SERVICE_ROLE_KEY');
  assert.equal((fresh.match(/secrets\./g) ?? []).length, 1);
  assert.equal((full.match(/secrets\./g) ?? []).length, 2, 'same existing key once per mutually exclusive fixed job');
  assert.ok(fresh.indexOf('test "$SOURCE_REQUIRED" = false') < fresh.indexOf(secret));
  assert.ok(fresh.indexOf('sha256sum --check --status') < fresh.indexOf(secret));
  assert.match(fresh, /entry.compress_type != zipfile.ZIP_STORED/);
  assert.match(fresh, /len\(entries\) != 1 or entries\[0\].filename != 'sealed.bin'/);
  assert.match(fresh, /--producer-root "\$RUNNER_TEMP\/sealed-arrow-producer"/);
  assert.match(fresh, /path: \$\{\{ runner.temp \}\}\/sealed-arrow-score-safe.json/);
  assert.doesNotMatch(fresh, /11281483201|37136425685|audit-sealed-current-source\.mjs|secrets: inherit|actions\/cache|gh workflow run|--publish|--migrate|npm run/);
  assert.doesNotMatch(full, /(?:contents|actions|pull-requests|pages|id-token): write|set -x/);
  assert.match(fresh, /target.parent != root or target.is_symlink\(\)/);
});

test('saved-input audit is manual, source-gated main-only and cannot invoke production work', () => {
  assert.match(text, /on:\n  workflow_dispatch:/);
  assert.doesNotMatch(text, /^  (schedule|push|pull_request|workflow_run|workflow_call):/m);
  assert.match(text, /group: ravradar-weather-production-v2/);
  assert.match(text, /cancel-in-progress: false/);
  assert.match(text, /test "\$GITHUB_REF" = refs\/heads\/main/);
  assert.match(text, /test "\$GITHUB_EVENT_NAME" = workflow_dispatch/);
  assert.match(text, /test "\$CONFIRMATION" = AUDIT-SAVED-WEATHER-INPUTS/);
  assert.match(text, /test "\$GITHUB_SHA" = "\$EXPECTED_MAIN_HEAD"/);
  assert.match(text, /git rev-parse HEAD\^\{commit\}/);
  assert.equal((text.match(/git\/ref\/heads\/main/g) ?? []).length, 2);
  assert.match(text, /node scripts\/weather-source-gate\.mjs check/);
  assert.match(text, /test "\$SOURCE_REQUIRED" = false/);
  assert.ok(text.indexOf('test "$SOURCE_REQUIRED" = false') < text.indexOf(gh('secrets.SUPABASE_URL')));
  assert.doesNotMatch(text, /(?:contents|actions|pull-requests|pages|id-token): write/);
  assert.doesNotMatch(text, /uses: .*reusable-|npm run (?:update|build|release|validate)|node scripts\/(?:update-weather|protected-private-production-runtime|private-production-runtime-workflow)\.mjs/);
  assert.doesNotMatch(text, /secrets\.(?:DMI_API_KEY|COPERNICUS|OPEN_METEO|MET_NORWAY)/);
  assert.doesNotMatch(text, /secrets: inherit|actions\/cache\/save|--publish|--migrate|gh workflow run/);
});

test('audit binds encrypted cache to an exact normal source attempt without fallback', () => {
  assert.match(text, /actions\/runs\/\$SOURCE_RUN_ID\/attempts\/\$SOURCE_RUN_ATTEMPT/);
  for (const check of [
    '(.id | tostring) == $run', '(.run_attempt | tostring) == $attempt',
    '.repository.full_name == $repo', '.head_repository.full_name == $repo',
    '.head_branch == "main"', '.status == "completed"', '.event == "workflow_dispatch"',
    '.path == ".github/workflows/run-current-weather-once.yml"',
  ]) assert.ok(text.includes(check), check);
  assert.match(text, /git merge-base --is-ancestor "\$source_head" "\$GITHUB_SHA"/);
  assert.match(text, /weather-private-progress-encrypted-v2-Linux-main-\$SOURCE_RUN_ID-\$SOURCE_RUN_ATTEMPT/);
  assert.match(text, /uses: actions\/cache\/restore@v6/);
  assert.match(text, /fail-on-cache-miss: true/);
  assert.doesNotMatch(text, /restore-keys:|lookup-only:/);
  assert.match(text, /test "\$MATCHED_KEY" = "\$EXACT_KEY"/);
  assert.match(text, /test "\$CACHE_HIT" = true/);
  assert.match(text, /test ! -L \.cache\/weather-private-progress\.encrypted/);
  assert.match(text, /--progress-source "\$PROGRESS_SOURCE"/);
  assert.match(text, /--progress-cache-key "\$PROGRESS_CACHE_KEY"/);
});

test('audit isolates exact archived reader and exposes only the fixed safe report', () => {
  assert.match(text, /producer_head=.*\.sourceHead/);
  assert.match(text, /git merge-base --is-ancestor "\$producer_head" "\$GITHUB_SHA"/);
  assert.match(text, /git archive "\$producer_head" \| tar -x -C "\$RUNNER_TEMP\/ravradar-saved-input-predecessor"/);
  assert.match(text, /audit-saved-weather-inputs\.mjs describe/);
  assert.match(text, /audit-saved-weather-inputs\.mjs audit/);
  assert.match(text, /--predecessor-root "\$RUNNER_TEMP\/ravradar-saved-input-predecessor"/);
  assert.match(text, /--progress-file "\$RUNNER_TEMP\/ravradar-saved-input-audit\/progress\.encrypted"/);
  const uploads = [...text.matchAll(/uses: actions\/upload-artifact@[^\n]+([\s\S]*?)(?=\n      - |$)/g)];
  assert.equal(uploads.length, 1);
  assert.match(uploads[0][1], /path: \$\{\{ runner\.temp \}\}\/ravradar-saved-input-audit\/summary-safe\.json/);
  assert.doesNotMatch(uploads[0][1], /\*|descriptor|source\.json|progress\.encrypted|bundle|payload/);
  assert.match(uploads[0][1], /if-no-files-found: error/);
  assert.doesNotMatch(text, /cat .*source\.json|cat .*progress|set -x|env\s*$/m);
  assert.equal((text.match(/WEATHER_PROGRESS_MASTER_SECRET:/g) ?? []).length, 1);
});


test('optional RAW manifest audit defaults to exact same-run cache, never a provider or admission route', () => {
  assert.match(text, /include_raw_manifest:\n[\s\S]*?required: false\n        default: false\n        type: boolean/);
  assert.match(text, /raw_manifest_cache_key:\n[\s\S]*?required: false\n        default: ""\n        type: string/);
  assert.match(text, /RAW_MANIFEST_CACHE_KEY: \$\{\{ inputs\.raw_manifest_cache_key \}\}/);
  assert.match(text, /if test "\$INCLUDE_RAW_MANIFEST" = true; then/);
  assert.match(text, /if test -z "\$RAW_MANIFEST_SOURCE"; then\n\s+\[\[ "\$RAW_MANIFEST_CACHE_KEY"/);
  assert.ok(text.includes('^dmi-grib-v4-Linux-[0-9]{4}-W(0[1-9]|[1-4][0-9]|5[0-3])-${SOURCE_RUN_ID}-${SOURCE_RUN_ATTEMPT}$'));
  assert.match(text, /gh api --method GET "repos\/\$GITHUB_REPOSITORY\/actions\/caches"/);
  for (const guard of ['.total_count == 1', '(.actions_caches | length) == 1',
    '.actions_caches[0].key == $key', '.actions_caches[0].ref == "refs/heads/main"',
    '.actions_caches[0].version == "9d434ae81d3120176028232ea936fc3f9dc0ed030022ff6d98bec91aa9cf117a"']) assert.ok(text.includes(guard), guard);
  assert.match(text, /test -z "\$RAW_MANIFEST_CACHE_KEY"/);
  assert.doesNotMatch(text, /date -u.*%G|\.created_at|\.run_started_at/);
  const raw = text.split('      - name: Optionally restore the exact same-run RAW cache for manifest counts\n')[1]
    .split('      # This separate fixed CURRENT profile restores the same indivisible normal\n')[0];
  assert.equal((raw.match(/if: inputs\.include_raw_manifest == true/g) ?? []).length, 2);
  assert.equal((raw.match(/uses: actions\/cache\/restore@v6/g) ?? []).length, 1);
  assert.match(raw, /path: \.cache\/dmi-grib\n/);
  assert.match(raw, /key: \$\{\{ steps\.authority\.outputs\.raw_cache_key \}\}/);
  assert.match(raw, /fail-on-cache-miss: true/);
  assert.match(raw, /test "\$CACHE_HIT" = true/);
  assert.match(raw, /test "\$MATCHED_KEY" = "\$EXACT_KEY"/);
  assert.match(raw, /test ! -L \.cache\/dmi-grib\/asset-manifest\.json/);
  assert.doesNotMatch(raw, /restore-keys:|lookup-only:|save@|\.grib\b|curl|wget|sha256sum/);
  const producer = fs.readFileSync('.github/workflows/reusable-weather-build.yml', 'utf8').replace(/\r\n/g, '\n');
  assert.match(producer, /id: dmi-grib-cache-restore\n        with:\n          path: \.cache\/dmi-grib\n/);
  assert.match(text, /--include-raw-manifest "\$INCLUDE_RAW_MANIFEST"/);
  assert.match(text, /RAW_MANIFEST_ARGS: \$\{\{ inputs\.include_raw_manifest && format\('--raw-cache-key \{0\}', steps\.authority\.outputs\.raw_cache_key\) \|\| '' \}\}/);
  assert.equal((text.match(/git\/ref\/heads\/main/g) ?? []).length, 2);
  assert.doesNotMatch(text, /restore-keys:|actions\/cache\/save|update-dmi-bulk\.py|build-current-operational-closure/);
});

test('older RAW source is one explicit fixed read scope and cannot relabel authenticated progress', () => {
  assert.match(text, /raw_manifest_source:\n[\s\S]*?required: false\n        default: ""\n        type: string/);
  assert.match(text, /RAW_MANIFEST_SOURCE: \$\{\{ inputs\.raw_manifest_source \}\}/);
  assert.match(text, /test "\$RAW_MANIFEST_SOURCE" = 38577766010-1/);
  assert.match(text, /test "\$RAW_MANIFEST_CACHE_KEY" = dmi-grib-v4-Linux-2026-W42-38577766010-1/);
  const scope = text.split('if test -n "$RAW_MANIFEST_SOURCE"; then')[1].split('\n          fi')[0];
  assert.ok(scope.includes('test "$SOURCE_RUN_ID" = 38692413809'));
  assert.ok(scope.includes('test "$SOURCE_RUN_ATTEMPT" = 1'));
  assert.ok(scope.includes('test "$PROGRESS_BASELINE_TARGET_HOUR" = 2026-10-14T18:00:00.000Z'));
  for (const guard of [
    'actions/runs/38577766010/attempts/1', '.id == 38577766010 and .run_attempt == 1',
    '.head_sha == "584e0e19530ce14f8d4f15c20ea3fbee9dd63e7e"',
    'git merge-base --is-ancestor 584e0e19530ce14f8d4f15c20ea3fbee9dd63e7e "$GITHUB_SHA"',
    '.actions_caches[0].id == 8945631595', '.actions_caches[0].size_in_bytes == 2614349607',
  ]) assert.ok(text.includes(guard), guard);
  const older = text.split('gh api "repos/$GITHUB_REPOSITORY/actions/runs/38577766010/attempts/1"')[1]
    .split('gh api --method GET "repos/$GITHUB_REPOSITORY/actions/caches"')[0];
  for (const guard of ['.repository.full_name == $repo', '.head_repository.full_name == $repo',
    '.head_branch == "main"', '.event == "workflow_dispatch"', '.status == "completed"',
    '.path == ".github/workflows/run-current-weather-once.yml"']) assert.ok(older.includes(guard), guard);
  assert.ok(text.indexOf('test "$RAW_MANIFEST_SOURCE" = 38577766010-1') < text.indexOf(gh('secrets.SUPABASE_URL')));
  assert.match(text, /PROGRESS_SOURCE: \$\{\{ inputs\.progress_source_run_id \}\}-\$\{\{ inputs\.progress_source_attempt \}\}/);
  assert.match(text, /PROGRESS_CACHE_KEY: \$\{\{ steps\.authority\.outputs\.cache_key \}\}/);
  assert.match(text, /RAW_SOURCE_ARGS: \$\{\{ inputs\.raw_manifest_source != '' && format\('--raw-manifest-source \{0\}', inputs\.raw_manifest_source\) \|\| '' \}\}/);
  assert.ok(text.includes('${RAW_SOURCE_ARGS}'));
  assert.doesNotMatch(text, /restore-keys:|actions\/cache\/save|update-dmi-bulk\.py|sha256sum/);
  assert.equal((text.match(/^      [a-z_]+:\n        description:/gm) ?? []).length, 11, 'all ten previous inputs plus one bounded default-off current-window diagnosis');
});

test('RAW file presence is separate default-off metadata inventory, not numeric inspection', () => {
  assert.match(text, /include_raw_file_presence:\n[\s\S]*?required: false\n        default: false\n        type: boolean/);
  assert.match(text, /INCLUDE_RAW_FILE_PRESENCE: \$\{\{ inputs\.include_raw_file_presence \}\}/);
  assert.match(text, /if test "\$INCLUDE_RAW_FILE_PRESENCE" = true; then\n\s+test "\$INCLUDE_RAW_MANIFEST" = true/);
  assert.match(text, /if test "\$INCLUDE_RAW_FILE_PRESENCE" = true; then\n\s+test "\$INCLUDE_RAW_MANIFEST" = true\n\s+test "\$RAW_MANIFEST_SOURCE" = 38577766010-1/);
  assert.ok(text.indexOf('if test "$INCLUDE_RAW_FILE_PRESENCE" = true; then') < text.indexOf(gh('secrets.SUPABASE_URL')));
  assert.match(text, /--include-raw-file-presence "\$INCLUDE_RAW_FILE_PRESENCE"/);
  assert.match(text, /path: \.cache\/dmi-grib\n/);
  assert.equal((text.match(/uses: actions\/cache\/restore@v6/g) ?? []).length, 3,
    'old progress and manifest restores plus one separately guarded CURRENT proof restore');
  assert.equal((text.match(/uses: actions\/upload-artifact@/g) ?? []).length, 1);
});

test('normal progress baseline reconstruction is explicit, default-off, exact-hour and audit-only', () => {
  assert.match(text, /progress_baseline_target_hour:\n[\s\S]*?required: false\n        default: ""\n        type: string/);
  assert.match(text, /PROGRESS_BASELINE_TARGET_HOUR: \$\{\{ inputs\.progress_baseline_target_hour \}\}/);
  assert.match(text, /if test -n "\$PROGRESS_BASELINE_TARGET_HOUR"; then/);
  assert.ok(text.includes('^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:00:00\\.000Z$'));
  assert.ok(text.indexOf('if test -n "$PROGRESS_BASELINE_TARGET_HOUR"; then') < text.indexOf(gh('secrets.SUPABASE_URL')));
  assert.ok(text.includes('${PROGRESS_BASELINE_ARGS}'));
  assert.match(text, /PROGRESS_BASELINE_ARGS: \$\{\{ inputs\.progress_baseline_target_hour != '' && format\('--progress-baseline-target-hour \{0\}', inputs\.progress_baseline_target_hour\) \|\| '' \}\}/);
  assert.doesNotMatch(text, /(?:contents|actions|pull-requests|pages|id-token): write|actions\/cache\/save|gh workflow run|--publish/);
  assert.equal((text.match(/uses: actions\/upload-artifact@/g) ?? []).length, 1);
});

test('selected-current preflight is default-off, exact saved scope and never restores RAW', () => {
  assert.match(text, /include_selected_current_preflight:\n[\s\S]*?required: false\n        default: false\n        type: boolean/);
  assert.equal((text.match(/INCLUDE_SELECTED_CURRENT_PREFLIGHT: \$\{\{ inputs\.include_selected_current_preflight \}\}/g) ?? []).length, 2);
  assert.ok(text.includes('[[ "$INCLUDE_SELECTED_CURRENT_PREFLIGHT" == true || "$INCLUDE_SELECTED_CURRENT_PREFLIGHT" == false ]]'));
  const scope = text.split('if test "$INCLUDE_SELECTED_CURRENT_PREFLIGHT" = true; then')[1]?.split('\n          fi')[0];
  assert.ok(scope, 'one explicit pre-secret gate');
  for (const guard of [
    'test "$INCLUDE_RAW_MANIFEST" = false',
    'test "$INCLUDE_RAW_FILE_PRESENCE" = false',
    'test -z "$RAW_MANIFEST_SOURCE"',
    'test -z "$RAW_MANIFEST_CACHE_KEY"',
    'case "$SOURCE_RUN_ID-$SOURCE_RUN_ATTEMPT:$PROGRESS_BASELINE_TARGET_HOUR" in',
    '38692413809-1:2026-10-14T18:00:00.000Z|38768040429-1:2026-10-15T16:00:00.000Z) ;;',
    '*) exit 1 ;;',
  ]) assert.ok(scope.includes(guard), guard);
  assert.ok(text.indexOf('if test "$INCLUDE_SELECTED_CURRENT_PREFLIGHT" = true; then') < text.indexOf(gh('secrets.SUPABASE_URL')));
  assert.match(text, /--include-selected-current-preflight "\$INCLUDE_SELECTED_CURRENT_PREFLIGHT"/);
  assert.equal((text.match(/uses: actions\/cache\/restore@v6/g) ?? []).length, 3,
    'the new CURRENT-only restore is separate and cannot run with selected preflight');
  assert.equal((text.match(/uses: actions\/upload-artifact@/g) ?? []).length, 1, 'same bounded report only');
  assert.doesNotMatch(text, /(?:contents|actions|pull-requests|pages|id-token): write|actions\/cache\/save|run-exact-dmi-original-restore|update-dmi-bulk\.py|secrets\.DMI_API_KEY/);
});

test('CURRENT586 cached originals have one independent default-off exact-cache proof route, never weather or publication', () => {
  assert.match(text, /include_current586_cached_originals:\n[\s\S]*?required: false\n        default: false\n        type: boolean/);
  const scope = text.split('if test "$INCLUDE_CURRENT586_CACHED_ORIGINALS" = true; then')[1]?.split('\n          fi')[0];
  assert(scope);
  for (const name of ['CURRENT586_ENDPOINTS', 'CURRENT_WINDOW_DIAGNOSTIC', 'SELECTED_CURRENT_PREFLIGHT', 'RAW_MANIFEST', 'RAW_FILE_PRESENCE'])
    assert(scope.includes('test "$INCLUDE_' + name + '" = false'));
  for (const name of ['RAW_MANIFEST_SOURCE', 'RAW_MANIFEST_CACHE_KEY', 'PROGRESS_BASELINE_TARGET_HOUR'])
    assert(scope.includes('test -z "$' + name + '"'));
  assert(scope.includes('test "$SOURCE_RUN_ID-$SOURCE_RUN_ATTEMPT" = 39666991481-1'));
  for (const pin of ['.actions_caches[0].id == 9250979458', '.actions_caches[0].size_in_bytes == 2729841089',
    'dmi-grib-v4-Linux-2026-W43-39520623069-1', '.actions_caches[0].version == "9d434ae81d3120176028232ea936fc3f9dc0ed030022ff6d98bec91aa9cf117a"']) assert(text.includes(pin), pin);
  const restore = text.split('      - name: Restore only the fixed CURRENT586 original RAW cache\n')[1]
    ?.split('      - name: Create only the CURRENT586 diagnostic private root\n')[0];
  assert(restore);
  assert.equal((restore.match(/uses: actions\/cache\/restore@v6/g) ?? []).length, 1);
  assert.equal((restore.match(/if: inputs\.include_current586_cached_originals == true/g) ?? []).length, 2);
  assert.match(restore, /path: \.cache\/dmi-grib/);
  assert.match(restore, /key: \$\{\{ steps\.authority\.outputs\.current586_cached_raw_key \}\}/);
  assert.match(restore, /test "\$CACHE_HIT" = true/);
  assert.match(restore, /test "\$MATCHED_KEY" = "\$EXACT_KEY"/);
  assert.doesNotMatch(restore, /restore-keys:|save@|curl|wget/);
  assert.equal((text.match(/if: inputs\.include_current586_endpoints != true && inputs\.include_current586_cached_originals != true/g) ?? []).length, 3);
  const run = text.split('      - name: Prove only fixed CURRENT586 cached native originals in private scratch\n')[1]
    ?.split('      - name: Upload only the fixed-schema payload-free aggregate report\n')[0];
  assert(run); assert.match(run, /--include-current586-cached-originals true/);
  assert.match(run, /--progress-source 39666991481-1/);
  assert.doesNotMatch(run, /progress-file|WEATHER_PROGRESS_MASTER_SECRET|include-current586-endpoints|update-weather|deploy|publish/);
  assert.doesNotMatch(text, /(?:contents|actions|pull-requests|pages|id-token): write|actions\/cache\/save|gh workflow run|--publish/);
});

test('Voersaa fixed water trace workflow: exact additive inverse preserves every historical whole oracle',()=>{
  assert.equal(workflowSha(beforeVoersaaWaterTrace(completeWorkflow)),summaryWorkflowSha);
  for(const changed of [completeWorkflow+'\n# drift\n',completeWorkflow.replace('voersaa-water-trace:\n','other-job:\n'),
    completeWorkflow.replace('water_level_voersaa_trace_20261101 != true','water_level_voersaa_trace_20261101 == true'),
    completeWorkflow.replace('retention-days: 1\n','retention-days: 14\n')])
    assert.throws(()=>beforeVoersaaWaterTrace(changed),/VOERSAA_WHOLE_WORKFLOW_INPUT_CHANGED/);
});
test('Voersaa fixed water trace workflow: one fixed job is gated before secrets and archives genuine readers only',()=>{
  const job=completeWorkflow.slice(completeWorkflow.indexOf('\n  voersaa-water-trace:'));
  assert.match(completeWorkflow,/water_level_voersaa_trace_20261101:\n[^\n]*\n        required: false\n        default: false\n        type: boolean/);
  assert.match(completeWorkflow,/^  audit:\n    if: inputs\.wam_raw_manifest_245_only == true \|\| \(inputs\.component_summary_only != true && inputs\.water_level_voersaa_trace_20261101 != true\)$/m);
  assert.match(completeWorkflow,/^  component-summary:\n    if: inputs\.component_summary_only == true && inputs\.water_level_voersaa_trace_20261101 != true && inputs\.wam_raw_manifest_245_only != true$/m);
  assert.match(job,/^    if: inputs\.water_level_voersaa_trace_20261101 == true && inputs\.wam_raw_manifest_245_only != true$/m);
  assert.match(completeWorkflow,/group: ravradar-weather-production-v2\n  queue: max\n  cancel-in-progress: false/);
  assert.match(job,/test "\$SOURCE_REQUIRED" = false/);
  assert(job.indexOf('test "$SOURCE_REQUIRED" = false')<job.indexOf(gh('secrets.SUPABASE_URL')));
  assert.deepEqual([...job.matchAll(/^          WEATHER_PROGRESS_MASTER_SECRET: (.*)$/gm)].map(match=>match[1]),[gh('secrets.SUPABASE_SERVICE_ROLE_KEY')],
    'Water trace must reuse the installed normal master-secret mapping; an undeclared new secret becomes empty at runtime');
  for(const exact of ['test "$GITHUB_SHA" = "$EXPECTED_MAIN_HEAD"','git/ref/heads/main','weather-source-gate.mjs check',
    '41231144384 7a08f6a8dfb2131898e7270a2429c3f4f810a842','41256251412 37a34703d9ae8bfb2c28056f21a7ea73944033ae',
    '.run_attempt==1 and .head_sha==$head','git -c protocol.allow=never merge-base --is-ancestor "$head" "$GITHUB_SHA"',
    'git -c protocol.allow=never archive 7a08f6a8dfb2131898e7270a2429c3f4f810a842',
    'git -c protocol.allow=never archive 37a34703d9ae8bfb2c28056f21a7ea73944033ae'])assert(job.includes(exact),exact);
  assert(job.includes('41231144384 7a08f6a8dfb2131898e7270a2429c3f4f810a842 .github/workflows/update-and-deploy.yml'));
  assert(job.includes('41256251412 37a34703d9ae8bfb2c28056f21a7ea73944033ae .github/workflows/run-current-weather-once.yml'));
  assert(job.includes('read -r run head workflow <<< "$pair"'));
  assert(job.includes('--arg workflow "$workflow"'));
  assert(job.includes('and .path==$workflow and .status=="completed"'));
  assert.doesNotMatch(job,/\.conclusion\s*==\s*"success"/);
  for(const wrong of [
    completeWorkflow.replace('41231144384 7a08f6a8dfb2131898e7270a2429c3f4f810a842 .github/workflows/update-and-deploy.yml','41231144384 7a08f6a8dfb2131898e7270a2429c3f4f810a842 .github/workflows/run-current-weather-once.yml'),
    completeWorkflow.replace('41256251412 37a34703d9ae8bfb2c28056f21a7ea73944033ae .github/workflows/run-current-weather-once.yml','41256251412 37a34703d9ae8bfb2c28056f21a7ea73944033ae .github/workflows/update-and-deploy.yml')])
    assert.throws(()=>beforeVoersaaWaterTrace(wrong),/VOERSAA_WHOLE_WORKFLOW_INPUT_CHANGED/);
  assert.equal((job.match(/water-level-voersaa-20261101/g)??[]).length,1);
  assert.doesNotMatch(job,/secrets\.(?:DMI|COPERNICUS|OPEN_METEO)|secrets: inherit|set -x|npm run|gh workflow run|--publish|--migrate|actions\/cache/);
  assert.doesNotMatch(job,/node scripts\/(?:update-weather|release-|protected-private-production-runtime|private-production-runtime-workflow)/);
});
test('Voersaa fixed water trace workflow: only ciphertext and safe status leave scratch, one-day retention',()=>{
  const job=completeWorkflow.slice(completeWorkflow.indexOf('\n  voersaa-water-trace:'));
  const upload=job.slice(job.indexOf('uses: actions/upload-artifact@'));
  assert.match(upload,/status-safe\.json\.encrypted/);assert.match(upload,/status-safe\.json\n/);
  assert.match(upload,/retention-days: 1\n/);assert.doesNotMatch(upload,/\*|descriptor|bundle|payload|source\.json/);
  assert.equal((upload.match(/\$\{\{ runner\.temp \}\}/g)??[]).length,2);
  const audit=fs.readFileSync('scripts/audit-saved-weather-inputs.mjs','utf8'),start=audit.indexOf('export async function auditVoersaaWaterLevelTrace('),end=audit.indexOf('export async function auditSavedWeatherInputs(',start);
  const actual=audit.slice(start,end);
  assert.match(actual,/downloadOrdinaryCompletedStageArtifact/);assert.match(actual,/oldStage\.openStagedPrivateProductionRuntime/);
  assert.match(actual,/restoreProtectedPrivateProductionRuntime/);assert.match(actual,/manifest\.bundleContentSha256!==restored\.bundleContentSha256/);
  assert.match(actual,/if\(!same\(await pointer\(\),before\)\)failed\('CURRENT_GENERATION_CHANGED'\)/);
  assert.match(actual,/trace\.sealVoersaaWaterTraceForRecipient\(privateReport,\{repository,runId,runAttempt,sourceHead,masterSecret\}\)/);
  assert.match(actual,/protectedGenerationReadbackVerified:true,exactArchivedSourceContractsVerified:true/);
  assert.doesNotMatch(actual,/recipientPublicKey|recipientPrivateKey|console\.|writeFile\([^\n]*privateReport|force:true/);
  const helper=fs.readFileSync('scripts/lib/voersaa-water-level-trace.mjs','utf8');
  assert.match(helper,/UNKNOWN_MISSING_AUTHENTIC_SAVED_CONFIG/);assert.doesNotMatch(helper,/console\.|createProtected|fetch\(/);
  assert.match(helper,/VOERSAA_WATER_TRACE\/20261101\/v1/);
  assert.match(helper,/VOERSAA_WATER_TRACE\/20261101\/v2/);
  assert.match(helper,/92d0755edecec37a78ee8e0658a79873c17b67e13324711d75fce76270e8d529/);
  assert.match(helper,/padding:crypto\.constants\.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256'/);
  assert.doesNotMatch(job,/recipient|PUBLIC_KEY|PRIVATE_KEY|secrets\.(?:REPORT|RECIPIENT)/i);
});

test('WAM245 metadata workflow: exact existing job gates cache and skips B progress and decoder paths',()=>{
  assert.equal(workflowSha(completeWorkflow),wam245WorkflowReview.afterSha256);
  assert.equal(workflowSha(beforeWam245MetadataWorkflow(completeWorkflow)),wam245WorkflowReview.beforeSha256);
  const at=completeWorkflow.indexOf('      wam_raw_manifest_245_only:');
  assert(at>0);assert(completeWorkflow.slice(at,at+260).includes('default: false'));
  const step=completeWorkflow.slice(completeWorkflow.indexOf('      - name: Read only the fixed245 RAW manifest metadata'),
    completeWorkflow.indexOf('      - name: Read the current protected source identity'));
  assert(step.includes('wam-raw-manifest-245'));
  for(const bad of['SUPABASE_','RAVRADAR_R2_','WEATHER_PROGRESS_','--progress','--descriptor','python','decode','save-cache'])
    assert(!step.includes(bad));
  assert.equal((step.match(/git\/ref\/heads\/main/g)||[]).length,2);
  for(const pin of['test "$SOURCE_RUN_ID" = 41577449483','test "$SOURCE_RUN_ATTEMPT" = 1',
    'test "$source_head" = 6fb3fc1682b68bcf51b5ed73c14a84ead7676371',
    'test "$RAW_MANIFEST_CACHE_KEY" = dmi-grib-v4-Linux-2026-W45-41577449483-1',
    'test "$COMPONENT_SUMMARY_ONLY" = false','test "$WATER_LEVEL_TRACE" = false'])
    assert(completeWorkflow.includes(pin));
  for(const name of['Restore only the requested encrypted acquisition snapshot',
    'Require exact cache hit before reading any protected data',
    'Read the current protected source identity without storage writes',
    'Materialize exact original producer code without running it',
    'Authenticate and measure saved inputs without production rebuild']){
    const i=completeWorkflow.indexOf('      - name: '+name);
    assert(i>0);assert(completeWorkflow.slice(i,i+350).includes('inputs.wam_raw_manifest_245_only != true'));
  }
  assert(completeWorkflow.indexOf('Stop unless current source already has live green proof')<
    completeWorkflow.indexOf('Optionally restore the exact same-run RAW cache'));
});

test('WAM245 metadata workflow: old whole oracles and unknown mutation refusals survive exact inverse',()=>{
  assert.equal(beforeVoersaaWaterTrace(completeWorkflow),beforeVoersaaWaterTrace(beforeWam245MetadataWorkflow(completeWorkflow)));
  for(const altered of[completeWorkflow+'\n',completeWorkflow.replace('test "$SOURCE_RUN_ID" = 41577449483','test "$SOURCE_RUN_ID" = 1'),
    completeWorkflow.replace('dmi-grib-v4-Linux-2026-W45-41577449483-1','other-cache')]){
    assert.throws(()=>beforeVoersaaWaterTrace(altered),/VOERSAA_WHOLE_WORKFLOW_INPUT_CHANGED/);
  }
});

test('fixed B272 WL metadata separates stored basis, T+3 support and model-run mismatches without private values',()=>{
  const h=n=>new Date(Date.parse(B272_WATER_LEVEL_AUDIT.productionReferenceAt)+n*3600000).toISOString();
  const record={hourly:Array.from({length:121},(_,n)=>({time:h(n),waterLevelCm:987654,waterLevelTrendCm3h:n===117?321:null,
    currentUMps:'private-vector-canary',sources:{waterLevel:{provider:'dmi',collection:'dkss_lf',modelRun:h(-6),
      entityId:'private-source-canary',gridDefinitionSha256:'a'.repeat(64),gridPoint:[123.456,54.321],nativeValidTimes:[h(n)]}}}))};
  record.hourly[120].waterLevelCm=null;
  record.hourly[116].sources.waterLevel.modelRun=h(-3);
  const storedReferenceAt=h(-4);
  const r=projectB272WaterLevelSeries([record],'PART_DIRECT_STORED:NATIONAL',storedReferenceAt);
  assert.equal(r.storedReferenceAt,storedReferenceAt);assert.equal(r.horizonStart,h(0));
  assert.equal(r.publicHours,118);assert.equal(r.privateSupportHours,3);assert.equal(r.horizonEnd,h(120));
  assert.equal(r.tailHours.length,15);assert.equal(r.tailHours[0].time,h(106));
  const last=r.tailHours.find(x=>x.time===h(117));assert.equal(last.basisPresent,1);assert.equal(last.storedTrendPresent,1);
  assert.equal(last.futureBasisMissing,1);assert.equal(last.sameStoredSeriesEndpointCount,0);
  assert.equal(r.tailHours.find(x=>x.time===h(113)).seriesMismatchCount,1);
  assert.equal(r.completeBasisLast,h(119));assert.equal(r.missingBasisFirst,h(120));
  assert.deepEqual(r.modelRuns.map(x=>x.modelRun).sort(),[h(-6),h(-3)].sort());
  const text=JSON.stringify(r);
  for(const forbidden of ['987654','321','private-vector-canary','private-source-canary','123.456','54.321','gridPoint','entityId','currentUMps'])
    assert.equal(text.includes(forbidden),false,forbidden);
  const mixed=structuredClone(record);Object.assign(mixed.hourly[110].sources.waterLevel,{collections:['dkss_lf','dkss_nsbs'],modelRuns:[h(-6),h(-3)]});
  const m=projectB272WaterLevelSeries([mixed],'ZONE_CACHE_AFTER_ROUTING:BLAVAND');
  const joined=m.modelRuns.filter(x=>x.collection==='dkss_lf+dkss_nsbs');assert.equal(joined.length,2);
  assert(joined.every(x=>x.nativeEndpointCount===null&&x.nativeValidTimeStart===null&&x.nativeValidTimeEnd===null));
  assert(m.metadataMissingCount>0);assert.equal(m.storedReferenceAt,null);
  assert.throws(()=>projectB272WaterLevelSeries([record],'PART_DIRECT_STORED:FUR',h(1)),/PROJECTION_REFERENCE/);
  assert.throws(()=>projectB272WaterLevelSeries([record],'private-source-canary'),/PROJECTION_INPUT/);
  assert.throws(()=>projectB272WaterLevelSeries([{hourly:[record.hourly[0],record.hourly[0]]}],'PART_DIRECT_STORED:FUR'),/PROJECTION_HOUR/);
});

test('fixed B272 artifact pins and read-only callback reject changes before downloads or credential use',async()=>{
  const good={total_count:1,artifacts:[{name:'ravradar-private-build-stage-42318718471-1',id:13557835271,
    size_in_bytes:243844063,digest:'sha256:33412b37120a89a306a96420b1b167c9ffb5ea02fc216c2810363a8d3e53cbc8'}]};
  assert.doesNotThrow(()=>assertB272WaterLevelArtifactPins(good));
  for(const changed of [({...good,total_count:2}),({...good,artifacts:[good.artifacts[0],good.artifacts[0]],total_count:2}),
    ...['id','size_in_bytes','digest','name'].map(k=>{const x=structuredClone(good);x.artifacts[0][k]=k==='digest'?'sha256:'+'0'.repeat(64):'unknown';return x;})])
    assert.throws(()=>assertB272WaterLevelArtifactPins(changed),/ARTIFACT_PIN/);
  let fetches=0;const fetchImpl=async()=>{fetches++;throw Error('must-never-fetch');};
  const refused=await auditB272WaterLevelBasis({artifactId:1,fetchImpl});
  assert.equal(refused.reportComplete,false);assert.equal(refused.privatePayloadLogged,false);assert.deepEqual(refused.scopes,[]);
  assert(refused.unknowns.includes('MODE_INVALID'));assert.equal(fetches,0);
});

test('B272 workflow accepts the hosted omission of empty inputs and rejects any other active request',()=>{
  const y=currentSavedWeatherAuditSource();
  const block=auditWorkflowJob(y,'water-level-basis-272');
  const match=block.match(/node --input-type=module <<'NODE'\n([\s\S]*?)\n          NODE\n/);
  assert(match,'B272 hosted input control');
  const script=match[1];
  const head='a'.repeat(40);
  const exact={
    confirmation:'READ-B272-WATERLEVEL-PROVENANCE-ONLY',expected_main_head:head,
    progress_source_run_id:'42318718471',progress_source_attempt:'1',water_level_basis_272_only:true,
    include_raw_manifest:false,include_raw_file_presence:false,include_selected_current_preflight:false,
    include_current_window_diagnostic:false,include_current586_endpoints:false,
    include_current586_cached_originals:false,wam_raw_manifest_245_only:false,
    component_summary_only:false,water_level_voersaa_trace_20261101:false,
  };
  const full={...exact,raw_manifest_cache_key:'',progress_baseline_target_hour:'',raw_manifest_source:'',
    component_summary_dataset_id:'',component_summary_reference_at:''};
  const cases=[
    [exact,0],[full,0],[{...exact,unknown_input:''},1],[{...exact,include_raw_manifest:true},1],
    [{...exact,raw_manifest_cache_key:'unexpected'},1],[{...exact,progress_source_attempt:'2'},1],
    [{...exact,progress_source_run_id:undefined},1],[{...exact,expected_main_head:'b'.repeat(40)},1],
  ];
  for(const [input,status] of cases){
    const result=spawnSync(process.execPath,['--input-type=module','-e',script],{
      encoding:'utf8',env:{GITHUB_SHA:head,ALL_INPUTS:JSON.stringify(input)},timeout:5000,
    });
    assert.equal(result.status,status,result.stderr||result.error?.message);
  }
});

test('B272 workflow keeps its archived52d reader, original audit jobs and only the bounded metadata artifact',async()=>{
  // The older whole-workflow oracles retain their own authentic B272 afterimage.
  {
    const y=readHistoricalSavedWeatherAuditWorkflowSource();
  assert.equal(workflowSha(beforeB272WaterLevelWorkflow(y)),wam245WorkflowReview.afterSha256);
  for(const changed of [y+'\n# unknown drift\n',y.replace('READ-B272-WATERLEVEL-PROVENANCE-ONLY','WRONG-B272-CONFIRMATION')])
    assert.throws(()=>beforeVoersaaWaterTrace(changed),/VOERSAA_WHOLE_WORKFLOW_INPUT_CHANGED/);
  }
  // Current metadata admission, main/source gates, credentials and no-write scope stay raw.
  const y=currentSavedWeatherAuditSource();
  const block=auditWorkflowJob(y,'water-level-basis-272');
  assert.match(y,/permissions:\n  contents: read\n  actions: read\n  pull-requests: read/);
  assert.doesNotMatch(y,/(?:contents|actions|pull-requests|pages|id-token): write/);
  for(const exact of ['test "$GITHUB_EVENT_NAME" = workflow_dispatch','test "$GITHUB_REF" = refs/heads/main',
    'test "$(git rev-parse --verify \'HEAD^{commit}\')" = "$GITHUB_SHA"',
    'test "$(gh api "repos/$GITHUB_REPOSITORY/git/ref/heads/main" --jq \'.object.sha\')" = "$GITHUB_SHA"'])
    assert(block.includes(exact),exact);
  assert(block.indexOf('run: test "$SOURCE_REQUIRED" = false')<block.indexOf('STAGED_PRIVATE_BUILD_MASTER_SECRET:'),
    'Actual exact-main source proof precedes actual B272 credential use');
  assert(block.includes('READ-B272-WATERLEVEL-PROVENANCE-ONLY'));
  assert(block.includes('git -c protocol.allow=never archive 52d10aa7494597c3f9c5b4885f26abb4c00953c7'));
  assert(block.includes('run: test "$SOURCE_REQUIRED" = false'));
  assert(block.includes('STAGED_PRIVATE_BUILD_MASTER_SECRET: ${{ secrets.SUPABASE_SERVICE_ROLE_KEY }}'));
  assert(block.includes('water-level-metadata-safe.json'));assert(block.includes('retention-days: 1'));
  for(const forbidden of ['secrets.DMI_API_KEY','secrets.RAVRADAR_R2_','SUPABASE_URL:','update:weather','run-current-weather-once.yml','deploy-code-only-repair.yml'])
    assert.equal(block.includes(forbidden),false,forbidden);
  for(const job of ['audit:','component-summary:','voersaa-water-trace:']){
    const before=y.slice(y.indexOf('  '+job));assert.match(before.split('\n')[1],/water_level_basis_272_only != true/);
  }
});
test('B358 admits only the one exclusive, exact source-gated, read-only workflow request', async () => {
  const workflow = (await fs.promises.readFile(new URL('../.github/workflows/audit-saved-weather-inputs.yml', import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
  const block = workflow.split('\n  water-level-trend-358:')[1].split('\n  water-level-basis-272:')[0];
  assert.match(block, /if: inputs\.confirmation == 'READ-B358-WATERLEVEL-TREND-ONLY'/);
  assert.match(workflow, /group: ravradar-weather-production-v2\n  queue: max\n  cancel-in-progress: false/);
  assert.doesNotMatch(workflow, /(?:contents|actions|pull-requests|pages|id-token): write/);
  for (const job of ['audit', 'component-summary', 'voersaa-water-trace', 'water-level-basis-272']) {
    const first = workflow.split('\n  '+job+':\n')[1]?.split('\n')[0];
    assert.ok(first?.includes("inputs.confirmation != 'READ-B358-WATERLEVEL-TREND-ONLY'"), job);
  }
  const proof = block.indexOf('test "$SOURCE_REQUIRED" = false');
  const reader = block.indexOf('node scripts/audit-b358-water-level-trend.mjs');
  const stageKey = block.indexOf('STAGED_PRIVATE_BUILD_MASTER_SECRET:');
  assert.ok(proof > 0 && proof < reader && reader < stageKey);
  assert.match(block, /git -c protocol\.allow=never archive 99eb3b556aa2ab900501491455bfdad41e7cf06f/);
  assert.equal((block.match(/git\/ref\/heads\/main/g) ?? []).length, 2);
  assert.match(block, /persist-credentials: false/);
  assert.match(block, /path: \$\{\{ runner.temp \}\}\/ravradar-b358-water-audit\/water-level-trend-safe\.json/);
  assert.equal((block.match(/secrets\./g) ?? []).length, 1);
  assert.doesNotMatch(block, /actions\/cache|secrets: inherit|set -x|gh workflow run|npm run|--publish|\/logs/);
  const inputScript = block.match(/node --input-type=module <<'NODE'\n([\s\S]*?)\n          NODE\n/)[1];
  const head = 'a'.repeat(40), exact = {
    confirmation:'READ-B358-WATERLEVEL-TREND-ONLY', expected_main_head:head,
    progress_source_run_id:'44701860497', progress_source_attempt:'1',
  };
  const validate = input => spawnSync(process.execPath,['--input-type=module'], {
    input: inputScript, encoding: 'utf8', env: {...process.env, GITHUB_SHA:head, ALL_INPUTS:JSON.stringify(input)},
  }).status;
  assert.equal(validate(exact),0);
  assert.equal(validate({...exact, water_level_basis_272_only:false, raw_manifest_cache_key:''}),0);
  for (const bad of [{expected_main_head:'b'.repeat(40)}, {progress_source_run_id:'42318718471'},
    {progress_source_attempt:'2'}, {component_summary_only:true}, {water_level_basis_272_only:true},
    {include_current586_cached_originals:true}, {raw_manifest_cache_key:'other'}, {unrecognized:false}]) {
    assert.notEqual(validate({...exact,...bad}),0);
  }
});

test('B358 rejects alternate artifacts before ZIP transport and isolates the signed request', async () => {
  const run = '44701860497';
  const root = 'https://api.github.com/repos/jakobjorgensen82-commits/RavRadar/actions/';
  const metadata = root+'runs/'+run+'/artifacts?per_page=100';
  const zip = root+'artifacts/'+B358_ARTIFACT.id+'/zip';
  const signed = 'https://fixture.blob.core.windows.net/one-archive';
  const init = { redirect:'manual' };
  const row = { name:'ravradar-private-build-stage-'+run+'-1', id:B358_ARTIFACT.id,
    size_in_bytes:B358_ARTIFACT.bytes, digest:B358_ARTIFACT.digest };
  for (const changed of [{id:1},{size_in_bytes:2},{digest:'sha256:'+'0'.repeat(64)},{name:'other'}]) {
    const pinned = createB358ArtifactFetch(async () => Response.json({artifacts:[{...row,...changed}]}));
    await assert.rejects(pinned(metadata,init),/B358_ARTIFACT_PIN/);
    await assert.rejects(pinned(zip,init),/B358_TRANSPORT_SCOPE/);
  }
  const calls = [];
  const pinned = createB358ArtifactFetch(async (url, options) => {
    calls.push(url);
    if (url === metadata) return Response.json({total_count:1,artifacts:[row]});
    if (url === zip) return new Response(null,{status:302,headers:{location:signed}});
    assert.deepEqual(Object.keys(options.headers ?? {}),[]);
    return new Response(null,{status:200});
  });
  await assert.rejects(pinned(zip,init),/B358_TRANSPORT_SCOPE/);
  assert.deepEqual((await (await pinned(metadata,init)).json()).artifacts,[row]);
  await assert.rejects(pinned(root+'artifacts/1/zip',init),/B358_TRANSPORT_SCOPE/);
  assert.equal((await pinned(zip,init)).status,302);
  await assert.rejects(pinned(signed,{...init,headers:{Authorization:'synthetic'}}),/B358_TRANSPORT_SCOPE/);
  await assert.rejects(pinned(signed,{...init,headers:new Headers({Authorization:'synthetic'})}),/B358_TRANSPORT_SCOPE/);
  assert.equal((await pinned(signed,init)).status,200);
  await assert.rejects(pinned(signed,init),/B358_TRANSPORT_SCOPE/);
  assert.deepEqual(calls,[metadata,zip,signed]);
});

test('B358 causes follow the exact normal SOURCE reader and the original LF7 selection', async () => {
  const referenceAt = '2026-11-20T08:00:00.000Z';
  const olderRun = '2026-11-20T06:00:00.000Z';
  const zone = 'DK-B02-11';
  const now = new Date(Date.parse(referenceAt) + 180_000).toISOString();
  const at = n => new Date(Date.parse(referenceAt) + n * 3_600_000).toISOString();
  const source = {sourceKey:'tidewater:private-synthetic-789', stationId:'DEMO', name:'Only synthetic', sourceType:'forecast-point',point:[11,56]};
  function build(change = null) {
    const rows = Array.from({length:41}, (_, i) => dmiWaterSourceFixture(source, at(i*3), 9977, olderRun));
    if (change === 'modelRun') {
      rows[1].sources.waterLevel.modelRun = referenceAt;
      rows[1].sources.waterLevel.leadTimeHours = 3;
    } else if (change === 'collection') rows[1].sources.waterLevel.collection = 'dkss_nsbs';
    else if (change === 'grid') rows[1].sources.waterLevel.gridDefinitionSha256 = 'c'.repeat(64);
    else if (change === 'missing') rows[1]['sea-mean-deviation'] = null;
    const bulk = {generatedAt:now,timeStrideHours:3,zones:{['SOURCE::'+source.sourceKey]:{hourly:rows}}};
    return normal.buildWaterSourceForecastIndex([source],bulk,now);
  }
  const base = build();
  assert.equal(base.get(source.sourceKey).hourly.length, 121);
  const packed = await normal.packWaterSourceForecastContinuity(base,referenceAt);
  const reloaded = await normal.unpackWaterSourceForecastContinuity(packed,referenceAt);
  const keys = [source.sourceKey];
  function originals(index,n, trend) {
    const requested = at(n);
    const row = normal.applyVerifiedWaterSourceRoutingToPartHourly({
      part:{partId:'TEST',zoneId:zone,waterPoint:[11,56]},parentFeature:{properties:{}},hourly:[{time:requested}],
      sources:[source],index,haversineKm:()=>0,routing:{zones:{[zone]:{enabled:true,requireAll:true,stations:[{sourceKey:source.sourceKey}]}}},
    }).hourly[0];
    assert.equal(row.waterLevelCm,9977);
    if (trend !== undefined) row.waterLevelTrendCm3h = trend;
    return row;
  }
  function project(index,n=0,{trend,trace,selection=keys, mutate}={}) {
    const row = originals(index,n,trend);
    if (mutate) mutate(row);
    return projectSourcePairs({referenceAt,zone,normal,allowed,index,storedRows:new Map([[at(n),row]]),
      selected:()=>selection,basisCheck:trace?()=>trace:undefined});
  }
  const good = project(reloaded,117);
  assert.equal(good.withTrend,1,'zero remains valid and H117 uses H120');
  assert.equal(good.compatibleEndpoint,1);
  assert.equal(good.comparableButStoredTrendMissing,0);
  assert.equal(project(reloaded,117,{trend:null}).missingTrendReasons.compatibleEndpoint,1);
  for (const reason of ['modelRun','collection','grid']) {
    const index=build(reason);
    const result=project(index);
    assert.equal(result.missingTrendReasons.incompatibleFutureEndpoint,1,reason);
    assert.equal(result.changesAtIncompatibleEndpoint[reason],1,reason);
    assert.equal(result.comparableButStoredTrendMissing,0,reason);
    assert.ok(!JSON.stringify(result).includes('private-synthetic-789'));
    assert.ok(!JSON.stringify(result).includes('9977'));
  }
  assert.equal(project(build('missing')).missingTrendReasons.missingQualifiedFutureEndpoint,1);
  assert.equal(project(reloaded,0,{selection:null}).unroutedOrUnbound,1);
  assert.equal(project(reloaded,0,{mutate:row=>{row.sources.waterLevel.modelRuns=[];}}).recordedBasisMismatch,1);
  assert.equal(project(reloaded,0,{trace:undefined}).compatibleEndpoint,1);
  assert.throws(()=>project(reloaded,0,{trace:{outputValuePresent:true,routedValuePresent:false}}),/FUR_TRACE_ROUTE_MISMATCH/);
  const unqualified = structuredClone(packed);
  unqualified.entries[0].rawSha256 = 'd'.repeat(64);
  await assert.rejects(normal.unpackWaterSourceForecastContinuity(unqualified,referenceAt),/DMI_WATER_SOURCE_CONTINUITY_RAW_INVALID/);
  const lf7Zones = ['DK-B01-01','DK-B01-02','DK-B02-08','DK-B02-09','DK-B02-11','DK-B03-01','DK-B03-02'];
  const lf7Routing = {zones:Object.fromEntries(lf7Zones.map(id => [id,{enabled:true,requireAll:true,stations:[{sourceKey:source.sourceKey}]}]))};
  const lf7Features = lf7Zones.map(id => ({properties:{id}}));
  const lf7Parts = Object.fromEntries(lf7Zones.map(zoneId => [zoneId+'-part',{zoneId,waterPoint:[11,56],landPoint:[11.01,56]}]));
  const lf7Conditions = {datasetId:'rr-synthetic',generatedAt:now,coastalParts:{parts:lf7Parts}};
  const lf7Times = Array.from({length:118},(_,i)=>at(i));
  const hash=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
  const verifiedPartWater = new Map(), selections = [], values=[];
  let routedHours=0, comparableT3Hours=0;
  for (const [partId,part] of Object.entries(lf7Parts)) {
    const replay=normal.applyVerifiedWaterSourceRoutingToPartHourly({
      part:{...part,partId},parentFeature:lf7Features.find(f=>f.properties.id===part.zoneId),hourly:lf7Times.map(time=>({time})),
      sources:[source],index:reloaded,routing:lf7Routing,haversineKm:()=>0,diagnosticReferenceAt:referenceAt,
    });
    const storedRows = new Map();
    for (const row of replay.hourly) {const {time,waterLevelCm,waterLevelTrendCm3h}=row;
      storedRows.set(time,{waterLevelCm,waterLevelTrendCm3h});
      values.push([partId,time,waterLevelCm??null,waterLevelTrendCm3h??null]);
      routedHours += Number(Number.isFinite(waterLevelCm)); comparableT3Hours += Number(Number.isFinite(waterLevelTrendCm3h));
    }
    verifiedPartWater.set(partId,{rows:storedRows});
    selections.push([partId,replay.waterRoutingObservation.selectionSha256]);
  }
  const lf7Diagnostics = {datasetId:lf7Conditions.datasetId,generatedAt:now,productionReferenceAt:referenceAt,
    lf7WaterRouting:{kind:'LF7_WATER_ROUTING_OBSERVATION',schemaVersion:1,referenceAt,
    expectedPartCount:7,observedPartCount:7,expectedPartHours:826,
    configurationSha256:normal.waterRoutingConfigurationSha256(lf7Routing),
    selectionSha256:hash(selections.sort((a,b)=>a[0].localeCompare(b[0]))),
    computedValuesSha256:hash(values.sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1]))),
    counts:{routedHours,comparableT3Hours,unknownT3Hours:routedHours-comparableT3Hours,computedValueMismatchHours:0}}};
  const lf7Args = {conditions:lf7Conditions, diagnostics:lf7Diagnostics, routing:lf7Routing,
    features:lf7Features,sourceRegistry:[source],parts:verifiedPartWater,normal,index:reloaded,haversineKm:()=>0,referenceAt};
  const replay = qualifyLf7Reconstruction(lf7Args);
  assert.equal(replay.reason,'ORIGINAL_LF7_SELECTION_AND_VALUES_MATCH');
  assert.deepEqual(replay.selections.get('DK-B02-11-part').get(at(117)),keys);
  assert.equal(qualifyLf7Reconstruction({...lf7Args,routing:{zones:{}}}).reason,'ORIGINAL_ROUTING_CONFIGURATION_UNPROVED');
  const changedSelection=structuredClone(lf7Diagnostics);
  changedSelection.lf7WaterRouting.selectionSha256='a'.repeat(64);
  assert.equal(qualifyLf7Reconstruction({...lf7Args,diagnostics:changedSelection}).reason,'ORIGINAL_LF7_SELECTION_DIGEST_DIFFERS');
  const changedValues=structuredClone(verifiedPartWater);
  changedValues.get('DK-B02-11-part').rows.get(at(15)).waterLevelTrendCm3h=99;
  assert.equal(qualifyLf7Reconstruction({...lf7Args,parts:changedValues}).reason,'ARCHIVED_LF7_VALUE_REPLAY_DIFFERS');

});

test('B361 admits only its exact separately authenticated archived producer', async () => {
  const { B361_ARTIFACT, createB361ArtifactFetch } = await import('./audit-b358-water-level-trend.mjs');
  const workflow = (await fs.promises.readFile(new URL('../.github/workflows/audit-saved-weather-inputs.yml', import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
  const block = workflow.split('\n  water-level-trend-361:')[1].split('\n  water-level-trend-358:')[0];
  assert.match(block, /if: inputs\.confirmation == 'READ-B361-WATERLEVEL-TREND-ONLY'/);
  for (const job of ['audit', 'component-summary', 'voersaa-water-trace', 'water-level-basis-272'])
    assert.ok(workflow.split('\n  '+job+':\n')[1]?.split('\n')[0]
      .includes("inputs.confirmation != 'READ-B361-WATERLEVEL-TREND-ONLY'"));
  assert.match(block, /git -c protocol\.allow=never archive 257d1cb527ab734d935d71a75608982f12fdc61e/);
  assert.doesNotMatch(block, /actions\/cache|secrets: inherit|set -x|gh workflow run|npm run|--publish|\/logs/);
  const call = block.indexOf('node scripts/audit-b358-water-level-trend.mjs --b361');
  const sourceProof = block.indexOf('test "$SOURCE_REQUIRED" = false');
  assert.ok(sourceProof > 0 && sourceProof < call && call < block.indexOf('STAGED_PRIVATE_BUILD_MASTER_SECRET:'));
  assert.match(block, /path: \$\{\{ runner.temp \}\}\/ravradar-b361-water-audit\/water-level-trend-safe\.json/);
  const admission = block.match(/node --input-type=module <<'NODE'\n([\s\S]*?)\n          NODE\n/)[1];
  const head = 'a'.repeat(40);
  const exact = { confirmation: 'READ-B361-WATERLEVEL-TREND-ONLY', expected_main_head: head,
    progress_source_run_id: '44810601191', progress_source_attempt: '1' };
  for (const [input, accepted] of [[exact, true], [{...exact, progress_source_run_id: '44701860497'}, false],
    [{...exact, progress_source_attempt:'2'}, false], [{...exact, component_summary_only:true}, false],
    [{...exact, include_raw_file_presence:true}, false], [{...exact, unexpectedInput:false}, false]]) {
    const checked = spawnSync(process.execPath, ['--input-type=module'], {
      input: admission, encoding: 'utf8', env: { ...process.env, ALL_INPUTS: JSON.stringify(input), GITHUB_SHA: head },
    }).status;
    assert.equal(checked === 0, accepted);
  }
  const root = 'https://api.github.com/repos/jakobjorgensen82-commits/RavRadar/actions/';
  const metadata = root+'runs/44810601191/artifacts?per_page=100';
  const zip = root+'artifacts/'+B361_ARTIFACT.id+'/zip';
  const signed = 'https://fixture.blob.core.windows.net/only-361';
  const init = { redirect: 'manual' };
  const row = { name: 'ravradar-private-build-stage-44810601191-1', id: B361_ARTIFACT.id,
    size_in_bytes: B361_ARTIFACT.bytes, digest: B361_ARTIFACT.digest };
  const prepare = candidate => createB361ArtifactFetch(async url => url === metadata ? Response.json({ artifacts: [candidate] })
    : url === zip ? new Response(null, { status: 302, headers: { Location: signed } }) : new Response('fixture'));
  for (const bad of [{id: B358_ARTIFACT.id}, {digest: B358_ARTIFACT.digest}, {size_in_bytes: B358_ARTIFACT.bytes},
    {name:'ravradar-private-build-stage-44810601191-2'}]) {
    const pinned = prepare({...row, ...bad});
    await assert.rejects(pinned(metadata, init), /B361_ARTIFACT_PIN/);
    await assert.rejects(pinned(zip, init), /B361_TRANSPORT_SCOPE/);
  }
  const pinned = prepare(row);
  await assert.rejects(pinned(root+'runs/44701860497/attempts/1', init), /B361_TRANSPORT_SCOPE/);
  assert.equal((await pinned(metadata, init)).status, 200);
  assert.equal((await pinned(zip, init)).status, 302);
  await assert.rejects(pinned(signed, {...init, headers:{ Authorization:'not allowed' }}), /B361_TRANSPORT_SCOPE/);
  assert.equal((await pinned(signed, init)).status, 200);
  await assert.rejects(pinned(signed, init), /B361_TRANSPORT_SCOPE/);
});

test('B361 counts national public endpoint presence without publishing PART identities', async () => {
  const { createB361PublicEndpointEvidence } = await import('./audit-b358-water-level-trend.mjs');
  const t = offset => new Date(Date.parse('2026-11-20T20:00:00.000Z') + offset * 3_600_000).toISOString();
  const hours = [5,8,25,26,27,28,29,30,32,35,36,38,39];
  const makeParts = (hour, available = 586) => Object.fromEntries(Array.from({length:673}, (_,i) => {
    const id='artificial-private-part-'+String(i);
    return [id, { id, current:{ time:t(hour), weather:{ waterLevelCm:0, waterLevelTrendCm3h:
      hour === 5 && i < available ? 0 : null } } }];
  }));
  const exact = createB361PublicEndpointEvidence(), mismatch = createB361PublicEndpointEvidence();
  exact.collect(117, null); // The fixed episode has no other hour selectors.
  for (const hour of hours) {
    exact.collect(hour, makeParts(hour));
    mismatch.collect(hour, makeParts(hour, 585));
  }
  const result = exact.finish();
  assert.deepEqual(result.map(row=>row.offset), [5,25,26,27,29,35,36]);
  assert.deepEqual(result[0], { offset:5, time:t(5), withBothLevels:673, trendPresent:586, missingDespiteBoth:87 });
  assert.doesNotMatch(JSON.stringify(result), /artificial-private-part/);
  assert.throws(()=>mismatch.finish(), /B361_KNOWN_PUBLIC_OBSERVATION_MISMATCH/);
  assert.throws(()=>createB361PublicEndpointEvidence().collect(5, makeParts(8)), /B361_PUBLIC_PART_BINDING/);
  assert.throws(()=>createB361PublicEndpointEvidence().finish(), /B361_PUBLIC_HOUR_UNBOUND/);
});

for (const [episode, runId, headSha] of [[363, '44865684276', '8851651b5908f37a1db3486a98d50ffd1231ff9c'],
  [365, '44903468590', '995c2359cada1708f0e67ca5b14fecc5dd9c573d'],
  [368, '44966186686', '931157c353a652aa213c7e7be6af446e48374861']]) {
  test('B'+episode+' only admits its exact archived producer and fixed read-only job', async () => {
    const audit = await import('./audit-b358-water-level-trend.mjs');
    const label = 'B'+episode;
    const artifact = audit[label+'_ARTIFACT'];
    const createArtifactFetch = audit['create'+label+'ArtifactFetch'];
    const workflow = (await fs.promises.readFile(new URL('../.github/workflows/audit-saved-weather-inputs.yml', import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
    const block = workflow.split('\n  water-level-trend-'+episode+':')[1]?.split(/\n  [\w-]+:\n/)[0];
    const confirmation = 'READ-'+label+'-WATERLEVEL-TREND-ONLY';
    assert(block?.includes('inputs.confirmation == ' + "'" + confirmation + "'"));
    for (const job of ['audit', 'component-summary', 'voersaa-water-trace', 'water-level-basis-272'])
      assert.ok(workflow.split('\n  '+job+':\n')[1]?.split('\n')[0].includes("inputs.confirmation != '"+confirmation+"'"), job);
    assert.ok(block.includes('git -c protocol.allow=never archive '+headSha));
    assert.ok(block.includes('git merge-base --is-ancestor '+headSha));
    assert.doesNotMatch(block, /actions\/cache|secrets: inherit|set -x|gh workflow run|npm run|--publish|\/logs|(?:contents|actions|pages|id-token): write/);
    const sourceProof = block.indexOf('test "$SOURCE_REQUIRED" = false');
    const read = block.indexOf('node scripts/audit-b358-water-level-trend.mjs --b'+episode);
    assert.ok(sourceProof > 0 && sourceProof < read && read < block.indexOf('STAGED_PRIVATE_BUILD_MASTER_SECRET:'));
    assert.equal((block.match(/secrets\./g) ?? []).length, 1);
    assert.ok(block.includes('path: ${{ runner.temp }}/ravradar-b'+episode+'-water-audit/water-level-trend-safe.json'));
    const gate = block.match(/node --input-type=module <<'NODE'\n([\s\S]*?)\n          NODE\n/)[1];
    const head = 'a'.repeat(40);
    const exact = { confirmation, expected_main_head: head, progress_source_run_id: runId, progress_source_attempt: '1' };
    for (const [input, accepted] of [[exact, true], [{ ...exact, expected_main_head: 'b'.repeat(40) }, false],
      [{ ...exact, progress_source_run_id: '44810601191' }, false], [{ ...exact, progress_source_attempt: '2' }, false],
      [{ ...exact, include_raw_manifest: true }, false], [{ ...exact, unexpected: false }, false]]) {
      assert.equal(spawnSync(process.execPath, ['--input-type=module'], {
        input: gate, encoding: 'utf8', env: { ...process.env, ALL_INPUTS: JSON.stringify(input), GITHUB_SHA: head },
      }).status === 0, accepted);
    }
    const api = 'https://api.github.com/repos/jakobjorgensen82-commits/RavRadar/actions/';
    const metadata = api + 'runs/' + exact.progress_source_run_id + '/artifacts?per_page=100';
    const zip = api + 'artifacts/' + artifact.id + '/zip';
    const signed = 'https://fixture.blob.core.windows.net/stage-'+episode;
    const correctArtifact = { name: 'ravradar-private-build-stage-'+runId+'-1', id: artifact.id,
      size_in_bytes: artifact.bytes, digest: artifact.digest };
    const pin = artifacts => createArtifactFetch(async (url, options) => {
      if (url === metadata) return Response.json({ artifacts });
      if (url === zip) return new Response(null, { status:302, headers:{ Location:signed } });
      assert.equal(url, signed);
      assert.equal([...new Headers(options.headers)].length, 0);
      return new Response('synthetic');
    });
    const get = { redirect: 'manual' };
    for (const bad of [[{ ...correctArtifact, digest: 'sha256:'+'0'.repeat(64) }], [correctArtifact, correctArtifact], []]) {
      const transport = pin(bad);
      await assert.rejects(transport(metadata, get), new RegExp(label+'_ARTIFACT_PIN'));
      await assert.rejects(transport(zip, get), new RegExp(label+'_TRANSPORT_SCOPE'));
    }
    const transport = pin([correctArtifact]);
    await assert.rejects(transport(api+'runs/44810601191/attempts/1', get), new RegExp(label+'_TRANSPORT_SCOPE'));
    assert.equal((await transport(metadata, get)).status, 200);
    assert.equal((await transport(zip, get)).status, 302);
    await assert.rejects(transport(signed, { ...get, headers:{ Authorization:'test' } }), new RegExp(label+'_TRANSPORT_SCOPE'));
    assert.equal(await (await transport(signed, get)).text(), 'synthetic');
    await assert.rejects(transport(signed, get), new RegExp(label+'_TRANSPORT_SCOPE'));
  });
}

test('B363 exact H0 H3 H6 national aggregate separates missing level and trend', async () => {
  const { createB363PublicEndpointEvidence } = await import('./audit-b358-water-level-trend.mjs');
  const time = offset => new Date(Date.parse('2026-11-21T04:00:00Z') + offset*3_600_000).toISOString();
  const expectedParts = new Map(Array.from({ length:673 }, (_, i) => ['artificial-b363-'+i, 'zone-'+(i%210)]));
  const fixture = (offset, modify = () => {}) => Object.fromEntries([...expectedParts].map(([id, zoneId], i) => {
    const part = { id, zoneId, current:{ time:time(offset), weather:{ waterLevelCm:0, waterLevelTrendCm3h:offset===3 ? 0 : null } } };
    modify(part, i);
    return [id, part];
  }));
  const exact = createB363PublicEndpointEvidence(expectedParts);
  exact.collect(1, null); // A different compressed hour is outside this projection.
  exact.collect(0, fixture(0));
  exact.collect(3, fixture(3, (part, i) => { if (i === 0) part.current.weather.waterLevelCm = null; }));
  exact.collect(6, fixture(6));
  const counts = exact.finish();
  assert.deepEqual(counts, [
    { offset:0, time:time(0), withBothLevels:672, trendPresent:0, missingDespiteBoth:672 },
    { offset:3, time:time(3), withBothLevels:672, trendPresent:673, missingDespiteBoth:0 },
  ]);
  assert.doesNotMatch(JSON.stringify(counts), /artificial-b363/);
  const wrongZone = createB363PublicEndpointEvidence(expectedParts);
  assert.throws(() => wrongZone.collect(0, fixture(0, part => { part.zoneId = 'wrong'; })), /B363_PUBLIC_PART_BINDING/);
  const falseFirstTrend = createB363PublicEndpointEvidence(expectedParts);
  falseFirstTrend.collect(0, fixture(0, part => { part.current.weather.waterLevelTrendCm3h = 0; }));
  falseFirstTrend.collect(3, fixture(3));
  falseFirstTrend.collect(6, fixture(6));
  assert.throws(() => falseFirstTrend.finish(), /B363_KNOWN_PUBLIC_OBSERVATION_MISMATCH/);
  assert.throws(() => createB363PublicEndpointEvidence(expectedParts).finish(), /B363_PUBLIC_HOUR_UNBOUND/);
});

test('B365 projects only the fixed overlapping pairs and keeps the pre-acquisition trend mask unknown', async () => {
  const { createB365PublicEndpointEvidence, projectB365DmiEvidence } = await import('./audit-b358-water-level-trend.mjs');
  const referenceAt = '2026-11-21T12:00:00.000Z';
  const time = offset => new Date(Date.parse(referenceAt)+offset*3_600_000).toISOString();
  const inventory = new Map(Array.from({ length:673 }, (_, i) => ['test-private-part-'+i, 'zone-'+(i%210)]));
  const offsets = [0, 1, 3, 4, 6, 7];
  const evidence = createB365PublicEndpointEvidence(inventory);
  for (const offset of offsets) {
    evidence.collect(offset, Object.fromEntries([...inventory].map(([id, zoneId]) =>
      [id, { id, zoneId, current: { time:time(offset), weather: { waterLevelCm:0,
        waterLevelTrendCm3h:offset === 4 ? 0 : null } } }])));
  }
  const observations = evidence.finish();
  assert.deepEqual(observations.map(row => [row.offset, row.withBothLevels, row.trendPresent]),
    [[0,673,0],[1,673,0],[3,673,0],[4,673,673]]);
  assert.doesNotMatch(JSON.stringify(observations), /test-private-part/);
  const collection = 'dkss_nsbs', modelRun = '2026-11-21T06:00:00.000Z';
  const queue = { available:true, collection, modelRun, productionReferenceAt:referenceAt, maintenance:false,
    orderedHours: [{ rank:1, validTime:time(0), missingComponentKinds:['currentUpgrade'],
      retainedScalarPlanQualified:true, retainedWaterTrendGap:false },
    { rank:41, validTime:time(3), missingComponentKinds:['waterLevel'], retainedScalarPlanQualified:true },
    { rank:43, validTime:time(2), missingComponentKinds:['waterLevel'] }] };
  const plan = { present:true, valid:true, sourceAdmission:false, scope:'qualified-retained-value-gaps-before-native-takeover' };
  const archived = { diagnostics: { qualifiedScalarAcquisitionPlan:plan,
    currentAcquisitionPlan: { firstTurnOrder: { [collection]:queue } } },
    runs: { [collection]:{ referenceTime:modelRun, processedValidTimes:[time(0)] } } };
  const result = projectB365DmiEvidence(archived);
  assert.equal(result.retainedScalarPlanQualification, 'QUALIFIED_ADVISORY');
  assert.equal(result.preAcquisitionWaterTrendGap, 'UNKNOWN_MASK_NOT_ARCHIVED');
  assert.deepEqual(result.bulkOnsetQueue[collection].map(row => row.offset), offsets);
  assert.deepEqual(result.bulkOnsetQueue[collection].slice(0,3).map(row => [row.firstQueueRank,
    row.retainedScalarPlanQualified, row.selectedRunProcessedTime]), [[1,true,true],[null,null,false],[41,true,false]]);
  assert.doesNotMatch(JSON.stringify(result), /retainedWaterTrendGap/);
  assert.equal(projectB365DmiEvidence(null).retainedScalarPlanQualification, 'UNKNOWN');
  assert.equal(projectB365DmiEvidence({ diagnostics: { qualifiedScalarAcquisitionPlan: { ...plan, sourceAdmission:true } } })
    .retainedScalarPlanQualification, 'UNKNOWN');
});

test('B368 projects the three exact leading endpoint pairs and keeps the pre-acquisition trend mask unknown', async () => {
  const { createB368PublicEndpointEvidence, projectB368DmiEvidence } = await import('./audit-b358-water-level-trend.mjs');
  const referenceAt = '2026-11-22T00:00:00.000Z';
  const time = offset => new Date(Date.parse(referenceAt) + offset * 3_600_000).toISOString();
  const inventory = new Map(Array.from({ length: 673 }, (_, index) => ['synthetic-part-' + index, 'zone-' + (index % 210)]));
  const evidence = createB368PublicEndpointEvidence(inventory);
  evidence.collect(6, null);
  for (let offset = 0; offset <= 5; offset++) {
    evidence.collect(offset, Object.fromEntries([...inventory].map(([id, zoneId], index) => [
      id, { id, zoneId, current: { time: time(offset), weather: {
        waterLevelCm: index === 0 && offset === 5 ? null : 0, waterLevelTrendCm3h: null,
      } } },
    ])));
  }
  const counts = evidence.finish();
  assert.deepEqual(counts.map(row => [row.offset, row.withBothLevels, row.trendPresent, row.missingDespiteBoth]),
    [[0, 673, 0, 673], [1, 673, 0, 673], [2, 672, 0, 672]]);
  assert.doesNotMatch(JSON.stringify(counts), /synthetic-part/);
  assert.throws(() => createB368PublicEndpointEvidence(inventory).finish(), /B368_PUBLIC_HOUR_UNBOUND/);

  const collection = 'dkss_idw', modelRun = '2026-11-21T18:00:00.000Z';
  const queue = {
    available: true, collection, modelRun, productionReferenceAt: referenceAt, maintenance: false,
    orderedHours: [
      { rank: 3, validTime: time(2), missingComponentKinds: ['currentUpgrade'], retainedWaterTrendGap: false },
      { rank: 50, validTime: time(5), missingComponentKinds: ['waterLevel'], retainedScalarPlanQualified: true },
      { rank: 51, validTime: time(6), missingComponentKinds: ['waterLevel'] },
    ],
  };
  const plan = { present: true, valid: true, sourceAdmission: false, scope: 'qualified-retained-value-gaps-before-native-takeover' };
  const result = projectB368DmiEvidence({
    diagnostics: { qualifiedScalarAcquisitionPlan: plan, currentAcquisitionPlan: { firstTurnOrder: { [collection]: queue } } },
    runs: { [collection]: { referenceTime: modelRun, processedValidTimes: [time(2)] } },
  });
  assert.equal(result.retainedScalarPlanQualification, 'QUALIFIED_ADVISORY');
  assert.equal(result.preAcquisitionWaterTrendGap, 'UNKNOWN_MASK_NOT_ARCHIVED');
  assert.deepEqual(result.bulkOnsetQueue[collection].map(row => row.offset), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual([2, 5].map(index => {
    const row = result.bulkOnsetQueue[collection][index];
    return [row.firstQueueRank, row.waterLevelWasRequired, row.selectedRunProcessedTime];
  }), [[3, false, true], [50, true, false]]);
  assert.doesNotMatch(JSON.stringify(result), /retainedWaterTrendGap/);
});

test('B358 DKSS queue publishes only fixed onboarding hours and bounded reason fields', async () => {
  const { projectDkssOnsetQueue } = await import('./audit-b358-water-level-trend.mjs');
  const referenceAt = '2026-11-20T08:00:00.000Z';
  const modelRun = '2026-11-20T00:00:00.000Z';
  const validTime = '2026-11-20T18:00:00.000Z';
  const queue = { available:true, collection:'dkss_idw', productionReferenceAt:referenceAt, modelRun,
    orderedHours:[{rank:33, validTime, retainedScalarGapPairCount:17, missingComponentKinds:['waterLevel'],
      privateSamplingPoint:[1,2]}] };
  const input = { diagnostics:{currentAcquisitionPlan:{firstTurnOrder:{dkss_idw:queue}}},
    runs:{dkss_idw:{referenceTime:modelRun, processedValidTimes:[validTime]}} };
  const result = projectDkssOnsetQueue(input,referenceAt);
  assert.deepEqual(Object.keys(result), ['dkss_idw']);
  assert.deepEqual(result.dkss_idw.map(row => row.offset), [6,7,9,10]);
  assert.deepEqual(result.dkss_idw.at(-1), {offset:10, firstQueueRank:33, retainedGapCount:17,
    waterLevelWasRequired:true, selectedRunProcessedTime:true});
  assert.deepEqual(projectDkssOnsetQueue(input,'2026-11-20T12:00:00.000Z'), {});
});

test('B358 Sibirien requires exact direct and public hours before inferring SOURCE override', () => {
  const ref = '2026-11-20T08:00:00.000Z', newest = '2026-11-20T00:00:00.000Z', older = '2026-11-19T18:00:00.000Z';
  const hour = offset => new Date(Date.parse(ref) + offset * 3_600_000).toISOString();
  const part = { partId: 'dk-b02-06-national-part-02', zoneId: 'DK-B02-06', waterPoint: [10, 57] };
  const identity = directWaterAdapter.dmiExpectedIdentityForPart(part);
  const ocean = [6, 7, 9, 10].map(offset => {
    const { sources, ...row } = dmiWaterSourceFixture({ sourceKey: 'private-source-canary', stationId: 'TEST',
      point: part.waterPoint }, hour(offset), offset === 7 ? 83 : 76, offset === 10 ? older : newest);
    return { ...row, step: row.time, provenance: { waterLevel: { ...sources.waterLevel, ...identity } } };
  });
  const { hourly } = buildDmiForecastHourly({ ocean, generatedAt: ref, startAt: ref, sourceCadenceMinutes: 60 });
  const direct = { point: part.waterPoint, hourly };
  const rows = new Map([6, 7, 9, 10].map(offset => [hour(offset), { time: hour(offset),
    waterLevelCm: offset === 7 ? 83 : 76, waterLevelTrendCm3h: null }]));
  const publicPart = { zone: part.zoneId, rows };
  const input = { part, direct, publicPart, adapter: directWaterAdapter };
  const result = projectSibirienDirectWater(input);
  assert.equal(result.status, 'OBSERVED');
  assert.deepEqual(result.hours.map(row => [row.hour, row.directPair, row.directTrendPresent, row.sourceOverride]), [
    [6, 'COMPARABLE_DIRECT_SERIES', true, 'PROVED'],
    [7, 'DIRECT_MODEL_RUN_DIFFERS', false, 'UNKNOWN'],
  ]);
  assert.ok(result.hours.every(row => row.publicLevelPresent && row.publicFutureLevelPresent && !row.publicTrendPresent));
  const missing = structuredClone(direct);
  missing.hourly[7].waterLevelCm = null;
  assert.equal(projectSibirienDirectWater({ ...input, direct: missing }).hours[1].sourceOverride, 'PROVED');
  const rejected = structuredClone(direct);
  rejected.hourly[7].sources.waterLevel = { provider: 'dmi', entityId: 'PART::wrong' };
  assert.equal(projectSibirienDirectWater({ ...input, direct: rejected }).hours[1].sourceOverride, 'UNKNOWN');
  const changed = structuredClone(publicPart);
  changed.rows.get(hour(6)).waterLevelCm = 77;
  assert.equal(projectSibirienDirectWater({ ...input, publicPart: changed }).hours[0].sourceOverride, 'UNKNOWN');
  changed.rows.delete(hour(9));
  assert.equal(projectSibirienDirectWater({ ...input, publicPart: changed }).hours[0].reason, 'SIBIRIEN_PUBLIC_TIME_UNBOUND');
  assert.equal(projectSibirienDirectWater({ ...input, direct: { ...direct, point: [9, 57] } }).status, 'UNKNOWN');
  for (const privateData of ['private-source-canary', newest, older, 'waterPoint', 'waterLevelCm', ':76', ':83'])
    assert.equal(JSON.stringify(result).includes(privateData), false);
});

import { execFile } from 'node:child_process';
import { Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { auditB374WaterSourceSupport, auditB411WaterSourceSupport, B374_H0 as H0, B374_H3 as H3, B374_SCOPE as scope,
  b374VerifyNormalInputSteps as verifyNormalInputSteps, b374StageIdentity as ordinaryStageIdentity,
  b374ArtifactRedirectUrl as artifactRedirectUrl, b374CheckArtifactMetadata as checkArtifactMetadata,
  b374TransferExact as transferExact } from './audit-b358-water-level-trend.mjs';

{
const directRouter = await import('./lib/water-source-forecast-routing.mjs');
const normal = { ...directRouter, collectionAllowedForZone: allowed,
  haversineKm: () => 1 };
const sources = [1, 2].map(n => ({
  sourceKey: `PRIVATE_FIXTURE_SOURCE_${n}`, stationId: `artificial-${n}`,
  sourceType: 'forecast-point', name: 'fixture source', point: [10 + n / 100, 56],
}));
const oldRun = '2026-11-22T21:00:00.000Z';
const sourceVolume = (makeRows) => ({
  generatedAt: H0, timeStrideHours: 3,
  zones: Object.fromEntries(sources.map((source, i) => [
    `SOURCE::${source.sourceKey}`, { hourly: makeRows(source, i) },
  ])),
});
const empty = {};
const native = sourceVolume((source, i) => Object.fromEntries(Array.from({ length: 40 }, (_, j) => {
  const validAt = new Date(Date.parse(H0) + j * 3 * 3_600_000).toISOString();
  return [validAt, dmiWaterSourceFixture(source, validAt, 76 + i * 8 + j, j === 0 ? oldRun : H0)];
})));

function candidateVolume({ missingSecond = false, delta = 0, differentGrid = false } = {}) {
  return sourceVolume((source, i) => {
    if (i === 1 && missingSecond) return empty;
    const row = dmiWaterSourceFixture(source, H3, 62 + i * 8 + delta, oldRun);
    if (differentGrid) row.sources.waterLevel.gridDefinitionSha256 = 'c'.repeat(64);
    return { [H3]: row };
  });
}

async function prepare(protectedBulk, retainedIndex = new Map(), historicalBulk = null) {
  const merged = normal.buildWaterSourceForecastIndex(sources, native, H0, {
    protectedBulkCache: protectedBulk, historicalBulkCache: historicalBulk, retainedSourceIndex: retainedIndex,
  });
  const packed = await normal.packWaterSourceForecastContinuity(merged, H0);
  const sealedIndex = await normal.unpackWaterSourceForecastContinuity(packed, H0);
  const stationRegistry = normal.applyWaterSourceForecastStatus(sources, sealedIndex, H0);
  const routing = { zones: Object.fromEntries(scope.map(([zoneId]) => [zoneId, {
    enabled: true, requireAll: true, method: 'manual-weights',
    stations: sources.map((source, i) => ({ sourceKey: source.sourceKey, weight: i + 1 })),
  }])) };
  const cases = new Map(scope.map(([zoneId, partId]) => [partId, {
    part: { partId, zoneId, waterPoint: [10.04, 55.9] },
    feature: { properties: { id: zoneId } },
    publicHours: new Map([
      [H0, { waterLevelCm: 81, waterLevelTrendCm3h: null }],
      [H3, { waterLevelCm: 82, waterLevelTrendCm3h: null }],
    ]),
  }]));
  return { normal, cases, stationRegistry, routing, routingConfigurationSha256: normal.waterRoutingConfigurationSha256(routing),
    sealedIndex, activeBulk: native, protectedBulk, historicalBulk, retainedIndex };
}

test('B374 all routed donors have hidden same-series H3; output stays categorical and inputs unchanged', async () => {
  const inputs = await prepare(candidateVolume());
  const before = JSON.stringify([inputs.activeBulk, inputs.protectedBulk, [...inputs.sealedIndex], inputs.routing]);
  const report = auditB374WaterSourceSupport(inputs);
  assert.deepEqual(report.parts, scope.map(([, partId]) => ({
    partId, decision: 'QUALIFIED_SUPPORT_EXISTS', candidateBanks: ['PROTECTED_BULK'],
  })));
  assert.doesNotMatch(JSON.stringify(report), /PRIVATE_FIXTURE_SOURCE|waterLevel|gridPoint|modelRun|56/);
  assert.equal(JSON.stringify([inputs.activeBulk, inputs.protectedBulk, [...inputs.sealedIndex], inputs.routing]), before);
});

test('B411 Dokkedal checks paired public water and reports only the qualified alternative bank', async () => {
  const referenceAt = '2026-11-27T12:00:00.000Z';
  const h = '2026-11-27T18:00:00.000Z';
  const h3 = '2026-11-27T21:00:00.000Z';
  const priorModel = '2026-11-27T06:00:00.000Z';
  const zoneId = 'DK-B02-11';
  const partId = 'dk-b02-11-national-part-01-locality-01';
  const stock = makeRows => ({ generatedAt: referenceAt, timeStrideHours: 3,
    zones: Object.fromEntries(sources.map(source => [`SOURCE::${source.sourceKey}`, { hourly: makeRows(source) }])) });
  const activeBulk = stock(source => Object.fromEntries(Array.from({ length: 40 }, (_, offset) => {
    const time = new Date(Date.parse(referenceAt) + offset * 3 * 3_600_000).toISOString();
    return [time, dmiWaterSourceFixture(source, time, time === h ? -6 : -5, time === h ? priorModel : referenceAt)];
  })));
  const protectedBulk = stock(source => ({ [h3]: dmiWaterSourceFixture(source, h3, -4, priorModel) }));
  const index = normal.buildWaterSourceForecastIndex(sources, activeBulk, referenceAt, { protectedBulkCache: protectedBulk });
  const sealedIndex = await normal.unpackWaterSourceForecastContinuity(
    await normal.packWaterSourceForecastContinuity(index, referenceAt), referenceAt);
  const stationRegistry = normal.applyWaterSourceForecastStatus(sources, sealedIndex, referenceAt);
  const routing = { zones: { [zoneId]: { enabled: true, requireAll: true, method: 'manual-weights',
    stations: sources.map(source => ({ sourceKey: source.sourceKey, weight: 1 })) } } };
  const publicHours = new Map([
    [h, { waterLevelCm: -6, waterLevelTrendCm3h: null }],
    [h3, { waterLevelCm: -5, waterLevelTrendCm3h: null }],
  ]);
  const cases = new Map([[partId, { part: { partId, zoneId, waterPoint: [10.04, 55.9] },
    feature: { properties: { id: zoneId } }, publicHours }]]);
  const input = { normal, cases, stationRegistry, routing, routingConfigurationSha256: normal.waterRoutingConfigurationSha256(routing),
    sealedIndex, activeBulk, protectedBulk, historicalBulk: null, retainedIndex: new Map() };
  const before = JSON.stringify([...sealedIndex]);
  assert.deepEqual(auditB411WaterSourceSupport(input), { kind: 'B411_DOKKEDAL_WATER_SOURCE_SUPPORT_AUDIT_V1',
    parts: [{ partId, decision: 'QUALIFIED_SUPPORT_EXISTS', candidateBanks: ['PROTECTED_BULK'] }] });
  assert.equal(JSON.stringify([...sealedIndex]), before);
  publicHours.set(h3, { waterLevelCm: -300, waterLevelTrendCm3h: null });
  assert.throws(() => auditB411WaterSourceSupport(input), /SEALED_B374_ROUTE_MISMATCH/);

  const workflow = currentSavedWeatherAuditSource();
  const block = auditWorkflowJob(workflow, 'water-source-support-374');
  const confirmation = 'READ-B411-DOKKEDAL-WATER-SOURCE-SUPPORT';
  const runnerCommand = 'node scripts/audit-b358-water-level-trend.mjs --b411-dokkedal';
  assert.ok(block?.includes(`inputs.confirmation == '${confirmation}'`));
  assert.ok(block.includes(`['${confirmation}', '45997841484']`));
  const proof = block.indexOf('test "$SOURCE_REQUIRED" = false');
  const call = block.indexOf(runnerCommand);
  assert.ok(proof >= 0 && proof < call && call < block.indexOf('WEATHER_PROGRESS_MASTER_SECRET:'));
  for (const job of ['audit', 'component-summary', 'voersaa-water-trace', 'water-level-basis-272']) {
    assert.ok(workflow.split('\n  ' + job + ':\n')[1]?.split('\n')[0]
      .includes(`inputs.confirmation != '${confirmation}'`));
  }
});

test('B374 missing one donor or changing its native grid does not produce support', async () => {
  const prepared = await Promise.all([
    prepare(candidateVolume({ missingSecond: true })),
    prepare(candidateVolume({ differentGrid: true })),
  ]);
  assert.ok(prepared.every(inputs => auditB374WaterSourceSupport(inputs).parts
    .every(row => row.decision === 'QUALIFIED_SUPPORT_MISSING')));
});

test('B374 a retained qualified H3 can support the identical H0; competing values are ambiguous', async () => {
  const retained = normal.buildWaterSourceForecastIndex(sources, candidateVolume({ delta: 5 }), H0);
  const [onlyRetained, conflicting] = await Promise.all([
    prepare(sourceVolume(() => empty), retained),
    prepare(candidateVolume(), retained),
  ]);
  assert.ok(auditB374WaterSourceSupport(onlyRetained).parts
    .every(row => row.decision === 'QUALIFIED_SUPPORT_EXISTS' && row.candidateBanks.join() === 'RETAINED_SOURCE'));
  assert.ok(auditB374WaterSourceSupport(conflicting).parts
    .every(row => row.decision === 'CONFLICTING_SUPPORT' && row.candidateBanks.join() === 'PROTECTED_BULK,RETAINED_SOURCE'));
});

test('B374 meaningful routing, observed public evidence, and B374 selected SOURCE union must match', async () => {
  const inputs = await prepare(candidateVolume());
  assert.throws(() => auditB374WaterSourceSupport({ ...inputs, routingConfigurationSha256: '0'.repeat(64) }),
    /^Error: SEALED_B374_ROUTING_CONFIGURATION_MISMATCH$/);
  const cases = structuredClone(inputs.cases);
  cases.get(scope[0][1]).publicHours.get(H0).waterLevelCm += 1;
  assert.throws(() => auditB374WaterSourceSupport({ ...inputs, cases }), /^Error: SEALED_B374_ROUTE_MISMATCH$/);
  const activeBulk = structuredClone(inputs.activeBulk);
  const future = new Date(Date.parse(H3) + 3 * 3_600_000).toISOString();
  activeBulk.zones[`SOURCE::${sources[0].sourceKey}`].hourly[future]['sea-mean-deviation'] += 0.25;
  assert.throws(() => auditB374WaterSourceSupport({ ...inputs, activeBulk }), /^Error: SEALED_B374_SOURCE_UNION_MISMATCH$/);
});

}

{
const step = (number, name, conclusion = 'success') => ({
  number, name, conclusion, status: 'completed', started_at: '2026-11-23T00:23:50Z',
  completed_at: '2026-11-23T00:23:55Z',
});
const job = {
  id: 137412108521, head_sha: 'fdf7078929d477092e247a4bee00146952aeebc7', run_id: 45088278207,
  run_attempt: 1, conclusion: 'success',
  steps: [
    step(59, 'Verify and restore the private production runtime bundle'),
    step(60, 'Preserve original pairs and rebind metadata before new-hour source reconstruction', 'skipped'),
    step(61, 'Preserve nationwide originals before new-hour current-grid reconstruction', 'skipped'),
    step(62, 'Rebind the exact bounded-conditions predecessor before installation', 'skipped'),
    step(63, 'Rebind exact 11Z private state without changing weather measurements', 'skipped'),
    step(64, 'Install only the allowlisted restored private runtime files'),
    step(66, 'Classify one-time DMI PART continuity donor'),
    step(67, 'Restore exact previous native DMI donor without older score state', 'skipped'),
    step(87, 'Reapply exact verified weather sources after private runtime installation', 'skipped'),
    step(88, 'Reconcile the paired 15Z originals with the working weather sources', 'skipped'),
    step(91, 'Import exact public Candidate G runtime only for first integrated bootstrap', 'skipped'),
    step(96, 'Preserve deployed DMI zone cache as safe fallback'),
    step(150, 'Verify rebuilt closure exactly matches the run-bound source handoff', 'skipped'),
    step(153, 'Update central weather cache'),
  ],
};

test('B374 requires the exact completed job and ordinary original-data inputs', () => {
  assert.equal(verifyNormalInputSteps(job).number, 59);
  for (const number of [67, 87, 150]) {
    const changed = structuredClone(job);
    changed.steps.find(row => row.number === number).conclusion = 'success';
    assert.throws(() => verifyNormalInputSteps(changed), /^Error: B374_ACTUAL_STEP_BINDING$/);
  }
  const changed = { ...job, run_attempt: 2 };
  assert.throws(() => verifyNormalInputSteps(changed), /^Error: B374_PRODUCER_JOB_IDENTITY$/);
});

test('B374 both fixed attempts reach the real read-only metadata request interface', async () => {
  const { downloadOrdinaryCompletedStageArtifact } = await import('./ordinary-completed-stage-artifact.mjs');
  for (const runId of [45065945955, 45088278207]) {
    const requests = [];
    await assert.rejects(downloadOrdinaryCompletedStageArtifact({
      ...ordinaryStageIdentity(runId), token: 'synthetic',
      fetchImpl: async (url) => { requests.push(url); return new Response(null, { status: 403 }); },
    }), /^Error: ORDINARY_STAGE_METADATA_HTTP$/);
    assert.deepEqual(requests, [
      `https://api.github.com/repos/jakobjorgensen82-commits/RavRadar/actions/runs/${runId}/attempts/1`,
    ]);
  }
});

}

{
const marker = Buffer.from('synthetic ZIP bytes');
const sha256 = crypto.createHash('sha256').update(marker).digest('hex');
const pin = { id: 111, name: 'synthetic fixture', bytes: marker.length, sha256 };
const currentTime = Date.parse('2026-11-23T04:00:00Z');
const meta = { id: pin.id, name: pin.name, size_in_bytes: pin.bytes, digest: 'sha256:' + sha256,
  expired: false, created_at: '2026-11-23T02:53:04Z', expires_at: '2026-12-07T02:52:58Z',
  workflow_run: { id: 45088278207, repository_id: 1306858343, head_repository_id: 1306858343, head_branch: 'main',
    head_sha: 'fdf7078929d477092e247a4bee00146952aeebc7' } };

test('B374 matches exact metadata, repository identity, and expiry', () => {
  assert.doesNotThrow(() => checkArtifactMetadata(meta, pin, currentTime));
  for (const changed of [
    { ...meta, id: 112 }, { ...meta, size_in_bytes: pin.bytes + 1 },
    { ...meta, digest: 'sha256:' + '0'.repeat(64) }, { ...meta, expired: true },
    { ...meta, expires_at: '2026-11-23T03:00:00Z' },
    { ...meta, workflow_run: { ...meta.workflow_run, head_repository_id: 10 } },
  ]) assert.throws(() => checkArtifactMetadata(changed, pin, currentTime), /^Error: B374_PUBLIC_ARTIFACT_IDENTITY$/);
});

test('B374 calls the genuine Pages extractor in the fixed archived source', async () => {
  const reader = await fs.promises.readFile(new URL('./audit-b358-water-level-trend.mjs', import.meta.url), 'utf8');
  const extractor = reader.match(/path\.join\(source374, '(scripts\/extract-code-only-public-[^']+\.py)'\)/)?.[1];
  assert.equal(extractor, 'scripts/extract-code-only-public-source.py');
  const { sourceHead } = ordinaryStageIdentity(45088278207);
  const archive = spawnSync('git', ['-c', 'protocol.allow=never', 'cat-file', '-t', `${sourceHead}:${extractor}`],
    { encoding: 'utf8', timeout: 5000, env: { ...process.env, GIT_NO_LAZY_FETCH: '1', GIT_NO_REPLACE_OBJECTS: '1' } });
  assert.equal(archive.status, 0);
  assert.equal(archive.stdout.trim(), 'blob');
});

test('B374 permits only signed storage-host redirects with no userinfo or fragment', () => {
  assert.equal(artifactRedirectUrl(302, 'https://fixture.blob.core.windows.net/archive?read=fixture').hostname,
    'fixture.blob.core.windows.net');
  for (const [status, url] of [
    [200, 'https://fixture.blob.core.windows.net/archive'],
    [302, 'https://fixture.blob.core.windows.net.evil.example/archive'],
    [302, 'https://user@fixture.blob.core.windows.net/archive'],
    [302, 'http://fixture.blob.core.windows.net/archive'],
    [302, 'https://fixture.blob.core.windows.net/archive#bad'],
  ]) assert.throws(() => artifactRedirectUrl(status, url), /^Error: B374_PUBLIC_ARTIFACT_REDIRECT$/);
});

test('B374 writes only bounded bytes and verifies the complete archive hash', async () => {
  const output = [];
  const sink = () => new Writable({ write(chunk, _encoding, done) { output.push(Buffer.from(chunk)); done(); } });
  await transferExact(new Response(marker, { status: 200, headers: { 'content-length': String(pin.bytes) } }),
    sink(), pin);
  assert.deepEqual(Buffer.concat(output), marker);
  output.length = 0;
  await assert.rejects(transferExact(new Response(Buffer.concat([marker, marker])), sink(), pin),
    /^Error: B374_PUBLIC_ARTIFACT_SIZE$/);
  assert.equal(output.length, 0);
  await assert.rejects(transferExact(new Response(marker), sink(), { ...pin, sha256: '0'.repeat(64) }),
    /^Error: B374_PUBLIC_ARTIFACT_DIGEST$/);
  await assert.rejects(transferExact(new Response(marker, { headers: { 'content-encoding': 'gzip' } }), sink(), pin),
    /^Error: B374_PUBLIC_ARTIFACT_RESPONSE$/);
});

test('B374 local CLI returns one fixed failure and before acquiring any contents', async () => {
  await assert.rejects(promisify(execFile)(process.execPath, [fileURLToPath(new URL('audit-b358-water-level-trend.mjs', import.meta.url)), '--b374'],
    { env: { ...process.env, GITHUB_ACTIONS: 'false' } }), error =>
    error.code === 1 && error.stdout === 'B374_HOSTED_READER_REQUIRED\n' && error.stderr === '');
});

}

test('B374 admits only its fixed read-only workflow job and preserves previous audit selectors', async () => {
  const workflow = currentSavedWeatherAuditSource();
  const block = auditWorkflowJob(workflow, 'water-source-support-374');
  assert.match(block, /inputs\.confirmation == 'READ-B374-ROMO-WATER-SOURCE-SUPPORT'/);
  assert.match(block, /node scripts\/audit-b358-water-level-trend\.mjs --b374/);
  assert.doesNotMatch(block, /actions\/cache|secrets: inherit|gh workflow run|--publish|\/logs|(?:contents|actions|pages|id-token): write/);
  const proof = block.indexOf('test "$SOURCE_REQUIRED" = false');
  const call = block.indexOf('node scripts/audit-b358-water-level-trend.mjs --b374');
  assert.ok(proof >= 0 && proof < call && call < block.indexOf('WEATHER_PROGRESS_MASTER_SECRET:'));
  assert.match(block, /path: \$\{\{ runner.temp \}\}\/ravradar-b374-water-result\/source-support\.json/);
  for (const job of ['audit', 'component-summary', 'voersaa-water-trace', 'water-level-basis-272'])
    assert.ok(workflow.split('\n  '+job+':\n')[1]?.split('\n')[0].includes("inputs.confirmation != 'READ-B374-ROMO-WATER-SOURCE-SUPPORT'"));
});

test('B412 archived SST projects categories and preserves unknown when an original was not kept', async () => {
  const om = await import('./lib/open-meteo-part-bank.mjs');
  const utc = await import('./lib/open-meteo-hourly-components.mjs');
  const normalOm = { ...om, openMeteoUtcTime: utc.openMeteoUtcTime };
  const reference = '2026-11-27T16:00:00.000Z';
  const validTime = '2026-11-27T21:00:00.000Z';
  const spatialPolicies = om.OPEN_METEO_NATIVE_NEAREST_POLICIES;
  const part = { partId: 'TEST', zoneId: 'TEST-ZONE', waterPoint: om.openMeteoMfNearestGridPoint([10, 56]) };
  const options = { parts: [part], spatialPolicies, retentionStartAt: reference, retentionEndAt: validTime,
    requiredPairs: [reference, validTime].map(time => ({ partId: part.partId, component: 'waterTemperature', validTime: time })) };
  const request = om.buildOpenMeteoPartRequest(part, { component: 'waterTemperature', cellSelection: 'nearest',
    spatialPolicy: spatialPolicies.waterTemperature, productionReferenceAt: reference });
  const evidence = values => ({
    request, acquiredAt: reference, responseText: JSON.stringify({ longitude: part.waterPoint[0], latitude: part.waterPoint[1],
      utc_offset_seconds: 0, hourly: { time: [reference, validTime], sea_surface_temperature: values },
      hourly_units: { sea_surface_temperature: '°C' } }),
  });
  const createBank = values => om.mergeOpenMeteoPartBank(null, [
    om.readOpenMeteoPartResponse(evidence(values), { part, spatialPolicies }),
  ], options);
  const project = (bank, time) => b412OpenMeteoTemperature(normalOm, bank,
    om.validateOpenMeteoPartBank(bank, options), part, time);
  const withSibling = createBank([15, null]);
  assert.equal(project(withSibling, reference), 'RETAINED_ADMISSIBLE');
  assert.equal(project(withSibling, validTime), 'MATCHING_ORIGINAL_HOUR_UNUSABLE');
  assert.equal(project(createBank([null, null]), validTime), 'NO_MATCHING_ORIGINAL_EVIDENCE');

  const cpRequest = { component: 'waterTemperature', target: { partId: 'TEST', parentZoneId: 'TEST-ZONE', waterPoint: part.waterPoint },
    productionReferenceAt: reference, expectedTimes: [reference, validTime], requestSha256: 'a', contractKey: 'nws-temperature' };
  const bank = { bankSha256: 'sha256:' + 'a'.repeat(64), requests: [cpRequest], records: [] };
  const progress = { bankSha256: bank.bankSha256, planSha256: 'sha256:' + 'b'.repeat(64),
    attempts: [{ partId: 'TEST', contractKey: 'nws-temperature', requestSha256: 'a', status: 'PARSED' }] };
  assert.equal(b412CopernicusTemperature(bank, progress, part, validTime), 'CURRENT_SAVED_REQUEST_NO_MATCHING_NUMERIC_RECORD');
  assert.equal(b412CopernicusTemperature(bank, progress, part, '2026-11-27T22:00:00.000Z'), 'NO_EXACT_HOUR_EVIDENCE');
  assert.equal(b412CopernicusTemperature({ ...bank, requests: [] }, progress, part, validTime), 'NO_EXACT_HOUR_EVIDENCE');
  assert.equal(b412CopernicusTemperature(bank, { ...progress, bankSha256: 'other' }, part, validTime), 'NO_EXACT_HOUR_EVIDENCE');
  const cpRecord = { requestSha256: 'a', native: { partId: 'TEST', validTime, values: { waterTemperatureC: 12 } } };
  assert.equal(b412CopernicusTemperature({ ...bank, records: [cpRecord] }, progress, part, validTime), 'MATCHING_SAVED_NUMERIC_RECORD');
});

test('B412 verifies selected bank bytes and only the existing read-only archive job may run', async () => {
  const os = await import('node:os');
  const path = await import('node:path');
  const names = { openMeteoBank: 'bank.json', copernicusBank: 'copernicus.json', selectedComponents: 'ledger.json' };
  const openMeteoHash = 'a'.repeat(64);
  const retainedCopernicusHash = 'sha256:' + 'c'.repeat(64);
  const ledger = { selectionSha256: 'b'.repeat(64) };
  const rows = [['unselected.nc', Buffer.from('ignored')],
    [names.openMeteoBank, Buffer.from(JSON.stringify({ bankSha256: openMeteoHash }))],
    [names.copernicusBank, Buffer.from(JSON.stringify({ bankSha256: retainedCopernicusHash }))],
    [names.selectedComponents, Buffer.from(JSON.stringify(ledger) + '\n')]];
  const files = rows.map(([relativePath, bytes]) => ({ relativePath, bytes: bytes.length,
    sha256: crypto.createHash('sha256').update(bytes).digest('hex') }));
  const marker = { openMeteoBankSha256: openMeteoHash, copernicusBankSha256: null,
    selectedComponentsSha256: files.find(row => row.relativePath === names.selectedComponents).sha256 };
  const manifest = Buffer.from(JSON.stringify({ kind: 'PRIVATE_WEATHER_COMPONENT_PACK', schemaVersion: 1, marker, files }));
  const length = Buffer.alloc(4);
  length.writeUInt32BE(manifest.length);
  const folder = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'rr-b412-bank-test-'));
  const file = path.join(folder, 'pack.bin');
  try {
    const bytes = Buffer.concat([Buffer.from('RR-WEATHER-COMPONENT-PACK-1\n'), length, manifest, ...rows.map(([, bytes]) => bytes)]);
    await fs.promises.writeFile(file, bytes);
    assert.deepEqual(await readB412TemperatureBankMetadata(file, marker, names), {
      openMeteoBank: { bankSha256: openMeteoHash },
      copernicusBank: { bankSha256: retainedCopernicusHash },
      selectedComponents: ledger,
    });
    bytes[bytes.length - 1] ^= 1;
    await fs.promises.writeFile(file, bytes);
    await assert.rejects(readB412TemperatureBankMetadata(file, marker, names), /B412_PACK_CHECKSUM/);
  } finally { await fs.promises.unlink(file); await fs.promises.rmdir(folder); }
  const workflow = currentSavedWeatherAuditSource();
  const confirmation = 'READ-B412-SST-SOURCE-CATEGORIES';
  for (const job of ['audit', 'component-summary', 'voersaa-water-trace', 'water-level-basis-272']) {
    assert.ok(workflow.split('\n  ' + job + ':\n')[1]?.split('\n')[0].includes(`inputs.confirmation != '${confirmation}'`));
  }
  const block = auditWorkflowJob(workflow, 'water-source-support-374');
  const call = block.indexOf('node scripts/audit-b358-water-level-trend.mjs --b412-sst');
  const proof = block.indexOf('test "$SOURCE_REQUIRED" = false');
  assert.ok(proof >= 0 && proof < call && call < block.indexOf('WEATHER_PROGRESS_MASTER_SECRET:'));
  assert.ok(block.includes(`['${confirmation}', '46032811869']`));
});

test('accepted DMI original audit only publishes after its final live main check', async () => {
  const source = await fs.promises.readFile(
    new URL('../.github/workflows/audit-saved-weather-inputs.yml', import.meta.url), 'utf8');
  const job = source.split(/\r?\n  accepted-current-original:\r?\n/)[1]?.split(/\r?\n  [\w-]+:\r?\n/)[0];
  assert.ok(job);
  const prefixCheck = "startsWith(inputs.confirmation, 'AUDIT-ACCEPTED-DMI-CURRENT-ORIGINAL')";
  assert.ok(job.startsWith('    if: ' + prefixCheck));
  for (const id of ['audit', 'component-summary', 'voersaa-water-trace', 'water-level-basis-272']) {
    assert.ok(auditWorkflowJob(source.replace(/\r\n/g, '\n'), id).split('\n')[0].includes(prefixCheck + ' == false'));
  }
  const trace = job.indexOf('AUDIT_PART_NOT_TRACED');
  const rawRestore = job.indexOf('id: saved-raw');
  assert.ok(trace > 0 && rawRestore > trace);
  assert.match(job, /--expected-current-part-id "\$EXPECTED_PART_ID"/);
  assert.match(job, /officialOriginal \|\| audit\.partId !== null/);
  assert.match(job, /test -n "\$EXPECTED_PART_ID"\s+confirmation\+=":OFFICIAL-ORIGINAL"\s+target_args\+=\(--official-original true\)/);
  assert.doesNotMatch(job, /actions\/cache\/save|run-current-weather-once|deploy-pages/);
  assert.match(job, /REQUESTED_CONFIRMATION: \$\{\{ inputs\.confirmation \}\}/);
  assert.match(job, /\[\[ "\$REQUESTED_CONFIRMATION" != "\$confirmation" \]\]; then\s+echo 'AUDIT_PART_SELECTION_MISMATCH' >&2\s+exit 1\s+fi\s+node scripts\/audit-saved-weather-inputs\.mjs accepted-current-original/);
  const check = job.indexOf('id: main-current');
  const upload = job.indexOf('uses: actions/upload-artifact@v7');
  assert.ok(check > 0 && upload > check);
  assert.match(job.slice(check, upload), /if: always\(\) && steps\.main-current\.outcome == 'success'/);
});

test('compact overlap is a manual exclusive exact restore with credentials limited to one read step', async () => {
  const workflow = currentSavedWeatherAuditSource();
  const confirmation = 'READ-COMPACT-429-ARCHIVE-428-OVERLAP';
  const block = id => auditWorkflowJob(workflow, id);
  for (const id of ['audit', 'component-summary', 'voersaa-water-trace', 'water-level-basis-272']) {
    assert.ok(block(id)?.split('\n')[0].includes(`inputs.confirmation != '${confirmation}'`));
  }
  const job = block('compact-archive-overlap');
  assert.ok(job?.startsWith(`    if: inputs.confirmation == '${confirmation}'`));
  assert.match(workflow, /group: ravradar-weather-production-v2\n  queue: max\n  cancel-in-progress: false/);
  assert.match(job, /timeout-minutes: 7/);
  assert.match(job, /uses: actions\/checkout@v7\n        with:\n          fetch-depth: 0\n          persist-credentials: false/);
  assert.match(job, /test "\$\(git rev-parse HEAD\)" = "\$GITHUB_SHA"/);
  assert.match(job, /uses: actions\/cache\/restore@v6/);
  assert.match(job, /fail-on-cache-miss: true/);
  assert.doesNotMatch(job, /restore-keys|cache\/save|actions\/upload-artifact|(?:contents|actions|pages|id-token): write/);
  const authority = job.indexOf('compact-archive-overlap-authorize');
  const proof = job.indexOf('test "$COMPACT_SOURCE_REQUIRED" = false');
  const exactHit = job.indexOf('test "$COMPACT_CACHE_HIT" = true');
  const privateRead = job.indexOf('    timeout-minutes: 4');
  assert.ok(authority > 0 && authority < proof && proof < exactHit && exactHit < privateRead);
  assert.doesNotMatch(job.slice(0, privateRead), /secrets\./);
  assert.match(job.slice(privateRead), /audit-saved-weather-inputs\.mjs compact-archive-overlap\n/);
});

test('paired October catalog read uses exact receipts with split credentials and the shared retirement lock', async () => {
  const workflow = (await fs.promises.readFile(new URL('../.github/workflows/read-paired-weather-epoch-catalogs.yml', import.meta.url), 'utf8'))
    .replace(/\r\n/g, '\n');
  const job = auditWorkflowJob(workflow, 'read-paired-catalogs');
  assert.match(workflow, /group: ravradar-weather-production-v2\n  queue: max\n  cancel-in-progress: false/);
  assert.match(job, /github\.ref == 'refs\/heads\/main' &&\n\s+\(inputs\.confirmation == 'READ-EXACT-159-160-EPOCH-CATALOGS' \|\|\n\s+inputs\.confirmation == 'RESTORE-EXACT-159-160-EPOCH-ARCHIVES' \|\|\n\s+inputs\.confirmation == 'RESTORE-EXACT-159-160-EPOCH-AS-STORED' \|\|\n\s+inputs\.confirmation == 'VERIFY-EXACT-159-160-EPOCH-KEEPER' \|\|\n\s+inputs\.confirmation == 'READ-EXACT-159-160-EPOCH-RETENTION'\)/);
  const proof = job.indexOf('id: source-proof');
  const authorizer = job.indexOf('name: Verify the two pinned historical GitHub receipts');
  const read = job.indexOf('name: Read exact R2 catalogs');
  assert.ok(proof >= 0 && proof < authorizer && authorizer < read);
  assert.match(job.slice(proof, authorizer), /test "\$EXPECTED_MAIN_HEAD" = "\$GITHUB_SHA"/);
  assert.match(job.slice(authorizer, read), /test "\$SOURCE_REQUIRED" = false/);
  assert.match(job.slice(authorizer, read), /node scripts\/audit-saved-weather-inputs\.mjs paired-epoch-catalogs-authorize/);
  assert.match(job.slice(authorizer, read),
    /\(inputs\.confirmation == 'RESTORE-EXACT-159-160-EPOCH-AS-STORED' \|\| inputs\.confirmation == 'VERIFY-EXACT-159-160-EPOCH-KEEPER'\) && secrets\.RAVRADAR_HISTORICAL_WEATHER_ARCHIVE_LOCATORS/);
  assert.deepEqual([...job.slice(0, read).matchAll(/secrets\.([A-Z_]+)/g)].map(match => match[1]),
    ['RAVRADAR_HISTORICAL_WEATHER_ARCHIVE_LOCATORS']);
  assert.doesNotMatch(job.slice(read), /RAVRADAR_HISTORICAL_WEATHER_ARCHIVE_LOCATORS/);
  assert.match(job.slice(read), /audit-saved-weather-inputs\.mjs paired-epoch-catalogs\n/);
  assert.match(job.slice(read), /if: inputs\.confirmation == 'RESTORE-EXACT-159-160-EPOCH-ARCHIVES' \|\| inputs\.confirmation == 'RESTORE-EXACT-159-160-EPOCH-AS-STORED' \|\| inputs\.confirmation == 'VERIFY-EXACT-159-160-EPOCH-KEEPER'\n\s+timeout-minutes: 32\n\s+run: node scripts\/audit-saved-weather-inputs\.mjs paired-epoch-catalogs-restore\n/);
  assert.match(job, /fetch-depth: 0\n          persist-credentials: false/);
  assert.doesNotMatch(job, /filter: blob:none|sparse-checkout:/);
  assert.doesNotMatch(job.slice(read), /GITHUB_TOKEN|SUPABASE_/);
  const retention = job.indexOf('name: Read current expiration rules');
  const cleanup = job.indexOf('name: Remove the private locator handoff');
  assert.ok(read < retention && retention < cleanup);
  assert.equal((workflow.match(/CLOUDFLARE_API_TOKEN: /g) ?? []).length, 1);
  assert.match(job.slice(retention, cleanup), /if: inputs\.confirmation == 'READ-EXACT-159-160-EPOCH-RETENTION'/);
  assert.match(job.slice(retention, cleanup), /KEEPER_EXPIRATION: \$\{\{ steps\.catalog-read\.outputs\.keeper_expiration \}\}/);
  assert.match(job.slice(retention, cleanup), /KEEPER_SELECTION_SHA256: \$\{\{ steps\.catalog-read\.outputs\.keeper_selection_sha256 \}\}/);
  assert.match(job.slice(retention, cleanup), /auditHistoricalKeeperLifecycle/);
  assert.match(job.slice(retention, cleanup), /HISTORICAL_EPOCH_KEEPER_EXPIRATION_CLEAR/);
  assert.doesNotMatch(job.slice(retention, cleanup), /RAVRADAR_R2_(?:ACCESS_KEY_ID|SECRET_ACCESS_KEY)/);
  assert.match(job.slice(read), /if: always\(\)\n\s+run: rm -f -- "\$\{RUNNER_TEMP:\?\}\/ravradar-historical-paired-epoch-locators\.json"/);
  assert.doesNotMatch(workflow, /actions\/(?:cache|upload-artifact)|supabase db|wrangler deploy|(?:contents|actions|pages|id-token): write/);
});

test('one historical keeper is a separately authorized production writer', async () => {
  const pull = file => fs.promises.readFile(new URL('../.github/workflows/' + file, import.meta.url), 'utf8');
  const write = (await pull('store-one-paired-weather-epoch-part.yml')).replace(/\r\n/g, '\n');
  const read = await pull('read-paired-weather-epoch-catalogs.yml');
  const job = auditWorkflowJob(write, 'store-paired-keeper');
  assert.match(write, /group: ravradar-weather-production-v2\n  queue: max\n  cancel-in-progress: false/);
  assert.match(job, /github\.ref == 'refs\/heads\/main' &&\n\s+\(inputs\.confirmation == 'STORE-ONE-VERIFIED-159-160-EPOCH-KEEPER' \|\|\n\s+inputs\.confirmation == 'RETIRE-ONE-PROVED-159-160-EPOCH-KEEPER' \|\|\n\s+inputs\.confirmation == 'RETIRE-EXACT-159-160-EPOCH-ARCHIVES'\)/);
  assert.match(write, /keeper_restore_run_id:\n[^\n]+\n\s+type: string\n\s+required: false\n\s+default: ''/);
  assert.match(job, /fetch-depth: 0\n          persist-credentials: false/);
  assert.match(job, /test "\$EXPECTED_MAIN_HEAD" = "\$GITHUB_SHA"/);
  assert.match(job, /test "\$SOURCE_REQUIRED" = false\n\s+node scripts\/audit-saved-weather-inputs\.mjs paired-epoch-keeper-authorize/);
  const mutation = job.indexOf('name: Store and verify one immutable shared part');
  assert.ok(mutation > 0);
  assert.deepEqual([...job.slice(0, mutation).matchAll(/secrets\.([A-Z_]+)/g)].map(match => match[1]),
    ['RAVRADAR_HISTORICAL_WEATHER_ARCHIVE_LOCATORS']);
  assert.match(job.slice(0, mutation),
    /inputs\.confirmation == 'RETIRE-EXACT-159-160-EPOCH-ARCHIVES'\) && secrets\.RAVRADAR_HISTORICAL_WEATHER_ARCHIVE_LOCATORS/);
  const lifecycle = job.indexOf('name: Check that the retained copy cannot expire');
  const currentMain = job.indexOf('name: Verify that the exact main is still current before retirement');
  const retire = job.indexOf('name: Retire only the two verified originals');
  const groupRetire = job.indexOf('name: Retire only the authenticated October archive pair');
  assert.ok(mutation < lifecycle && lifecycle < currentMain && currentMain < retire && retire < groupRetire);
  assert.match(job.slice(mutation, lifecycle), /if: inputs\.confirmation == 'STORE-ONE-VERIFIED-159-160-EPOCH-KEEPER'[\s\S]+audit-saved-weather-inputs\.mjs paired-epoch-keeper\n/);
  assert.match(job.slice(lifecycle, retire), /auditHistoricalKeeperLifecycle/);
  assert.match(job.slice(lifecycle, retire), /HISTORICAL_EPOCH_KEEPER_EXPIRATION_CLEAR/);
  assert.doesNotMatch(job.slice(lifecycle, retire), /RAVRADAR_R2_(?:ACCESS_KEY_ID|SECRET_ACCESS_KEY)/);
  assert.match(job.slice(retire), /if: inputs\.confirmation == 'RETIRE-ONE-PROVED-159-160-EPOCH-KEEPER'[\s\S]+audit-saved-weather-inputs\.mjs paired-epoch-keeper-retire\n/);
  assert.match(job.slice(retire), /HISTORICAL_KEEPER_EXPIRATION_CLEAR: \$\{\{ steps\.keeper-retention\.outputs\.clear \}\}/);
  assert.match(job.slice(retire), /HISTORICAL_KEEPER_CURRENT_MAIN: \$\{\{ steps\.retirement-main\.outputs\.current \}\}/);
  assert.doesNotMatch(job.slice(retire, groupRetire), /CLOUDFLARE_API_TOKEN|GH_TOKEN|RAVRADAR_HISTORICAL_WEATHER_ARCHIVE_LOCATORS/);
  assert.match(job.slice(mutation), /if: always\(\)\n\s+run: rm -f -- "\$\{RUNNER_TEMP:\?\}\/ravradar-historical-paired-epoch-keeper-locators\.json"/);
  assert.doesNotMatch(job.slice(mutation, groupRetire), /GITHUB_TOKEN|SUPABASE_/);
  const groupStep = job.slice(groupRetire, job.indexOf('name: Remove the private locator handoff'));
  assert.match(groupStep, /if: inputs\.confirmation == 'RETIRE-EXACT-159-160-EPOCH-ARCHIVES'\n\s+timeout-minutes: 8\n\s+run: node scripts\/audit-saved-weather-inputs\.mjs paired-epoch-group-retire/);
  assert.match(groupStep, /GITHUB_TOKEN: \$\{\{ github\.token \}\}/);
  assert.doesNotMatch(groupStep, /CLOUDFLARE_API_TOKEN|RAVRADAR_HISTORICAL_WEATHER_ARCHIVE_LOCATORS/);
  assert.doesNotMatch(write, /actions\/(?:cache|upload-artifact)|supabase db|wrangler deploy|(?:contents|actions|pages|id-token): write/);
  assert.doesNotMatch(read, /\bpaired-epoch-keeper(?:-authorize|-retire)?\b|STORE-ONE-VERIFIED-|RETIRE-ONE-PROVED-|RETIRE-EXACT-/);
  for (const workflow of [write, read.replace(/\r\n/g, '\n')]) {
    assert.match(workflow, /keeper_slot:\n(?:[^\n]*\n){4}\s*- smallest\n\s*- largest-1\n\s*- largest-2\n\s*- largest-3\n/);
  }
});

test('historical archive retirement requires the exact two-archive physical keeper result', async () => {
  const { historicalPhysicalKeeperRestoreSelection } = await import('./audit-saved-weather-inputs.mjs');
  const selectionSha256 = 'a'.repeat(64);
  const proof = {
    status: 'HISTORICAL_PAIRED_EPOCH_PHYSICAL_KEEPER_RESTORES_VERIFIED',
    keeperSlot: 'largest-2',
    restoredArchives: 2,
    sharedParts: 2,
    simulatedPrimaryAbsences: 4,
    newSharedObjectVerified: true,
    selectionSha256,
  };
  const durable = 'job\tarchive auth\t2026-12-07T21:38:00Z HISTORICAL_PAIRED_EPOCH_DURABLE_LOCATORS_AUTHORIZED\n';
  const restoreLine = body => 'job\tarchive check\t2026-12-07T21:40:00Z ' + JSON.stringify(body) + '\n';
  const log = body => durable + restoreLine(body);
  assert.equal(historicalPhysicalKeeperRestoreSelection(log(proof), 'largest-2'), selectionSha256);
  for (const invalid of ['', restoreLine(proof), log(proof) + log(proof), log(proof) + restoreLine(proof),
    log({ ...proof, restoredArchives: 1 }),
    log({ ...proof, status: 'HISTORICAL_PAIRED_EPOCH_AS_STORED_RESTORES_VERIFIED' }),
    log({ ...proof, keeperSlot: 'smallest' }), log({ ...proof, sharedParts: 1 }),
    log({ ...proof, simulatedPrimaryAbsences: 2 }), log({ ...proof, newSharedObjectVerified: false }),
    log({ ...proof, selectionSha256: 'foreign digest' })]) {
    assert.throws(() => historicalPhysicalKeeperRestoreSelection(invalid, 'largest-2'),
      { message: 'HISTORICAL_EPOCH_RETIREMENT_PROOF_INVALID' });
  }
});
