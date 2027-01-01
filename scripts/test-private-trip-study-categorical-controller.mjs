// Normal controller, real synthetic SQLite metadata, no hosted calls or trips.
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {readHistoricalPrivateStudySources} from './lib/pages-closure-historical-test-input.mjs';
import {isPrivateStudyMonthlyExport, privateStudyCron} from './lib/private-trip-study-cadence.mjs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
import {isDeepStrictEqual} from 'node:util';
import {pathToFileURL} from 'node:url';
import {schemaTokens,tripObservationSchemaVariant} from './prepare-cloudflare-trip-storage.mjs';
import {verifyExistingWorkerBindings,waitForWorkerHealth} from './verify-cloudflare-trip-gateway.mjs';
import {normalizeCloudflareGatewayUrl} from '../supabase/functions/_shared/trip-storage.js';
import {ravScoreModelBinding} from '../js/core/ravscore-model-contract.js';
import {exactRelativeModuleSpecifiers} from './lib/static-module-closure.mjs';
import {privateTripStudySchemaModel,classifyPrivateTripStudySchema,privateTripStudyMigrationSteps}
  from './deploy-private-trip-study.mjs';

const source=fs.readFileSync(new URL('./deploy-private-trip-study.mjs',import.meta.url),'utf8');
const migration='cloudflare/trip-gateway/migrations/007_trip_weather_aggregate_categorical_policy.sql';
const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
const model=privateTripStudySchemaModel();
const metadata=db=>db.prepare("select type,name,tbl_name,sql from sqlite_master where name like 'trip_weather_aggregate_%' or tbl_name like 'trip_weather_aggregate_%' order by type,name")
  .all().map(row=>({...row}));
const snapshots=rows=>[rows,...Array.from({length:9},()=>[])];
function database(state='EXACT_004_005_006'){
  const db=new DatabaseSync(':memory:');
  db.exec(fs.readFileSync('cloudflare/trip-gateway/migrations/001_trip_observations.sql','utf8'));
  if(state!=='ABSENT')db.exec(model.migration);
  if(['EXACT_004_005','EXACT_004_005_006','EXACT_004_005_006_007'].includes(state))db.exec(model.jobsMigration);
  if(['EXACT_004_005_006','EXACT_004_005_006_007'].includes(state))db.exec(model.bindingMigration);
  if(state==='EXACT_004_005_006_007')db.exec(model.categoricalMigration);
  return db;
}

// Test-only: remove only the reviewed frozen-replay workflow delta before old whole-file oracles.
function reviewedFrozenReplayWorkflow(source){
  assert.equal(typeof source,'string');
  const digest=value=>crypto.createHash('sha256').update(value).digest('hex');
  if(digest(source)==='e5f1304dc0251fcca2a11dbdba73878a0f5e8a0b58191c4dc2a44506d5e95bc1'){
    const condition="\n        if: inputs.operation == 'deliver' || inputs.operation == 'enable'";
    assert.equal(source.split(condition).length,2);source=source.replace(condition,'');
    assert.equal(digest(source),'435d5e5e2276e83e0502ae4fcc4230447db590b8341a41e5850a6e896f25c1f8');
  }
  if(digest(source)!=='435d5e5e2276e83e0502ae4fcc4230447db590b8341a41e5850a6e896f25c1f8')return source;
  assert.equal(Buffer.byteLength(source),7704);
  for(const [before,after]of [["      enable_confirmation:\n        description: Skriv ENABLE_PRIVATE_UNISSUED_STUDY_ONLY for kun at \u00e5bne eksisterende signerede private ruter; ingen rapport eller kvalifikationsp\u00e5stand\n        type: string\n        default: ''\n","      enable_confirmation:\n        description: Skriv ENABLE_PRIVATE_UNISSUED_STUDY_ONLY for kun at \u00e5bne eksisterende signerede private ruter; ingen rapport eller kvalifikationsp\u00e5stand\n        type: string\n        default: ''\n      export_mode:\n        description: Almindelig eksport eller kun genl\u00e6sning af en allerede frossen rapport; ingen forberedelse ved frozen-replay\n        type: choice\n        default: ordinary\n        options: [ordinary, frozen-replay]\n      frozen_month:\n        description: P\u00e5kr\u00e6vet YYYY-MM ved frozen-replay; skal v\u00e6re den normale senest afsluttede UTC-m\u00e5ned\n        type: string\n        default: ''\n      frozen_binding_sha256:\n        description: P\u00e5kr\u00e6vet oprindelig fuld modelbindings SHA256 ved frozen-replay\n        type: string\n        default: ''\n      frozen_report_sha256:\n        description: P\u00e5kr\u00e6vet u\u00e6ndret frossen rapports SHA256 ved frozen-replay\n        type: string\n        default: ''\n"],["      PRIVATE_STUDY_OPERATION: ${{ inputs.operation }}\n      PRIVATE_STUDY_ENABLE_CONFIRMATION: ${{ inputs.enable_confirmation }}\n    steps:\n      - name: Validate fixed private study operation\n","      PRIVATE_STUDY_OPERATION: ${{ inputs.operation }}\n      PRIVATE_STUDY_ENABLE_CONFIRMATION: ${{ inputs.enable_confirmation }}\n      PRIVATE_STUDY_EXPORT_MODE: ${{ inputs.export_mode }}\n      PRIVATE_STUDY_FROZEN_MONTH: ${{ inputs.frozen_month }}\n      PRIVATE_STUDY_FROZEN_BINDING_SHA256: ${{ inputs.frozen_binding_sha256 }}\n      PRIVATE_STUDY_FROZEN_REPORT_SHA256: ${{ inputs.frozen_report_sha256 }}\n    steps:\n      - name: Validate fixed private study operation\n"],["            *) echo 'PRIVATE_STUDY_OPERATION_INVALID' >&2; exit 1 ;;\n          esac\n\n  private-study-upgrade:\n","            *) echo 'PRIVATE_STUDY_OPERATION_INVALID' >&2; exit 1 ;;\n          esac\n          if [[ \"${PRIVATE_STUDY_EXPORT_MODE:-ordinary}\" != ordinary || -n \"$PRIVATE_STUDY_FROZEN_MONTH$PRIVATE_STUDY_FROZEN_BINDING_SHA256$PRIVATE_STUDY_FROZEN_REPORT_SHA256\" ]]; then\n            test \"$PRIVATE_STUDY_OPERATION\" = export\n            test \"$PRIVATE_STUDY_EXPORT_MODE\" = frozen-replay\n            [[ \"$PRIVATE_STUDY_FROZEN_MONTH\" =~ ^[0-9]{4}-(0[1-9]|1[0-2])$ ]]\n            [[ \"$PRIVATE_STUDY_FROZEN_BINDING_SHA256\" =~ ^[a-f0-9]{64}$ ]]\n            [[ \"$PRIVATE_STUDY_FROZEN_REPORT_SHA256\" =~ ^[a-f0-9]{64}$ ]]\n          fi\n\n  private-study-upgrade:\n"],["      GITHUB_TOKEN: ${{ github.token }}\n      TRIP_STORAGE_OPERATION: private-study-export\n      SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_ACCESS_TOKEN }}\n      SUPABASE_SERVICE_ROLE_KEY: ${{ secrets.SUPABASE_SERVICE_ROLE_KEY }}\n","      GITHUB_TOKEN: ${{ github.token }}\n      TRIP_STORAGE_OPERATION: private-study-export\n      PRIVATE_STUDY_EXPORT_MODE: ${{ inputs.export_mode }}\n      PRIVATE_STUDY_FROZEN_MONTH: ${{ inputs.frozen_month }}\n      PRIVATE_STUDY_FROZEN_BINDING_SHA256: ${{ inputs.frozen_binding_sha256 }}\n      PRIVATE_STUDY_FROZEN_REPORT_SHA256: ${{ inputs.frozen_report_sha256 }}\n      SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_ACCESS_TOKEN }}\n      SUPABASE_SERVICE_ROLE_KEY: ${{ secrets.SUPABASE_SERVICE_ROLE_KEY }}\n"]].reverse()){
    assert.equal(source.split(after).length,2);source=source.replace(after,()=>before);
  }
  assert.equal(Buffer.byteLength(source),5891);assert.equal(digest(source),'fa53edb8171551aa4ee5a3a0244e81e6c55ff3936508f7ff2ffbc93ca002a2a2');
  return source;
}

test('private-study007: exact source and18/39/41/46 states preserve004–006 and global4/8 accounting',()=>{
  assert.equal(sha(fs.readFileSync(migration)),'02af90118f981854da39edfde264480b89966fa9f336c0e6163de361569eb67e');
  assert.deepEqual([model.metadata.length,model.jobsMetadata.length,model.bindingMetadata.length,model.categoricalMetadata.length],[18,39,41,46]);
  for(const state of ['ABSENT','EXACT','EXACT_004_005','EXACT_004_005_006','EXACT_004_005_006_007']){
    const db=database(state);try{assert.equal(classifyPrivateTripStudySchema(model,snapshots(metadata(db))).state,state);}finally{db.close();}
  }
  const db=database();try{
    const before=metadata(db),anchor=db.prepare('select * from trip_weather_aggregate_policy_anchor').all(),
      control=db.prepare('select * from trip_weather_aggregate_job_control').all();
    db.exec(model.categoricalMigration);const after=metadata(db);
    assert.deepEqual(after.filter(row=>before.some(old=>old.name===row.name)&&row.name!=='trip_weather_aggregate_insert_guard'),
      before.filter(row=>row.name!=='trip_weather_aggregate_insert_guard'));
    assert.deepEqual(db.prepare('select * from trip_weather_aggregate_policy_anchor').all(),anchor);
    assert.deepEqual(db.prepare('select * from trip_weather_aggregate_job_control').all(),control);
    assert.deepEqual([model.categoricalAnchor[0].ledger_id,model.categoricalAnchor[0].cell_count,
      model.categoricalAnchor[0].cost_units,model.categoricalAnchor[0].maximum_units,model.categoricalAnchor[0].public_release_issued],
    ['rr-trip-descriptive-GLOBAL',160,4,8,0]);
    for(const table of ['trip_weather_aggregate_releases','trip_weather_aggregate_account_charges','trip_weather_aggregate_jobs'])
      assert.equal(db.prepare('select count(*) n from '+table).get().n,0);
    for(const sql of [model.categoricalMigration,
      'update trip_weather_aggregate_categorical_policy_anchor set cost_units=4',
      'delete from trip_weather_aggregate_categorical_policy_anchor'])assert.throws(()=>db.exec(sql));
  }finally{db.close();}
});

