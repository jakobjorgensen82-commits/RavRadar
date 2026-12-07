import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {decideSourceGate,SOURCE_GATE_CONTRACT,PULL_REQUEST_SOURCE_JOB,
  PULL_REQUEST_SOURCE_WORKFLOW,PULL_REQUEST_SOURCE_STEPS} from './lib/weather-source-gate.mjs';
import {sourceTreeContentSha256,sourceTreeProofArtifactName} from './lib/source-tree-content.mjs';
import {assertReleaseContractMetadata} from './lib/release-contract-metadata.mjs';
import {verifyAssistantPublic591SuccessorPhaseReceipt,verifyAssistantPublic591V2PhaseReceipt,
  verifyAssistantPublic591Metadata,ASSISTANT_PUBLIC591_SUCCESSOR_PHASE_KIND,
  ASSISTANT_PUBLIC591_V2_KIND,INSTALLED593_ORIGINAL591_PHASE_KIND,
  verifyInstalled593Original591PhaseReceipt,INSTALLED593_ORIGINAL591_V2_KIND,
  verifyInstalled593Original591V2PhaseReceipt,sourceImpactEvidenceBudget,
  SCALAR597_LATER_H0_PHASE_KIND,verifyScalar597LaterH0PhaseReceipt,
  ASSISTANT_AFTER597_PHASE_KIND,verifyAssistantAfter597PhaseReceipt,ASSISTANT_AFTER598_PHASE_KIND,verifyAssistantAfter598PhaseReceipt,ASSISTANT_AFTER599_PHASE_KIND,ASSISTANT_AFTER599_REUSE_KIND,verifyAssistantAfter599PhaseReceipt,
  ASSISTANT_AFTER601_PHASE_KIND,verifyAssistantAfter601PhaseReceipt,
  ASSISTANT_AFTER601_EXECUTED_V2_KIND,verifyAssistantAfter601ExecutedV2Receipt,
  ASSISTANT_AFTER601_REUSE_V2_KIND,verifyAssistantAfter601ReuseV2Receipt,
  BALTIC_TEMPERATURE_EXECUTED_KIND,verifyBalticTemperatureExecutedReceipt,
  BALTIC_CURRENT_EXECUTED_KIND,verifyBalticCurrentExecutedReceipt} from './native-postgres-evidence.mjs';
import {ORIGIN as NATIONAL_ORIGIN,COMMAND as NATIONAL_COMMAND,STEP as NATIONAL_STEP,
  ASSISTANT_PUBLIC591_SUCCESSOR_SOURCE_COMMAND,INSTALLED593_ORIGINAL591_SOURCE_COMMAND,installed593Original591NativeClaims,
  scalar597LaterH0NativeClaims,assistantAfter597NativeClaims,assistantAfter598NativeClaims,assistantAfter599NativeClaims}
  from './national584-source-evidence.mjs';

export const SOURCE_IMPACT_FULL_BASELINE_KIND='RAVRADAR_SOURCE_IMPACT_FULL_BASELINE_V1';
// Only this normal genuine FULL qualification may release app schema facit.
// Old receipt/reference formats remain unchanged; caller booleans grant nothing.
const qualifiedAccountErasureChecksByResult=new WeakMap();
const qualifiedAccountInactivityChecksByResult=new WeakMap();
const qualifiedAccountNativeReceiptByResult=new WeakMap();
const qualifiedTripRecoveryByResult=new WeakMap();
const qualifiedAccountNoticeDeliveryByResult=new WeakMap();
const qualifiedAccountErasureExpertAddressByResult=new WeakMap();
const qualifiedBackupAdminPrivacyByResult=new WeakMap();
const qualifiedAccountSessionActivityGuardByResult=new WeakMap();
const qualifiedStatisticsPreferenceProfileShareByResult=new WeakMap();
const qualifiedAutomaticAdmissionByResult=new WeakMap();
export function qualifiedAutomaticAdmission(result) {
  const value=result&&typeof result==='object'?qualifiedAutomaticAdmissionByResult.get(result):null;
  return value?structuredClone(value):null;
}
export function qualifiedStatisticsPreferenceProfileShare(result) {
  const value=result&&typeof result==='object'?qualifiedStatisticsPreferenceProfileShareByResult.get(result):null;
  return value?structuredClone(value):null;
}
export function qualifiedAccountSessionActivityGuard(result) {
  const value = result && typeof result === 'object' ? qualifiedAccountSessionActivityGuardByResult.get(result) : null;
  return value ? structuredClone(value) : null;
}

