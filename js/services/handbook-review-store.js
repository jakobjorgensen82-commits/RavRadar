import { PUBLIC_CONFIG } from '../../config.js?v=4.0.606';
import { assertAuthIdentitySettled, authIdentityEpoch, authorizedFetch, currentSession, requireFreshSession } from './auth-service.js?v=4.0.606&auth-tabs=20261129';

// The old shared key has no attributable owner. Leave its bytes untouched.
const DRAFT_KEY_PREFIX='ravradar-handbook-review-drafts-v2:';
const enabled=Boolean(PUBLIC_CONFIG.supabaseUrl&&PUBLIC_CONFIG.supabasePublishableKey);
const TABLE_URL=()=>`${PUBLIC_CONFIG.supabaseUrl}/rest/v1/handbook_reviews`;

function reviewOwner(expected){
 assertAuthIdentitySettled();
 const epoch=authIdentityEpoch();
 const session=currentSession();
 if(!session?.access_token||!session?.user?.id)throw new Error('Du skal være logget ind for at bruge nødkladder.');
 const id=session.user.id;
 if(authIdentityEpoch()!==epoch||expected&&(expected.epoch!==epoch||expected.id!==id))
  throw new Error('Kontoen blev ændret. Åbn rettelsen igen fra den rigtige konto.');
 return {id,epoch};
}
function assertReviewOwner(owner){
 reviewOwner(owner);
}
function drafts(owner){
 const raw=localStorage.getItem(DRAFT_KEY_PREFIX+owner.id);
 let rows;
 try{rows=JSON.parse(raw??'[]');}catch{throw new Error('Lokale nødkladder kunne ikke læses sikkert.');}
 if(!Array.isArray(rows))throw new Error('Lokale nødkladder kunne ikke læses sikkert.');
 return rows;
}
function saveDrafts(owner,rows){localStorage.setItem(DRAFT_KEY_PREFIX+owner.id,JSON.stringify(rows));}
function id(){return crypto.randomUUID?.()||`review-${Date.now()}-${Math.random().toString(36).slice(2)}`;}
export function centralReviewStorageEnabled(){return enabled&&Boolean(currentSession()?.access_token);}

async function responseError(response,action,raw=''){
 let body=null;try{body=raw?JSON.parse(raw):null;}catch{}
 const message=body?.message||body?.error_description||body?.hint||body?.details||raw||`HTTP ${response.status}`;
 const code=body?.code?` [${body.code}]`:'';
 return Object.assign(new Error(`${action} (${response.status})${code}: ${message}`),{code:body?.code});
}

function reviewPayload(review,owner){
 const {localOnly,lastError,...clientPayload}=review;
 return {
  id:review.id,
  handbook_version:review.handbookVersion,
  section_id:review.sectionId,
  section_title:review.sectionTitle,
  expertise:review.expertise,
  issue:review.issue,
  proposal:review.proposal,
  reasoning:review.reasoning,
  status:'new',
  created_by:owner.id,
  expert_name:review.expertName||null,
  organization:review.organization||null,
  client_payload:clientPayload
 };
}

async function insertPayload(payload,owner){
 assertReviewOwner(owner);
 const {response,errorText}=await authorizedFetch(TABLE_URL(),{
  method:'POST',
  headers:{'Content-Type':'application/json',Prefer:'return=representation'},
  body:JSON.stringify(payload)
 },{expectedUserId:owner.id,consumeJson:true,consumeErrorText:true});
 if(!response.ok)throw await responseError(response,'Central gemning fejlede',errorText);
}

async function readOwnReview(review,owner,{allowAbsent=false}={}){
 assertReviewOwner(owner);
 if(!enabled)throw new Error('Central lagring er ikke tilgængelig.');
 const query=`id=eq.${encodeURIComponent(review.id)}&created_by=eq.${encodeURIComponent(owner.id)}&select=*`;
 const {response,body:rows,errorText}=await authorizedFetch(`${TABLE_URL()}?${query}`,{headers:{'Cache-Control':'no-store'}},{expectedUserId:owner.id,consumeJson:true,consumeErrorText:true});
 assertReviewOwner(owner);
 if(!response.ok)throw await responseError(response,'Rettelsen kunne ikke genlæses',errorText);
 if(allowAbsent&&Array.isArray(rows)&&rows.length===0)return null;
 if(!Array.isArray(rows)||rows.length!==1||rows[0]?.id!==review.id||rows[0]?.created_by!==owner.id)
  throw new Error('Rettelsen kunne ikke læses tilbage med den rigtige ejer.');
 return rows[0];
}