test('private-study007: separate exact006-only authority, old order, exact replay and malformed options',()=>{
  assert.deepEqual(privateTripStudyMigrationSteps('EXACT_004_005_006'),[]);
  assert.deepEqual(privateTripStudyMigrationSteps('EXACT_004_005_006',{allow007:true}),['007']);
  assert.deepEqual(privateTripStudyMigrationSteps('EXACT_004_005_006_007',{allow004:true,allow005:true,allow006:true,allow007:true}),[]);
  assert.deepEqual(privateTripStudyMigrationSteps('ABSENT',{allow004:true,allow005:true,allow006:true}),['004','005','006']);
  for(const state of ['ABSENT','EXACT','EXACT_004_005'])
    assert.throws(()=>privateTripStudyMigrationSteps(state,{allow004:true,allow005:true,allow006:true,allow007:true}),e=>e.stage==='006_REQUIRED_BEFORE_007');
  for(const state of ['UNKNOWN','EXACT_007',null])assert.throws(()=>privateTripStudyMigrationSteps(state,{allow007:true}),e=>e.stage==='AUTHORITY');
  for(const allow007 of ['true',1,null,{}])assert.throws(()=>privateTripStudyMigrationSteps('EXACT_004_005_006',{allow007}),e=>e.stage==='AUTHORITY');
});

test('private-study007: all five additions, changed guard, ten-shard isolation and46-row bound fail closed',()=>{
  const db=database('EXACT_004_005_006_007');try{
    const rows=metadata(db),old=new Set(model.bindingMetadata.map(row=>row.name));
    const additions=rows.filter(row=>!old.has(row.name));assert.equal(additions.length,5);
    for(const removed of additions)assert.throws(()=>classifyPrivateTripStudySchema(model,snapshots(rows.filter(row=>row!==removed))),
      e=>e.stage==='PARTIAL_OR_CHANGED_STATISTICS_SCHEMA');
    assert.throws(()=>classifyPrivateTripStudySchema(model,snapshots(rows.map(row=>row.name==='trip_weather_aggregate_insert_guard'
      ?{...row,sql:row.sql.replace('>8','>9')}:row))),e=>e.stage==='PARTIAL_OR_CHANGED_STATISTICS_SCHEMA');
    for(const shard of [1,9]){const all=snapshots(rows);all[shard]=additions;
      assert.throws(()=>classifyPrivateTripStudySchema(model,all),e=>e.stage==='NON_CONTROL_STATISTICS_SCHEMA');}
    assert.throws(()=>classifyPrivateTripStudySchema(model,snapshots([...rows,{...rows[0]}])),e=>e.stage==='SCHEMA_METADATA');
    assert.throws(()=>classifyPrivateTripStudySchema(model,snapshots([...model.bindingMetadata,{...model.bindingMetadata[0]}])),e=>e.stage==='SCHEMA_METADATA');
    assert.throws(()=>classifyPrivateTripStudySchema(model,snapshots(rows.map(row=>row.name===additions[0].name?{...row,type:'view'}:row))),e=>e.stage==='SCHEMA_METADATA');
    assert.throws(()=>classifyPrivateTripStudySchema(model,snapshots(rows).slice(1)),e=>e.stage==='SHARD_COUNT');
  }finally{db.close();}
});

test('private-study007: whole exact test-only inverse preserves historical controller assertions',async()=>{
  const source=readHistoricalPrivateStudySources().controller;
  const review=JSON.parse(fs.readFileSync('scripts/lib/private-trip-study-categorical-review.json','utf8'));
  const enableBefore=(value,enable)=>{
    if(sha(value)===enable.afterSha256){
      for(const edit of [...enable.edits].reverse()){
        assert.equal(value.split(edit.after).length,2);value=value.replace(edit.after,()=>edit.before);
      }
      assert.equal(sha(value),enable.beforeSha256);
    }
    return value;
  };
  const inverse=value=>{
    value=enableBefore(value,review.planOffSuccessor);
    value=enableBefore(value,review.enableSuccessor);
    assert.equal(sha(value),review.afterSha256);
    for(const edit of [...review.edits].reverse()){
      assert.equal(value.split(edit.after).length,2);value=value.replace(edit.after,()=>edit.before);
    }
    assert.equal(sha(value),review.beforeSha256);return value;
  };
  const old=inverse(source);
  assert.equal(sha(old),'1dc1101146afbda2ff242cc759b0dfb1e7b172a93ab430a041778ef1e36a01f8');
  for(const altered of [source+'\n',source.replace('rows.length>46','rows.length>47'),
    source.replace("await verifySchema('EXACT_004_005_006');await attest(currentVersion,true);",
      "await verifySchema('EXACT_004_005_006');await attest(currentVersion);")])assert.throws(()=>inverse(altered));
  const workflow=enableBefore(reviewedFrozenReplayWorkflow(readHistoricalPrivateStudySources().workflow),review.workflow.enableSuccessor);
  const readPermission=review.workflow.sourceProofReadPermission;
  assert.equal(sha(workflow),readPermission.afterSha256);
  const assertSourceProofReadPermission=value=>{
    assert.deepEqual(value.match(/^permissions:\n(?:  [^\n]+\n)+/gm)||[],
      ['permissions:\n  contents: read\n  actions: read\n  pull-requests: read\n']);
    assert.doesNotMatch(value,/^[ \t]+permissions:/m);
  };
  assertSourceProofReadPermission(workflow);
  for(const altered of [workflow.replace('  pull-requests: read\n',''),
    workflow.replace('  pull-requests: read','  pull-requests: write'),
    workflow.replace('  pull-requests: read','  pull-requests: read\n  issues: read'),
    workflow.replace('  private-study-upgrade:\n','  private-study-upgrade:\n    permissions: {}\n')]){
    assert.notEqual(altered,workflow);assert.throws(()=>assertSourceProofReadPermission(altered));
  }
  const beforeReadPermission=workflow.replace(readPermission.after,()=>readPermission.before);
  assert.equal(sha(beforeReadPermission),review.workflow.afterSha256);
  const callersPath=path.resolve('scripts/test-account-statistics-assistant-callers.mjs'),
    callers=fs.readFileSync(callersPath,'utf8'),
    from=callers.indexOf('async function privateStudyPre007Workflow(){'),
    to=callers.indexOf('async function privateStudy005ControllerView(source){',from);
  assert(from>0&&to>from);
  const legacyReaders=vm.runInNewContext(callers.slice(from,to).replaceAll('import.meta.url','moduleUrl')
    +'\n({privateStudyPre007Workflow,privateStudyPre007Controller});',
  {fs:fs.promises,URL,moduleUrl:pathToFileURL(callersPath).href,assert,crypto,Buffer,readHistoricalPrivateStudySources});
  assert.equal(await legacyReaders.privateStudyPre007Controller(),old);
  const oldWorkflow=await legacyReaders.privateStudyPre007Workflow();
  assert.equal(sha(oldWorkflow),'bdde67e93ae059a520e21305af42c1566080faa0da786fc670d7f28dc0285949');
  const order=fs.readFileSync('scripts/test-workflow-validation-order-4.0.108.mjs','utf8'),
    orderFrom=order.indexOf('function privateStudyPre007Workflow(source) {'),
    orderTo=order.indexOf('const privateStudyActualSource =',orderFrom);
  assert(orderFrom>0&&orderTo>orderFrom);
  const orderReader=vm.runInNewContext(order.slice(orderFrom,orderTo).replaceAll('import.meta.url','moduleUrl')
    +'\nprivateStudyPre007Workflow;',{fs,URL,assert,crypto,moduleUrl:pathToFileURL(callersPath).href});
  assert.equal(orderReader(workflow),oldWorkflow);
  assert.equal(orderReader(beforeReadPermission),oldWorkflow);
  assert.throws(()=>orderReader(workflow.replace('  pull-requests: read','  pull-requests: write')));
  for(const drift of [workflow+'\n',workflow.replace('allow_007:', 'allow_007_unreviewed:'),
    workflow.replace("inputs.allow_007 && 'true' || 'false'",'true')])assert.throws(()=>orderReader(drift));
  assert.equal((callers.match(/import '\.\/test-private-trip-study-categorical-controller\.mjs';/g)||[]).length,1);
  assert.match(workflow,/allow_007:\s*\n\s+description:[^\n]+\n\s+type: boolean\s*\n\s+default: false/);
  assert.match(workflow,/TRIP_PRIVATE_STUDY_CATEGORICAL_APPLY_ALLOWED: \$\{\{ inputs\.allow_007 && 'true' \|\| 'false' \}\}/);
  assert.match(workflow,/group: ravradar-weather-production-v2/);assert.match(workflow,/group: ravradar-trip-storage-production/);
  assert.equal((workflow.match(/run: node scripts\/deploy-private-trip-study.mjs/g)||[]).length,1);
});