export function qualifiedBackupAdminPrivacy(result) {
  const value = result && typeof result === 'object' ? qualifiedBackupAdminPrivacyByResult.get(result) : null;
  return value ? structuredClone(value) : null;
}
export function qualifiedAccountErasureExpertAddress(result) {
  const value = result && typeof result === 'object' ? qualifiedAccountErasureExpertAddressByResult.get(result) : null;
  return value ? structuredClone(value) : null;
}
export function qualifiedAccountNoticeDelivery(result) {
  const value = result && typeof result === 'object' ? qualifiedAccountNoticeDeliveryByResult.get(result) : null;
  return value ? structuredClone(value) : null;
}
export function qualifiedTripErasureRecovery(result) {
  const value=result&&typeof result==='object'?qualifiedTripRecoveryByResult.get(result):null;
  return value?structuredClone(value):null;
}
export function qualifiedAccountNativeReceipt(result){
  const value=result&&typeof result==='object'?qualifiedAccountNativeReceiptByResult.get(result):null;
  return value?structuredClone(value):null;
}
export function qualifiedAccountInactivityChecks(result){
  const value=result&&typeof result==='object'?qualifiedAccountInactivityChecksByResult.get(result):null;
  return value?structuredClone(value):null;
}
export function qualifiedAccountErasureChecks(result){
  const value=result&&typeof result==='object'?qualifiedAccountErasureChecksByResult.get(result):null;
  return value?structuredClone(value):null;
}
export const SOURCE_IMPACT_FULL_REFERENCE_KEYS=Object.freeze(['repository','mergeCommit','producerHead',
  'sourceTreeSha256','pullRequest','runId','runAttempt','jobId','finalArtifactId','finalArtifactDigest',
  'finalProofSha256','nativeArtifactId','nativeArtifactDigest']);
const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
const one=rows=>{assert.equal(rows.length,1);return rows[0];};
const positive=value=>assert(Number.isSafeInteger(value)&&value>0);
const success=value=>value?.status==='completed'&&value.conclusion==='success';
const time=value=>{const n=Date.parse(value);assert(Number.isFinite(n));return n;};
const NATIVE_UPLOAD='Upload independently completed native586 PostgreSQL phase';
const SOURCE_UNCHANGED='Require validated source tree to remain unchanged';
const FINAL_UPLOAD='Upload tree-content source validation proof';
const ZIP_LIMIT=65536,JSON_LIMIT=32768,API_LIMIT=2*1024*1024;

function validateReference(value){
  assert(value&&Object.getPrototypeOf(value)===Object.prototype);
  assert.deepEqual(Object.keys(value).sort(),[...SOURCE_IMPACT_FULL_REFERENCE_KEYS].sort());
  assert.equal(value.repository,NATIONAL_ORIGIN.repository);
  for(const key of ['mergeCommit','producerHead'])assert.match(value[key],/^[a-f0-9]{40}$/);
  for(const key of ['sourceTreeSha256','finalArtifactDigest','nativeArtifactDigest'])
    assert.match(value[key],/^sha256:[a-f0-9]{64}$/);
  assert.match(value.finalProofSha256,/^[a-f0-9]{64}$/);
  for(const key of ['pullRequest','runId','runAttempt','jobId','finalArtifactId','nativeArtifactId'])positive(value[key]);
  assert.equal(value.runAttempt,1);assert.notEqual(value.finalArtifactId,value.nativeArtifactId);
}

// The ZIP is decoded here, rather than accepting caller-supplied unbound JSON.
// Python's normal ZIP reader checks CRC and central directory. Nothing extracts
// to disk; one exact, bounded entry is permitted and no raw data is logged.
function decodeArtifact(zip,name,remainingBudget){
  assert(Buffer.isBuffer(zip)&&zip.length>0&&zip.length<=ZIP_LIMIT);
  const remaining=remainingBudget();
  const raw=execFileSync('python',['-c',[
    'import io,sys,zipfile',
    'z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))',
    'assert z.namelist()==[sys.argv[1]]',
    'i=z.infolist()[0]',
    'assert not i.is_dir() and 0<i.file_size<=32768 and not (i.flag_bits & 1)',
    'sys.stdout.buffer.write(z.read(i))',
  ].join(';'),name],{input:zip,maxBuffer:JSON_LIMIT,timeout:Math.min(10000,Math.max(1,Math.floor(remaining))),
    stdio:['pipe','pipe','pipe']});
  remainingBudget();assert(raw.length>0&&raw.length<=JSON_LIMIT);return raw;
}

function artifactMetadata(metadata,reference,kind,phase){
  const native=kind==='native',id=native?reference.nativeArtifactId:reference.finalArtifactId;
  const digest=native?reference.nativeArtifactDigest:reference.finalArtifactDigest;
  const name=native?'native586-phase-'+reference.runId+'-1-'+reference.producerHead:
    sourceTreeProofArtifactName({pullRequestNumber:reference.pullRequest,headSha:reference.producerHead,
      sourceTreeSha256:reference.sourceTreeSha256});
  assert.equal(metadata.id,id);assert.equal(metadata.name,name);assert.equal(metadata.digest,digest);
  assert.equal(metadata.expired,false);assert.equal(metadata.workflow_run?.id,reference.runId);
  assert.equal(metadata.workflow_run?.head_sha,reference.producerHead);
  positive(metadata.size_in_bytes);assert(metadata.size_in_bytes<=ZIP_LIMIT);
  const start=native?phase.pgStartedAt:phase.finalStartedAt;
  const end=native?phase.uploadedAt:phase.finalCompletedAt;
  assert(time(metadata.created_at)>=time(start)&&time(metadata.created_at)<=time(end));return metadata;
}

