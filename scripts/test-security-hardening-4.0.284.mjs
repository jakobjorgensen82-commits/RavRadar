import assert from 'node:assert/strict';
import { readFile, realpath, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { publicAssistantContext } from '../js/services/rav-assistant.js';
import { ravScoreModelBinding } from '../js/core/ravscore-model-contract.js';
import { EXPERT_PERMISSION_IDS } from '../js/services/permissions-service.js';
import {
  RAV_ASSISTANT_RAVSCORE_MODEL_BINDING,
  sameAssistantRavScoreModelBinding,
} from '../supabase/functions/_shared/rav-assistant-contract.ts';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=relative=>readFile(path.join(root,relative),'utf8');
const htmlFiles=['about.html','admin.html','documentation.html','handbook.html','index.html','kystimport.html','learn.html','learn-international.html','supabase-setup.html'];

// Restricted block-mapping check for workflow_call.inputs, not a YAML parser.
// Keep quoted multiline values and literal/folded text out of the mapping keys.
function remainingQuote(text, quote) {
  for (let index = 0; index < text.length; index += 1) {
    if (quote === '"' && text[index] === '\\') { index += 1; continue; }
    if (text[index] !== quote) continue;
    if (quote === "'" && text[index + 1] === "'") { index += 1; continue; }
    return null;
  }
  return quote;
}

function assertWorkflowCallInputFields(text, file) {
  const parents = [];
  let quote = null, blockIndent = null;
  for (const line of text.replaceAll('\r\n', '\n').split('\n')) {
    if (quote) { quote = remainingQuote(line, quote); continue; }
    if (/^\s*(?:#.*)?$/.test(line)) continue;
    const indent = line.match(/^ */)[0].length;
    if (blockIndent !== null) {
      if (indent > blockIndent) continue;
      blockIndent = null;
    }
    const mapping = /^ *(?:([A-Za-z0-9_-]+)|'([A-Za-z0-9_-]+)'|"([A-Za-z0-9_-]+)"):(?:[ \t]+(.*)|[ \t]*)$/.exec(line);
    if (!mapping) continue;
    const key = mapping[1] ?? mapping[2] ?? mapping[3], value = (mapping[4] ?? '').trim();
    while (parents.length && parents.at(-1).indent >= indent) parents.pop();
    const callInputs = parents.length >= 3 && parents[0].key === 'on'
      && parents[1].key === 'workflow_call' && parents[2].key === 'inputs';
    if (callInputs && (parents.length === 3 || parents.length === 4)) {
      const parent = parents.at(-1);
      if (parent.keys.has(key)) {
        const label = parents.length === 3 ? 'inputnavn ' : 'inputfelt ' + parent.key + '.';
        throw new Error(file + ': gentaget workflow_call-' + label + key);
      }
      parent.keys.add(key);
    }
    parents.push({ key, indent, keys: new Set() });
    if (/^[|>](?:[1-9]?[+-]?|[+-][1-9]?)(?:\s+#.*)?$/.test(value)) blockIndent = indent;
    else if (value[0] === "'" || value[0] === '"') quote = remainingQuote(value.slice(1), value[0]);
  }
}

// Exact first input blocks from main421c and Source13; no network or Git read.
const reviewedMainInputs = `on:
  workflow_call:
    inputs:
      ordinary_immediate_retry:
        description: Run the bounded same-job Pages retry for default scheduled weather
        required: false
        type: boolean
        default: false
      pre_activation_recovery:
        required: false
        type: boolean
        default: false
`;
const historicalSource13Duplicate = `on:
  workflow_call:
    inputs:
      ordinary_immediate_retry:
        description: Run the bounded same-job Pages retry for default scheduled weather
        required: false
        type: boolean
        default: false
        required: false
        type: boolean
        default: false
      source_saved_pair_readback:
        required: false
        type: boolean
        default: false
      pre_activation_recovery:
        required: false
        type: boolean
        default: false
`;
assertWorkflowCallInputFields(reviewedMainInputs, 'main421c Pages-inputfixture');
assertWorkflowCallInputFields(reviewedMainInputs.replace(/^ +/gm, indent => indent.repeat(2)), 'Pages-indrykningsfixture');
let duplicateRejected = false;
try {
  assertWorkflowCallInputFields(historicalSource13Duplicate, 'Source13 Pages-inputfixture');
} catch (error) {
  if (!error.message.endsWith(': gentaget workflow_call-inputfelt ordinary_immediate_retry.required')) throw error;
  duplicateRejected = true;
}
if (!duplicateRejected) throw new Error('Source13s faktiske gentagne inputfelt blev ikke afvist.');

const description = '        description: Run the bounded same-job Pages retry for default scheduled weather';
for (const textValue of [
  '        description: >-\n          required: kun tekst\n          default: også kun tekst',
  '        description: |-\n          type: kun tekst\n          required: også kun tekst',
  '        description: "første linje\n        required: stadig citeret tekst\n        default: sidste tekstlinje"',
  "        description: 'første linje\n        required: tekst med ''citat''\n        type: sidste tekstlinje'",
]) {
  assertWorkflowCallInputFields(reviewedMainInputs.replace(description, textValue), 'Pages-tekstfixture');
}

// Inspect the actual checkout YAML with the existing async root-bound reader.
for (const name of (await readdir(path.join(root, '.github/workflows'))).sort()) {
  if (!/\.ya?ml$/i.test(name)) continue;
  const relative = '.github/workflows/' + name;
  assertWorkflowCallInputFields(await read(relative), relative);
}

const isWithin=(base,target)=>{
  const relative=path.relative(base,target);
  return relative===''||(!path.isAbsolute(relative)&&relative!=='..'&&!relative.startsWith(`..${path.sep}`));
};
const edgeStaticImport=/\b(?:import|export)\s+(?:[^;"']*?\s+from\s+)?["']([^"']+)["']/g;
async function collectEdgeImportClosure(entrypoints){
  const projectRoot=await realpath(root);
  const pending=entrypoints.map(relative=>path.join(root,relative));
  const closure=new Set();
  while(pending.length){
    const absolute=await realpath(pending.pop());
    assert.ok(isWithin(projectRoot,absolute),`Edge-import forlader Supabase CLI's project-root source closure: ${absolute}`);
    const relative=path.relative(projectRoot,absolute).replaceAll('\\','/');
    if(closure.has(relative))continue;
    closure.add(relative);
    const source=await readFile(absolute,'utf8');
    edgeStaticImport.lastIndex=0;
    for(const match of source.matchAll(edgeStaticImport)){
      const specifier=match[1];
      if(!specifier.startsWith('.'))continue;
      const imported=await realpath(path.resolve(path.dirname(absolute),specifier));
      assert.ok(isWithin(projectRoot,imported),`${relative}: lokal Edge-import forlader project root: ${specifier}`);
      pending.push(imported);
    }
  }
  return closure;
}

const edgeImportClosure=await collectEdgeImportClosure([
  'supabase/functions/ravradar-assistant/index.ts',
  'supabase/functions/submit-observation/index.ts',
  'supabase/functions/trip-log/index.ts',
]);
assert.ok(edgeImportClosure.has('supabase/functions/_shared/public-gateway.ts'));
assert.ok(edgeImportClosure.has('js/core/ravscore-model-contract.js'),
  'Supabase CLI-closuretesten skal følge den aktive modelbinding uden for functions-træet men inden for project root.');

for(const file of htmlFiles){
  const html=await read(file);
  assert.match(html,/<meta\s+http-equiv="Content-Security-Policy"/i,`${file}: CSP mangler`);
  const policy=html.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i)?.[1]||'';
  assert.match(policy,/default-src 'self'/,`${file}: default-src skal være lukket`);
  assert.match(policy,/base-uri 'self'/,`${file}: base-uri skal være lukket`);
  assert.match(policy,/object-src 'none'/,`${file}: object-src skal være lukket`);
  assert.match(policy,/form-action 'self'/,`${file}: form-action skal være lukket`);
  assert.doesNotMatch(policy,/unsafe-eval/,`${file}: unsafe-eval må ikke tillades`);
  if(file==='learn.html'){
    assert.match(policy,/(?:^|; )connect-src 'self';/, 'Den danske grundbog henter kun egne filer');
  }else{
    assert.match(policy,/afqhhdrkjfjtpadntdzo\.supabase\.co/,`${file}: Supabase mangler i connect-src`);
  }
  assert.doesNotMatch(html,/<script(?![^>]*\bsrc=)[^>]*>\s*\S/i,`${file}: inline-script bryder den låste CSP`);
  assert.doesNotMatch(html,/\son[a-z]+\s*=/i,`${file}: inline event-handler må ikke bruges`);
}

{
  const home=await read('index.html');
  assert.match(home,/<html\b[^>]*\bitemscope\b[^>]*\bitemtype="https:\/\/schema\.org\/WebSite"[^>]*>/,
    'Forsiden skal angive ét WebSite med statisk Microdata uden at åbne CSP for inline-script.');
  assert.equal([...home.matchAll(/\bitemtype="https:\/\/schema\.org\/WebSite"/g)].length,1);
  for(const [property,value] of [['name','RavRadar.dk'],['alternateName','RavRadar']]){
    const tags=[...home.matchAll(new RegExp(`<meta\\b[^>]*\\bitemprop="${property}"[^>]*>`, 'g'))];
    assert.equal(tags.length,1,`WebSite.${property} skal forekomme præcis én gang.`);
    assert.ok(tags[0][0].includes(`content="${value}"`),`WebSite.${property} skal bevare det ejerønskede navn.`);
  }
  assert.match(home,/<meta\s+property="og:site_name"\s+content="RavRadar\.dk"\s*>/);
  assert.match(home,/<link\s+rel="canonical"\s+itemprop="url"\s+href="https:\/\/ravradar\.dk\/"\s*>/);
  assert.match(home,/<title>RavRadar – dansk ravprognose<\/title>/,'Sidetitlen er ikke en del af navnerettelsen.');
  assert.match(home,/<meta\s+name="description"\s+content="Ravkort og ravprognose for danske kyster\. Brug RavRadar til at planlægge ravjagt, og læs om rav, ravkese og ravlygte\. Ingen garanti for fund\."\s*>/,
    'Den eksisterende beskrivelse og dens ærlige begrænsning skal bevares.');
}

const publicContext=publicAssistantContext({
  mode:'beach',
  zone:{id:'zone-1',name:'Zone 1',coastType:'strand',secret:'må ikke med'},
  result:{score:73,level:'god',reasons:['A'.repeat(500)],internalDiagnostics:{token:'hemmelig'}},
  weather:{windSpeedMps:5,currentSpeedMps:0.2,rawVector:{u:1,v:2}},
  zones:{private:'må ikke med'},
  conditions:{private:'må ikke med'},
  knowledge_rules:['må ikke med'],
});
assert.deepEqual(Object.keys(publicContext).sort(),['locale','mode','modelBinding','result','weather','zone']);
assert.deepEqual(publicContext.modelBinding,ravScoreModelBinding());
assert.deepEqual(Object.keys(publicContext.modelBinding).sort(),[
  'bestTimePolicyId','componentSchemaId','explanationSchemaId','modelBundleSha256','modelContractSha256','modelId',
  'presentationPolicyId','profileId','rankingPolicyId','stateSchemaVersion','variantId',
]);
assert.equal(sameAssistantRavScoreModelBinding(publicContext.modelBinding),true);
assert.equal(sameAssistantRavScoreModelBinding({...publicContext.modelBinding,extra:true}),false);
assert.equal(sameAssistantRavScoreModelBinding({
  ...publicContext.modelBinding,modelBundleSha256:'0'.repeat(64),
}),false);
assert.deepEqual(RAV_ASSISTANT_RAVSCORE_MODEL_BINDING,publicContext.modelBinding);
const canonicalisedFromHostileBinding=publicAssistantContext({
  modelBinding:{...publicContext.modelBinding,extra:true,modelBundleSha256:'0'.repeat(64)},
});
assert.deepEqual(canonicalisedFromHostileBinding.modelBinding,publicContext.modelBinding,
  'Klienten må kun sende sin canonical exact active binding, aldrig en indsprøjtet binding.');
assert.equal(publicContext.locale,'da');
assert.equal('reasons' in publicContext.result,false);
assert.equal('secret' in publicContext.zone,false);
assert.equal('rawVector' in publicContext.weather,false);
assert.equal(JSON.stringify(publicContext).includes('hemmelig'),false);

assert.deepEqual([...EXPERT_PERMISSION_IDS],['admin_access','handbook_view','handbook_review']);
const permissions=await read('js/services/permissions-service.js');
const dashboard=await read('js/ui/admin-dashboard.js');
assert.match(dashboard,/EXPERT_PERMISSIONS/);
assert.match(dashboard,/visibleProfiles=canManageAll\?state\.profiles:state\.profiles\.filter\(profile=>profile\.role==='expert'\)/);
assert.match(permissions,/EXPERT_PERMISSION_IDS/);

const sanitizer=await read('js/services/html-sanitizer.js');
assert.match(sanitizer,/DROP_WITH_CONTENT=new Set\(\['EMBED','IFRAME','OBJECT','SCRIPT','STYLE','TEMPLATE'\]\)/);
assert.match(sanitizer,/\['http:','https:','mailto:'\]/);
assert.match(sanitizer,/!href\.startsWith\('\/\/'\)/);
assert.doesNotMatch(sanitizer,/GLOBAL_ATTRIBUTES[^\n]*['"]id['"]/);
for(const file of ['js/ui/handbook.js','js/ui/admin-dashboard.js']){
  const source=await read(file);
  assert.match(source,/sanitizeTrustedHtml/);
}

const observation=await read('js/services/observation-service.js');
assert.match(observation,/\/functions\/v1\/submit-observation/);
assert.doesNotMatch(observation,/\/rest\/v1\/observations[\s\S]{0,300}method:\s*['"]POST['"]/);
assert.match(observation,/WEATHER_SNAPSHOT_FIELDS/);
assert.match(observation,/publicWeatherSnapshot\(weather\)/);
assert.doesNotMatch(observation,/current:weather\|\|\{\}/,'Et helt vejrobjekt må ikke sendes som tursnapshot.');

const gateway=await read('supabase/functions/_shared/public-gateway.ts');
assert.match(gateway,/PUBLIC_RATE_LIMIT_SECRET/);
assert.match(gateway,/consume_public_request_limit/);
assert.match(gateway,/fetchWithTimeout/);
assert.doesNotMatch(gateway,/Access-Control-Allow-Origin['"]?\s*[:,]\s*['"]\*['"]/);

const assistant=(await read('supabase/functions/ravradar-assistant/index.ts')).replace(/\r\n/g,'\n');
assert.match(assistant,/^    deadline = assistantDeadline\(request\.signal\); deadline\.check\(\);\n    requestBody = assistantRequestBody\(request, deadline\);\n    const body = await deadline\.wait\(readJsonObject\(requestBody\.request, 16 \* 1024\)\); deadline\.check\(\);$/m);
assert.match(assistant,/minute: 6, hour: 40, globalDay: 300/);
assert.match(assistant,/^function assistantDeadline\(requestSignal: AbortSignal\) \{\n  const end = performance\.now\(\) \+ 7_000;$/m);
// Preserve the exact7s security frame for both equivalent callback forms.
// The normal Edge target also proves deadline/abort/body/quota behaviour.
assert.match(assistant,/^  const timer = setTimeout\((?:expire|\(\) => expire\("TIMER"\)), 7_000\);$/m);
assert.doesNotMatch(assistant,/knowledge_rules/);
assert.match(assistant,/CLOUDFLARE_ACCOUNT_ID/);
assert.match(assistant,/CLOUDFLARE_WORKERS_AI_TOKEN/);
assert.match(assistant,/response_format:\s*assistantResponseFormat\(locale\)/);
assert.match(assistant,/validateAssistantResult/);
assert.doesNotMatch(assistant,/OPENAI_API_KEY|OPENAI_MODEL|api\.openai\.com/);
const publicConfig=await read('config.js');
const assistantService=await read('js/services/rav-assistant.js');
assert.match(publicConfig,/ravAssistantRemoteEnabled:\s*true/);
assert.match(assistantService,/PUBLIC_CONFIG\.ravAssistantRemoteEnabled\s*!==\s*true/);

const submit=await read('supabase/functions/submit-observation/index.ts');
const tripStore=await read('supabase/functions/_shared/trip-store.ts');
const tripLog=await read('supabase/functions/trip-log/index.ts');
assert.match(submit,/readJsonObject\(request, 64 \* 1024\)/);
assert.match(submit,/minute: 4, hour: 50, globalDay: 2000/);
assert.match(submit,/PRECISE_LOCATION_NOT_ALLOWED/);
assert.match(submit,/LOGIN_REQUIRED_FOR_ACCOUNT_REPORT/);
assert.match(submit,/storeObservation/);
assert.match(tripStore,/SUPABASE_SERVICE_ROLE_KEY/);
assert.match(tripStore,/TRIP_STORAGE_MODE/);
assert.match(tripStore,/TRIP_PSEUDONYM_SECRET_V1/);
assert.match(tripStore,/TRIP_GATEWAY_SHARED_SECRET/);
assert.match(tripStore,/CLOUDFLARE_TRIP_GATEWAY_URL/);
assert.match(tripLog,/requireAuthenticatedUserId/);
assert.match(tripLog,/readJsonObject\(request, 4 \* 1024\)/);
assert.doesNotMatch(submit,/\"consent_version\"/,'Edge-porten må ikke acceptere felter, som ikke findes i den levende observations-tabel.');
assert.doesNotMatch(submit,/\"score_engine_version\"/,'Edge-porten må ikke acceptere felter, som ikke findes i den levende observations-tabel.');

assert.match(assistant,/from "\.\.\/_shared\/public-gateway\.ts"/);
assert.match(submit,/from "\.\.\/_shared\/public-gateway\.ts"/);
assert.match(tripLog,/from "\.\.\/_shared\/public-gateway\.ts"/);
for(const functionGateway of [
  'supabase/functions/ravradar-assistant/public-gateway.ts',
  'supabase/functions/submit-observation/public-gateway.ts',
  'supabase/functions/trip-log/public-gateway.ts'
]){
  await assert.rejects(read(functionGateway),{code:'ENOENT'},`${functionGateway} må ikke duplikere den fælles gateway.`);
}

const migration=await read('supabase/migrations/20260826_security_hardening.sql');
const installSql=await read('supabase/INSTALL-RAVRADAR-4.0.56-SECURITY.sql');
assert.match(migration,/revoke insert on table public\.observations from anon, authenticated/i);
assert.match(migration,/admin_access[\s\S]*handbook_view[\s\S]*handbook_review/i);
assert.match(migration,/create policy ravradar_profiles_read[\s\S]*experts_manage[\s\S]*role = 'expert'/i);
assert.match(migration,/create policy ravradar_user_permissions_read[\s\S]*permission_key in \('admin_access', 'handbook_view', 'handbook_review'\)[\s\S]*target_profile\.role = 'expert'/i);
assert.match(migration,/UNKNOWN_PERMISSION_KEY/);
assert.match(migration,/INVALID_PERMISSION_VALUE/);
assert.match(dashboard,/canManage=state\.access\?\.profile\?\.role==='owner'\|\|state\.access\?\.permissions\?\.has\('full_admin'\)/);
assert.match(migration,/drop policy if exists "authenticated admins manage documents"/i);
for(const legacyPolicy of [
  'reviewers read handbook review versions',
  'experts submit handbook reviews',
  'reviewers update handbook reviews',
  'users or reviewers read handbook reviews'
]){
  assert.match(
    migration,
    new RegExp(`drop policy if exists "${legacyPolicy}"`, 'i'),
    `Migrationen skal fjerne den overlappende legacy-policy: ${legacyPolicy}`
  );
  assert.match(
    installSql,
    new RegExp(`drop policy if exists "${legacyPolicy}"`, 'i'),
    `Installations-SQL skal fjerne den overlappende legacy-policy: ${legacyPolicy}`
  );
}
assert.match(migration,/revoke insert, update, delete on table public\.admin_documents from anon, authenticated/i);
assert.match(migration,/ravradar_security_contract/);
assert.match(
  migration,
  /handbook_review_read[\s\S]*\(\s*public\.has_ravradar_permission\('handbook_review'\)\s*and created_by = auth\.uid\(\)\s*\)\s*or public\.is_ravradar_owner\(\)\s*or public\.has_ravradar_permission\('full_admin'\)/i,
  'Ejer og full-admin skal kunne læse hele reviewkøen uden samtidig at være afhængige af ekspertens handbook_review-rettighed.'
);
for(const marker of [
  'PERMISSION_OBJECT_REQUIRED',
  'UNKNOWN_PERMISSION_KEY',
  'INVALID_PERMISSION_VALUE',
  'ravradar_profiles_read',
  'ravradar_user_permissions_read',
  'public.public_request_limits',
  'public.consume_public_request_limit',
  'revoke insert on public.observations from anon,authenticated',
  'public.ravradar_security_contract'
]){
  assert.ok(installSql.includes(marker),`Installations-SQL mangler sikkerhedskontrakten: ${marker}`);
}

console.log('OK: sikkerhedshærdningens browser-, assistent-, observations-, ekspert- og Supabase-kontrakter er låst.');