// Run the unmodified normal deploy body with synthetic transports/commands only.
// SQLite executes exact migration bytes; a failed write is never retried here.
function controllerFixture({state='EXACT_004_005_006',mode='deliver',allow007='true',failure=null,workerOff=true,witnessEdge='v1-off',
  confirmation='',allow004='false',allow005='false',allow006='false',callerPrivacyBoolean='',
  eventName='workflow_dispatch',eventSchedule='',envOverrides={},witnessShards=0,
  initialVersion='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',initialAggregateUnset=false,initialCurrentModel=false}={}){
  const dbs=Array.from({length:10},(_,i)=>database(i===0?state:'ABSENT')),
    files=new Map(),events=[],writes=[],reads=[],account='a'.repeat(32),head='b'.repeat(40),
    version=initialVersion,nextVersion='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const witnessMigration=fs.readFileSync('cloudflare/trip-gateway/migrations/008_trip_forecast_witness.sql','utf8');
  for(const db of dbs.slice(0,witnessShards))db.exec(witnessMigration);
  const configPath='/tmp/ravradar-private-trip-study-wrangler.json';let active=version,activeFlag=workerOff?'false':'true';
  const toggle=mode==='witness-on'||mode==='witness-off';
  const installWitness=envOverrides.TRIP_PRIVATE_STUDY_FORECAST_WITNESS_APPLY_ALLOWED==='true';
  const supabaseProject='afqhhdrkjfjtpadntdzo';
  const edgeUrl=`https://${toggle||installWitness?supabaseProject:'fixture'}.supabase.co`;
  const secretWrites=[];
  const unexpected=[],metadataReads=[];
  const config={name:'ravradar-trip-gateway',main:path.resolve('cloudflare/trip-gateway/worker.js').replaceAll('\\','/'),
    compatibility_date:'2026-08-26',workers_dev:true,preview_urls:false,observability:{enabled:true},
    d1_databases:dbs.map((_,i)=>({binding:'TRIP_DB_'+i,database_name:'ravradar-trips-'+i,
      database_id:`00000000-0000-4000-8000-${String(i).padStart(12,'0')}`}))};
  const fence=()=>({kind:'TRIP_OWNER_ERASURE_INSERT_FENCE_SCHEMA_PLAN',sourceSha:head,workerVersionId:active,
    missingShards:[],shardIdentities:dbs.map((_,i)=>String(i).repeat(64)),
    migrationSha256:'40c4590dd2c10e4ce8384cb98ef4be5b399bf7ba5fe6bcc270430c1e6093d83e'});
  const filesystem={...fs,
    lstatSync(file){return files.has(file)?{isFile:()=>true,isSymbolicLink:()=>false,size:Buffer.byteLength(files.get(file))}:fs.lstatSync(file);},
    readFileSync(file,encoding){return files.has(file)?encoding?files.get(file):Buffer.from(files.get(file)):fs.readFileSync(file,encoding);},
    writeFileSync(file,data,options){assert.match(file,/^\/tmp\/ravradar-private-trip-study-/);if(options?.flag==='wx')assert(!files.has(file));
      files.set(file,String(data));events.push('file:'+path.basename(file));}
  };
  const run=(command,args,options)=>{
    for(const name of ['TRIP_PORTABLE_R2_ACCESS_KEY_ID','TRIP_PORTABLE_R2_SECRET_ACCESS_KEY','CLOUDFLARE_AUDIT_API_TOKEN']){
      assert.equal(options?.env?.[name],undefined);
    }
    events.push(command+':'+args[0]);
    if(command==='git')return args[0]==='rev-parse'?(failure==='enable-main'?'c'.repeat(40):head)+'\n':'';
    if(command==='node'&&args[0]==='scripts/weather-source-gate.mjs')return failure==='enable-source'?'Source gate: required=true; reason=synthetic-refusal\n':'Source gate: required=false; reason=synthetic-exact-source\n';
    if(command==='node'&&args[0]==='scripts/prepare-cloudflare-trip-storage.mjs'){
      if(args[1]==='--existing-worker-repair'){files.set(configPath,JSON.stringify(config));return '';}
      assert.equal(args[1],'--existing-owner-erasure-guard-plan');return JSON.stringify(fence());
    }
    if(command==='supabase'&&args[0]==='functions'){
      assert.deepEqual([...args],['functions','deploy','trip-log','--project-ref','afqhhdrkjfjtpadntdzo']);
      if(failure==='witness-edge-deploy')throw new Error('synthetic Edge deployment uncertainty');
      if(witnessEdge===null&&secretWrites.at(-1)===false)witnessEdge='v1-off';
      return '';
    }
    if(command==='supabase'&&args[0]==='secrets'&&(toggle||args.at(-1)==='TRIP_FORECAST_WITNESS_ENABLED=false')){
      const expected=mode==='witness-on';
      assert.deepEqual([...args],['secrets','set','--project-ref',supabaseProject,'TRIP_FORECAST_WITNESS_ENABLED='+String(expected)]);
      secretWrites.push(expected);
      if(toggle&&failure!=='witness-toggle-stale')witnessEdge=expected?'v1-enabled':'v1-off';
      if(failure==='witness-toggle-unknown'||failure==='witness-initial-off-unknown')throw new Error('synthetic Edge write uncertainty');
      return '';
    }
    if(!(command==='supabase'||command==='sleep'||command==='node'&&args[0]==='scripts/verify-trip-storage-edge.mjs'))unexpected.push('UNEXPECTED_COMMAND');
    assert(command==='supabase'||command==='sleep'||command==='node'&&args[0]==='scripts/verify-trip-storage-edge.mjs');return '';
  };
  const attest=async options=>{
    events.push(options.expectedPlainTextBindings?'attest:'+(options.expectedPlainTextBindings.TRIP_AGGREGATE_ENABLED==='true'?'ON':'OFF'):'attest:bindings');
    assert.deepEqual(JSON.parse(JSON.stringify(options.expectedBindings)),config.d1_databases);
    if(options.expectedVersion)assert.equal(options.expectedVersion,active);
    if(!['enable','refresh'].includes(mode)&&eventName!=='schedule'&&options.expectedPlainTextBindings)assert.equal(options.expectedPlainTextBindings.TRIP_AGGREGATE_ENABLED,'false');
    // Real normal verifier, with only its existing metadata transport injected.
    // This must detect its own expected-value refusal and actual ON/OFF mismatch.
    return verifyExistingWorkerBindings({...options,fetchImpl:async(input,init)=>{
      const url=new URL(input),prefix='/client/v4/accounts/'+account+'/workers/scripts/ravradar-trip-gateway';
      const deployment=url.pathname===prefix+'/deployments',versionRead=url.pathname===prefix+'/versions/'+active;
      if(url.origin!=='https://api.cloudflare.com'||!(deployment||versionRead))unexpected.push('UNEXPECTED_WORKER_METADATA');
      assert.equal(url.origin,'https://api.cloudflare.com');assert(deployment||versionRead);
      assert.equal(init.method,'GET');assert.equal(init.redirect,'error');assert.equal(init.body,undefined);
      metadataReads.push({kind:deployment?'deployment':'version',activeFlag});
      const body=deployment?{success:true,result:{deployments:[{id:active,strategy:'percentage',versions:[{version_id:active,percentage:100}]}]}}
        :{success:true,result:{id:active,resources:{bindings:[...config.d1_databases.map((row,index)=>({type:'d1',name:row.binding,id:
          failure==='plan-off-binding-drift'&&index===9&&events.includes('attest:OFF')?nextVersion:row.database_id})),
          ...(failure==='plan-off-binding-missing'||(initialAggregateUnset&&active===version)?[]:[{type:'plain_text',name:'TRIP_AGGREGATE_ENABLED',text:failure==='monthly-unknown-flag'?'unknown':failure==='enable-post-binding'&&active===nextVersion?(activeFlag==='true'?'false':'true'):activeFlag}])]}}};
      return new Response(JSON.stringify(body));
    }});
  };
  const transport=async(url,options)=>{
    if(!url.startsWith('https://api.cloudflare.com/client/v4/accounts/'+account+'/d1/database/'))unexpected.push('UNEXPECTED_TRANSPORT');
    assert(url.startsWith('https://api.cloudflare.com/client/v4/accounts/'+account+'/d1/database/'));
    const id=url.split('/database/')[1].split('/')[0],index=config.d1_databases.findIndex(row=>row.database_id===id);assert(index>=0);
    const {sql}=JSON.parse(options.body);let result;
    if(sql===witnessMigration){
      writes.push({index,sha256:sha(sql)});events.push('ddl:008');
      dbs[index].exec(sql);
      if(failure==='witness-write-after'&&index===4)throw new Error('unknown write outcome');
      result=[{success:true}];
    }else if(sql===model.categoricalMigration){
      writes.push({index,sha256:sha(sql)});events.push('ddl:007');assert.equal(index,0);
      if(failure==='write-before')throw new Error('unknown write outcome');
      if(failure==='partial'){dbs[index].exec(sql.slice(0,sql.indexOf('CREATE TRIGGER trip_weather_aggregate_categorical_policy_no_replace')));}
      else dbs[index].exec(sql);
      if(failure==='write-after')throw new Error('unknown write outcome');
      result=failure==='write-shape'?[]:[{success:true,results:[]}];
    }else{
      if(!/^select /i.test(sql))unexpected.push('UNEXPECTED_SQL');
      assert(/^select /i.test(sql));reads.push({index,categorical:sql.includes('select * from trip_weather_aggregate_categorical_policy_anchor')});
      let rows=dbs[index].prepare(sql).all().map(row=>({...row}));
      if(failure==='categorical-anchor'&&sql.startsWith('select * from trip_weather_aggregate_categorical_policy_anchor'))
        rows=rows.map(row=>({...row,maximum_units:12}));
      if(failure==='legacy-anchor'&&sql.startsWith('select * from trip_weather_aggregate_policy_anchor'))
        rows=rows.map(row=>({...row,maximum_units:12}));
      result=[{success:true,results:rows}];
    }
    return new Response(JSON.stringify({success:true,result}),{status:200});
  };
  const body=source.slice(0,source.indexOf('\nif(process.argv[1]&&pathToFileURL('))
    .replace(/^import[^\n]*\n/gm,'').replace(/^export /gm,'');
  const gatewayUrl='https://trip-study-fixture.example.workers.dev';
  let healthReads=0;
  const context={fs:filesystem,path,crypto,execFileSync:run,DatabaseSync,pathToFileURL,isDeepStrictEqual,schemaTokens,tripObservationSchemaVariant,ravScoreModelBinding,
    isPrivateStudyMonthlyExport:env=>isPrivateStudyMonthlyExport(env,Date.parse('2026-12-02T09:00:00Z')),
    exactRelativeModuleSpecifiers,verifyExistingWorkerBindings:attest,normalizeCloudflareGatewayUrl,
    PORTABLE_TRIP_R2_PROBE_BUCKET:'ravradar-turlog-restaurering-proeve',
    roundTripPortableTripSnapshot:async({snapshot,context,credentials})=>{
      assert.equal(context.bucketId,'ravradar-turlog-restaurering-proeve');
      assert.equal(context.attempt,1);
      assert.equal(credentials.accountId,account);
      assert.equal(credentials.accessKeyId,'fixture-r2-id');
      assert.equal(credentials.secretAccessKey,'fixture-r2-secret');
      events.push('portable:r2');
      return{snapshot,receipt:{ciphertextBytes:128,byteExactReadback:true,anonymousDenied:true,cleanupVerified:true}};
    },
    verifyPortableTripR2ProbeAccess:async({context,credentials})=>{
      assert.equal(context.bucketId,'ravradar-turlog-restaurering-proeve');
      assert.equal(context.attempt,1);
      assert.equal(credentials.accessKeyId,'fixture-r2-id');
      assert.equal(credentials.secretAccessKey,'fixture-r2-secret');
      events.push('portable:r2-access');
      return{privateBucketReachable:true,emptyBucketVerified:true};
    },
    verifyCloudflarePortableTripReplay:async({accountId,cloudflareToken,expectedBindings,expectedVersion,verifyRecoveryLock,archiveRoundTrip,archiveAccessCheck,d1ReadToken})=>{
      assert.equal(accountId,account);
      assert.equal(cloudflareToken,'SYNTHETIC_NOT_A_CREDENTIAL');
      assert.deepEqual(JSON.parse(JSON.stringify(expectedBindings)),config.d1_databases);
      assert.equal(expectedVersion,active);
      assert.equal(await verifyRecoveryLock(),true);
      events.push('portable:replay');
      if(archiveRoundTrip){
        assert.equal(d1ReadToken,'fixture-d1-read-token');
        const attempt=await archiveRoundTrip({synthetic:true});
        assert.equal(attempt.receipt.cleanupVerified,true);
      }else if(archiveAccessCheck){
        assert.equal(d1ReadToken,'fixture-d1-read-token');
        assert.equal((await archiveAccessCheck()).emptyBucketVerified,true);
      }else assert.equal(d1ReadToken,undefined);
      assert.equal(await verifyRecoveryLock(),true);
      return{kind:'TRIP_CURRENT_ROWS_REPLAY_VERIFIED',databases:10,observations:2,registryEntries:2,erasureMarkers:1};
    },
    waitForWorkerHealth:options=>waitForWorkerHealth({...options,retryDelaysMs:[0],fetchImpl:async(input,init)=>{
      assert.equal(input,gatewayUrl+'/health');
      assert.equal(init.body,undefined);
      healthReads+=1;
      events.push('worker:health');
      const held=failure==='worker-restore-held'||(failure==='worker-held-after-maintenance'&&healthReads>=2);
      return Response.json({ ok:true, contract_version:'4.0.311', shards:10, storage_schema_version:1,
        ...((initialCurrentModel||active===nextVersion)&&failure!=='refresh-model-readback'?{model_bundle_sha256:ravScoreModelBinding().modelBundleSha256}:{}),
        idempotency_registry_schema_version:2, owner_erasure_tombstone_schema_version:1, trip_export_version:1,
        ...(held?{restore_hold:true}:{}) });
    }}),
    deployTripWorker:async()=>{events.push('worker:deploy');active=nextVersion;activeFlag=JSON.parse(files.get(configPath)).vars.TRIP_AGGREGATE_ENABLED;workerOff=activeFlag==='false';
      return{terminationConfirmed:failure!=='enable-process-unknown',stdout:'Current Version ID: '+nextVersion+'\n'};},
    readTripForecastWitnessState:async options=>{
      const {readTripForecastWitnessState}=await import('./lib/trip-storage-edge-readiness.mjs');
      let probes=0;
      return readTripForecastWitnessState({...options,fetchImpl:async(input,init)=>{
        const url=new URL(input);
        assert.equal(url.origin,edgeUrl);assert.equal(url.pathname,'/functions/v1/trip-log');
        assert.equal(init.method,'OPTIONS');assert.equal(init.redirect,'error');
        events.push('edge:witness-precheck');
        const headers={'access-control-allow-origin':'https://ravradar.dk','x-ravradar-trip-contract-version':'4.0.311',
          'x-ravradar-trip-storage-mode':'d1','x-ravradar-trip-export-version':'1'};
        const capability=failure==='witness-legacy-then-on'&&probes++>0?'v1-enabled':witnessEdge;
        if(capability!==null)headers['x-ravradar-trip-forecast-witness']=capability;
        return new Response(null,{status:204,headers});
      }});
    },
    waitForTripStorageEdgeReadiness:async options=>{
      if(!options.expectedForecastWitness)return{ok:true};
      events.push('edge:witness-readback');
      const {waitForTripStorageEdgeReadiness}=await import('./lib/trip-storage-edge-readiness.mjs');
      return waitForTripStorageEdgeReadiness({...options,retryDelaysMs:[0,0],fetchImpl:async(input,init)=>{
        const url=new URL(input);
        assert.equal(url.origin,edgeUrl);
        assert.equal(init.method,'OPTIONS');
        const submit=url.pathname.endsWith('/submit-observation');
        const headers={'access-control-allow-origin':'https://ravradar.dk','x-ravradar-trip-contract-version':'4.0.311',
          'x-ravradar-trip-storage-mode':'d1'};
        if(!submit){
          headers['x-ravradar-trip-export-version']='1';
          if(failure!=='witness-edge-missing')headers['x-ravradar-trip-forecast-witness']=
            failure==='witness-edge-enabled'?'v1-enabled':witnessEdge;
        }
        return new Response(null,{status:204,headers});
      }});
    },boundedFetch:transport,
    process:{platform:'linux',on(){},off(){},env:{GITHUB_EVENT_NAME:eventName,PRIVATE_STUDY_EVENT_SCHEDULE:eventSchedule,GITHUB_WORKFLOW:'Private RavRadar trip weather study',
      GITHUB_REF:'refs/heads/main',GITHUB_RUN_ATTEMPT:'1',GITHUB_RUN_ID:'123',GITHUB_SHA:head,
      GITHUB_JOB:'private-study-export',PRIVATE_STUDY_MONTHLY_PERIOD:'2026-12',
      SUPABASE_PROJECT_ID:supabaseProject,SUPABASE_URL:edgeUrl,SUPABASE_ACCESS_TOKEN:'SYNTHETIC_NOT_A_CREDENTIAL',
      SUPABASE_PUBLISHABLE_KEY:'synthetic-publishable',TRIP_STORAGE_OPERATION:'existing-private-study-upgrade',TRIP_STORAGE_PRIVATE_STUDY:'1',
      TRIP_PRIVATE_STUDY_MODE:mode,TRIP_PRIVATE_STUDY_APPLY_ALLOWED:allow004,TRIP_PRIVATE_STUDY_JOBS_APPLY_ALLOWED:allow005,
      TRIP_PRIVATE_STUDY_JOB_BINDING_APPLY_ALLOWED:allow006,TRIP_PRIVATE_STUDY_CATEGORICAL_APPLY_ALLOWED:allow007,
      TRIP_PRIVATE_STUDY_ENABLE_CONFIRMATION:confirmation,TRIP_PRIVATE_STUDY_PRIVACY_QUALIFIED:callerPrivacyBoolean,
      CLOUDFLARE_ACCOUNT_ID:account,CLOUDFLARE_API_TOKEN:'SYNTHETIC_NOT_A_CREDENTIAL',CLOUDFLARE_TRIP_GATEWAY_URL:gatewayUrl,...envOverrides}},
    Buffer,AbortController,setTimeout,clearTimeout,console};
  const realm=vm.createContext(context),decodeRows=vm.runInContext('value=>JSON.parse(value)',realm);
  // node:sqlite is a host-native injection. Recreate its JSON result arrays in
  // the controller realm, exactly as normal same-realm SQLite/JSON do, keeping
  // the product's actual isDeepStrictEqual unchanged.
  realm.DatabaseSync=class{
    constructor(...args){this.database=new DatabaseSync(...args);}
    exec(sql){this.database.exec(sql);}
    prepare(sql){const statement=this.database.prepare(sql);return{all:(...args)=>decodeRows(JSON.stringify(statement.all(...args)))};}
    close(){this.database.close();}
  };
  const invoke=vm.runInContext(body+'\ndeployPrivateTripStudy;',realm);
  return{invoke,events,writes,reads,files,dbs,unexpected,metadataReads,secretWrites,close:()=>dbs.forEach(db=>db.close())};
}