async function nativeProof(proof,reference,current,releaseVersion,readGit){
  const baltic=proof.kind===BALTIC_TEMPERATURE_EXECUTED_KIND;
  const balticCurrent=proof.kind===BALTIC_CURRENT_EXECUTED_KIND;
  if(releaseVersion==='4.0.605')assert(balticCurrent);
  const after601=proof.kind===ASSISTANT_AFTER601_PHASE_KIND;
  const after601Reuse=proof.kind===ASSISTANT_AFTER601_REUSE_V2_KIND;
  const after601V2=after601Reuse||proof.kind===ASSISTANT_AFTER601_EXECUTED_V2_KIND;
  const after599Reuse=proof.kind===ASSISTANT_AFTER599_REUSE_KIND;
  const after599=after599Reuse||proof.kind===ASSISTANT_AFTER599_PHASE_KIND;
  if(releaseVersion==='4.0.601')assert(after599);
  const after598=proof.kind===ASSISTANT_AFTER598_PHASE_KIND;
  if(releaseVersion==='4.0.599')assert(after598);
  const after597=proof.kind===ASSISTANT_AFTER597_PHASE_KIND;
  if(releaseVersion==='4.0.598')assert(after597);
  if(after597)assert.equal(releaseVersion,'4.0.598');
  if(releaseVersion==='4.0.597')assert.equal(proof.kind,SCALAR597_LATER_H0_PHASE_KIND);
  const scalar597=proof.kind===SCALAR597_LATER_H0_PHASE_KIND;
  if(scalar597)assert.equal(releaseVersion,'4.0.597');
  assert([1,2].includes(proof.schemaVersion));
  const v2Installed594=proof.kind===INSTALLED593_ORIGINAL591_V2_KIND;
  const installed594=proof.kind===INSTALLED593_ORIGINAL591_PHASE_KIND;
  assert.equal(proof.kind,balticCurrent?BALTIC_CURRENT_EXECUTED_KIND:baltic?BALTIC_TEMPERATURE_EXECUTED_KIND:
    after601Reuse?ASSISTANT_AFTER601_REUSE_V2_KIND:after601V2?ASSISTANT_AFTER601_EXECUTED_V2_KIND:after601?ASSISTANT_AFTER601_PHASE_KIND:after599Reuse?ASSISTANT_AFTER599_REUSE_KIND:after599?ASSISTANT_AFTER599_PHASE_KIND:after598?ASSISTANT_AFTER598_PHASE_KIND:after597?ASSISTANT_AFTER597_PHASE_KIND:scalar597?SCALAR597_LATER_H0_PHASE_KIND:v2Installed594?INSTALLED593_ORIGINAL591_V2_KIND:proof.schemaVersion===2?ASSISTANT_PUBLIC591_V2_KIND:
    installed594?INSTALLED593_ORIGINAL591_PHASE_KIND:ASSISTANT_PUBLIC591_SUCCESSOR_PHASE_KIND);
  assert.equal(proof.repository,reference.repository);assert.equal(proof.headSha,reference.producerHead);
  assert.equal(proof.sourceTreeSha256,reference.sourceTreeSha256);assert.equal(proof.privatePayloadIncluded,false);
  const native=proof.nativePostgres;
  if(balticCurrent){assert.equal(proof.schemaVersion,2);verifyBalticCurrentExecutedReceipt(native,current,readGit);}
  else if(baltic){assert.equal(proof.schemaVersion,2);verifyBalticTemperatureExecutedReceipt(native,current,readGit);}
  else if(after601V2){assert.equal(proof.schemaVersion,2);
    if(after601Reuse)await verifyAssistantAfter601ReuseV2Receipt(native,current,readGit);
    else await verifyAssistantAfter601ExecutedV2Receipt(native,current,readGit);
  }
  else if(after601){assert.equal(proof.schemaVersion,1);verifyAssistantAfter601PhaseReceipt(native,current,readGit);}
  else if(after599){assert.equal(proof.schemaVersion,after599Reuse?2:1);await verifyAssistantAfter599PhaseReceipt(native,current,{readGit:args=>String(readGit(args))});}
  else if(after598){assert.equal(proof.schemaVersion,1);await verifyAssistantAfter598PhaseReceipt(native,current);}
  else if(after597){assert.equal(proof.schemaVersion,1);await verifyAssistantAfter597PhaseReceipt(native,current);}
  else if(scalar597){assert.equal(proof.schemaVersion,1);verifyScalar597LaterH0PhaseReceipt(native,current);}
  else if(v2Installed594){assert.equal(proof.schemaVersion,2);verifyInstalled593Original591V2PhaseReceipt(native,current);}
  else if(installed594)verifyInstalled593Original591PhaseReceipt(native,current);
  else if(proof.schemaVersion===2)verifyAssistantPublic591V2PhaseReceipt(native,current);
  else verifyAssistantPublic591SuccessorPhaseReceipt(native,current);
  return native;
}

