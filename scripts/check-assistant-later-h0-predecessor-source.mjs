// Faste, ægte udstedte586/587 DATA-kilder. Ingen caller-valgt root/head/pin.
// DATA ASSERTIONS ONLY: this source host never issues an authenticated origin handle.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFile as callbackExec} from 'node:child_process';
import {promisify} from 'node:util';
const execute=promisify(callbackExec);
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
function fixedSource(profile){
  assert(profile===FROZEN586||profile===FROZEN587||profile===FROZEN588||profile===FROZEN590||profile===FROZEN591||profile===SOURCE594_CODE_PROFILE||profile===SOURCE594_ORIGINAL_DATA_PROFILE||profile===SOURCE597_CODE_PROFILE||profile===SOURCE597_ORIGINAL_DATA_PROFILE||profile===SOURCE598_CODE_PROFILE||profile===SOURCE598_ORIGINAL_DATA_PROFILE||profile===SOURCE599_CODE_PROFILE||profile===SOURCE599_ORIGINAL_DATA_PROFILE||profile===SOURCE601_ORIGINAL_DATA_PROFILE||profile===SOURCE603_ORIGINAL_DATA_PROFILE||profile===SOURCE604_ORIGINAL_DATA_PROFILE,'FROZEN_SOURCE_UNKNOWN_PROFILE');
  const HEAD=profile.head,TREE=profile.tree;
const C='scripts/rollback-assets/ravscore-model-bundle.generated.js';
const I='js/core/ravscore-model-bundle.generated.js';
const T='scripts/lib/ravscore-continuation-implementation-contract.mjs';
const BUILDER=profile.builder;
const SCANNER='scripts/lib/static-module-closure.mjs';
const MODEL_SCANNER='scripts/lib/model-source-imports.mjs';
const ORIGIN='scripts/lib/established-native-current-origin.mjs';
const ASSERTION=profile.assertion;
const GIT_REFERENCE='.git';
const CP='scripts/ravscore-continuation-checkpoint.mjs';
const RUNTIME_CONTRACTS=profile.runtimeContracts;
// Same reviewed fixed-module inventory mechanism as the historical helper.
// Applies ONLY to this whole immutable Git blob; no scanner failure fallback.
const REVIEWED=Object.freeze({
  'scripts/check-current-memory-warmup-predecessor-source.mjs':Object.freeze({
    sha256:'a201e4afb0da382623004d7717ca867d9a9b881ff107e7a30dd052a5b2a68989',
    // Node builtins only; its two computed imports are the fixed Git scanner
    // and fixed T already independently present in this exact producer host.
    imports:Object.freeze([]),
  }),
  // This exact d7b PG blob contains a deliberately generated data-URL factory.
  // Its whole blob and every relative static/factory import are bound here;
  // this is never a scanner-error fallback or a caller module override.
  'scripts/lib/current-memory-warmup-postgres.mjs':Object.freeze({
    sha256:'2e1498b7603a6625d415a1aed8c042c73d747ddd408f4222bdb0e3aa6046e091',
    imports:Object.freeze(['../check-current-memory-warmup-predecessor-source.mjs','./current-memory-warmup-successor-source.mjs',
      '../integrated-cutover-readiness.mjs','../verify-account-assistant-schema.mjs','../protected-ravscore-continuation-checkpoint.mjs',
      '../ravscore-continuation-checkpoint.mjs','../../js/core/ravscore-integrated-state-pipeline.js',
      '../../js/core/ravscore-candidate-g-state-pipeline.js','../../js/core/ravscore-model-contract.js',
      '../rollback-assets/ravscore-model-contract.js','./coastal-point-staging-contract.mjs',
      './ravscore-candidate-g-rollback-runtime.mjs','./ravscore-continuation-implementation-contract.mjs']),
  }),
  'scripts/protected-private-production-runtime.mjs':Object.freeze({
    sha256:'e41b0434e14dd181c5ca3f6313456274c4fa5fcc9e97029e49f300ae0d4e4762',
    imports:Object.freeze(['./private-production-runtime-bundle.mjs','./lib/supabase-admin-rest.mjs','../js/core/ravscore-model-contract.js',
      './lib/r2-private-runtime-storage.mjs','./lib/private-weather-component-inventory.mjs','./lib/bounded-conditions-predecessor-transition.mjs']),
  }),
  'scripts/lib/historical-wave-input-transition.mjs':Object.freeze({
    sha256:'fcc199d299c5173dae8fcb7ea8726e6717c2f3aeaaf038f5588a010fcc0460ef',
    imports:Object.freeze(['../../js/core/ravscore-model-contract.js','../private-production-runtime-bundle.mjs','./ravscore-recovery-replay.mjs']),
  }),
  'scripts/build-public-coastal-parts-v2.mjs':Object.freeze({
    sha256:'ad4dcfb1158639be600b1740453841f130539cf34f3f8e73158e3ad53fb99105',imports:Object.freeze([]),
  }),
  'scripts/private-production-runtime-bundle.mjs':Object.freeze({
    sha256:'2eeff25c6d6e769c7a5d9b414bfed574e0105e7cb24d0bd1578e7700781d5529',
    imports:Object.freeze(['../js/core/ravscore-model-contract.js','./lib/bounded-conditions-predecessor-transition.mjs','./lib/private-weather-component-inventory.mjs']),
  }),
});
const sha=v=>crypto.createHash('sha256').update(v).digest('hex');
const bytesCache=new Map();
const env=()=>Object.fromEntries(['PATH','Path','SystemRoot','WINDIR','TEMP','TMP','LANG','LC_ALL']
  .filter(k=>typeof process.env[k]==='string').map(k=>[k,process.env[k]]));
const fixedEnv=()=>({...env(),GIT_NO_LAZY_FETCH:'1',GIT_NO_REPLACE_OBJECTS:'1',GIT_TERMINAL_PROMPT:'0',
  GIT_CONFIG_COUNT:'1',GIT_CONFIG_KEY_0:'protocol.allow',GIT_CONFIG_VALUE_0:'never'});
const git=async(args,encoding=null)=>(await execute('git',['-C',ROOT,...args],{encoding,env:fixedEnv(),timeout:30000,maxBuffer:16*1024*1024})).stdout;
function relative(value){
  assert.equal(typeof value,'string');assert.match(value,/^[A-Za-z0-9_./-]+$/);
  assert.equal(path.posix.normalize(value),value);assert(value!=='.'&&value!=='..'&&!value.startsWith('../')&&!path.posix.isAbsolute(value));return value;
}
const inside=(root,file)=>{const r=path.relative(root,file);return r&&r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r);};
function identity(s){assert(s.isDirectory()&&!s.isSymbolicLink()&&s.ino>0n);return [s.dev,s.ino,s.birthtimeNs];}
async function noLinks(file){let at=path.parse(file).root;for(const p of path.relative(at,file).split(path.sep).filter(Boolean)){
  at=path.join(at,p);assert(!(await fs.lstat(at)).isSymbolicLink(),'Frozen source must not traverse links');}}
async function inventory(){
  assert.equal(String(await git(['rev-parse',HEAD+'^{tree}'],'utf8')).trim(),TREE);
  return new Map(String(await git(['ls-tree','-r','-z','--full-tree',HEAD],'utf8')).split('\0').filter(Boolean).flatMap(row=>{
    const m=/^(100644|100755) blob ([a-f0-9]{40})\t(.+)$/.exec(row);return m?[[relative(m[3]),m[2]]]:[];
  }));
}
async function bytes(file,index){relative(file);assert(index.has(file),'Fixed regular Git source leaf required: '+file);
  if(!bytesCache.has(file))bytesCache.set(file,Buffer.from(await git(['cat-file','blob',HEAD+':'+file])));return bytesCache.get(file);}
const WORKFLOW='scripts/private-production-runtime-workflow.mjs';
const SEED_FILES=Object.freeze([SCANNER,MODEL_SCANNER,C,I,'package.json']);
const DECLARED_MODULES=Object.freeze([SCANNER,MODEL_SCANNER,C,I,T,WORKFLOW,CP,ASSERTION,
  'scripts/protected-private-production-runtime.mjs','scripts/protected-ravscore-continuation-checkpoint.mjs',
  'scripts/private-production-runtime-bundle.mjs','js/core/ravscore-model-contract.js',
  'scripts/lib/private-weather-component-pack.mjs']);