test('private-study007: normal read-only plan inspects all ten and sends no DDL or Worker write',async()=>{
  const fx=controllerFixture({mode:'plan'});try{
    const out=await fx.invoke();assert.equal(out.state,'EXACT_004_005_006');assert.equal(out.operation,'READ_ONLY_PLAN');
    assert.equal(out.originalJobBindingReady,true);assert.equal(out.categoricalPolicyReady,false);
    assert.equal(out.schemaApplied,false);assert.equal(out.workerUpdated,false);assert.equal(fx.writes.length,0);
    assert.equal(out.aggregateOffAttested,true);assert(fx.events.includes('attest:OFF'));
    assert(!fx.events.some(event=>event.startsWith('supabase:')));
    assert.equal(fx.events.filter(x=>x==='worker:deploy').length,0);
    assert.deepEqual([...new Set(fx.reads.map(row=>row.index))],[0,1,2,3,4,5,6,7,8,9]);
  }finally{fx.close();}
  const missing=controllerFixture({mode:'plan',failure:'plan-off-binding-missing'});try{
    const out=await missing.invoke();assert.equal(out.aggregateOffAttested,false);noFixtureGap(missing);
    assert.equal(missing.writes.length,0);
    assert(!missing.events.some(event=>event.startsWith('supabase:')||event==='worker:deploy'));
  }finally{missing.close();}
  const drift=controllerFixture({mode:'plan',failure:'plan-off-binding-drift'});try{
    await assert.rejects(drift.invoke(),error=>error.stage==='READ_ONLY_PLAN_WORKER_OFF');noFixtureGap(drift);
    assert.equal(drift.writes.length,0);
    assert(!drift.events.some(event=>event.startsWith('supabase:')||event==='worker:deploy'));
  }finally{drift.close();}
});