async function historicalNational(proof,current,native,readGit){
  const national=proof.historical584National;
  assert(national&&['EXECUTED','REUSED'].includes(national.status));
  assert.equal(national.executedInThisRun,national.status==='EXECUTED');
  assert.equal(national.command,NATIONAL_COMMAND);assert.deepEqual(national.current,
    {head:current.head,run:current.run,attempt:current.attempt,pullRequest:current.pullRequest});
  assert.equal(national.providerOrProductionProof,false);
  assert.equal(national.historicalInput?.head,NATIONAL_ORIGIN.head);
  assert.equal(national.historicalInput?.tree,NATIONAL_ORIGIN.tree);
  assert.equal(national.historicalInput?.content,NATIONAL_ORIGIN.content);
  if([ASSISTANT_AFTER599_PHASE_KIND,ASSISTANT_AFTER599_REUSE_KIND].includes(native.kind)){
    const expected=await assistantAfter599NativeClaims(native,current,{readGit:args=>String(readGit(args))});
    assert.deepEqual(Object.keys(national).filter(key=>key.startsWith('current')).sort(),['current',...Object.keys(expected)].sort());
    for(const[key,value]of Object.entries(expected))assert.deepEqual(national[key],value,'The599 claim preserves its actual FULL native provenance');
  }else if(native.kind===ASSISTANT_AFTER598_PHASE_KIND){
    const expected=await assistantAfter598NativeClaims(native,current);
    assert.deepEqual(Object.keys(national).filter(key=>key.startsWith('current')).sort(),['current',...Object.keys(expected)].sort());
    for(const[key,value]of Object.entries(expected))assert.deepEqual(national[key],value,'The599 claim preserves its actual FULL native provenance');
  }else if(native.kind===ASSISTANT_AFTER597_PHASE_KIND){
    const expected=await assistantAfter597NativeClaims(native,current);
    assert.deepEqual(Object.keys(national).filter(key=>key.startsWith('current')).sort(),['current',...Object.keys(expected)].sort());
    for(const [key,value]of Object.entries(expected))assert.deepEqual(national[key],value,'The598claim preserves its actual FULL-run native provenance');
  }else if(native.kind===SCALAR597_LATER_H0_PHASE_KIND){
    for(const [key,expected]of Object.entries(scalar597LaterH0NativeClaims(native,current)))
      assert.deepEqual(national[key],expected,'The current scalar native claim requires actual 597 SQL');
  }else{
    for(const key of ['current585NationalExecutionClaimed','current586NationalExecutionClaimed',
      'currentAssistantLaterH0NationalExecutionClaimed','currentAssistantPublic587SuccessorNationalExecutionClaimed',
      'currentAssistantPublic588SuccessorNationalExecutionClaimed','currentAssistantPublic591SuccessorNationalExecutionClaimed'])
      assert.equal(national[key],false);
    const installed594=native.phase==='INSTALLED593_ORIGINAL591_SUCCESSOR';
    const claim=installed594?national.currentInstalled593Original591SuccessorNative:national.currentAssistantPublic591SuccessorNative;
    assert.equal(claim?.status,native.status);assert.equal(claim.executedInThisRun,native.executedInThisRun);
    assert.deepEqual(claim.origin,native.origin);assert.equal(claim.separatelyRequired,true);
    assert.equal(claim.phase,installed594?'assistant-installed593-origin591-successor':'assistant-public591-successor');
    assert.equal(claim.eligibleForReuse,native.eligibleForReuse);
    assert.deepEqual(installed594?national.currentInstalled593Original591SuccessorSource:national.currentAssistantPublic591SuccessorSource,
      {command:'npm run test:assistant-later-h0-source',actualCommand:installed594?INSTALLED593_ORIGINAL591_SOURCE_COMMAND:
        ASSISTANT_PUBLIC591_SUCCESSOR_SOURCE_COMMAND,separatelyRequired:true});
    if(installed594){
      assert.equal(national.currentInstalled593Original591SuccessorNationalExecutionClaimed,false);
      for(const [key,expected]of Object.entries(installed593Original591NativeClaims(native,current)))
        assert.deepEqual(national[key],expected,'Every composite594 native claim preserves execution/origin');
    }
  }
  for(const [key,value]of Object.entries(national))if(key.endsWith('NationalExecutionClaimed'))assert.equal(value,false);
  if(national.status==='EXECUTED'){
    assert.equal(national.sourceScope,'HISTORICAL_584_NATIONAL_ONLY');assert.equal(national.origin,null);
    assert.equal(national.frozenHead,NATIONAL_ORIGIN.head);assert.equal(national.frozenTree,NATIONAL_ORIGIN.tree);
  }else{
    assert.equal(national.sourceScope,'HISTORICAL_584_ONLY');assert.deepEqual(national.origin,NATIONAL_ORIGIN);
    assert.equal(national.artifactSha256,NATIONAL_ORIGIN.zipSha256);
    assert(Array.isArray(national.branchAudits)&&national.branchAudits.length>0);
    for(const audit of national.branchAudits){assert.equal(audit.complete,true);positive(audit.runs);}
  }
}

