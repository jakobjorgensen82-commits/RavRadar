import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {analyzeSourceDomainInputs} from './source-impact-domain-inputs.mjs';
import {ACCOUNT_AUTOMATIC_OFF_MIGRATIONS} from './lib/account-automatic-off-source.mjs';
import {ACCOUNT_ERASURE_EXPERT_ADDRESS_MIGRATION} from './lib/account-erasure-expert-address-source.mjs';
import {ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION, ACCOUNT_AUTOMATIC_ADMISSION_MIGRATION} from './lib/account-session-activity-guard-source.mjs';
import {STATISTICS_PREFERENCE_PROFILE_SHARE_MIGRATION} from './lib/statistics-preference-profile-share-source.mjs';
import {BACKUP_ADMIN_PRIVACY_MIGRATION} from './lib/backup-admin-privacy-source.mjs';
import {ACCOUNT_NOTICE_DELIVERY_MIGRATION,CHECKPOINT_DISTINCT_PRIVACY_MIGRATION,
  CHECKPOINT_BOUNDED_PRIVACY_MIGRATION} from './integrated-cutover-readiness.mjs';
import {ACTIVE_ASSISTANT_SUCCESSOR,INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR as BALTIC,INACTIVE_BALTIC_CURRENT_SUCCESSOR as BALTIC_CURRENT}
  from './lib/assistant-later-h0-successor-source.mjs';
import {SOURCE603_ORIGINAL_DATA_PROFILE,SOURCE604_ORIGINAL_DATA_PROFILE} from './check-assistant-later-h0-predecessor-source.mjs';

test('current automatic account OFF inventory binds both SQL files and the source helper', () => {
  const cwd = fileURLToPath(new URL('../', import.meta.url));
  const head = execFileSync('git', ['rev-parse', 'HEAD'], {
    cwd, encoding:'utf8', timeout:10_000,
  }).trim();
  const result = analyzeSourceDomainInputs({baselineCommit:head,candidateCommit:head,expectedHead:head});
  assert.equal(result.status, 'DOMAIN_ANALYSIS_NOT_GATE_AUTHORITY');
  for (const key of ['baselineQualified','skipAuthorized','postgresExecuted','sqliteExecuted',
    'historicalNationalExecuted','productionAuthority']) assert.equal(result[key], false);
  assert.equal(result.analysis, 'COMPLETE', result.failureCode);
  const {before, after, unchanged} = result.actualPostgresInput;
  let expectedSqlFiles = 85;
  for (const {filename,sha256} of [CHECKPOINT_DISTINCT_PRIVACY_MIGRATION,CHECKPOINT_BOUNDED_PRIVACY_MIGRATION,
    ACCOUNT_NOTICE_DELIVERY_MIGRATION,ACCOUNT_ERASURE_EXPERT_ADDRESS_MIGRATION,BACKUP_ADMIN_PRIVACY_MIGRATION,
    ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION,STATISTICS_PREFERENCE_PROFILE_SHARE_MIGRATION,ACCOUNT_AUTOMATIC_ADMISSION_MIGRATION]) {
    const file = 'supabase/migrations/' + filename;
    const isInHead = execFileSync('git', ['ls-tree', head, '--', file], {
      cwd, encoding:'utf8', timeout:10_000,
    }).trim().length > 0;
    assert.equal(after.files.find(row => row.file === file)?.sha256, isInHead ? sha256 : undefined);
    expectedSqlFiles += Number(isInHead);
  }
  const balticCurrent=ACTIVE_ASSISTANT_SUCCESSOR===BALTIC_CURRENT;
  if(ACTIVE_ASSISTANT_SUCCESSOR===BALTIC||balticCurrent){
    for(const profile of balticCurrent?[BALTIC,BALTIC_CURRENT]:[BALTIC]){
      const file='supabase/migrations/'+profile.migration().filename;
      assert.equal(after.files.find(row=>row.file===file)?.sha256,profile.requireOutput().migrationSha256);
      expectedSqlFiles++;
    }
    const {head:sourceHead,tree:sourceTree}=balticCurrent?SOURCE604_ORIGINAL_DATA_PROFILE:SOURCE603_ORIGINAL_DATA_PROFILE;
    assert(result.frozenGitAnchors.anchors.some(anchor=>anchor.head===sourceHead&&anchor.tree===sourceTree));
    const transition=analyzeSourceDomainInputs({baselineCommit:sourceHead,candidateCommit:head,expectedHead:head});
    assert.equal(transition.analysis,'REFUSED');
    assert.equal(transition.failureCode,'DOMAIN_RELEASE_PROFILE_MISMATCH');
    assert.equal(transition.skipAuthorized,false);
  }
  assert.equal(after.sqlFiles, expectedSqlFiles);
  assert.equal(unchanged, true);
  assert.deepEqual(after, before);
  for (const {filename,sha256} of ACCOUNT_AUTOMATIC_OFF_MIGRATIONS) {
    assert.equal(after.files.find(row => row.file === 'supabase/migrations/' + filename)?.sha256, sha256);
  }
  assert.match(after.files.find(row => row.file === 'scripts/lib/account-automatic-off-source.mjs')?.sha256,
    /^[a-f0-9]{64}$/);
});
