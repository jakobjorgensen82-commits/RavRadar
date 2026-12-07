import { submitHandbookReview, exportLocalHandbookDrafts, centralReviewStorageEnabled } from '../services/handbook-review-store.js?v=4.0.605&auth-tabs=20261129&review-owner=20261203&review-retry=20261203';
import { authIdentityEpoch, currentSession, getCurrentRole, onAuthChange, signInAsExpert, signOut, expertLoginConfig } from '../services/auth-service.js?v=4.0.605&auth-tabs=20261129';
import { sanitizeTrustedHtml } from '../services/html-sanitizer.js?v=4.0.605';
const esc=v=>String(v??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const content=document.querySelector('#handbookContent');
const toc=document.querySelector('#handbookToc');
const dialog=document.querySelector('#reviewDialog');
const form=document.querySelector('#reviewForm');
const expertAccess=document.querySelector('#expertAccess');
const headerStatus=document.querySelector('#expertHeaderStatus');
let book=null;
let currentRole=null;
let accessIdentity=null;
let editorIdentity=null;

function currentIdentity(){
  return {id:currentSession()?.user?.id??null,epoch:authIdentityEpoch()};
}
function sameIdentity(identity){
  const active=currentIdentity();
  return identity!==null&&identity.id===active.id&&identity.epoch===active.epoch;
}
function canReview(){
  return Boolean(accessIdentity?.id&&sameIdentity(accessIdentity)&&['expert','owner'].includes(currentRole));
}

async function refreshAccess(){
  const identity=currentIdentity();
  accessIdentity=identity;
  currentRole=null;
  const session=currentSession();
  const role=session?.access_token?await getCurrentRole().catch(()=>null):null;
  if(accessIdentity!==identity||!sameIdentity(identity))return false;
  currentRole=role;
  const authenticated=canReview();
  headerStatus.textContent=authenticated?(currentRole==='owner'?'Ejer logget ind':'Ekspert logget ind'):'';
  if(authenticated){
    expertAccess.innerHTML=`<span class="eyebrow">Ekspertadgang</span><strong>${currentRole==='owner'?'Ejer':'Ekspert'} er logget ind</strong><p>Faglige rettelser gemmes direkte og sikkert i Supabase.</p><button id="expertLogout" type="button" class="secondary">Log ud</button>`;
    document.querySelector('#expertLogout').onclick=()=>signOut();
  }else{
    const cfg=expertLoginConfig();
    expertAccess.innerHTML=`<span class="eyebrow">Ekspertadgang</span><strong>Log ind for at skrive rettelser</strong><form id="expertLoginForm" class="expert-login"><label>Brugernavn<input name="username" autocomplete="username" value="${esc(cfg.username)}" required></label><label>Kode<input name="password" type="password" autocomplete="current-password" required></label><button type="submit">Log ind</button><p id="expertLoginStatus" role="status"></p></form>`;
    document.querySelector('#expertLoginForm').onsubmit=async e=>{
      e.preventDefault();
      const status=document.querySelector('#expertLoginStatus');
      const fd=new FormData(e.currentTarget);
      status.className='';status.textContent='Logger ind…';
      try{await signInAsExpert(fd.get('username'),fd.get('password'))}
      catch(err){status.className='status-error';status.textContent=err.message}
    };
  }
  return true;
}

async function refreshView(){
  if(await refreshAccess())render(book.sections);
}
async function boot(){
  const r=await fetch('./docs/handbook/content.json',{cache:'no-store'});
  book=await r.json();
  await refreshView();
}
function render(sections){
  const authenticated=canReview();
  toc.innerHTML=sections.map(s=>`<a href="#${esc(s.id)}">${esc(s.title)}</a>`).join('');
  content.innerHTML=`<section class="handbook-intro"><span class="eyebrow">Version ${esc(book.handbookVersion)}</span><h2>${esc(book.title)}</h2><p>Opdateret ${esc(book.updatedAt)}. ${authenticated?'Brug “Foreslå rettelse” ved det relevante afsnit.':'Håndbogen kan læses frit. Ekspertlogin kræves kun for at indsende rettelser.'}</p><p class="storage-state ${centralReviewStorageEnabled()?'ok':'warning'}">${centralReviewStorageEnabled()?'Central ekspertlagring er aktiv.':'Ingen ekspert er logget ind.'}</p></section>`+sections.map(s=>`<article id="${esc(s.id)}" data-search="${esc((s.title+' '+s.summary+' '+s.body.replace(/<[^>]+>/g,' ')).toLowerCase())}"><header><div><span class="eyebrow">Håndbog</span><h2>${esc(s.title)}</h2><p>${esc(s.summary)}</p></div><button class="review-button" data-review="${esc(s.id)}" ${authenticated?'':'disabled'}>${authenticated?'Foreslå rettelse':'Ekspertlogin kræves'}</button></header><div class="handbook-copy">${sanitizeTrustedHtml(s.body)}</div></article>`).join('');
  document.querySelectorAll('[data-review]').forEach(b=>b.onclick=()=>openReview(b.dataset.review));
}
function openReview(id){
  if(!canReview()){
    expertAccess.scrollIntoView({behavior:'smooth',block:'center'});
    expertAccess.querySelector('input[name="password"]')?.focus();
    return;
  }
  const s=book.sections.find(x=>x.id===id);
  editorIdentity=currentIdentity();
  form.reset();form.elements.sectionId.value=id;form.elements.sectionTitle.value=s.title;
  document.querySelector('#submitReview').disabled=false;
  document.querySelector('#reviewStatus').textContent='';dialog.showModal();
}
document.querySelector('#handbookSearch').addEventListener('input',e=>{const q=e.target.value.trim().toLowerCase();document.querySelectorAll('#handbookContent article').forEach(a=>a.hidden=Boolean(q&&!a.dataset.search.includes(q)));});
document.querySelector('#exportDrafts').onclick=()=>{
  const identity=accessIdentity;
  if(canReview())exportLocalHandbookDrafts(identity);
};
function clearEditor(){
  editorIdentity=null;
  form.reset();
  if(dialog.open)dialog.close();
}
dialog.addEventListener('close',()=>{if(!dialog.open)clearEditor();});
onAuthChange(()=>{
  if(editorIdentity&&!sameIdentity(editorIdentity))clearEditor();
  if(book&&!sameIdentity(accessIdentity))void refreshView();
});
form.addEventListener('submit',async e=>{
  if(e.submitter?.value==='cancel')return;
  e.preventDefault();
  const identity=editorIdentity;
  if(!canReview()||!sameIdentity(identity)){clearEditor();return;}
  const button=document.querySelector('#submitReview');
  if(button.disabled)return;
  const status=document.querySelector('#reviewStatus');
  const stillEditing=()=>editorIdentity===identity&&dialog.open&&sameIdentity(identity);
  button.disabled=true;status.textContent='Gemmer…';
  const fd=new FormData(form);
  try{
    const result=await submitHandbookReview({handbookVersion:book.handbookVersion,sectionId:fd.get('sectionId'),sectionTitle:fd.get('sectionTitle'),expertise:fd.get('expertise'),issue:fd.get('issue'),proposal:fd.get('proposal'),reasoning:fd.get('reasoning'),expertName:fd.get('expertName'),organization:fd.get('organization')},identity);
    if(!stillEditing())return;
    status.textContent=result.central?'Rettelsen er gemt centralt med historik.':`Central lagring fejlede. Rettelsen er gemt som lokal nødkladde (${result.error||'ukendt fejl'}).`;
    if(result.central)setTimeout(()=>{if(stillEditing())dialog.close();},1200);
  }catch(error){if(stillEditing())status.textContent=error.message;}
  finally{if(stillEditing())button.disabled=false;}
});
boot().catch(err=>content.innerHTML=`<p>Håndbogen kunne ikke indlæses: ${esc(err.message)}</p>`);