// No network is performed unless the normal caller supplies bounded readers.
// Unknown/missing evidence returns no cheap-path authority. This never upgrades
// a TARGETED qualification or a main-source-only locator into a FULL baseline.
export async function qualifySourceImpactFullBaseline(input,dependencies){
  // One acceptance deadline covers local Git, asynchronous evidence reads,
  // synchronous ZIP decoding and final freshness checks. Synchronous processes
  // receive the remaining timeout; a callback that ignores it may return late,
  // but late work can never produce a qualified result. This is not an OS-level
  // guarantee that an uncooperative injected callback is physically stopped.
  const deadline=performance.now()+60000;
  let sharedBudget=null;
  let diagnosticStage='REQUEST';
  const remainingBudget=()=>{const remaining=sharedBudget?sharedBudget.remaining():deadline-performance.now();
    assert(remaining>0);return remaining;};
  const refused=()=>({schemaVersion:1,status:'REFUSED',failureCode:'SOURCE_IMPACT_FULL_BASELINE_UNAVAILABLE',
    diagnosticStage,cheapPlanAvailable:false,deliveryAuthority:false});
  try{
    assert.equal(arguments.length,2);
    assert.deepEqual(Object.keys(input).sort(),['candidateCommit','reference']);
    validateReference(input.reference);const reference=structuredClone(input.reference);
    assert.match(input.candidateCommit,/^[a-f0-9]{40}$/);
    assert.deepEqual(Object.keys(dependencies).sort(),['getArtifactZip','getJson','readGit']);
    const {getJson,getArtifactZip,readGit}=dependencies;
    for(const fn of [getJson,getArtifactZip,readGit])assert.equal(typeof fn,'function');
    sharedBudget=sourceImpactEvidenceBudget(getJson,getArtifactZip);
    const git=(args,options)=>{const remaining=remainingBudget();
      const value=readGit(args,{...options,timeout:Math.min(10000,Math.max(1,Math.floor(remaining)))});
      remainingBudget();assert(Buffer.isBuffer(value));assert(value.length<=512*1024*1024);return value;};
    const text=args=>git(args).toString('utf8').trim();
    const assertHead=()=>{assert.equal(text(['rev-parse','HEAD']),input.candidateCommit);
      assert.equal(text(['for-each-ref','refs/replace']),'');};
    // Historical source proof authenticates Git objects. Central runtime
    // hydration is governed by the normal runtime gates, not this old source.
    diagnosticStage='SOURCE_TREE';
    assertHead();assert.equal(text(['rev-parse','--is-shallow-repository']),'false');
    git(['merge-base','--is-ancestor',reference.mergeCommit,input.candidateCommit]);
    const gitTree=text(['rev-parse',reference.mergeCommit+'^{tree}']);assert.match(gitTree,/^[a-f0-9]{40}$/);
    assert.equal(text(['rev-parse',reference.producerHead+'^{tree}']),gitTree);
    assert.equal(sourceTreeContentSha256(reference.mergeCommit,{git}),reference.sourceTreeSha256);
    // De gamle597/598-profiler kræver samme apprelease; after598 binder app og fast nativefamilie særskilt.
    const version=commit=>{
      const raw=git(['cat-file','blob',commit+':package.json']);assert(raw.length<=65536);
      const value=JSON.parse(raw).version;assert.match(value,/^4\.0\.\d+$/);return value;
    };
    const releaseVersion=version(input.candidateCommit),baselineVersion=version(reference.producerHead);
    if(['4.0.597','4.0.598'].some(value=>value===releaseVersion||value===baselineVersion))assert.equal(releaseVersion,baselineVersion);
    diagnosticStage='GITHUB_RUN';
    const base='/repos/'+reference.repository+'/actions',seen=new Map();let calls=0;
    const checked=(value,zip)=>{remainingBudget();
      if(zip){assert(Buffer.isBuffer(value)&&value.length<=ZIP_LIMIT);return value;}
      const raw=JSON.stringify(value);assert(Buffer.byteLength(raw)<=API_LIMIT);return JSON.parse(raw);};
    async function bounded(reader,route,zip=false){
      if(sharedBudget)return checked(await reader(route),zip);
      assert(++calls<=64);const timeout=Math.min(15000,remainingBudget());
      const controller=new AbortController();let timer;
      try{
        const value=await Promise.race([reader(route,{maxBytes:zip?ZIP_LIMIT:API_LIMIT,signal:controller.signal}),
          new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(new Error('BOUND'));},timeout);})]);
        return checked(value,zip);
      }finally{clearTimeout(timer);controller.abort();}
    }
    const json=async route=>{const value=await bounded(getJson,route);seen.set(route,value);return value;};
    const record={contractId:SOURCE_GATE_CONTRACT,repository:reference.repository,headSha:reference.mergeCommit,
      sourceTreeSha256:reference.sourceTreeSha256,proofKind:'pull-request',pullRequestNumber:reference.pullRequest,
      producerHeadSha:reference.producerHead,runHeadSha:reference.producerHead,runId:String(reference.runId),
      runAttempt:reference.runAttempt,conclusion:'success'};
    const decision=await decideSourceGate(record,{GITHUB_REPOSITORY:reference.repository,GITHUB_SHA:reference.mergeCommit,
      GITHUB_REF:'refs/heads/main',GITHUB_RUN_ID:'0'},json,{sourceTreeSha256:reference.sourceTreeSha256});
    assert.equal(decision.required,false);
    const runRoute=base+'/runs/'+reference.runId,jobsRoute=runRoute+'/attempts/1/jobs?per_page=100';
    const run=seen.get(runRoute),jobs=seen.get(jobsRoute);assert(run&&jobs);
    assert.equal(run.path,PULL_REQUEST_SOURCE_WORKFLOW);
    const job=one(jobs.jobs.filter(value=>value.name===PULL_REQUEST_SOURCE_JOB));assert.equal(job.id,reference.jobId);
    const phase=verifyAssistantPublic591Metadata(run,jobs,git);
    const fullStep=name=>{
      const step=one(job.steps.filter(value=>value.name===name));
      assert(success(step));
      return step;
    };
    for(const name of PULL_REQUEST_SOURCE_STEPS)fullStep(name);
    const nativeUpload=fullStep(NATIVE_UPLOAD),unchanged=fullStep(SOURCE_UNCHANGED),final=fullStep(FINAL_UPLOAD);
    const copernicus=fullStep('Validate durable Copernicus current-reference baseline on artificial data only');
    const dmi=fullStep('Validate download-inclusive DMI capacity on artificial data only');
    const national=job.steps.filter(value=>value.name===NATIONAL_STEP);
    if(phase.historicalNationalOmitted){
      assert.equal(national.length,0);
      assert.equal(copernicus.number,nativeUpload.number+1);
      assert.equal(dmi.number,copernicus.number+1);
      assert.equal(unchanged.number,dmi.number+1);
      assert(time(phase.uploadedAt)<=time(copernicus.started_at));
      assert(time(copernicus.completed_at)<=time(dmi.started_at));
      assert(time(dmi.completed_at)<=time(unchanged.started_at));
    }else{
      const nationalStep=one(national);
      assert(success(nationalStep));
      assert.equal(nationalStep.number,nativeUpload.number+1);
      assert.equal(unchanged.number,nationalStep.number+3);
      assert(time(phase.uploadedAt)<=time(nationalStep.started_at));
      assert(time(nationalStep.completed_at)<=time(unchanged.started_at));
    }
    assert.equal(final.number,unchanged.number+1);
    assert(time(unchanged.completed_at)<=time(final.started_at));
    Object.assign(phase,{finalStartedAt:final.started_at,finalCompletedAt:final.completed_at});
    const metadata={},raw={};
    for(const kind of ['native','final']){
      diagnosticStage=kind.toUpperCase()+'_ARTIFACT';
      const id=kind==='native'?reference.nativeArtifactId:reference.finalArtifactId;
      const route=base+'/artifacts/'+id;
      metadata[kind]=artifactMetadata(await json(route),reference,kind,phase);
      const zip=await bounded(getArtifactZip,route+'/zip',true);
      assert.equal(zip.length,metadata[kind].size_in_bytes);assert.equal('sha256:'+sha(zip),metadata[kind].digest);
      raw[kind]=decodeArtifact(zip,kind==='native'?'native-postgres-phase-proof.json':'source-tree-content-proof.json',remainingBudget);
    }
    assert.equal(sha(raw.final),reference.finalProofSha256);
    diagnosticStage='SOURCE_PROOF';
    const full=JSON.parse(raw.final),phaseProof=JSON.parse(raw.native);
    assert.equal(full.schemaVersion,1);assert.equal(full.contractId,SOURCE_GATE_CONTRACT);
    assert.equal(full.repository,reference.repository);assert.equal(full.pullRequestNumber,reference.pullRequest);
    assert.equal(full.headSha,reference.producerHead);assert.equal(full.sourceTreeSha256,reference.sourceTreeSha256);
    assert.equal(full.privatePayloadIncluded,false);assert.equal(full.qualification,undefined);
    const current={run:reference.runId,attempt:1,head:reference.producerHead,
      pullRequest:reference.pullRequest,branch:run.head_branch};
    diagnosticStage='NATIVE_PROOF';
    const native=await nativeProof(phaseProof,reference,current,baselineVersion,git);assert.deepEqual(full.nativePostgres,native);
    diagnosticStage='RELEASE_BINDING';
    if([ASSISTANT_AFTER598_PHASE_KIND,ASSISTANT_AFTER599_PHASE_KIND,ASSISTANT_AFTER599_REUSE_KIND,
      ASSISTANT_AFTER601_PHASE_KIND,ASSISTANT_AFTER601_EXECUTED_V2_KIND,ASSISTANT_AFTER601_REUSE_V2_KIND,
      BALTIC_TEMPERATURE_EXECUTED_KIND,BALTIC_CURRENT_EXECUTED_KIND].includes(phaseProof.kind)){
      // Appversionen kommer fra producentens autentiske Git-træ; native beholder sin faste modelrelease.
      const raw=git(['cat-file','blob',reference.producerHead+':version.json']);
      assert(raw.length>0&&raw.length<=65536);
      const metadata=JSON.parse(raw);assert(metadata&&Object.getPrototypeOf(metadata)===Object.prototype);
      assert.equal(metadata.version,baselineVersion);
      assert.equal(metadata.releaseContract?.releaseVersion,baselineVersion);
      assertReleaseContractMetadata(metadata.releaseContract,{releaseVersion:baselineVersion});
      assert.equal(metadata.releaseContract.modelBindings.integrated.modelBundleSha256,native.binding.I);
      assert.equal(metadata.releaseContract.modelBindings.candidateGRollback.modelBundleSha256,native.binding.C);
    }
    if([ASSISTANT_AFTER601_PHASE_KIND,ASSISTANT_AFTER601_EXECUTED_V2_KIND,ASSISTANT_AFTER601_REUSE_V2_KIND,
      BALTIC_TEMPERATURE_EXECUTED_KIND,BALTIC_CURRENT_EXECUTED_KIND].includes(phaseProof.kind))
      assert(phase.historicalNationalOmitted);
    if(phase.historicalNationalOmitted)assert(!Object.hasOwn(full,'historical584National'));
    else await historicalNational(full,current,native,git);
    diagnosticStage='FINAL_READBACK';
    assert.deepEqual(await json(runRoute),run);
    for(const kind of ['native','final'])assert.deepEqual(await json(base+'/artifacts/'+metadata[kind].id),metadata[kind]);
    assertHead();
    remainingBudget();
    const result={schemaVersion:1,kind:SOURCE_IMPACT_FULL_BASELINE_KIND,scope:'FULL_SOURCE',...reference,gitTree,
      historicalNationalScope:phase.historicalNationalOmitted?'NOT_EXECUTED':'HISTORICAL_584_NATIONAL_ONLY',providerOrProductionProof:false};
    if([ASSISTANT_AFTER598_PHASE_KIND,ASSISTANT_AFTER599_PHASE_KIND,ASSISTANT_AFTER599_REUSE_KIND].includes(phaseProof.kind)&&native.report.accountErasure?.checkReference){
      qualifiedAccountErasureChecksByResult.set(result,{candidateCommit:input.candidateCommit,reference,
        migrationSQLSha256:native.report.accountErasure.migrationSQLSha256,
        checkReference:native.report.accountErasure.checkReference});
    }
    if([ASSISTANT_AFTER599_PHASE_KIND,ASSISTANT_AFTER599_REUSE_KIND].includes(phaseProof.kind)&&native.report.accountInactivity?.checkReference){
      qualifiedAccountInactivityChecksByResult.set(result,{candidateCommit:input.candidateCommit,reference,
        sourceSqlFileCount:native.report.accountInactivity.sourceSqlFileCount,migrations:native.report.accountInactivity.migrations,
        checkReference:native.report.accountInactivity.checkReference});
    }
    if([ASSISTANT_AFTER599_PHASE_KIND,ASSISTANT_AFTER599_REUSE_KIND].includes(phaseProof.kind)&&native.report.accountNativeReceipt){
      qualifiedAccountNativeReceiptByResult.set(result,{candidateCommit:input.candidateCommit,reference,
        execution:{status:native.status,executedInThisRun:native.executedInThisRun,origin:structuredClone(native.origin)},
        receipt:structuredClone(native.report.accountNativeReceipt)});
    }
    if (input.candidateCommit === reference.mergeCommit
      && [ASSISTANT_AFTER601_EXECUTED_V2_KIND, ASSISTANT_AFTER601_REUSE_V2_KIND].includes(native.kind)
      && native.nativeInput?.sqlFiles === 83 && native.report.tripErasureRecovery) {
      qualifiedTripRecoveryByResult.set(result, {
        candidateCommit:input.candidateCommit,
        sqlFiles:native.nativeInput.sqlFiles,
        nativeInputSha256:native.nativeInput.inputSha256,
        executedInThisRun:native.executedInThisRun,
        status:native.status,
        receipt:structuredClone(native.report.tripErasureRecovery),
      });
    }
    if (input.candidateCommit === reference.mergeCommit
      && [ASSISTANT_AFTER601_EXECUTED_V2_KIND, ASSISTANT_AFTER601_REUSE_V2_KIND].includes(native.kind)
      && native.nativeInput?.sqlFiles === 88
      && native.report.checkpointBoundedPrivacy && native.report.accountNoticeWebhookDelivery) {
      qualifiedAccountNoticeDeliveryByResult.set(result, {
        candidateCommit:input.candidateCommit,
        migrationSha256:native.nativeInput.accountNoticeWebhookMigrationSha256,
        checkpointPrivacyMigrationSha256:native.nativeInput.checkpointBoundedPrivacyMigrationSha256,
        status:native.status,
        executedInThisRun:native.executedInThisRun,
        receipt:structuredClone(native.report.accountNoticeWebhookDelivery),
      });
    }
    if (input.candidateCommit === reference.mergeCommit
      && [ASSISTANT_AFTER601_EXECUTED_V2_KIND, ASSISTANT_AFTER601_REUSE_V2_KIND].includes(native.kind)
      && native.nativeInput?.sqlFiles === 89 && native.report.accountErasureExpertAddress) {
      qualifiedAccountErasureExpertAddressByResult.set(result, {
        candidateCommit:input.candidateCommit,
        migrationSha256:native.nativeInput.accountErasureExpertAddressMigrationSha256,
        status:native.status,
        executedInThisRun:native.executedInThisRun,
        receipt:structuredClone(native.report.accountErasureExpertAddress),
      });
    }
    if (input.candidateCommit === reference.mergeCommit
      && [ASSISTANT_AFTER601_EXECUTED_V2_KIND, ASSISTANT_AFTER601_REUSE_V2_KIND].includes(native.kind)
      && native.nativeInput?.sqlFiles === 90 && native.report.backupAdminPrivacy) {
      qualifiedBackupAdminPrivacyByResult.set(result, {
        candidateCommit:input.candidateCommit,
        migrationSha256:native.nativeInput.backupAdminPrivacyMigrationSha256,
        status:native.status,
        executedInThisRun:native.executedInThisRun,
        receipt:structuredClone(native.report.backupAdminPrivacy),
      });
    }
    if (input.candidateCommit === reference.mergeCommit
      && [ASSISTANT_AFTER601_EXECUTED_V2_KIND, ASSISTANT_AFTER601_REUSE_V2_KIND].includes(native.kind)
      && native.nativeInput?.sqlFiles === 91 && native.report.accountSessionActivityGuard) {
      qualifiedAccountSessionActivityGuardByResult.set(result, {
        candidateCommit:input.candidateCommit,
        migrationSha256:native.nativeInput.accountSessionActivityGuardMigrationSha256,
        status:native.status,
        executedInThisRun:native.executedInThisRun,
        receipt:structuredClone(native.report.accountSessionActivityGuard),
      });
    }
    if (input.candidateCommit === reference.mergeCommit
      && [ASSISTANT_AFTER601_EXECUTED_V2_KIND, ASSISTANT_AFTER601_REUSE_V2_KIND].includes(native.kind)
      && native.nativeInput?.sqlFiles===92 && native.report.statisticsPreferenceProfileShare){
      qualifiedStatisticsPreferenceProfileShareByResult.set(result,{
        candidateCommit:input.candidateCommit,
        migrationSha256:native.nativeInput.statisticsPreferenceProfileShareMigrationSha256,
        status:native.status,
        executedInThisRun:native.executedInThisRun,
        receipt:structuredClone(native.report.statisticsPreferenceProfileShare),
      });
    }
    if (input.candidateCommit === reference.mergeCommit
      && [ASSISTANT_AFTER601_EXECUTED_V2_KIND, ASSISTANT_AFTER601_REUSE_V2_KIND].includes(native.kind)
      && native.nativeInput?.sqlFiles===93 && native.report.automaticAdmission){
      qualifiedAutomaticAdmissionByResult.set(result,{
        candidateCommit:input.candidateCommit,
        migrationSha256:native.nativeInput.automaticAdmissionMigrationSha256,
        status:native.status,
        executedInThisRun:native.executedInThisRun,
        receipt:structuredClone(native.report.automaticAdmission),
      });
    }
    return result;
  }catch{return refused();}
}