test('the scoped R2 rehearsal is manual, read-only for D1, and receives only its dedicated key',async()=>{
  const envOverrides={TRIP_PRIVATE_STUDY_VERIFY_PORTABLE_RECOVERY:'true',TRIP_PRIVATE_STUDY_VERIFY_R2_RECOVERY:'true',
    TRIP_PORTABLE_R2_ACCESS_KEY_ID:'fixture-r2-id',TRIP_PORTABLE_R2_SECRET_ACCESS_KEY:'fixture-r2-secret',
    CLOUDFLARE_AUDIT_API_TOKEN:'fixture-d1-read-token'};
  const allowed=controllerFixture({mode:'plan',allow007:'false',envOverrides});
  try{
    await allowed.invoke();
    assert.deepEqual(allowed.events.filter(x=>x.startsWith('portable:')),['portable:replay','portable:r2']);
    assert.equal(allowed.writes.length,0);
    assert(!allowed.events.some(x=>x==='worker:deploy'||x.startsWith('supabase:')));
  }finally{allowed.close();}

  const readOnly=controllerFixture({mode:'plan',allow007:'false',envOverrides:{...envOverrides,
    TRIP_PRIVATE_STUDY_VERIFY_R2_RECOVERY:'false',TRIP_PRIVATE_STUDY_VERIFY_R2_PROBE_ACCESS:'true'}});
  try{
    await readOnly.invoke();
    assert.deepEqual(readOnly.events.filter(x=>x.startsWith('portable:')),['portable:replay','portable:r2-access']);
    assert.equal(readOnly.writes.length,0);
    assert(!readOnly.events.some(x=>x==='worker:deploy'||x.startsWith('supabase:')));
  }finally{readOnly.close();}

  for(const override of [{TRIP_PRIVATE_STUDY_VERIFY_PORTABLE_RECOVERY:'false'},
    {TRIP_PORTABLE_R2_ACCESS_KEY_ID:''},{CLOUDFLARE_AUDIT_API_TOKEN:''},
    {TRIP_PRIVATE_STUDY_VERIFY_R2_PROBE_ACCESS:'true'}]){
    const refused=controllerFixture({mode:'plan',allow007:'false',envOverrides:{...envOverrides,...override}});
    try{
      await assert.rejects(refused.invoke(),error=>error.stage==='AUTHORITY');
      assert.deepEqual(refused.events,[]);
    }finally{refused.close();}
  }
});

test('portable recovery replays current trips only in the manual locked plan with all apply flags off',async()=>{
  const options={mode:'plan',allow007:'false',envOverrides:{TRIP_PRIVATE_STUDY_VERIFY_PORTABLE_RECOVERY:'true'}};
  const fx=controllerFixture(options);
  try{
    assert.deepEqual(await fx.invoke(),{kind:'TRIP_CURRENT_ROWS_REPLAY_VERIFIED',databases:10,
      observations:2,registryEntries:2,erasureMarkers:1});
    assert.deepEqual(fx.events.filter(event=>event==='worker:health'||event.startsWith('portable:')),
      ['worker:health','portable:replay','worker:health']);
    assert.equal(fx.writes.length,0);assert.equal(fx.reads.length,0);
    assert(!fx.events.some(event=>event==='worker:deploy'||event.startsWith('supabase:')||event.startsWith('sleep:')));
    noFixtureGap(fx);
  }finally{fx.close();}

  for(const overrides of [{mode:'deliver'},{mode:'enable'},{allow004:'true'},{allow005:'true'},
    {allow006:'true'},{allow007:'true'},{eventName:'schedule',eventSchedule:'47 6 1-2 * *'}]){
    const refused=controllerFixture({...options,...overrides});
    try{
      await assert.rejects(refused.invoke(),error=>error.stage==='AUTHORITY');
      assert.deepEqual(refused.events,[]);
    }finally{refused.close();}
  }
});

test('the separate R2 restore runner has no live database or deploy credentials',()=>{
  const source=fs.readFileSync(new URL('../.github/workflows/private-trip-weather-study.yml',import.meta.url),'utf8');
  const restore=source.slice(source.indexOf('  portable-r2-restore:'),source.indexOf('  private-study-export:'));
  assert.match(restore,/needs: validate-operation/);
  assert.match(restore,/if: github\.event_name == 'workflow_dispatch' && inputs\.operation == 'plan' && inputs\.r2_restore_capture_run != ''/);
  assert.match(restore,/group: ravradar-trip-storage-production/);
  assert.match(restore,/run: node scripts\/restore-portable-trip-r2-probe\.mjs/);
  assert.deepEqual([...restore.matchAll(/secrets\.([A-Z0-9_]+)/g)].map(match=>match[1]).sort(),[
    'CLOUDFLARE_ACCOUNT_ID','TRIP_PORTABLE_R2_ACCESS_KEY_ID','TRIP_PORTABLE_R2_ARCHIVE_KEY','TRIP_PORTABLE_R2_SECRET_ACCESS_KEY',
  ]);
});

test('private-study007: normal deliver uses exact OFF-before-maintenance, one control0 write and full46 readbacks',async()=>{
  const fx=controllerFixture();try{
    const out=await fx.invoke();assert.equal(out.categoricalDdlApplied,true);assert.equal(out.categoricalPolicyReady,true);
    assert.equal(out.originalJobBindingReady,true);assert.equal(out.publicStatisticsActivated,false);assert.equal(out.reportExported,false);
    assert.equal(out.storageMode,'d1');assert.equal(fx.writes.length,1);assert.equal(fx.writes[0].index,0);
    assert(fx.events.indexOf('attest:OFF')<fx.events.indexOf('supabase:secrets'));
    assert(fx.events.indexOf('file:ravradar-private-trip-study-categorical-apply-intent.json')<fx.events.indexOf('ddl:007'));
    assert(fx.events.indexOf('ddl:007')<fx.events.indexOf('worker:deploy'));
    assert.equal(fx.events.filter(x=>x==='worker:deploy').length,1);
    assert(fx.reads.filter(row=>row.categorical).length>=4);
    assert.equal(classifyPrivateTripStudySchema(model,fx.dbs.map(metadata)).state,'EXACT_004_005_006_007');
    for(const db of fx.dbs){assert.equal(db.prepare('select count(*) n from trip_observations').get().n,0);}
  }finally{fx.close();}
});

test('private-study007: exact installed reentry never repeats007 and stays OFF',async()=>{
  const fx=controllerFixture({state:'EXACT_004_005_006_007'});try{
    const out=await fx.invoke();assert.equal(out.categoricalDdlApplied,false);assert.equal(out.categoricalPolicyReady,true);
    assert.equal(out.publicStatisticsActivated,false);assert.equal(fx.writes.length,0);
  }finally{fx.close();}
});

test('private-study007: active ON, missing006, malformed authority and changed anchors stop without writes',async()=>{
  for(const [options,stage] of [[{workerOff:false},'PRE_CATEGORICAL_WORKER_OFF'],
    [{state:'EXACT_004_005'},'006_REQUIRED_BEFORE_007'],[{allow007:'1'},'AUTHORITY'],
    [{failure:'legacy-anchor'},'POLICY_ANCHOR_CHANGED'],
    [{state:'EXACT_004_005_006_007',failure:'categorical-anchor'},'CATEGORICAL_POLICY_ANCHOR_CHANGED']]){
    const fx=controllerFixture(options);try{
      await assert.rejects(fx.invoke(),e=>e.stage===stage);assert.equal(fx.writes.length,0);
      assert.equal(fx.events.filter(x=>x==='worker:deploy').length,0);
    }finally{fx.close();}
  }
});

test('private-study007: unknown/bad/partial write stops without Worker repair, repeat or restore',async()=>{
  for(const failure of ['write-before','write-after','write-shape','partial','categorical-anchor']){
    const fx=controllerFixture({failure});try{
      await assert.rejects(fx.invoke(),e=>e.recoveryAttempted===false);
      assert.equal(fx.writes.length,1);assert.equal(fx.events.filter(x=>x==='worker:deploy').length,0);
      assert.equal(fx.events.filter(x=>x==='supabase:secrets').length,1);
      if(failure==='partial')assert.throws(()=>classifyPrivateTripStudySchema(model,fx.dbs.map(metadata)),
        e=>e.stage==='PARTIAL_OR_CHANGED_STATISTICS_SCHEMA');
      if(['write-after','write-shape'].includes(failure))
        assert.equal(classifyPrivateTripStudySchema(model,fx.dbs.map(metadata)).state,'EXACT_004_005_006_007');
    }finally{fx.close();}
  }
});

test('private-study: confirmed restore hold stops before changing Edge or writing D1',async()=>{
  for(const [failure,edgeWrites] of [['worker-restore-held',0],['worker-held-after-maintenance',1]]){
    const fx=controllerFixture({failure});
    try{
      await assert.rejects(fx.invoke(),error=>error.stage==='WORKER_RESTORE_HOLD_OR_UNKNOWN');
      noFixtureGap(fx);
      assert.equal(fx.writes.length,0);
      assert.equal(fx.events.filter(event=>event==='worker:deploy').length,0);
      assert.equal(fx.events.filter(event=>event==='supabase:secrets').length,edgeWrites);
    }finally{fx.close();}
  }
});