async function selected(index,importCapsuleLeaf){
  const scanner=await importCapsuleLeaf(MODEL_SCANNER);
  const pending=[BUILDER,SCANNER,MODEL_SCANNER,ORIGIN,C,I,T,CP,'package.json',
    'scripts/private-production-runtime-workflow.mjs',
    'scripts/protected-ravscore-continuation-checkpoint.mjs','scripts/private-production-runtime-bundle.mjs',
    'scripts/fixtures/statistics-preference-revision-input.json','scripts/fixtures/account-assistant-successor-inputs.json',
    'scripts/lib/private-weather-storage-abi.json','scripts/copy-public-delivery-shards.mjs',
    'scripts/lib/dmi-marine-zone-exclusions.json','scripts/lib/copernicus-component-spatial-policy.json'];
  for(const [file,binding,count] of [[C,profile.candidate,profile.candidateFiles],
    [I,profile.integrated,profile.integratedFiles]]){
    const generated=await importCapsuleLeaf(file);
    assert.equal(generated.GENERATED_RAVSCORE_MODEL_BUNDLE_SHA256,binding);
    const rows=generated.GENERATED_RAVSCORE_MODEL_BUNDLE_MANIFEST.files;assert.equal(rows.length,count);
    const field=file===C?'file':'path';
    const paths=rows.map(row=>relative(row[field]));assert.equal(new Set(paths).size,count);
    pending.push(...paths);
  }
  const t=(await bytes(T,index)).toString('utf8');
  const list=/export const RAVSCORE_CONTINUATION_IMPLEMENTATION_FILES = Object\.freeze\(\[\n((?:  '[A-Za-z0-9_./-]+',\n)+)\]\);/.exec(t);assert(list);
  const tFiles=[...list[1].matchAll(/  '([^']+)',\n/g)].map(m=>relative(m[1]));assert.equal(tFiles.length,12);pending.push(...tFiles);
  // The eleven fixed canonical-chain migrations, not a copy of all source/history.
  for(const name of ['20261010130000_owner_export_origin_bound_successor.sql','20261012200000_checkpoint_cas_single_projection_successor.sql',
    '20261013210000_account_assistant_original_bound_successor.sql','20261013220000_current_grid_original_bound_successor.sql',
    '20261013230000_account_statistics_revision.sql','20261016060000_native_sampling_identity_original_bound_successor.sql',
    '20261017020000_current_memory_warmup_original_bound_successor.sql',
    '20261017140000_established_native_current_origin_bound_successor.sql',
    '20261019060000_last_mile_enclosure_original_bound_successor.sql',
    '20261019100000_account_statistics_assistant_original_bound_successor.sql',
    '20261021150500_native_original_continuity_original_bound_successor.sql'])pending.push('supabase/migrations/'+name);
  for(const row of profile.additionalMigrations){
    pending.push(row.path);assert.equal(sha(await bytes(row.path,index)),row.sha256,'Whole fixed predecessor migration');
  }
  const found=new Set();
  while(pending.length){const file=pending.pop();if(found.has(file))continue;found.add(file);
    if(!/\.(js|mjs|ts)$/.test(file))continue;
    const reviewed=REVIEWED[file],source=await bytes(file,index);
    if(reviewed)assert.equal(sha(source),reviewed.sha256,'Whole reviewed frozen import inventory');
    for(const specifier of reviewed?reviewed.imports:scanner.modelSourceRelativeModuleSpecifiers(source.toString('utf8'),file)){
      const base=relative(path.posix.normalize(path.posix.join(path.posix.dirname(file),specifier.split(/[?#]/,1)[0])));
      const choices=path.posix.extname(base)?[base]:[base,base+'.js',base+'.mjs',base+'.json',base+'/index.js'];
      const target=choices.find(p=>index.has(p));assert(target,'Exact source import must resolve: '+file+' '+specifier);pending.push(target);
    }
  }
  assert.equal(sha(await bytes('supabase/migrations/20261016060000_native_sampling_identity_original_bound_successor.sql',index)),
    '10e26f9d095b6c06eee479eb11d821114b04e4db0dbdb7c6717c13200793f019');
  assert.equal(sha(await bytes('supabase/migrations/20261013230000_account_statistics_revision.sql',index)),
    'af4bd9d36f9a8d4badf3802d151acb2f16f2d5edd22ce095f8086167f2a00cae');
  assert.equal(sha(await bytes('supabase/migrations/20261017020000_current_memory_warmup_original_bound_successor.sql',index)),
    'c8fff609ea03bbc2e5c84bea57b1d7702b15e51cd27f1854692506b18369ef47');
  assert.equal(sha(await bytes('supabase/migrations/20261017140000_established_native_current_origin_bound_successor.sql',index)),
    'f1d12590cfc93047afa94cdf152fab6e77f2851807695f0771127a2fdf6122b5');
  assert.equal(sha(await bytes('supabase/migrations/20261019060000_last_mile_enclosure_original_bound_successor.sql',index)),
    '7d21e67a9d9b9ef5e1322a7e746120b289185ac09f24701044cbc7254617fd67');
  assert.equal(sha(await bytes(ORIGIN,index)),profile.originSha256);
  assert.equal(sha(await bytes('supabase/migrations/20261019100000_account_statistics_assistant_original_bound_successor.sql',index)),
    '9cb02d5fccdb5c9458a1f924c8f8c57510044492d2f326ab28c45ff735039d59');
  assert.equal(sha(await bytes('supabase/migrations/20261021150500_native_original_continuity_original_bound_successor.sql',index)),
    'b4594e2187c5326ef798551fdb12b596ce8b2bd0ae961b7529acf5b668ea5ccd');
  return [...found].sort();
}
const ORIGINAL_586_ASSERTION_SUFFIX=String.raw`
// ASSERTIONS ONLY over the WHOLE fixed e8f9 origin implementation.
// Remove this exact suffix to restore its original e6aac50d... Git bytes.
// No WeakMap snapshot/origin/ForPart/owner capability is created here.
async function frozen586OriginData(descriptor,conditions,centralContract) {
  const {validateProtectedPrivateRuntimeDescriptor} = await import('../protected-private-production-runtime.mjs');
  need(same(validateProtectedPrivateRuntimeDescriptor(descriptor),descriptor),'FROZEN_586_DESCRIPTOR');
  const binding=ravScoreModelBinding(),candidate=candidateBinding(),contracts=await privateRuntimeContractHashes();
  need(same(descriptor.modelBinding,binding)&&same(descriptor.contractHashes,contracts),'FROZEN_586_FAMILY');
  const parts=registryParts(centralContract),pairs=pairsFromConditions(conditions,parts);
  const currentSource=Object.freeze({sourceHead:descriptor.sourceHead,
    semanticContract:ESTABLISHED_NATIVE_CURRENT_SEMANTIC_CONTRACT,
    integrated:binding.modelBundleSha256,candidate:candidate.modelBundleSha256,
    continuation:contracts.continuationStateContractSha256,ownerPolicyGitBlob:SEED.ownerPolicyGitBlob});
  // Exact normal586 dispatch, including its WHOLE metadata586->584 parent.
  // That validator itself invokes the genuine fixed584 DATA-source assertion.
  if(conditions[ATTEST]?.kind===METADATA585_KIND
    &&conditions[ATTEST]?.predecessor?.sourceFamilyHead===METADATA585_SOURCE)
    await validateMetadata585Attestation(conditions[ATTEST],{descriptor,conditions,central:centralContract,pairs,currentSource});
  else if(conditions[ATTEST]?.kind===METADATA584_KIND)
    await validateMetadata584Attestation(conditions[ATTEST],{descriptor,conditions,central:centralContract,pairs,currentSource});
  else validateAttestation(conditions[ATTEST],{descriptor,conditions,central:centralContract,pairs,currentSource});
  need(conditions[ATTEST].registrySha256===digest(centralContract),'METADATA_REGISTRY_CHANGED');
  return {pairs,binding,candidate,contracts}; // Internal values only, never exported authority.
}
export async function assertFrozen586OriginSnapshotData(options) {
  need(arguments.length===1&&exact(options,['descriptor','conditions','centralContract','checkpoint']),'ARGUMENTS');
  const {descriptor,conditions,centralContract,checkpoint}=options;
  const {pairs,binding,candidate,contracts}=await frozen586OriginData(descriptor,conditions,centralContract);
  need(same(checkpoint.modelBinding,binding)&&same(checkpoint.candidateGRollbackCompanion?.modelBinding,candidate)
    &&checkpoint.continuationStateContractSha256===contracts.continuationStateContractSha256
    &&checkpoint.datasetId===conditions.datasetId&&checkpoint.productionReferenceAt===conditions.productionReferenceAt
    &&SHA.test(checkpoint.generationSha256),'FROZEN_586_CHECKPOINT');
  need(same(Object.keys(checkpoint.states??{}).sort(),[...pairs.keys()].sort())
    &&same(Object.keys(checkpoint.candidateGRollbackCompanion?.states??{}).sort(),[...pairs.keys()].sort()),'PARTS');
  for(const[id,pair]of pairs)need(same(pair.integrated,checkpoint.states[id])
    &&same(pair.candidate,checkpoint.candidateGRollbackCompanion.states[id]),'B_S_DIFFER');
  // Undefined: normal protected-S/GCM/original-auth are the caller's obligations.
}
export async function assertFrozen586MetadataOriginData(options) {
  need(arguments.length===1&&exact(options,['descriptor','conditions','centralContract']),'ARGUMENTS');
  await frozen586OriginData(options.descriptor,options.conditions,options.centralContract);
  // Undefined: no authenticated snapshot, metadata issuer or installation proof.
}
`;
// Kun navne/faste fejlkoder ændres; metadata585→584-dispatchen bevares hel.
const assertionNames=Object.freeze([
  Object.freeze(['// ASSERTIONS ONLY over the WHOLE fixed e8f9 origin implementation.',
    '// ASSERTIONS ONLY over the WHOLE fixed aab72 origin implementation.']),
  Object.freeze(['// Remove this exact suffix to restore its original e6aac50d... Git bytes.',
    '// Remove this exact suffix to restore its original 5ebeea93... Git bytes.']),
  Object.freeze(['// Exact normal586 dispatch, including its WHOLE metadata586->584 parent.',
    '// Exact normal587 dispatch, including its WHOLE metadata585->584 parent.']),
  Object.freeze(['frozen586OriginData','frozen587OriginData']),
  Object.freeze(['assertFrozen586OriginSnapshotData','assertFrozen587OriginSnapshotData']),
  Object.freeze(['assertFrozen586MetadataOriginData','assertFrozen587MetadataOriginData']),
  Object.freeze(['FROZEN_586_','FROZEN_587_']),
]);
const ORIGINAL_588_ASSERTION_SUFFIX=String.raw`
// ASSERTIONS ONLY over the WHOLE selected genuine588 origin implementation.
// Removing this suffix restores whole Git SHA-256 5fa3fe20041a82a7e287e21f4562f6bb82ffab253c69e0754208bb6e5c907b69.
// This is DATA validation, never a WeakMap origin/ForPart/finalizer capability.
async function frozen588OriginData(descriptor,conditions,centralContract) {
  const {validateProtectedPrivateRuntimeDescriptor} = await import('../protected-private-production-runtime.mjs');
  need(same(validateProtectedPrivateRuntimeDescriptor(descriptor),descriptor),'FROZEN_588_DESCRIPTOR');
  const binding=ravScoreModelBinding(),candidate=candidateBinding(),contracts=await privateRuntimeContractHashes();
  need(same(descriptor.modelBinding,binding)&&same(descriptor.contractHashes,contracts),'FROZEN_588_FAMILY');
  const parts=registryParts(centralContract),pairs=pairsFromConditions(conditions,parts);
  const currentSource=Object.freeze({sourceHead:descriptor.sourceHead,
    semanticContract:ESTABLISHED_NATIVE_CURRENT_SEMANTIC_CONTRACT,
    integrated:binding.modelBundleSha256,candidate:candidate.modelBundleSha256,
    continuation:contracts.continuationStateContractSha256,ownerPolicyGitBlob:SEED.ownerPolicyGitBlob});
  // Exactly actual588's normal DATA dispatch, including its complete585/584 parents.
  if(conditions[ATTEST]?.kind===METADATA585_KIND
    &&conditions[ATTEST]?.predecessor?.sourceFamilyHead===METADATA585_SOURCE)
    await validateMetadata585Attestation(conditions[ATTEST],{descriptor,conditions,central:centralContract,pairs,currentSource});
  else if(conditions[ATTEST]?.kind===METADATA584_KIND)
    await validateMetadata584Attestation(conditions[ATTEST],{descriptor,conditions,central:centralContract,pairs,currentSource});
  else validateAttestation(conditions[ATTEST],{descriptor,conditions,central:centralContract,pairs,currentSource});
  need(conditions[ATTEST].registrySha256===digest(centralContract),'METADATA_REGISTRY_CHANGED');
  return {pairs,binding,candidate,contracts};
}
export async function assertFrozen588OriginSnapshotData(options) {
  need(arguments.length===1&&exact(options,['descriptor','conditions','centralContract','checkpoint']),'ARGUMENTS');
  const {descriptor,conditions,centralContract,checkpoint}=options;
  const {pairs,binding,candidate,contracts}=await frozen588OriginData(descriptor,conditions,centralContract);
  need(same(checkpoint.modelBinding,binding)&&same(checkpoint.candidateGRollbackCompanion?.modelBinding,candidate)
    &&checkpoint.continuationStateContractSha256===contracts.continuationStateContractSha256
    &&checkpoint.datasetId===conditions.datasetId&&checkpoint.productionReferenceAt===conditions.productionReferenceAt
    &&SHA.test(checkpoint.generationSha256),'FROZEN_588_CHECKPOINT');
  need(same(Object.keys(checkpoint.states??{}).sort(),[...pairs.keys()].sort())
    &&same(Object.keys(checkpoint.candidateGRollbackCompanion?.states??{}).sort(),[...pairs.keys()].sort()),'PARTS');
  for(const[id,pair]of pairs)need(same(pair.integrated,checkpoint.states[id])
    &&same(pair.candidate,checkpoint.candidateGRollbackCompanion.states[id]),'B_S_DIFFER');
}
export async function assertFrozen588MetadataOriginData(options) {
  need(arguments.length===1&&exact(options,['descriptor','conditions','centralContract']),'ARGUMENTS');
  await frozen588OriginData(options.descriptor,options.conditions,options.centralContract);
}
`;
const ORIGINAL_591_ASSERTION_SUFFIX=String.raw`
// ASSERTIONS ONLY over the WHOLE immutable a157 issued591 origin implementation.
// Removing this suffix restores whole Git SHA-256 516d9f641bbf8de4fd8933e60a8a76621de4ec72c2d9492c1e43a94c74c9b67c.
// This is DATA validation, never a WeakMap origin/ForPart/finalizer capability.
async function frozen591OriginData(descriptor,conditions,centralContract) {
  const {validateProtectedPrivateRuntimeDescriptor} = await import('../protected-private-production-runtime.mjs');
  need(same(validateProtectedPrivateRuntimeDescriptor(descriptor),descriptor),'FROZEN_591_DESCRIPTOR');
  const binding=ravScoreModelBinding(),candidate=candidateBinding(),contracts=await privateRuntimeContractHashes();
  need(same(descriptor.modelBinding,binding)&&same(descriptor.contractHashes,contracts),'FROZEN_591_FAMILY');
  const parts=registryParts(centralContract),pairs=pairsFromConditions(conditions,parts);
  const currentSource=Object.freeze({sourceHead:descriptor.sourceHead,
    semanticContract:ESTABLISHED_NATIVE_CURRENT_SEMANTIC_CONTRACT,
    integrated:binding.modelBundleSha256,candidate:candidate.modelBundleSha256,
    continuation:contracts.continuationStateContractSha256,ownerPolicyGitBlob:SEED.ownerPolicyGitBlob});
  // Exactly actual591's normal DATA dispatch, including its complete585/584 parents.
  if(conditions[ATTEST]?.kind===METADATA585_KIND
    &&conditions[ATTEST]?.predecessor?.sourceFamilyHead===METADATA585_SOURCE)
    await validateMetadata585Attestation(conditions[ATTEST],{descriptor,conditions,central:centralContract,pairs,currentSource});
  else if(conditions[ATTEST]?.kind===METADATA584_KIND)
    await validateMetadata584Attestation(conditions[ATTEST],{descriptor,conditions,central:centralContract,pairs,currentSource});
  else validateAttestation(conditions[ATTEST],{descriptor,conditions,central:centralContract,pairs,currentSource});
  need(conditions[ATTEST].registrySha256===digest(centralContract),'METADATA_REGISTRY_CHANGED');
  return {pairs,binding,candidate,contracts};
}
export async function assertFrozen591OriginSnapshotData(options) {
  need(arguments.length===1&&exact(options,['descriptor','conditions','centralContract','checkpoint']),'ARGUMENTS');
  const {descriptor,conditions,centralContract,checkpoint}=options;
  const {pairs,binding,candidate,contracts}=await frozen591OriginData(descriptor,conditions,centralContract);
  need(same(checkpoint.modelBinding,binding)&&same(checkpoint.candidateGRollbackCompanion?.modelBinding,candidate)
    &&checkpoint.continuationStateContractSha256===contracts.continuationStateContractSha256
    &&checkpoint.datasetId===conditions.datasetId&&checkpoint.productionReferenceAt===conditions.productionReferenceAt
    &&SHA.test(checkpoint.generationSha256),'FROZEN_591_CHECKPOINT');
  need(same(Object.keys(checkpoint.states??{}).sort(),[...pairs.keys()].sort())
    &&same(Object.keys(checkpoint.candidateGRollbackCompanion?.states??{}).sort(),[...pairs.keys()].sort()),'PARTS');
  for(const[id,pair]of pairs)need(same(pair.integrated,checkpoint.states[id])
    &&same(pair.candidate,checkpoint.candidateGRollbackCompanion.states[id]),'B_S_DIFFER');
}
export async function assertFrozen591MetadataOriginData(options) {
  need(arguments.length===1&&exact(options,['descriptor','conditions','centralContract']),'ARGUMENTS');
  await frozen591OriginData(options.descriptor,options.conditions,options.centralContract);
}
`;
const ORIGINAL_590_ASSERTION_SUFFIX=ORIGINAL_588_ASSERTION_SUFFIX
  .replace('// Removing this suffix restores whole Git SHA-256 5fa3fe20041a82a7e287e21f4562f6bb82ffab253c69e0754208bb6e5c907b69.',
    '// The source-owned selected590 origin SHA and whole inverse are checked by this host.')
  .replaceAll('588','590');
const SOURCE_594_ASSERTION_SUFFIX=ORIGINAL_591_ASSERTION_SUFFIX
  .replaceAll('591','594')
  .replace('a157 issued594','37a34703 issued594')
  .replace('516d9f641bbf8de4fd8933e60a8a76621de4ec72c2d9492c1e43a94c74c9b67c',
    'b791c803b5d41fd036e01d25bd85f7298e3652abd6d44e49b68b04a0f7cfd4fa');
// New normal597 originals only. This is deliberately not a retag of the594
// metadata assertion: a metadata-only working view is not a new597 B/S bank.
const SOURCE_597_ASSERTION_SUFFIX=String.raw`
// DATA assertions over whole immutable803f normal597 origin implementation.
// No original/ForPart/finalizer handle or metadata admission is minted here.
async function source597OriginData(descriptor,conditions,centralContract) {
  const {validateProtectedPrivateRuntimeDescriptor} = await import('../protected-private-production-runtime.mjs');
  need(same(validateProtectedPrivateRuntimeDescriptor(descriptor),descriptor),'SOURCE_597_DESCRIPTOR');
  const binding=ravScoreModelBinding(),candidate=candidateBinding(),contracts=await privateRuntimeContractHashes();
  need(same(descriptor.modelBinding,binding)&&same(descriptor.contractHashes,contracts),'SOURCE_597_FAMILY');
  const parts=registryParts(centralContract),pairs=pairsFromConditions(conditions,parts);
  const currentSource=Object.freeze({sourceHead:descriptor.sourceHead,
    semanticContract:ESTABLISHED_NATIVE_CURRENT_SEMANTIC_CONTRACT,
    integrated:binding.modelBundleSha256,candidate:candidate.modelBundleSha256,
    continuation:contracts.continuationStateContractSha256,ownerPolicyGitBlob:SEED.ownerPolicyGitBlob});
  need(conditions[ATTEST]?.kind===KIND&&conditions[ATTEST]?.transition==='NORMAL_STRICT_CONTINUATION','SOURCE_597_NORMAL_GENERATION_REQUIRED');
  validateAttestation(conditions[ATTEST],{descriptor,conditions,central:centralContract,pairs,currentSource});
  need(conditions[ATTEST].registrySha256===digest(centralContract),'METADATA_REGISTRY_CHANGED');
  return {pairs,binding,candidate,contracts};
}
export async function assertSource597OriginSnapshotData(options) {
  need(arguments.length===1&&exact(options,['descriptor','conditions','centralContract','checkpoint']),'ARGUMENTS');
  const {descriptor,conditions,centralContract,checkpoint}=options;
  const {pairs,binding,candidate,contracts}=await source597OriginData(descriptor,conditions,centralContract);
  need(same(checkpoint.modelBinding,binding)&&same(checkpoint.candidateGRollbackCompanion?.modelBinding,candidate)
    &&checkpoint.continuationStateContractSha256===contracts.continuationStateContractSha256
    &&checkpoint.datasetId===conditions.datasetId&&checkpoint.productionReferenceAt===conditions.productionReferenceAt
    &&SHA.test(checkpoint.generationSha256),'SOURCE_597_CHECKPOINT');
  need(same(Object.keys(checkpoint.states??{}).sort(),[...pairs.keys()].sort())
    &&same(Object.keys(checkpoint.candidateGRollbackCompanion?.states??{}).sort(),[...pairs.keys()].sort()),'PARTS');
  for(const[id,pair]of pairs)need(same(pair.integrated,checkpoint.states[id])
    &&same(pair.candidate,checkpoint.candidateGRollbackCompanion.states[id]),'B_S_DIFFER');
}
`;
const SOURCE_598_ASSERTION_SUFFIX=String.raw`
// DATA assertions over whole selected normal598 origin implementation.
// No original/ForPart/finalizer handle or metadata admission is minted here.
async function source598OriginData(descriptor,conditions,centralContract) {
  const {validateProtectedPrivateRuntimeDescriptor} = await import('../protected-private-production-runtime.mjs');
  need(same(validateProtectedPrivateRuntimeDescriptor(descriptor),descriptor),'SOURCE_598_DESCRIPTOR');
  const binding=ravScoreModelBinding(),candidate=candidateBinding(),contracts=await privateRuntimeContractHashes();
  need(same(descriptor.modelBinding,binding)&&same(descriptor.contractHashes,contracts),'SOURCE_598_FAMILY');
  const parts=registryParts(centralContract),pairs=pairsFromConditions(conditions,parts);
  const currentSource=Object.freeze({sourceHead:descriptor.sourceHead,
    semanticContract:ESTABLISHED_NATIVE_CURRENT_SEMANTIC_CONTRACT,
    integrated:binding.modelBundleSha256,candidate:candidate.modelBundleSha256,
    continuation:contracts.continuationStateContractSha256,ownerPolicyGitBlob:SEED.ownerPolicyGitBlob});
  need(conditions[ATTEST]?.kind===KIND&&conditions[ATTEST]?.transition==='NORMAL_STRICT_CONTINUATION','SOURCE_598_NORMAL_GENERATION_REQUIRED');
  validateAttestation(conditions[ATTEST],{descriptor,conditions,central:centralContract,pairs,currentSource});
  need(conditions[ATTEST].registrySha256===digest(centralContract),'METADATA_REGISTRY_CHANGED');
  return {pairs,binding,candidate,contracts};
}
export async function assertSource598OriginSnapshotData(options) {
  need(arguments.length===1&&exact(options,['descriptor','conditions','centralContract','checkpoint']),'ARGUMENTS');
  const {descriptor,conditions,centralContract,checkpoint}=options;
  const {pairs,binding,candidate,contracts}=await source598OriginData(descriptor,conditions,centralContract);
  need(same(checkpoint.modelBinding,binding)&&same(checkpoint.candidateGRollbackCompanion?.modelBinding,candidate)
    &&checkpoint.continuationStateContractSha256===contracts.continuationStateContractSha256
    &&checkpoint.datasetId===conditions.datasetId&&checkpoint.productionReferenceAt===conditions.productionReferenceAt
    &&SHA.test(checkpoint.generationSha256),'SOURCE_598_CHECKPOINT');
  need(same(Object.keys(checkpoint.states??{}).sort(),[...pairs.keys()].sort())
    &&same(Object.keys(checkpoint.candidateGRollbackCompanion?.states??{}).sort(),[...pairs.keys()].sort()),'PARTS');
  for(const[id,pair]of pairs)need(same(pair.integrated,checkpoint.states[id])
    &&same(pair.candidate,checkpoint.candidateGRollbackCompanion.states[id]),'B_S_DIFFER');
}
`;
const SOURCE_599_ASSERTION_SUFFIX=String.raw`
// DATA assertions over whole selected normal598 origin implementation.
// No original/ForPart/finalizer handle or metadata admission is minted here.
async function source599OriginData(descriptor,conditions,centralContract) {
  const {validateProtectedPrivateRuntimeDescriptor} = await import('../protected-private-production-runtime.mjs');
  need(same(validateProtectedPrivateRuntimeDescriptor(descriptor),descriptor),'SOURCE_599_DESCRIPTOR');
  const binding=ravScoreModelBinding(),candidate=candidateBinding(),contracts=await privateRuntimeContractHashes();
  need(same(descriptor.modelBinding,binding)&&same(descriptor.contractHashes,contracts),'SOURCE_599_FAMILY');
  const parts=registryParts(centralContract),pairs=pairsFromConditions(conditions,parts);
  const currentSource=Object.freeze({sourceHead:descriptor.sourceHead,
    semanticContract:ESTABLISHED_NATIVE_CURRENT_SEMANTIC_CONTRACT,
    integrated:binding.modelBundleSha256,candidate:candidate.modelBundleSha256,
    continuation:contracts.continuationStateContractSha256,ownerPolicyGitBlob:SEED.ownerPolicyGitBlob});
  need(conditions[ATTEST]?.kind===KIND&&conditions[ATTEST]?.transition==='NORMAL_STRICT_CONTINUATION','SOURCE_599_NORMAL_GENERATION_REQUIRED');
  validateAttestation(conditions[ATTEST],{descriptor,conditions,central:centralContract,pairs,currentSource});
  need(conditions[ATTEST].registrySha256===digest(centralContract),'METADATA_REGISTRY_CHANGED');
  return {pairs,binding,candidate,contracts};
}
export async function assertSource599OriginSnapshotData(options) {
  need(arguments.length===1&&exact(options,['descriptor','conditions','centralContract','checkpoint']),'ARGUMENTS');
  const {descriptor,conditions,centralContract,checkpoint}=options;
  const {pairs,binding,candidate,contracts}=await source599OriginData(descriptor,conditions,centralContract);
  need(same(checkpoint.modelBinding,binding)&&same(checkpoint.candidateGRollbackCompanion?.modelBinding,candidate)
    &&checkpoint.continuationStateContractSha256===contracts.continuationStateContractSha256
    &&checkpoint.datasetId===conditions.datasetId&&checkpoint.productionReferenceAt===conditions.productionReferenceAt
    &&SHA.test(checkpoint.generationSha256),'SOURCE_599_CHECKPOINT');
  need(same(Object.keys(checkpoint.states??{}).sort(),[...pairs.keys()].sort())
    &&same(Object.keys(checkpoint.candidateGRollbackCompanion?.states??{}).sort(),[...pairs.keys()].sort()),'PARTS');
  for(const[id,pair]of pairs)need(same(pair.integrated,checkpoint.states[id])
    &&same(pair.candidate,checkpoint.candidateGRollbackCompanion.states[id]),'B_S_DIFFER');
}
`;

const recentOriginalRelease=profile.originalRelease??null;
const ASSERTION_SUFFIX=recentOriginalRelease!==null
  ?SOURCE_599_ASSERTION_SUFFIX.replaceAll('source599OriginData',`source${recentOriginalRelease}OriginData`)
    .replaceAll('assertSource599OriginSnapshotData',`assertSource${recentOriginalRelease}OriginSnapshotData`)
    .replaceAll('SOURCE_599_',`SOURCE_${recentOriginalRelease}_`)
  :profile===SOURCE599_ORIGINAL_DATA_PROFILE?SOURCE_599_ASSERTION_SUFFIX:profile===SOURCE598_ORIGINAL_DATA_PROFILE?SOURCE_598_ASSERTION_SUFFIX:profile===SOURCE597_ORIGINAL_DATA_PROFILE?SOURCE_597_ASSERTION_SUFFIX:profile===SOURCE594_ORIGINAL_DATA_PROFILE?SOURCE_594_ASSERTION_SUFFIX:profile===FROZEN591?ORIGINAL_591_ASSERTION_SUFFIX:profile===FROZEN590?ORIGINAL_590_ASSERTION_SUFFIX:profile===FROZEN588?ORIGINAL_588_ASSERTION_SUFFIX:profile===FROZEN586?ORIGINAL_586_ASSERTION_SUFFIX:
  assertionNames.reduce((source,[before,after])=>{assert(source.includes(before));return source.replaceAll(before,after);},ORIGINAL_586_ASSERTION_SUFFIX);
if(profile===FROZEN587)assert.equal([...assertionNames].reverse().reduce(
  (source,[before,after])=>source.replaceAll(after,before),ASSERTION_SUFFIX),ORIGINAL_586_ASSERTION_SUFFIX,'Whole assertion-suffix inverse');
const METADATA_ASSERTION_SUFFIX='';
async function materializedBytes(file,index,gitReference){
  if(file===GIT_REFERENCE){assert(Buffer.isBuffer(gitReference));return gitReference;}
  if(file!==ASSERTION)return bytes(file,index);
  const original=await bytes(ORIGIN,index),suffix=ASSERTION_SUFFIX+METADATA_ASSERTION_SUFFIX;
  const derived=Buffer.concat([original,Buffer.from(suffix)]);
  assert.deepEqual(derived.subarray(0,derived.length-Buffer.byteLength(suffix)),original,'Whole old origin-module inverse');
  return derived;
}
async function exactTree(root,files,index,gitReference){
  const expected=new Set(files),seen=new Set();
  async function visit(directory,prefix=''){
    for(const leaf of await fs.readdir(directory)){const rel=prefix?prefix+'/'+leaf:leaf,file=path.resolve(directory,leaf),stat=await fs.lstat(file);
      assert(inside(root,file)&&!stat.isSymbolicLink());
      if(stat.isDirectory()){assert(files.some(p=>p.startsWith(rel+'/')));await visit(file,rel);}
      else {assert(stat.isFile()&&stat.nlink===1&&expected.has(rel),'Unknown source leaf is retained');
        assert.deepEqual(await fs.readFile(file),await materializedBytes(rel,index,gitReference),'Fixed producer source changed');seen.add(rel);}
    }
  }
  await visit(root);assert.deepEqual([...seen].sort(),files);
}
async function withSource(useVerifiedSource){
  if(profile===SOURCE599_ORIGINAL_DATA_PROFILE)assertSource599OriginalDataSourceSelected();
  if(profile===SOURCE599_CODE_PROFILE)assertSource599CodeSourceSelected();
  if(profile===SOURCE598_ORIGINAL_DATA_PROFILE)assertSource598OriginalDataSourceSelected();
  if(profile===SOURCE598_CODE_PROFILE)assertSource598CodeSourceSelected();
  if(profile===SOURCE597_ORIGINAL_DATA_PROFILE)assertSource597OriginalDataSourceSelected();
  if(profile===SOURCE597_CODE_PROFILE)assertSource597CodeSourceSelected();
  if(profile===SOURCE594_ORIGINAL_DATA_PROFILE)assertSource594OriginalDataSourceSelected();
  if(profile===SOURCE594_CODE_PROFILE)assertSource594CodeSourceSelected();
  if(profile===FROZEN591)assertFrozen591CodeSourceSelected(); // Fixed genuine591 before Git/temp/I/O.
  if(profile===FROZEN590)assertFrozen590CodeSourceSelected(); // FIRST: no selected parent, no Git/I/O.
  if(profile===FROZEN588)assertFrozen588CodeSourceSelected(); // FIRST: unselected code cannot reach Git/I/O.
  assert.equal(arguments.length,1,'No caller head/root/source override');assert.equal(typeof useVerifiedSource,'function');
  const index=await inventory();
  assert(!index.has(GIT_REFERENCE));
  // Same genuine object-store reference as run-frozen584-reconcile-source.
  // This does NOT claim frozen HEAD/source-clean or create an issuer.
  const gitDirectory=path.resolve(String(await git(['rev-parse','--absolute-git-dir'],'utf8')).trim());
  await noLinks(gitDirectory);assert.equal(await fs.realpath(gitDirectory),gitDirectory);
  const gitIdentity=identity(await fs.lstat(gitDirectory,{bigint:true}));
  const gitReference=Buffer.from('gitdir: '+gitDirectory.split(path.sep).join('/')+'\n');
  assert(!index.has(ASSERTION),'New assert-only leaf cannot shadow an issued Git source');
  const parent=await fs.realpath(os.tmpdir()),prefix=profile.temporaryPrefix,root=await fs.mkdtemp(path.join(parent,prefix));
  assert.equal(path.dirname(root),parent);assert.equal(await fs.realpath(root),root);
  const owned=identity(await fs.lstat(root,{bigint:true}));
  const written=new Set();
  let importsOpen=true;
  async function importCapsuleLeaf(file){
    assert(importsOpen&&DECLARED_MODULES.includes(file)&&written.has(file),'Undeclared or closed capsule module');
    const verifiedLeaf=path.resolve(root,file);
    assert(inside(root,verifiedLeaf),'Invalid capsule module location');
    await noLinks(root);
    assert.deepEqual(identity(await fs.lstat(root,{bigint:true})),owned,'Invalid capsule host');
    await exactTree(root,[...written].sort(),index,gitReference);
    const verifiedLeafUrl=pathToFileURL(verifiedLeaf);
    return import(verifiedLeafUrl.href);
  }
  async function materialize(file){
    const output=path.resolve(root,file);
    assert(inside(root,output));
    await fs.mkdir(path.dirname(output),{recursive:true});
    await fs.writeFile(output,await materializedBytes(file,index,gitReference),{flag:'wx',mode:0o600});
    written.add(file);
  }
  let result,first,hasFirst=false;
  try{
    for(const file of [...SEED_FILES,GIT_REFERENCE])await materialize(file);
    const sourceFiles=await selected(index,importCapsuleLeaf);
    for(const file of [...sourceFiles,...(ASSERTION===null?[]:[ASSERTION])]){
      if(!written.has(file))await materialize(file);
    }
    await exactTree(root,[...written].sort(),index,gitReference);
    const builderArgs=profile.builderArgs??(
      (profile===SOURCE599_CODE_PROFILE||profile===SOURCE599_ORIGINAL_DATA_PROFILE)?['--assistant-after598','--check']:
      (profile===SOURCE598_CODE_PROFILE||profile===SOURCE598_ORIGINAL_DATA_PROFILE)?['--assistant-after597','--check']:
      (profile===SOURCE597_CODE_PROFILE||profile===SOURCE597_ORIGINAL_DATA_PROFILE)?['--scalar597-later-h0','--check']:
      (profile===SOURCE594_CODE_PROFILE||profile===SOURCE594_ORIGINAL_DATA_PROFILE)?['--installed593-origin591-successor','--check']:
      profile===FROZEN591?['--public590-successor','--check']:
      profile===FROZEN590?['--public588-successor','--check']:
      profile===FROZEN588?['--public587-successor','--check']:['--check']);
    const checked=await execute(process.execPath,[path.join(root,BUILDER),...builderArgs],{cwd:root,env:fixedEnv(),timeout:60000,maxBuffer:1024*1024});
    assert.equal(checked.stdout.trim(),profile.builderChecked);
    const continuation=await importCapsuleLeaf(T);
    assert.equal(await continuation.ravScoreContinuationImplementationSha256({repositoryRoot:root}),
      RUNTIME_CONTRACTS.continuationStateContractSha256);
    const workflow=await importCapsuleLeaf(WORKFLOW);
    assert.deepEqual(await workflow.privateRuntimeContractHashes({repositoryRoot:root}),RUNTIME_CONTRACTS,
      'Genuine fixed predecessor B/S persisted runtime contracts');
    await exactTree(root,[...written].sort(),index,gitReference);
    await noLinks(gitDirectory);assert.deepEqual(identity(await fs.lstat(gitDirectory,{bigint:true})),gitIdentity);
    result=await useVerifiedSource(root,importCapsuleLeaf);
  }catch(error){first=error;hasFirst=true;}
  importsOpen=false;
  const files=[...written].sort();
  try{
    await noLinks(gitDirectory);assert.equal(await fs.realpath(gitDirectory),gitDirectory);
    assert.deepEqual(identity(await fs.lstat(gitDirectory,{bigint:true})),gitIdentity);
    await noLinks(root);assert.equal(await fs.realpath(root),root);assert.equal(path.dirname(root),parent);assert(path.basename(root).startsWith(prefix));
    assert.deepEqual(identity(await fs.lstat(root,{bigint:true})),owned);await exactTree(root,files,index,gitReference);
    for(const file of files)await fs.unlink(path.join(root,file));
    const dirs=new Set();for(const file of files){let p=path.posix.dirname(file);while(p!=='.'){dirs.add(p);p=path.posix.dirname(p);}}
    for(const p of [...dirs].sort((a,b)=>b.length-a.length))await fs.rmdir(path.join(root,p));await fs.rmdir(root);
  }catch(error){if(!hasFirst){first=error;hasFirst=true;}}
  if(hasFirst)throw first;return result;
}

  return withSource;
}
const FROZEN586=Object.freeze({
  head:'7df56f36f705db641b3f9476ee8ca1b4c4cfed0c',tree:'57192d6d5cfbd8709f3558ad8afaaf10dd6cafe0',
  builder:'scripts/build-native-original-continuity-successor.mjs',
  builderChecked:'Exact post585 native-original-continuity metadata source checked; no installation or state admission.',
  assertion:'scripts/lib/established-native-current-origin-586-assertion.mjs',temporaryPrefix:'rr-a586-source-',
  candidate:'eb042ae79b64df21537421283a0d62d39af22c2d1a38707e530970af6bc7c8dd',candidateFiles:96,
  integrated:'6d8f7cca203b5f7ee5155f3c0cdb39403a02fd0eb30fecaca5070ef9f814a805',integratedFiles:95,
  originSha256:'b67f460aa9b01ff9d0ff03bfbbed5c9d570425196bf929f9bd8d7b4b67b586b1',
  additionalMigrations:Object.freeze([]),
  runtimeContracts:Object.freeze({
    continuationStateContractSha256:'d2d93920aacc4be877da22c7b9e31e21426e647227a2c5018ee14b3a267500c7',
    fullRuntimeContractSha256:'ede0b53b8ed0f3fa5d0e505ea7c07d98969dc7a38fe94ae034a85f9c5d5af7ff',
    publicProjectionContractSha256:'c495b80c7ca8906d81ae0a58f340fe693f79acce51ca6efc7933681d9505da09'}),
});
const FROZEN587=Object.freeze({
  head:'aab72babd27175a4276c2a2f1965c74bb021b4af',tree:'959f63d40c3980e804caa750da227cbd96e34a49',
  builder:'scripts/build-assistant-later-h0-successor.mjs',
  builderChecked:'Exact original-preserving assistant later-H0 metadata source checked; no installation or state admission.',
  assertion:'scripts/lib/established-native-current-origin-587-assertion.mjs',temporaryPrefix:'rr-a587-source-',
  candidate:'5c0b6a2c6ceb4ba9c5f224cb5d3fda693f300a8902da3f7561167f72cbab78b4',candidateFiles:98,
  integrated:'5584d8e59f8d21785fd08b32f9beb22cf879cdb4892a11ede24eb862d9a0dca2',integratedFiles:97,
  originSha256:'5ebeea93ee7da95011ecc3c589e2a1a54a7ac821ad938997aea0b6444aa607bf',
  additionalMigrations:Object.freeze([Object.freeze({
    path:'supabase/migrations/20261022181403_assistant_later_h0_original_bound_successor.sql',
    sha256:'b14ec45f920a86b9b055f4c30c716695fee767e25564249ac22ca448e1776fa7'})]),
  runtimeContracts:Object.freeze({
    continuationStateContractSha256:'cd3a3648ad5093662871559aa39d77671eda27edf1f9edc82a104c5430a43a21',
    fullRuntimeContractSha256:'ede0b53b8ed0f3fa5d0e505ea7c07d98969dc7a38fe94ae034a85f9c5d5af7ff',
    publicProjectionContractSha256:'c495b80c7ca8906d81ae0a58f340fe693f79acce51ca6efc7933681d9505da09'}),
});
// Den kvalificerede588-kilde er målt fra b574's uændrede Gittræ.
// De otte felter er kildeejede; ingen caller-/miljøoverrides eller runtimeadgang.
export const FROZEN588_CODE_SOURCE_PROVENANCE=Object.freeze({
  selected:true,head:'b57480082fb16f31ed4e4aa2bc308fff9abfe2d0',tree:'fe3b9bf6270c2a506aac003d57e1e4d2a7d491de',candidateFiles:98,integratedFiles:97,
  originSha256:'5fa3fe20041a82a7e287e21f4562f6bb82ffab253c69e0754208bb6e5c907b69',
  partPipelineSha256:'8e979128a682a7324d7defcc3d2d2dfa5edc85ebc22d4ae714810aa085490758',
  fullRuntimeContractSha256:'ede0b53b8ed0f3fa5d0e505ea7c07d98969dc7a38fe94ae034a85f9c5d5af7ff',
  publicProjectionContractSha256:'c495b80c7ca8906d81ae0a58f340fe693f79acce51ca6efc7933681d9505da09',
});
const FROZEN588=Object.freeze({
  ...FROZEN588_CODE_SOURCE_PROVENANCE,
  builder:'scripts/build-assistant-later-h0-successor.mjs',
  builderChecked:'Exact original-preserving assistant later-H0 metadata source checked; no installation or state admission.',
  assertion:'scripts/lib/established-native-current-origin-588-assertion.mjs',temporaryPrefix:'rr-a588-source-',
  candidate:'00905533cd243ffce8e507beedbc39c8dba26e635b59fa154e6f9ab20575780c',
  integrated:'5348f3ae7401d3a09dd180d45690f56b3cfec4a30af5a4928bdd9581f9d8ebac',
  additionalMigrations:Object.freeze([...FROZEN587.additionalMigrations,Object.freeze({
    path:'supabase/migrations/20261025110000_assistant_public587_later_h0_original_bound_successor.sql',
    sha256:'363d3f304150e8abd61e0217848839bd7babb4e5687f3e61a1a6e84b948f589f'})]),
  runtimeContracts:Object.freeze({
    continuationStateContractSha256:'d98559d56d7bfe9b141cf1ddab73cddffb688a3b6766f5f9f3779b226f573701',
    fullRuntimeContractSha256:FROZEN588_CODE_SOURCE_PROVENANCE.fullRuntimeContractSha256,
    publicProjectionContractSha256:FROZEN588_CODE_SOURCE_PROVENANCE.publicProjectionContractSha256}),
});

export const FROZEN590_CODE_SOURCE_PROVENANCE=Object.freeze({
  selected:true,head:'2712b6556acd33d3d06ff1a9b5f55b5b620f1ee9',tree:'e3fa7dd3eb7ec873deefb73148ad6bae0f0df725',candidateFiles:98,integratedFiles:97,
  originSha256:'bc3da0ace8094f36bc221e5d023620e42f8153e9082780141e48372ca7c1f2b0',partPipelineSha256:'8e979128a682a7324d7defcc3d2d2dfa5edc85ebc22d4ae714810aa085490758',
  fullRuntimeContractSha256:'ede0b53b8ed0f3fa5d0e505ea7c07d98969dc7a38fe94ae034a85f9c5d5af7ff',publicProjectionContractSha256:'c495b80c7ca8906d81ae0a58f340fe693f79acce51ca6efc7933681d9505da09',
});
const FROZEN590=Object.freeze({
  ...FROZEN590_CODE_SOURCE_PROVENANCE,
  builder:'scripts/build-assistant-later-h0-successor.mjs',
  builderChecked:'Exact original-preserving calendar588 later-H0 metadata source checked; no installation or state admission.',
  assertion:'scripts/lib/established-native-current-origin-590-assertion.mjs',temporaryPrefix:'rr-a590-source-',
  candidate:'bca59cb435cb3f35041c665d2954f0ef04b189b572219771fc5628e4f7ccb551',
  integrated:'4c94c24e7d14d66c20cc3c2c3d0389cadb0c3e9e76fcfe692943c6087df56819',
  additionalMigrations:Object.freeze([...FROZEN588.additionalMigrations,Object.freeze({
    path:'supabase/migrations/20261027124633_assistant_public588_later_h0_original_bound_successor.sql',
    sha256:'eb0262716b66d29d52bf0ac4412c475ab5e9ea69e1cad15eabc9a31b48bcf821'})]),
  runtimeContracts:Object.freeze({
    continuationStateContractSha256:'d444e6141038f56dd04b97a55eefe07bbd98f122fb3b76a43bdddacff2d88c8a',
    fullRuntimeContractSha256:FROZEN590_CODE_SOURCE_PROVENANCE.fullRuntimeContractSha256,
    publicProjectionContractSha256:FROZEN590_CODE_SOURCE_PROVENANCE.publicProjectionContractSha256}),
});

// Genuine issued591 CODE and DATA bank for the ordinary later-H0 assistant successor.
// This fixed selection creates no original handle, SOURCE permission or runtime admission.
export const FROZEN591_CODE_SOURCE_PROVENANCE=Object.freeze({
  "selected":true,
  "head":"a157c265949da661827d375db61f9e1e8c4fd6a0",
  "tree":"54b020c90661caa31b4e5e1eceedbe827336e4b9",
  "candidateFiles":98,
  "integratedFiles":97,
  "originSha256":"516d9f641bbf8de4fd8933e60a8a76621de4ec72c2d9492c1e43a94c74c9b67c",
  "partPipelineSha256":"8e979128a682a7324d7defcc3d2d2dfa5edc85ebc22d4ae714810aa085490758",
  "fullRuntimeContractSha256":"ede0b53b8ed0f3fa5d0e505ea7c07d98969dc7a38fe94ae034a85f9c5d5af7ff",
  "publicProjectionContractSha256":"c495b80c7ca8906d81ae0a58f340fe693f79acce51ca6efc7933681d9505da09"
});
const FROZEN591=Object.freeze({
  ...FROZEN591_CODE_SOURCE_PROVENANCE,
  builder:'scripts/build-assistant-later-h0-successor.mjs',
  builderChecked:'Exact original-preserving assistant590 later-H0 metadata source checked; no installation or state admission.',
  assertion:'scripts/lib/established-native-current-origin-591-assertion.mjs',temporaryPrefix:'rr-a591-source-',
  candidate:'38738b7d7d3bfd74958ab2453422f2416338e99dac53d12f7098ad8c3539ec64',
  integrated:'ebd5ac3dac09b7afb51e46d18920f6932b478b7ef15bdd31190c128273cb6a54',
  additionalMigrations:Object.freeze([...FROZEN590.additionalMigrations,Object.freeze({
    path:'supabase/migrations/20261028223717_assistant_public590_later_h0_original_bound_successor.sql',
    sha256:'72b53fb08ea0e5cebcda7e1cbf3bc49a8a3f2417975daeb6daf530c9029c6835'})]),
  runtimeContracts:Object.freeze({
    continuationStateContractSha256:'b490f11d14cfe607839d7848bbcdb8e9df7abdfe62c82983e5247fb4ca3dcc0d',
    fullRuntimeContractSha256:FROZEN591_CODE_SOURCE_PROVENANCE.fullRuntimeContractSha256,
    publicProjectionContractSha256:FROZEN591_CODE_SOURCE_PROVENANCE.publicProjectionContractSha256}),
});

export const SOURCE594_CODE_SOURCE_PROVENANCE=Object.freeze({
  "selected": true,
  "purpose": "CODE_ONLY_NO_ORIGINAL_OR_RUNTIME_ADMISSION",
  "head": "37a34703d9ae8bfb2c28056f21a7ea73944033ae",
  "tree": "09aef7f6f5d965f565fadabea203b50687acc255",
  "candidateFiles": 100,
  "integratedFiles": 99,
  "originSha256": "b791c803b5d41fd036e01d25bd85f7298e3652abd6d44e49b68b04a0f7cfd4fa",
  "partPipelineSha256": "8e979128a682a7324d7defcc3d2d2dfa5edc85ebc22d4ae714810aa085490758",
  "fullRuntimeContractSha256": "ede0b53b8ed0f3fa5d0e505ea7c07d98969dc7a38fe94ae034a85f9c5d5af7ff",
  "publicProjectionContractSha256": "24e95d442450769ff233e42aa4b100842c353c8d28735defbbfef5d5457c99ec"
});
const SOURCE594_CODE_PROFILE=Object.freeze({
  ...SOURCE594_CODE_SOURCE_PROVENANCE,
  builder:'scripts/build-assistant-later-h0-successor.mjs',
  builderChecked:'Exact installed593/original591 later-H0 successor checked; no installation or state admission.',
  assertion:null,temporaryPrefix:'rr-source-a594-code-',
  candidate:'2d5cde5418270a02396e24a249f0b6bb09527366c1c110d8742a44cfe2ab459b',integrated:'08750e3667e5a221374762fccadccf08abf5e9f1ae8814ccc97bfc11880bf36c',
  additionalMigrations:Object.freeze([...FROZEN591.additionalMigrations,
    Object.freeze({path:'supabase/migrations/20261029183010_assistant_public591_later_h0_original_bound_successor.sql',sha256:'e5c7fb182d9491bd9222cb59dbefd3da4592867522dde805ea17e67c0d023e97'}),
    Object.freeze({path:'supabase/migrations/20261030105202_assistant_public591_later_h0_original_bound_successor.sql',sha256:'47c51886a58aa1cfbbc244a5469ace67521774499135666c26fccd8c7f291bfd'}),
    Object.freeze({
    path:'supabase/migrations/20261031070755_installed593_original591_later_h0_bound_successor.sql',
    sha256:'0d50a857aebf838c072ee7ccfc846fecd9744f9bb093eb6943b0484eee99c777'})]),
  runtimeContracts:Object.freeze({continuationStateContractSha256:'a6c0408f76b5de70a90959e254df78317f8282cb93c0edc85a71d36b9ef8dafa',
    fullRuntimeContractSha256:'ede0b53b8ed0f3fa5d0e505ea7c07d98969dc7a38fe94ae034a85f9c5d5af7ff',
    publicProjectionContractSha256:'24e95d442450769ff233e42aa4b100842c353c8d28735defbbfef5d5457c99ec'}),
});
// This is only an immutable DATA validator host. B/S, original attestations,
// registry/snapshot and fresh CURRENT/S versions must still be authenticated.
const SOURCE594_ORIGINAL_DATA_PROFILE=Object.freeze({...SOURCE594_CODE_PROFILE,
  purpose:'ORIGINAL_DATA_ASSERTIONS_ONLY_NO_ADMISSION',
  assertion:'scripts/lib/established-native-current-origin-594-assertion.mjs',temporaryPrefix:'rr-source-a594-data-'});

// Fixed source selection for a future assistant successor.803f is source data,
// never proof of installed597, a new normal597 B/S generation, or delivery.
export const SOURCE597_CODE_SOURCE_PROVENANCE=Object.freeze({
  selected:true,purpose:'CODE_ONLY_NO_ORIGINAL_OR_RUNTIME_ADMISSION',
  head:'803f2c7c61237cef5c5f6b39ce0eaac5e090fb84',tree:'a5df6f32aac090c948be97a4a5532bb07482a31d',
  candidateFiles:101,integratedFiles:100,
  originSha256:'e4ec3e1656669229b99a2dff0170db114ae31129c5c0584a3806c74ca90b4f42',
  partPipelineSha256:'8e979128a682a7324d7defcc3d2d2dfa5edc85ebc22d4ae714810aa085490758',
  fullRuntimeContractSha256:'ede0b53b8ed0f3fa5d0e505ea7c07d98969dc7a38fe94ae034a85f9c5d5af7ff',
  publicProjectionContractSha256:'24e95d442450769ff233e42aa4b100842c353c8d28735defbbfef5d5457c99ec',
});
const SOURCE597_CODE_PROFILE=Object.freeze({...SOURCE597_CODE_SOURCE_PROVENANCE,
  builder:'scripts/build-assistant-later-h0-successor.mjs',
  builderChecked:'Exact scalar597/original594 later-H0 source checked; no installation or state admission.',
  assertion:null,temporaryPrefix:'rr-source-a597-code-',
  candidate:'23d97454ec9578e441a0482cf028ae347b2da5ee2ed97560246b486ee46364c5',
  integrated:'68f118fbb07b252fab89f12ed0bf82816cd74b04afc306b00c2b3a8ccfe25c81',
  additionalMigrations:Object.freeze([...SOURCE594_CODE_PROFILE.additionalMigrations,
    Object.freeze({path:'supabase/migrations/20261104004400_scalar597_later_h0_original594_bound_successor.sql',
      sha256:'bc8735d450ed547d2c0116704a319ab8854a47e34bac86974541050260e2174e'})]),
  runtimeContracts:Object.freeze({continuationStateContractSha256:'67665c10d2bd134fb598af1c36a41c2d53bb2820344c577ada30bcfbd6afe8e1',
    fullRuntimeContractSha256:SOURCE597_CODE_SOURCE_PROVENANCE.fullRuntimeContractSha256,
    publicProjectionContractSha256:SOURCE597_CODE_SOURCE_PROVENANCE.publicProjectionContractSha256}),
});
const SOURCE597_ORIGINAL_DATA_PROFILE=Object.freeze({...SOURCE597_CODE_PROFILE,
  purpose:'NEW_NORMAL_597_ORIGINAL_DATA_ASSERTIONS_ONLY_NO_ADMISSION',
  assertion:'scripts/lib/established-native-current-origin-597-assertion.mjs',temporaryPrefix:'rr-source-a597-data-'});

// Inactive successor family with fixed old598 CODE provenance.
// This CODE selection and old tuple create no data/installation authority.
export const SOURCE598_CODE_SOURCE_PROVENANCE=Object.freeze({
  "selected": true,
  "purpose": "CODE_ONLY_NO_ORIGINAL_OR_RUNTIME_ADMISSION",
  "head": "82200280c42b9060f14be2721ba7b766e0ede5a6",
  "tree": "c69c1beed4275fb02af216a1c4741410555e2675",
  "candidateFiles": 101,
  "integratedFiles": 100,
  "originSha256": "fe1dad972fc236c42ebb3c9457d9c192f81ede06dd6e85a2978bdf6aa8407916",
  "partPipelineSha256": "8e979128a682a7324d7defcc3d2d2dfa5edc85ebc22d4ae714810aa085490758",
  "fullRuntimeContractSha256": "ede0b53b8ed0f3fa5d0e505ea7c07d98969dc7a38fe94ae034a85f9c5d5af7ff",
  "publicProjectionContractSha256": "24e95d442450769ff233e42aa4b100842c353c8d28735defbbfef5d5457c99ec"
});
const SOURCE598_CODE_PROFILE=Object.freeze({
  ...SOURCE598_CODE_SOURCE_PROVENANCE,
  builder:'scripts/build-assistant-later-h0-successor.mjs',
  builderChecked:'Præcis assistentkilde efter597 kontrolleret; ingen installation eller tilstandsoptagelse.',
  assertion:null,temporaryPrefix:'rr-source-a598-code-',
  candidate:'239ac83f1df6050438243068bba5d942c4e88a921d0b70d611a12f0c798d3f5a',
  integrated:'f8d8befa7ecda82f8194c0ca04142bd89f5c39e92ed37cda70afca8dded108d1',
  additionalMigrations:Object.freeze([...SOURCE597_CODE_PROFILE.additionalMigrations,
    Object.freeze({path:'supabase/migrations/20261105064515_assistant_after597_original597_bound_successor.sql',
      sha256:'8d566a81056b26a969cdf19107f8a39d97d799f20594141f94529f6d2a2fe98f'})]),
  runtimeContracts:Object.freeze({continuationStateContractSha256:'035008731e6fac3fca396110b3d0ff3486e4854baa99bd691e2a7ea541191579',
    fullRuntimeContractSha256:SOURCE598_CODE_SOURCE_PROVENANCE?.fullRuntimeContractSha256??null,
    publicProjectionContractSha256:SOURCE598_CODE_SOURCE_PROVENANCE?.publicProjectionContractSha256??null}),
});
const SOURCE598_ORIGINAL_DATA_PROFILE=Object.freeze({...SOURCE598_CODE_PROFILE,
  purpose:'NEW_NORMAL_598_ORIGINAL_DATA_ASSERTIONS_ONLY_NO_ADMISSION',
  assertion:'scripts/lib/established-native-current-origin-598-assertion.mjs',temporaryPrefix:'rr-source-a598-data-'});

// Inactive successor family with fixed old599 CODE provenance.
// This CODE selection and old tuple create no data/installation authority.
export const SOURCE599_CODE_SOURCE_PROVENANCE=Object.freeze({
  "selected": true,
  "purpose": "CODE_ONLY_NO_ORIGINAL_OR_RUNTIME_ADMISSION",
  "head": "9d67207fbbec0f6bcf7819048f72e57535e9615d",
  "tree": "a1a76ef3b38885ba46f3422ee287fe1b1c581363",
  "candidateFiles": 101,
  "integratedFiles": 100,
  "originSha256": "ede277ca9f4f37b8b1afe85a4b720e567135f9a747870406f528c619f2c38865",
  "partPipelineSha256": "8e979128a682a7324d7defcc3d2d2dfa5edc85ebc22d4ae714810aa085490758",
  "fullRuntimeContractSha256": "ede0b53b8ed0f3fa5d0e505ea7c07d98969dc7a38fe94ae034a85f9c5d5af7ff",
  "publicProjectionContractSha256": "24e95d442450769ff233e42aa4b100842c353c8d28735defbbfef5d5457c99ec"
});
const SOURCE599_CODE_PROFILE=Object.freeze({
  ...SOURCE599_CODE_SOURCE_PROVENANCE,
  builder:'scripts/build-assistant-later-h0-successor.mjs',
  builderChecked:'Præcis assistentkilde efter598 kontrolleret; ingen installation eller tilstandsoptagelse.',
  assertion:null,temporaryPrefix:'rr-source-a599-code-',
  candidate:'faa049cb86e733e451211f50c155ff90fd3462230310298cf5696757ef5c9f5d',
  integrated:'d8319503e040139ab739d589fa80c97cb683dfad7a2fc6f79eeeec6a9afe44e9',
  additionalMigrations:Object.freeze([...SOURCE598_CODE_PROFILE.additionalMigrations,
    Object.freeze({path:'supabase/migrations/20261115174259_assistant_after598_original598_bound_successor.sql',
      sha256:'3b8270ee8d0e9302cf642a72b888c34255859b16ebc44084a6556e5f7bf0f699'})]),
  runtimeContracts:Object.freeze({continuationStateContractSha256:'23577d15b555acb50ee73f0fb4117282701f4d97e933932f30ac54df2c679645',
    fullRuntimeContractSha256:SOURCE599_CODE_SOURCE_PROVENANCE?.fullRuntimeContractSha256??null,
    publicProjectionContractSha256:SOURCE599_CODE_SOURCE_PROVENANCE?.publicProjectionContractSha256??null}),
});
const SOURCE599_ORIGINAL_DATA_PROFILE=Object.freeze({...SOURCE599_CODE_PROFILE,
  purpose:'NEW_NORMAL_599_ORIGINAL_DATA_ASSERTIONS_ONLY_NO_ADMISSION',
  assertion:'scripts/lib/established-native-current-origin-599-assertion.mjs',temporaryPrefix:'rr-source-a599-data-'});


// One verified 601 host for both prewrite and normal runtime. This Git source
// owns code only. The private descriptor and saved checkpoint are verified separately.
export const SOURCE601_ORIGINAL_DATA_PROFILE=Object.freeze({
  head:'034091bb76daa7a858b0611f0faa5ca9cf3ebf45',
  tree:'1ee282cc4cd4413afbb1ded1289978e2eb76d2cc',
  originSha256:'06dee927e49f8fd908528659a12849af4559ce247f586d184b018110ca8f8875',
  partPipelineSha256:SOURCE599_CODE_SOURCE_PROVENANCE.partPipelineSha256,
  candidateFiles:101,integratedFiles:100,
  builder:'scripts/build-assistant-later-h0-successor.mjs',
  originalRelease:601,
  builderArgs:Object.freeze(['--assistant-after599','--check']),
  builderChecked:'Præcis assistentkilde efter599 kontrolleret; ingen installation eller tilstandsoptagelse.',
  assertion:'scripts/lib/established-native-current-origin-601-assertion.mjs',
  temporaryPrefix:'rr-source-a601-data-',
  candidate:'2c323c2bdcf73c6449b2cd105300836ea4a8f88e014156d2c18b2dde408ba076',
  integrated:'8eb4a77c96c86d1357209b23afca39c79862cc74b61383d60071837bd14d1313',
  additionalMigrations:Object.freeze([...SOURCE599_CODE_PROFILE.additionalMigrations,
    Object.freeze({path:'supabase/migrations/20261116181500_account_erasure_outbox_off.sql',
      sha256:'80fad3aa7232443558973d9ee9adc1a0e590c30cecf66eb4bb8c85fade7aa499'}),
    Object.freeze({path:'supabase/migrations/20261117052301_assistant_after599_original599_bound_successor.sql',
      sha256:'0823bf663c6658bb40f6b4c5e35df88b7d13eb212b7d2ec2f9c4a54f37982b15'})]),
  runtimeContracts:Object.freeze({...SOURCE599_CODE_PROFILE.runtimeContracts,
    continuationStateContractSha256:'e1eb1f8e40b33ec3ab6c7459a7fb43d0eb369a1f0dd6aa8a867c65da7f0a5b34'}),
});

// Published #467 supplies the trusted reader code. Individual authenticated
// runtime descriptors continue to identify their own actual producer commit.
export const SOURCE603_ORIGINAL_DATA_PROFILE=Object.freeze({
  head:'29565f3ac3e652a41c5d0a5038bfd7c10e84dde4',
  tree:'1ea90c3e1cca2f28f450150dda647b7f65a30970',
  originSha256:'47786af23c226d73cade115839dbc85acfef58700974ed3abc554d88c5148575',
  partPipelineSha256:SOURCE601_ORIGINAL_DATA_PROFILE.partPipelineSha256,
  candidateFiles:93,integratedFiles:92,
  builder:'scripts/build-assistant-later-h0-successor.mjs',
  originalRelease:603,
  builderArgs:Object.freeze(['--assistant-after601','--check']),
  builderChecked:'Præcis originalbevarende 601-kilde, migration og invers genlæsning består.',
  assertion:'scripts/lib/established-native-current-origin-603-assertion.mjs',
  temporaryPrefix:'rr-source-a603-data-',
  candidate:'d9a31d8fd49c4e6455894756354a7dbcd0be2ae3f4f176fbcfcf6246e6b45c7e',
  integrated:'256a750c1b04207d2d494afe3657bf3eb2d611e142a00ab6d125b79bc44b040f',
  additionalMigrations:Object.freeze([...SOURCE601_ORIGINAL_DATA_PROFILE.additionalMigrations,
    Object.freeze({path:'supabase/migrations/20261117180000_account_inactivity_notice_off.sql',
      sha256:'37a8d38041b9d04ebb1f72ed4dfb95df8d72ada071fff2a88d8a04a0fc782bd3'}),
    Object.freeze({path:'supabase/migrations/20261117180100_account_native_activity_capture_off.sql',
      sha256:'1612acb8b50e4bad1532f0543df0fd148d417bb4e58816761f62944594ebe0b4'}),
    Object.freeze({path:'supabase/migrations/20261122200000_account_native_activity_receipt_off.sql',
      sha256:'5b8197f95afd8a2896cba7f0d8cfacb0b4db85d0d847bd129e748a342453c6b6'}),
    Object.freeze({path:'supabase/migrations/20261125045214_assistant_after601_original601_bound_successor.sql',
      sha256:'51d1a6f90be2d0ba969bd248f3026891e78bacee56e6d1d20b2110114d967427'})]),
  runtimeContracts:Object.freeze({
    continuationStateContractSha256:'5727f060e28abce3a95082a4f969422e147d9804b909b764df892b9d36ea0fb9',
    fullRuntimeContractSha256:SOURCE601_ORIGINAL_DATA_PROFILE.runtimeContracts.fullRuntimeContractSha256,
    publicProjectionContractSha256:'24e95d442450769ff233e42aa4b100842c353c8d28735defbbfef5d5457c99ec',
  }),
});


// Source code for the temperature-family originals. The same producer's
// authenticated descriptor, saved checkpoint and public receipt are separate.
export const SOURCE604_ORIGINAL_DATA_PROFILE=Object.freeze({
  head:'3bba3f59120ca666be1ab23791cbe7b2b60e328d',
  tree:'009a901cf58d610f0224d4c40f0dcecd34fdd0c5',
  originSha256:SOURCE603_ORIGINAL_DATA_PROFILE.originSha256,
  partPipelineSha256:SOURCE603_ORIGINAL_DATA_PROFILE.partPipelineSha256,
  candidateFiles:93,integratedFiles:92,
  builder:'scripts/build-assistant-later-h0-successor.mjs',
  originalRelease:604,
  builderArgs:Object.freeze(['--baltic-temperature','--check']),
  builderChecked:'Præcis efterfølger til det gemte 603-vejr, migration og genlæsning består.',
  assertion:'scripts/lib/established-native-current-origin-604-assertion.mjs',
  temporaryPrefix:'rr-source-a604-data-',
  candidate:'0791208ef050f39474b0d1fe1134db1dd0781873855bca08c3e626ebddd09279',
  integrated:'44f1d7b74f8315b951f1a596eb7f65daa19f2f3156dd0156d05ba6f8621e91f5',
  additionalMigrations:Object.freeze([...SOURCE603_ORIGINAL_DATA_PROFILE.additionalMigrations,
    Object.freeze({path:'supabase/migrations/20261126152500_checkpoint_scalar_privacy_walk.sql',
      sha256:'23f863a6ba9d3cebdae3944f010fb0517b632200cc2c4eac89e84efc59e78df2'}),
    Object.freeze({path:'supabase/migrations/20261128104500_checkpoint_distinct_privacy_keys.sql',
      sha256:'eec837073d416f2a8affb3922884835e1d4f4e43bf6f6eaf4f0f09fa82906a05'}),
    Object.freeze({path:'supabase/migrations/20261128104600_checkpoint_bounded_privacy_scan.sql',
      sha256:'c64ce4aae7af06891b88aa7a9e46df4ed09ed24bb20045e78b6b4e126d2b8151'}),
    Object.freeze({path:'supabase/migrations/20261206173700_baltic_temperature_bound_successor.sql',
      sha256:'c8b2f2cbd9bd5c1a2448c5df13b6c3edacb115bdb7c28fc1c04e6bd58bc66dc1'})]),
  runtimeContracts:Object.freeze({...SOURCE603_ORIGINAL_DATA_PROFILE.runtimeContracts,
    continuationStateContractSha256:'1bf039cc70f5aee16e1091756a5367d3af32ef2bbd3ae965a65c3305d533f2b5',
  }),
});

// Hver fast profil ejer sin cache; samme relative sti kan aldrig genbruge den anden familie.
const source586=fixedSource(FROZEN586),source587=fixedSource(FROZEN587),source588=fixedSource(FROZEN588);
export async function withAuthenticated586PredecessorSource(useVerifiedSource){
  return source586(...arguments);
}
export async function withAuthenticated587PredecessorSource(useVerifiedSource){
  return source587(...arguments);
}

export function assertFrozen588CodeSourceSelected(){
  assert.equal(arguments.length,0,'No caller-selected588 source');
  const value=FROZEN588_CODE_SOURCE_PROVENANCE;
  assert.equal(value.selected,true,'FROZEN588_CODE_SOURCE_UNSELECTED');
  assert.deepEqual(Object.keys(value).sort(),['selected','head','tree','candidateFiles','integratedFiles',
    'originSha256','partPipelineSha256','fullRuntimeContractSha256','publicProjectionContractSha256'].sort());
  for(const key of ['head','tree'])assert.match(value[key],/^[a-f0-9]{40}$/);
  for(const key of ['originSha256','partPipelineSha256','fullRuntimeContractSha256','publicProjectionContractSha256'])
    assert.match(value[key],/^[a-f0-9]{64}$/);
  for(const key of ['candidateFiles','integratedFiles'])assert(Number.isSafeInteger(value[key])&&value[key]>0);
  return true; // Kildevalg alene, aldrig runtime/B/S-adgang.
}
export async function withAuthenticated588PredecessorSource(useVerifiedSource){
  return source588(...arguments);
}

const source590=fixedSource(FROZEN590);
export function assertFrozen590CodeSourceSelected(){
  assert.equal(arguments.length,0);const source=FROZEN590_CODE_SOURCE_PROVENANCE;
  assert.deepEqual(Object.keys(source).sort(),['candidateFiles','fullRuntimeContractSha256','head','integratedFiles','originSha256','partPipelineSha256','publicProjectionContractSha256','selected','tree']);
  assert.equal(source.selected,true,'FROZEN590_CODE_SOURCE_UNSELECTED');
  for(const key of ['head','tree'])assert.match(source[key],/^[a-f0-9]{40}$/);
  for(const key of ['candidateFiles','integratedFiles'])assert(Number.isSafeInteger(source[key])&&source[key]>0);
  for(const key of ['originSha256','partPipelineSha256','fullRuntimeContractSha256','publicProjectionContractSha256'])assert.match(source[key],/^[a-f0-9]{64}$/);
  return source; // Fixed source data only, never a CI/PASS or runtime capability.
}
export async function withAuthenticated590PredecessorSource(callback){
  assertFrozen590CodeSourceSelected();return source590(...arguments);
}

const source591=fixedSource(FROZEN591);
export function assertFrozen591CodeSourceSelected(){
  assert.equal(arguments.length,0);const source=FROZEN591_CODE_SOURCE_PROVENANCE;
  assert.deepEqual(Object.keys(source).sort(),['candidateFiles','fullRuntimeContractSha256','head','integratedFiles','originSha256','partPipelineSha256','publicProjectionContractSha256','selected','tree']);
  assert.equal(source.selected,true,'FROZEN591_CODE_SOURCE_UNSELECTED');
  for(const key of ['head','tree'])assert.match(source[key],/^[a-f0-9]{40}$/);
  for(const key of ['candidateFiles','integratedFiles'])assert(Number.isSafeInteger(source[key])&&source[key]>0);
  for(const key of ['originSha256','partPipelineSha256','fullRuntimeContractSha256','publicProjectionContractSha256'])assert.match(source[key],/^[a-f0-9]{64}$/);
  return source; // Fixed CODE data only; never a CI/PASS or original/runtime capability.
}
export async function withAuthenticated591PredecessorSource(callback){
  assertFrozen591CodeSourceSelected();return source591(...arguments);
}

const source594Code=fixedSource(SOURCE594_CODE_PROFILE);
export function assertSource594CodeSourceSelected(){
  assert.equal(arguments.length,0,'No caller-selected594 CODE source');
  const source=SOURCE594_CODE_SOURCE_PROVENANCE;
  assert.equal(source.selected,true);assert.equal(source.purpose,'CODE_ONLY_NO_ORIGINAL_OR_RUNTIME_ADMISSION');
  assert.deepEqual(Object.keys(source).sort(),['candidateFiles','fullRuntimeContractSha256','head','integratedFiles',
    'originSha256','partPipelineSha256','publicProjectionContractSha256','purpose','selected','tree'].sort());
  for(const key of ['head','tree'])assert.match(source[key],/^[a-f0-9]{40}$/);
  for(const key of ['candidateFiles','integratedFiles'])assert(Number.isSafeInteger(source[key])&&source[key]>0);
  for(const key of ['originSha256','partPipelineSha256','fullRuntimeContractSha256','publicProjectionContractSha256'])
    assert.match(source[key],/^[a-f0-9]{64}$/);
  return source; // Proposed CODE data only, not qualification or original admission.
}
export async function withSource594CodeParent(callback){
  assertSource594CodeSourceSelected();return source594Code(...arguments);
}


const source594OriginalData=fixedSource(SOURCE594_ORIGINAL_DATA_PROFILE);
export function assertSource594OriginalDataSourceSelected(){
  assert.equal(arguments.length,0);assertSource594CodeSourceSelected();
  assert.equal(SOURCE594_ORIGINAL_DATA_PROFILE.purpose,'ORIGINAL_DATA_ASSERTIONS_ONLY_NO_ADMISSION');
  assert.equal(SOURCE594_ORIGINAL_DATA_PROFILE.head,SOURCE594_CODE_SOURCE_PROVENANCE.head);
  assert.equal(SOURCE594_ORIGINAL_DATA_PROFILE.tree,SOURCE594_CODE_SOURCE_PROVENANCE.tree);
  assert.equal(SOURCE594_ORIGINAL_DATA_PROFILE.assertion,'scripts/lib/established-native-current-origin-594-assertion.mjs');
}
export async function withSource594OriginalDataSource(callback){
  assertSource594OriginalDataSourceSelected();return source594OriginalData(...arguments);
}

const source597Code=fixedSource(SOURCE597_CODE_PROFILE);
const source597OriginalData=fixedSource(SOURCE597_ORIGINAL_DATA_PROFILE);
export function assertSource597CodeSourceSelected(){
  assert.equal(arguments.length,0,'No caller-selected597 CODE source');
  const source=SOURCE597_CODE_SOURCE_PROVENANCE;
  assert.equal(source.selected,true);assert.equal(source.purpose,'CODE_ONLY_NO_ORIGINAL_OR_RUNTIME_ADMISSION');
  assert.deepEqual(Object.keys(source).sort(),['candidateFiles','fullRuntimeContractSha256','head','integratedFiles',
    'originSha256','partPipelineSha256','publicProjectionContractSha256','purpose','selected','tree'].sort());
  for(const key of ['head','tree'])assert.match(source[key],/^[a-f0-9]{40}$/);
  for(const key of ['candidateFiles','integratedFiles'])assert(Number.isSafeInteger(source[key])&&source[key]>0);
  for(const key of ['originSha256','partPipelineSha256','fullRuntimeContractSha256','publicProjectionContractSha256'])
    assert.match(source[key],/^[a-f0-9]{64}$/);
  return source;
}
export async function withSource597CodeParent(callback){
  assertSource597CodeSourceSelected();return source597Code(...arguments);
}
export function assertSource597OriginalDataSourceSelected(){
  assert.equal(arguments.length,0);assertSource597CodeSourceSelected();
  assert.equal(SOURCE597_ORIGINAL_DATA_PROFILE.purpose,'NEW_NORMAL_597_ORIGINAL_DATA_ASSERTIONS_ONLY_NO_ADMISSION');
  assert.equal(SOURCE597_ORIGINAL_DATA_PROFILE.head,SOURCE597_CODE_SOURCE_PROVENANCE.head);
  assert.equal(SOURCE597_ORIGINAL_DATA_PROFILE.tree,SOURCE597_CODE_SOURCE_PROVENANCE.tree);
  assert.equal(SOURCE597_ORIGINAL_DATA_PROFILE.assertion,'scripts/lib/established-native-current-origin-597-assertion.mjs');
}
export async function withSource597OriginalDataSource(callback){
  assertSource597OriginalDataSourceSelected();return source597OriginalData(...arguments);
}

const source598Code=fixedSource(SOURCE598_CODE_PROFILE);
const source598OriginalData=fixedSource(SOURCE598_ORIGINAL_DATA_PROFILE);
export function assertSource598CodeSourceSelected(){
  assert.equal(arguments.length,0,'No caller-selected598 CODE source');
  const source=SOURCE598_CODE_SOURCE_PROVENANCE;
  assert(source&&Object.isFrozen(source),'SOURCE598_CODE_UNSELECTED');
  assert.equal(source.selected,true);assert.equal(source.purpose,'CODE_ONLY_NO_ORIGINAL_OR_RUNTIME_ADMISSION');
  assert.deepEqual(Object.keys(source).sort(),['candidateFiles','fullRuntimeContractSha256','head','integratedFiles',
    'originSha256','partPipelineSha256','publicProjectionContractSha256','purpose','selected','tree'].sort());
  for(const key of ['head','tree'])assert.match(source[key],/^[a-f0-9]{40}$/);
  for(const key of ['candidateFiles','integratedFiles'])assert(Number.isSafeInteger(source[key])&&source[key]>0);
  for(const key of ['originSha256','partPipelineSha256','fullRuntimeContractSha256','publicProjectionContractSha256'])
    assert.match(source[key],/^[a-f0-9]{64}$/);
  return source; // CODE data only; no current original or runtime capability.
}
export async function withSource598CodeParent(callback){
  assertSource598CodeSourceSelected();return source598Code(...arguments);
}
export function assertSource598OriginalDataSourceSelected(){
  assert.equal(arguments.length,0);assertSource598CodeSourceSelected();
  assert.equal(SOURCE598_ORIGINAL_DATA_PROFILE.purpose,'NEW_NORMAL_598_ORIGINAL_DATA_ASSERTIONS_ONLY_NO_ADMISSION');
  assert.equal(SOURCE598_ORIGINAL_DATA_PROFILE.head,SOURCE598_CODE_SOURCE_PROVENANCE.head);
  assert.equal(SOURCE598_ORIGINAL_DATA_PROFILE.tree,SOURCE598_CODE_SOURCE_PROVENANCE.tree);
  assert.equal(SOURCE598_ORIGINAL_DATA_PROFILE.assertion,'scripts/lib/established-native-current-origin-598-assertion.mjs');
}
export async function withSource598OriginalDataSource(callback){
  assertSource598OriginalDataSourceSelected();return source598OriginalData(...arguments);
}

const source599Code=fixedSource(SOURCE599_CODE_PROFILE);
const source599OriginalData=fixedSource(SOURCE599_ORIGINAL_DATA_PROFILE);
export const withSource601OriginalDataSource=fixedSource(SOURCE601_ORIGINAL_DATA_PROFILE);
export const withSource603OriginalDataSource=fixedSource(SOURCE603_ORIGINAL_DATA_PROFILE);
export const withSource604OriginalDataSource=fixedSource(SOURCE604_ORIGINAL_DATA_PROFILE);
export function assertSource599CodeSourceSelected(){
  assert.equal(arguments.length,0,'No caller-selected599 CODE source');
  const source=SOURCE599_CODE_SOURCE_PROVENANCE;
  assert(source&&Object.isFrozen(source),'SOURCE599_CODE_UNSELECTED');
  assert.equal(source.selected,true);assert.equal(source.purpose,'CODE_ONLY_NO_ORIGINAL_OR_RUNTIME_ADMISSION');
  assert.deepEqual(Object.keys(source).sort(),['candidateFiles','fullRuntimeContractSha256','head','integratedFiles',
    'originSha256','partPipelineSha256','publicProjectionContractSha256','purpose','selected','tree'].sort());
  for(const key of ['head','tree'])assert.match(source[key],/^[a-f0-9]{40}$/);
  for(const key of ['candidateFiles','integratedFiles'])assert(Number.isSafeInteger(source[key])&&source[key]>0);
  for(const key of ['originSha256','partPipelineSha256','fullRuntimeContractSha256','publicProjectionContractSha256'])
    assert.match(source[key],/^[a-f0-9]{64}$/);
  return source; // CODE data only; no current original or runtime capability.
}
export async function withSource599CodeParent(callback){
  assertSource599CodeSourceSelected();return source599Code(...arguments);
}
export function assertSource599OriginalDataSourceSelected(){
  assert.equal(arguments.length,0);assertSource599CodeSourceSelected();
  assert.equal(SOURCE599_ORIGINAL_DATA_PROFILE.purpose,'NEW_NORMAL_599_ORIGINAL_DATA_ASSERTIONS_ONLY_NO_ADMISSION');
  assert.equal(SOURCE599_ORIGINAL_DATA_PROFILE.head,SOURCE599_CODE_SOURCE_PROVENANCE.head);
  assert.equal(SOURCE599_ORIGINAL_DATA_PROFILE.tree,SOURCE599_CODE_SOURCE_PROVENANCE.tree);
  assert.equal(SOURCE599_ORIGINAL_DATA_PROFILE.assertion,'scripts/lib/established-native-current-origin-599-assertion.mjs');
}
export async function withSource599OriginalDataSource(callback){
  assertSource599OriginalDataSourceSelected();return source599OriginalData(...arguments);
}