async function remoteInsert(review,owner=reviewOwner()){
 assertReviewOwner(owner);
 await requireFreshSession();
 assertReviewOwner(owner);
 if(!enabled)throw new Error('Central lagring er ikke tilgængelig.');
 const payload=reviewPayload(review,owner);
 while(true){
  try{
   await insertPayload(payload,owner);
   break;
  }catch(error){
   // Hvert genforsøg udelader højst den valgfrie kolonne, skemaet afviste.
   if(error.code!=='PGRST204'&&error.code!=='42703')throw error;
   const missing=error.message.match(/\b(client_payload|expert_name|organization)\b/)?.[1];
   if(!missing||!Object.hasOwn(payload,missing))throw error;
   delete payload[missing];
  }
 }
 return readOwnReview(review,owner);
}

export async function submitHandbookReview(input,expectedOwner){
 const owner=reviewOwner(expectedOwner);
 const review={...input,id:id(),createdAt:new Date().toISOString(),schemaVersion:2};
 try{return{central:true,row:await remoteInsert(review,owner)}}catch(error){
  const rows=drafts(owner);rows.unshift({...review,localOnly:true,lastError:error.message});saveDrafts(owner,rows);
  return{central:false,error:error.message,review};
 }
}

export function exportLocalHandbookDrafts(expectedOwner){
 let reviews;
 try{reviews=drafts(reviewOwner(expectedOwner));}catch{return;}
 const data={schemaVersion:1,exportedAt:new Date().toISOString(),reviews};
 const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download=`ravradar-ekspertrettelser-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),0);
}
export function localHandbookDraftCount(){return listLocalHandbookDrafts().length;}
export function listLocalHandbookDrafts(expectedOwner){
 try{return drafts(reviewOwner(expectedOwner));}catch{return[];}
}
export function deleteLocalHandbookDraft(reviewId,expectedOwner){
 const owner=reviewOwner(expectedOwner);
 const rows=drafts(owner);
 const remaining=rows.filter(draft=>draft.id!==reviewId);
 if(remaining.length!==rows.length)saveDrafts(owner,remaining);
 return remaining;
}
export async function retryLocalHandbookDraft(reviewId,expectedOwner){
 const owner=reviewOwner(expectedOwner);
 const review=drafts(owner).find(draft=>draft.id===reviewId);
 if(!review)throw new Error('Den lokale nødkladde findes ikke længere.');
 let row=await readOwnReview(review,owner,{allowAbsent:true});
 if(!row){
  try{
   row=await remoteInsert(review,owner);
  }catch(error){
   // Another attempt can finish after the first read and before our insert.
   if(error.code!=='23505')throw error;
   row=await readOwnReview(review,owner);
  }
 }
 const {status,client_payload,expert_name,organization,...core}=reviewPayload(review,owner);
 const sameContent=Object.entries(core).every(([field,value])=>row[field]===value)
  &&(!Object.hasOwn(row,'expert_name')||row.expert_name===expert_name)
  &&(!Object.hasOwn(row,'organization')||row.organization===organization);
 if(!sameContent)throw new Error('Den centrale rettelse afviger fra nødkladden. Nødkladden er bevaret.');
 assertReviewOwner(owner);
 saveDrafts(owner,drafts(owner).filter(draft=>draft.id!==reviewId));
 return row;
}

export async function listHandbookReviews(){
 if(!enabled||!currentSession()?.access_token)return[];
 const {response,body:rows,errorText}=await authorizedFetch(`${TABLE_URL()}?select=*&order=created_at.desc`,{},{consumeJson:true,consumeErrorText:true});
 if(!response.ok)throw await responseError(response,'Kunne ikke hente ekspertrettelser',errorText);
 if(!Array.isArray(rows))throw new Error('Kunne ikke hente ekspertrettelser: ugyldigt svar.');
 return rows.filter(row=>!String(row.resolution_note||'').startsWith('[ARKIVERET]'));
}

export function isHandbookSystemTestReview(row){
 return row?.handbook_version==='systemtest'&&row?.section_id==='system-test'&&row?.section_title==='Automatisk systemtest';
}

export async function archiveHandbookReview(reviewId,reason='Arkiveret af ejer',{systemTestOnly=false,expectedOwner}={}) {
 const owner=reviewOwner(expectedOwner);
 const patch={status:'rejected',resolution_note:`[ARKIVERET] ${reason} · ${new Date().toISOString()}`};
 const systemTestFilter=systemTestOnly?'&handbook_version=eq.systemtest&section_id=eq.system-test&section_title=eq.Automatisk%20systemtest':'';
 const {response,body:rows,errorText}=await authorizedFetch(`${TABLE_URL()}?id=eq.${encodeURIComponent(reviewId)}${systemTestFilter}`,{
  method:'PATCH',headers:{'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify(patch)
 },{consumeJson:true,consumeErrorText:true,expectedUserId:owner.id});
 assertReviewOwner(owner);
 if(!response.ok)throw await responseError(response,'Kunne ikke arkivere ekspertrettelsen',errorText);
 if(!Array.isArray(rows)||rows.length!==1||rows[0].id!==reviewId||rows[0].status!==patch.status||rows[0].resolution_note!==patch.resolution_note||(systemTestOnly&&!isHandbookSystemTestReview(rows[0])))
  throw new Error('Arkiveringen kunne ikke bekræftes. Genindlæs reviewkøen.');
 return rows[0];
}

export async function updateHandbookReview(reviewId,patch){
 await requireFreshSession();
 const {response,body:rows,errorText}=await authorizedFetch(`${TABLE_URL()}?id=eq.${encodeURIComponent(reviewId)}`,{
  method:'PATCH',headers:{'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify(patch)
 },{consumeJson:true,consumeErrorText:true});
 if(!response.ok)throw await responseError(response,'Kunne ikke opdatere ekspertrettelse',errorText);
 return rows?.[0]||null;
}

async function deleteOrArchiveProbe(probeId){
 const {response,errorText}=await authorizedFetch(`${TABLE_URL()}?id=eq.${encodeURIComponent(probeId)}`,{method:'DELETE',headers:{Prefer:'return=representation'}},{consumeErrorText:true});
 if(response.ok){
  const {response:verify,body:rows,errorText:verifyErrorText}=await authorizedFetch(`${TABLE_URL()}?id=eq.${encodeURIComponent(probeId)}&select=id`,{headers:{'Cache-Control':'no-store'}},{consumeJson:true,consumeErrorText:true});
  if(!verify.ok)throw await responseError(verify,'Oprydningen kunne ikke verificeres',verifyErrorText);
  if(!Array.isArray(rows)||rows.length)throw new Error('Testreviewet blev ikke fjernet igen.');
  return'deleted';
 }
 // Nogle eksisterende installationer har med vilje ingen DELETE-policy. I så fald
 // efterlades højst én tydeligt mærket, afvist systemtestpost i stedet for at fejle
 // eller kræve en ny Supabase-installation.
 const deleteError=await responseError(response,'Testreview kunne ikke slettes',errorText);
 const archived=await updateHandbookReview(probeId,{
  status:'rejected',
  resolution_note:`[ARKIVERET] Automatisk systemtest afsluttet og skjult fra reviewkøen. DELETE var ikke tilladt; auditsporet er bevaret. ${deleteError.message}`
 });
 if(!archived||archived.status!=='rejected')throw deleteError;
 return'archived';
}

export async function createHandbookReviewProbe(runId){
 const session=await requireFreshSession();
 const probe={
  id:crypto.randomUUID?.()||`probe-${runId}-${Date.now()}`,
  handbookVersion:'systemtest',sectionId:'system-test',sectionTitle:'Automatisk systemtest',
  expertise:'Data og software',issue:'Automatisk testpost – må ikke behandles fagligt',
  proposal:'Test af central skrivning og readback',reasoning:`Oprettet af RavRadars samlede funktionstest ${runId}`,
  expertName:'RavRadar systemtest',organization:null,createdBy:session.user?.id
 };
 await remoteInsert(probe);
 const patch=await updateHandbookReview(probe.id,{status:'reviewing',resolution_note:'Automatisk readback- og opdateringstest'});
 if(!patch||patch.status!=='reviewing')throw new Error('Testreview kunne ikke opdateres og læses tilbage.');
 const cleanup=await deleteOrArchiveProbe(probe.id);
 return cleanup==='deleted'
  ?'Opret, læs, opdater og slet af håndbogsreview bestået.'
  :'Opret, læs og opdater bestod. Supabase-installationen tillader ikke DELETE, så testposten blev soft-slettet og skjult fra reviewkøen.';
}