// The same ordinary controller fixture above; no new operator or data path.
const enabledPrivateStudyFixture=options=>controllerFixture({state:'EXACT_004_005_006_007',mode:'enable',allow007:'false',
  confirmation:'ENABLE_PRIVATE_UNISSUED_STUDY_ONLY',witnessShards:10,...options});
const noFixtureGap=fx=>assert.deepEqual(fx.unexpected,[],'a missing synthetic route must not masquerade as a product refusal');

test('private-study enable: exact007 and activeOFF update only the existing Worker with no preparation or charges',async()=>{
  const fx=enabledPrivateStudyFixture();try{
    const out=await fx.invoke();noFixtureGap(fx);
    assert.equal(out.kind,'PRIVATE_TRIP_STUDY_EXISTING_WORKER_ATTESTED');
    assert.equal(out.privateAggregationEnabled,true);assert.equal(out.reportExported,false);
    assert.equal(out.publicStatisticsActivated,false);assert.equal(out.qualificationExecuted,false);
    assert.equal(out.ddlApplied,false);assert.equal(out.jobsDdlApplied,false);
    assert.equal(out.bindingDdlApplied,false);assert.equal(out.categoricalDdlApplied,false);
    assert.equal(out.originalJobBindingReady,true);assert.equal(out.categoricalPolicyReady,true);
    assert.equal(out.forecastWitnessSchemaReady,true);assert.equal(out.forecastWitnessShards,10);
    assert.equal(out.storageMode,'d1');assert.equal(out.configAttested,true);
    assert(fx.metadataReads.some(row=>row.kind==='version'&&row.activeFlag==='true'),'ON must reach the real version metadata reader');
    assert.equal(fx.writes.length,0);assert.equal(fx.events.filter(x=>x==='worker:deploy').length,1);
    assert(fx.events.indexOf('attest:OFF')<fx.events.indexOf('supabase:secrets'));
    const deploy=fx.events.indexOf('worker:deploy');
    assert(fx.events.slice(0,deploy).filter(x=>x==='attest:OFF').length>=3,'OFF is freshly checked again immediately before the only Worker write');
    assert(fx.events.slice(deploy).filter(x=>x==='attest:ON').length>=3,'new version and active true binding must be reread through restore');
    assert.equal(fx.events.filter(x=>x==='supabase:secrets').length,2);
    assert.equal(JSON.parse(fx.files.get('/tmp/ravradar-private-trip-study-wrangler.json')).vars.TRIP_AGGREGATE_ENABLED,'true');
    assert.equal(classifyPrivateTripStudySchema(model,fx.dbs.map(metadata)).state,'EXACT_004_005_006_007');
    for(const db of fx.dbs){
      assert.equal(db.prepare('select count(*) n from trip_observations').get().n,0);
      if(db===fx.dbs[0])for(const table of ['trip_weather_aggregate_jobs','trip_weather_aggregate_releases','trip_weather_aggregate_account_charges'])
        assert.equal(db.prepare('select count(*) n from '+table).get().n,0);
    }
  }finally{fx.close();}
});

test('private-study enable: exact confirmation and four false DDL grants are required before any normal call',async()=>{
  for(const options of [{confirmation:''},{confirmation:'true',callerPrivacyBoolean:'true'},
    {confirmation:'ENABLE_PRIVATE_UNISSUED_STUDY_ONLY '},{allow004:'true'},{allow005:'true'},
    {allow006:'true'},{allow007:'true'},{allow007:'1'},{mode:'unexpected'}]){
    const fx=enabledPrivateStudyFixture(options);try{
      await assert.rejects(fx.invoke(),error=>error.stage==='AUTHORITY');noFixtureGap(fx);
      assert.deepEqual(fx.events,[]);assert.equal(fx.writes.length,0);assert.equal(fx.reads.length,0);
    }finally{fx.close();}
  }
});

test('private-study enable: incomplete007, ON, source/main and anchor refusals precede maintenance and Worker writes',async()=>{
  for(const state of ['ABSENT','EXACT','EXACT_004_005','EXACT_004_005_006']){
    const fx=enabledPrivateStudyFixture({state});try{
      await assert.rejects(fx.invoke(),error=>error.stage==='ENABLE_REQUIRES_EXACT_007');noFixtureGap(fx);
      assert.equal(fx.writes.length,0);assert.equal(fx.events.filter(x=>x==='worker:deploy'||x==='supabase:secrets').length,0);
    }finally{fx.close();}
  }
  for(const [options,stage]of[[{workerOff:false},'PRE_ENABLE_WORKER_OFF'],[{failure:'enable-source'},'SOURCE_PROOF'],
    [{witnessShards:9},'ENABLE_REQUIRES_EXACT_008'],
    [{failure:'enable-main'},'MAIN_CHANGED'],[{failure:'legacy-anchor'},'POLICY_ANCHOR_CHANGED'],
    [{failure:'categorical-anchor'},'CATEGORICAL_POLICY_ANCHOR_CHANGED']]){
    const fx=enabledPrivateStudyFixture(options);try{
      await assert.rejects(fx.invoke(),error=>error.stage===stage);noFixtureGap(fx);
      assert.equal(fx.writes.length,0);assert.equal(fx.events.filter(x=>x==='worker:deploy'||x==='supabase:secrets').length,0);
    }finally{fx.close();}
  }
});

test('private-study enable: unknown process or failed active-binding readback never retries or claims a completed restore',async()=>{
  for(const failure of ['enable-process-unknown','enable-post-binding']){
    const fx=enabledPrivateStudyFixture({failure});try{
      await assert.rejects(fx.invoke(),error=>error.stage==='WORKER_REPLACE'&&error.recoveryAttempted===false);noFixtureGap(fx);
      assert.equal(fx.writes.length,0);assert.equal(fx.events.filter(x=>x==='worker:deploy').length,1);
      assert.equal(fx.events.filter(x=>x==='supabase:secrets').length,1);
    }finally{fx.close();}
  }
});

const refreshFixture=options=>enabledPrivateStudyFixture({mode:'refresh',confirmation:'REFRESH_PRIVATE_UNISSUED_STUDY_ONLY',workerOff:false,...options});
test('private-study refresh: already ON, current executable and unchanged schema or no-op',async()=>{
  for(const initialCurrentModel of [false,true]){
    const fx=refreshFixture({initialCurrentModel});try{
      const out=await fx.invoke();noFixtureGap(fx);
      assert.equal(out.kind,initialCurrentModel?'PRIVATE_TRIP_STUDY_WORKER_ALREADY_CURRENT':'PRIVATE_TRIP_STUDY_WORKER_REFRESHED');
      assert.equal(out.modelBundleSha256,ravScoreModelBinding().modelBundleSha256);
      assert.equal(out.workerUpdated,!initialCurrentModel);
      assert.equal(out.privateAggregationEnabled,true);assert.equal(out.publicStatisticsActivated,false);
      assert.equal(out.reportExported,false);assert.equal(out.ddlApplied,false);assert.equal(fx.writes.length,0);
      assert.equal(fx.events.filter(x=>x==='worker:deploy').length,initialCurrentModel?0:1);
      assert.equal(fx.events.filter(x=>x==='supabase:secrets').length,initialCurrentModel?0:2);
      if(!initialCurrentModel){
        assert.equal(out.previousWorkerVersionId,'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
        assert.equal(JSON.parse(fx.files.get('/tmp/ravradar-private-trip-study-wrangler.json')).vars.TRIP_AGGREGATE_ENABLED,'true');
        assert(fx.events.slice(0,fx.events.indexOf('worker:deploy')).filter(x=>x==='attest:ON').length>=3);
      }
      assert.equal(classifyPrivateTripStudySchema(model,fx.dbs.map(metadata)).state,'EXACT_004_005_006_007');
    }finally{fx.close();}
  }
});
test('private-study refresh refuses OFF, schema/confirmation changes and stale post-deploy health',async()=>{
  for(const [options,stage]of[[{workerOff:true},'PRE_REFRESH_WORKER_ON'],[{state:'EXACT_004_005_006'},'ENABLE_REQUIRES_EXACT_007'],
    [{witnessShards:9},'ENABLE_REQUIRES_EXACT_008'],[{confirmation:''},'AUTHORITY'],[{allow007:'true'},'AUTHORITY']]){
    const fx=refreshFixture(options);try{
      await assert.rejects(fx.invoke(),error=>error.stage===stage);noFixtureGap(fx);
      assert.equal(fx.writes.length,0);assert(!fx.events.includes('worker:deploy'));assert(!fx.events.includes('supabase:secrets'));
    }finally{fx.close();}
  }
  const fx=refreshFixture({failure:'refresh-model-readback'});try{
    await assert.rejects(fx.invoke(),error=>error.stage==='WORKER_MODEL_BINDING_READBACK');noFixtureGap(fx);
    assert.equal(fx.events.filter(x=>x==='worker:deploy').length,1);
    assert.equal(fx.events.filter(x=>x==='supabase:secrets').length,1);assert.equal(fx.writes.length,0);
  }finally{fx.close();}
});

test('private-study enable: existing plan and deliver remain defaultOFF and a later ordinary deliver can close enabled routes',async()=>{
  for(const mode of ['plan','deliver']){
    const fx=enabledPrivateStudyFixture({mode,confirmation:'',workerOff:false});try{
      const out=await fx.invoke();noFixtureGap(fx);assert.equal(fx.writes.length,0);
      assert.equal(JSON.parse(fx.files.get('/tmp/ravradar-private-trip-study-wrangler.json')).vars.TRIP_AGGREGATE_ENABLED,'false');
      if(mode==='plan'){assert.equal(out.operation,'READ_ONLY_PLAN');assert.equal(out.aggregateOffAttested,false);assert.equal(fx.events.filter(x=>x==='worker:deploy').length,0);assert(!fx.events.some(event=>event.startsWith('supabase:')));}
      else{assert.equal(out.publicStatisticsActivated,false);assert.equal(out.reportExported,false);
        assert.equal(fx.events.filter(x=>x==='worker:deploy').length,1);assert(fx.events.includes('attest:OFF'));
        assert(fx.metadataReads.some(row=>row.kind==='version'&&row.activeFlag==='true'),'known ON is read before the existing OFF update');
        assert(fx.metadataReads.some(row=>row.kind==='version'&&row.activeFlag==='false'),'new OFF is read by the actual verifier');}
    }finally{fx.close();}
  }
});

test('private-study enable: raw workflow and controller are exact additive successors before the unchanged old oracles',()=>{
  const review=JSON.parse(fs.readFileSync('scripts/lib/private-trip-study-categorical-review.json','utf8'));
  const actualWorkflow=fs.readFileSync('.github/workflows/private-trip-weather-study.yml','utf8').replaceAll('\r\n','\n');
  const workflow=reviewedFrozenReplayWorkflow(readHistoricalPrivateStudySources().workflow);
  const setupCondition=actualWorkflow.match(/      - uses: supabase\/setup-cli@3c2f5e2ae34c34e428e8e206e2c4d21fa2d20fbf\n(        if: [^\n]+)\n/)?.[1];
  assert.ok(setupCondition);
  assert.match(actualWorkflow,/options: \[plan, deliver, export, enable, refresh, witness-on, witness-off\]/);
  assert.ok(actualWorkflow.includes('refresh) test "$PRIVATE_STUDY_ENABLE_CONFIRMATION" = REFRESH_PRIVATE_UNISSUED_STUDY_ONLY ;;'));
  for(const [operation,decision] of [['witness-on','ON'],['witness-off','OFF']]){
    assert.ok(actualWorkflow.includes(`${operation}) test "$PRIVATE_STUDY_ENABLE_CONFIRMATION" = SET_PRIVATE_FORECAST_WITNESS_${decision} ;;`));
  }
  const upgradeJob=actualWorkflow.slice(actualWorkflow.indexOf('  private-study-upgrade:'),actualWorkflow.indexOf('  private-study-export:'));
  assert.match(upgradeJob,/^    if: .*inputs\.operation == 'witness-on'.*inputs\.operation == 'witness-off'/m);
  for(const operation of ['plan','deliver','enable','refresh','export','witness-on','witness-off']){
    const expression=setupCondition.trim().slice('if: '.length).split(' || ');
    assert.equal(expression.some(term=>term==="inputs.operation == '"+operation+"'"),['deliver','enable','refresh','witness-on','witness-off'].includes(operation));
  }
  const setupDrift=actualWorkflow.replace(setupCondition,"        if: inputs.operation == 'plan'");
  assert.equal(reviewedFrozenReplayWorkflow(setupDrift),setupDrift);
  const inverse=(raw,layer)=>{
    assert.equal(sha(raw),layer.afterSha256);
    for(const edit of [...layer.edits].reverse()){
      assert.equal(raw.split(edit.after).length,2);raw=raw.replace(edit.after,()=>edit.before);
    }
    assert.equal(sha(raw),layer.beforeSha256);return raw;
  };
  assert.equal(review.afterSha256,'18f6526742667dc0c40a41e2ff2985c1c1ce431d5ceb5c0c349b88de988a7a0f');
  assert.equal(review.workflow.sourceProofReadPermission.afterSha256,'93d713d717eef8f4541e347ef8860555eb8b8948176c6ce2f9d492c3915f7255');
  const oldController=inverse(inverse(readHistoricalPrivateStudySources().controller,review.planOffSuccessor),review.enableSuccessor),oldWorkflow=inverse(workflow,review.workflow.enableSuccessor);
  assert.equal(sha(oldController),review.afterSha256);
  assert.equal(sha(oldWorkflow),review.workflow.sourceProofReadPermission.afterSha256);
  assert.equal(workflow.slice(workflow.indexOf('  private-study-export:')),oldWorkflow.slice(oldWorkflow.indexOf('  private-study-export:')));
  assert.deepEqual(workflow.match(/^  [a-z][a-z-]+:\n/gm),oldWorkflow.match(/^  [a-z][a-z-]+:\n/gm),'no job, runner or permission surface is added');
  assert.match(workflow,/default: plan/);assert.match(workflow,/options: \[plan, deliver, export, enable\]/);
  assert.match(workflow,/enable_confirmation:\n[^\n]+\n        type: string\n        default: ''/);
  assert.match(workflow,/enable\) test "\$PRIVATE_STUDY_ENABLE_CONFIRMATION" = ENABLE_PRIVATE_UNISSUED_STUDY_ONLY ;;/);
  assert.match(workflow,/TRIP_PRIVATE_STUDY_ENABLE_CONFIRMATION: \$\{\{ inputs\.enable_confirmation \}\}/);
  assert.match(source,/const VARS=Object\.freeze\(\{TRIP_AGGREGATE_ENABLED:'false'\}\)/);
  assert.doesNotMatch(source,/privacyQualified:true|hostedFreeQualified:true|readTripWeatherAggregate|publishPrivateTripStudyAdmin/);
  for(const mutation of [source+'\n',source.replace("const ENABLE_CONFIRMATION='ENABLE_PRIVATE_UNISSUED_STUDY_ONLY'","const ENABLE_CONFIRMATION='true'")])
    assert.throws(()=>inverse(mutation,review.planOffSuccessor));
  for(const mutation of [workflow+'\n',workflow.replace('default: plan','default: enable'),workflow.replace("inputs.allow_007 && 'true' || 'false'",'true')])
    assert.throws(()=>inverse(mutation,review.workflow.enableSuccessor));
});


test('private-study monthly plan proves actual OFF or ON with no DDL or mutation',async()=>{
  for(const workerOff of [true,false]){
    const fx=controllerFixture({state:'EXACT_004_005_006_007',mode:'plan',allow007:'false',workerOff,
      eventName:workerOff?'workflow_run':'schedule',eventSchedule:workerOff?'':privateStudyCron});
    try{
      const out=await fx.invoke();
      assert.equal(out.operation,'READ_ONLY_PLAN');assert.equal(out.privateAggregationEnabled,!workerOff);
      assert.equal(out.aggregateOffAttested,workerOff);assert.equal(out.schemaApplied,false);assert.equal(out.workerUpdated,false);
      assert(fx.events.filter(x=>x===(workerOff?'attest:OFF':'attest:ON')).length>=2);
      assert.equal(fx.writes.length,0);assert(!fx.events.some(x=>x==='worker:deploy'||x.startsWith('supabase:')||x.startsWith('sleep:')));
      for(const table of ['trip_weather_aggregate_releases','trip_weather_aggregate_account_charges'])
        assert.equal(fx.dbs[0].prepare('select count(*) n from '+table).get().n,0);
      noFixtureGap(fx);
    }finally{fx.close();}
  }
});

test('private-study monthly plan rejects unknown flag, bad authority and incomplete ON without writes',async()=>{
  const valid={state:'EXACT_004_005_006_007',mode:'plan',allow007:'false',eventName:'schedule',eventSchedule:'47 6 1-2 * *'};
  for(const change of [
    {eventSchedule:'48 6 1-2 * *'},{mode:'enable'}, {allow007:'true'}, {eventName:'workflow_dispatch'},
    {envOverrides:{GITHUB_RUN_ATTEMPT:'2'}}, {envOverrides:{PRIVATE_STUDY_MONTHLY_PERIOD:'2026-11'}},
    {failure:'plan-off-binding-missing'},{failure:'plan-off-binding-drift'},
    {failure:'monthly-unknown-flag'}, {state:'EXACT_004_005_006',workerOff:false},
  ]){
    const fx=controllerFixture({...valid,...change});try{
      await assert.rejects(fx.invoke());assert.equal(fx.writes.length,0);
      assert(!fx.events.some(x=>x==='worker:deploy'||x.startsWith('supabase:')||x.startsWith('sleep:')));
      noFixtureGap(fx);
    }finally{fx.close();}
  }
});

const witnessFixture = options => controllerFixture({state:'EXACT_004_005_006_007',allow007:'false',
  envOverrides:{TRIP_PRIVATE_STUDY_FORECAST_WITNESS_APPLY_ALLOWED:'true'},...options});
const witnessInstalledIn = db => tripObservationSchemaVariant(db.prepare(
  "select sql from sqlite_master where type='table' and name='trip_observations'",
).get().sql) === 'forecast-witness';

test('private-study008: ordinary delivery preserves original trips and reads back all ten columns before restarting the Worker',async()=>{
  const fx=witnessFixture({witnessEdge:null});try{
    fx.dbs[0].prepare(`insert into trip_observations
      (owner_subject, owner_kind, client_observation_id, observed_at, submitted_at, payload_json, payload_sha256, source)
      values (?, 'user', ?, ?, ?, ?, ?, 'live')`).run(
        'usr_v1_'+'a'.repeat(43), '10000000-0000-4000-8000-000000000000',
        '2026-11-20T00:00:00.000Z', '2026-11-20T00:00:00.000Z', '{}', 'b'.repeat(64),
      );
    const before=fx.dbs[0].prepare('select payload_json,payload_sha256 from trip_observations').get();
    const out=await fx.invoke();noFixtureGap(fx);
    assert.equal(out.forecastWitnessSchemaReady,true);assert.equal(out.forecastWitnessShards,10);
    assert.equal(out.publicStatisticsActivated,false);assert.equal(out.reportExported,false);
    assert.deepEqual(fx.writes.map(row=>row.index),[0,1,2,3,4,5,6,7,8,9]);
    assert(fx.events.indexOf('attest:OFF')<fx.events.indexOf('supabase:secrets'));
    assert.equal(fx.events.filter(event=>event==='edge:witness-precheck').length,2);
    assert(fx.events.lastIndexOf('edge:witness-precheck')<fx.events.indexOf('supabase:secrets'));
    assert.deepEqual(fx.secretWrites,[false]);
    assert(fx.events.lastIndexOf('ddl:008')<fx.events.indexOf('worker:deploy'));
    assert(fx.events.lastIndexOf('supabase:secrets')<fx.events.indexOf('supabase:functions'));
    assert(fx.events.indexOf('supabase:functions')<fx.events.indexOf('edge:witness-readback'));
    assert.equal(out.forecastWitnessEdgeOff,true);
    assert(fx.dbs.every(witnessInstalledIn));
    const row=fx.dbs[0].prepare('select payload_json,payload_sha256,forecast_witness from trip_observations').get();
    assert.deepEqual({...row},{...before,forecast_witness:null});
  }finally{fx.close();}
});

const legacyOffWorker='c423bc7f-b868-4e6a-80dc-3e2e6f7a2174';
test('private-study008: verified historical Worker with the unset flag transitions to an explicit OFF replacement',async()=>{
  const fx=witnessFixture({initialVersion:legacyOffWorker,initialAggregateUnset:true,witnessEdge:null});try{
    const result=await fx.invoke();
    assert.equal(result.forecastWitnessEdgeOff,true);
    assert(result.workerVersionId!==legacyOffWorker);
    assert.deepEqual(fx.secretWrites,[false]);
    assert.equal(fx.writes.length,10);
    assert(fx.events.lastIndexOf('attest:OFF')>fx.events.indexOf('worker:deploy'));
    noFixtureGap(fx);
  }finally{fx.close();}
});

test('private-study008: missing prerequisite, live ON and unknown state refuse all writes',async()=>{
  for(const [options,stage] of [
    [{state:'EXACT_004_005_006'},'TRIP_WITNESS_REQUIRES_EXACT_007'],
    [{allow007:'true'},'AUTHORITY'],
    [{initialAggregateUnset:true},'TRIP_WITNESS_WORKER_OFF'],
    [{initialVersion:legacyOffWorker,workerOff:false},'TRIP_WITNESS_WORKER_OFF'],
    [{witnessEdge:'v1-enabled',witnessShards:10},'FORECAST_WITNESS_EDGE_ALREADY_ENABLED'],
    [{witnessEdge:null,failure:'witness-legacy-then-on'},'FORECAST_WITNESS_EDGE_ALREADY_ENABLED'],
    [{witnessEdge:'legacy'},'FORECAST_WITNESS_EDGE_PRECHECK'],
  ]){
    const fx=witnessFixture(options);try{
      await assert.rejects(fx.invoke(),error=>error.stage===stage);
      assert.equal(fx.writes.length,0);
      assert(!fx.events.some(event=>['supabase:secrets','worker:deploy','supabase:functions'].includes(event)));
      noFixtureGap(fx);
    }finally{fx.close();}
  }
});

test('private-study008: unknown initial legacy OFF write stops before maintenance, schema and executables',async()=>{
  const fx=witnessFixture({witnessEdge:null,failure:'witness-initial-off-unknown'});try{
    await assert.rejects(fx.invoke(),error=>error.stage==='FORECAST_WITNESS_INITIAL_OFF_WRITE_OUTCOME_UNKNOWN'
      &&error.recoveryAttempted===false);
    assert.deepEqual(fx.secretWrites,[false]);
    assert.equal(fx.events.filter(event=>event==='supabase:secrets').length,1);
    assert.equal(fx.writes.length,0);
    assert(!fx.events.some(event=>['sleep:20','worker:deploy','supabase:functions'].includes(event)));
    noFixtureGap(fx);
  }finally{fx.close();}
});

test('private-study008: unknown outcome stops the writer and a later delivery skips the already verified columns',async()=>{
  const fx=witnessFixture({failure:'witness-write-after'});try{
    await assert.rejects(fx.invoke(),e=>e.stage==='TRIP_WITNESS_APPLY_OUTCOME_UNKNOWN'&&e.recoveryAttempted===false);
    assert.deepEqual(fx.writes.map(row=>row.index),[0,1,2,3,4]);
    assert.equal(fx.events.filter(event=>event==='worker:deploy').length,0);
    assert.equal(fx.dbs.filter(witnessInstalledIn).length,5);
  }finally{fx.close();}
  const continuation=witnessFixture({witnessShards:5});try{
    const out=await continuation.invoke();noFixtureGap(continuation);
    assert.equal(out.forecastWitnessShards,10);
    assert.deepEqual(continuation.writes.map(row=>row.index),[5,6,7,8,9]);
  }finally{continuation.close();}
});
test('private-study008: unknown Edge outcome or absent OFF readback never repeats a deployment',async()=>{
  for(const failure of ['witness-edge-deploy','witness-edge-missing','witness-edge-enabled']){
    const fx=witnessFixture({failure,witnessShards:10});try{
      const stage=failure==='witness-edge-deploy'?'FORECAST_WITNESS_EDGE_DEPLOY':'FORECAST_WITNESS_EDGE_OFF_READBACK';
      await assert.rejects(fx.invoke(),e=>e.stage===stage&&e.recoveryAttempted===false);
      assert.equal(fx.writes.length,0);
      assert.equal(fx.events.filter(event=>event==='worker:deploy').length,1);
      assert.equal(fx.events.filter(event=>event==='supabase:functions').length,1);
      assert.equal(fx.events.filter(event=>event==='supabase:secrets').length,2,'D1 routes have been reopened');
      noFixtureGap(fx);
    }finally{fx.close();}
  }
});

function witnessToggleFixture(mode, options={}){
  const confirmation=mode==='witness-on'?'SET_PRIVATE_FORECAST_WITNESS_ON':'SET_PRIVATE_FORECAST_WITNESS_OFF';
  const witnessEdge=mode==='witness-on'?'v1-off':'v1-enabled';
  return controllerFixture({state:'EXACT_004_005_006_007',witnessShards:10,allow007:'false',mode,
    confirmation,witnessEdge,...options});
}

test('private-study witness toggle: normal ON/OFF and existing state only touch the fixed feature variable',async()=>{
  for(const [mode,enabled,target] of [['witness-on',true,'v1-enabled'],['witness-off',false,'v1-off']]){
    for(const same of [false,true]){
      const fx=witnessToggleFixture(mode,same?{witnessEdge:target}:{});
      try{
        const out=await fx.invoke();noFixtureGap(fx);
        assert.equal(out.kind,'PRIVATE_TRIP_FORECAST_WITNESS_ATTESTED');
        assert.equal(out.forecastWitnessEdgeState,target);
        assert.equal(out.featureVariableUpdated,!same);
        assert.equal(out.forecastWitnessShards,10);
        assert.equal(out.aggregateOffAttested,true);
        assert.equal(out.reportExported,false);
        assert.equal(out.publicStatisticsActivated,false);
        assert.deepEqual(fx.secretWrites,same?[]:[enabled]);
        assert.equal(fx.writes.length,0);
        assert.equal(fx.events.filter(x=>x==='attest:OFF').length,2);
        assert(!fx.events.some(x=>['supabase:functions','sleep:20','worker:deploy'].includes(x)));
      }finally{fx.close();}
    }
  }
});

test('private-study witness toggle: unresolved write/readback fails without retry, Worker deployment or a delivery receipt',async()=>{
  for(const [failure,stage] of [['witness-toggle-unknown','FORECAST_WITNESS_WRITE_OUTCOME_UNKNOWN'],
    ['witness-toggle-stale','FORECAST_WITNESS_EDGE_READBACK']]){
    const fx=witnessToggleFixture('witness-on',{failure});
    try{
      await assert.rejects(fx.invoke(),error=>error.stage===stage&&error.recoveryAttempted===false);
      noFixtureGap(fx);assert.deepEqual(fx.secretWrites,[true]);
      assert.equal(fx.writes.length,0);
      assert(!fx.events.some(x=>['supabase:functions','worker:deploy'].includes(x)));
    }finally{fx.close();}
  }
});

test('private-study witness toggle: no write under invalid authority, absent schema, unverified Edge or Worker not OFF',async()=>{
  for(const [options,stage] of [
    [{confirmation:''},'AUTHORITY'],
    [{confirmation:'SET_PRIVATE_FORECAST_WITNESS_OFF'},'AUTHORITY'],
    [{eventName:'schedule',eventSchedule:'47 6 1-2 * *'},'AUTHORITY'],
    [{envOverrides:{GITHUB_RUN_ATTEMPT:'2'}},'AUTHORITY'],
    [{failure:'enable-main'},'MAIN_CHANGED'],
    [{failure:'enable-source'},'SOURCE_PROOF'],
    [{allow007:'true'},'AUTHORITY'],
    [{envOverrides:{TRIP_PRIVATE_STUDY_FORECAST_WITNESS_APPLY_ALLOWED:'true'}},'AUTHORITY'],
    [{state:'EXACT_004_005_006'},'SCHEMA_READBACK'],
    [{witnessShards:9},'TRIP_WITNESS_SCHEMA_INCOMPLETE'],
    [{envOverrides:{SUPABASE_URL:'https://other.supabase.co'}},'FORECAST_WITNESS_EDGE_PROJECT'],
    [{envOverrides:{SUPABASE_ACCESS_TOKEN:''}},'FORECAST_WITNESS_EDGE_PROJECT'],
    [{failure:'witness-edge-missing'},'FORECAST_WITNESS_EDGE_PRECHECK'],
    [{failure:'worker-restore-held'},'WORKER_RESTORE_HOLD_OR_UNKNOWN'],
    [{workerOff:false},'FORECAST_WITNESS_WORKER_OFF'],
  ]){
    const fx=witnessToggleFixture('witness-on',options);
    try{
      await assert.rejects(fx.invoke(),error=>error.stage===stage);
      noFixtureGap(fx);assert.equal(fx.secretWrites.length,0);assert.equal(fx.writes.length,0);
    }finally{fx.close();}
  }
});
