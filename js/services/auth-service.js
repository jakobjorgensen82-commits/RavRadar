import { PUBLIC_CONFIG } from "../../config.js?v=4.0.604";

const STORAGE_KEY = "ravradar-auth-session";
const REFRESH_MARGIN_SECONDS = 300;
const DEFAULT_TIMEOUT_MS = 12000;
const enabled = Boolean(PUBLIC_CONFIG.supabaseUrl && PUBLIC_CONFIG.supabasePublishableKey);
let storedSession = readStoredSessionValue();
let session = parseStoredSession(storedSession);
let listeners = new Set();
let refreshState = null;
let hydrationState = null;
// Explicit login/callback identity transitions are distinct from renewal of
// the same login. A late logout must not clear a subsequently chosen session.
let identityEpoch = 0;
let pendingIdentityEpoch = null;

function readStoredSessionValue() {
  try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
}
function parseStoredSession(value) {
  try {
    const next = JSON.parse(value || "null");
    return typeof next?.access_token === 'string' && next.access_token ? next : null;
  } catch { return null; }
}
function sessionIdentifier(token) {
  // This claim only distinguishes a browser login from its token rotations.
  // A JWT decoded here never grants access or proves a server-side session.
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3 || !/^[\w-]+$/.test(parts[1])) return null;
  try {
    const { session_id: id } = JSON.parse(atob(parts[1].replaceAll('-', '+').replaceAll('_', '/')));
    return typeof id === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id) ? id.toLowerCase() : null;
  } catch { return null; }
}
function sameBrowserLogin(before, after) {
  if (!before?.access_token || !after?.access_token
    || (before.user?.id && after.user?.id && before.user.id !== after.user.id)) return false;
  if (before.access_token === after.access_token) return true;
  const id = sessionIdentifier(before.access_token);
  return id !== null && id === sessionIdentifier(after.access_token);
}
function reconcileStoredSession() {
  const value = readStoredSessionValue();
  if (value === storedSession) return;
  storedSession = value;
  const next = parseStoredSession(value);
  if (session === null && next === null) return;
  if (!sameBrowserLogin(session, next)) {
    identityEpoch += 1;
    pendingIdentityEpoch = null;
  }
  session = next;
  listeners.forEach(listener => listener(session));
}
globalThis.addEventListener?.('storage', event => {
  if (event.storageArea === globalThis.localStorage && (event.key === STORAGE_KEY || event.key === null)) {
    // Events can arrive after another write. Use the current persisted value.
    reconcileStoredSession();
  }
});
function authIdentityChanged() {
  return new Error("Kontoen blev ændret. Prøv igen fra den rigtige konto.");
}
function assertIdentityEpoch(expected) {
  reconcileStoredSession();
  if (identityEpoch !== expected) throw authIdentityChanged();
}
function normalizeSession(next) {
  if (!next) return null;
  if (next.expires_in && !next.expires_at) next.expires_at = Math.floor(Date.now() / 1000) + Number(next.expires_in);
  return next;
}
function saveSession(next, settledIdentityEpoch = null) {
  if (readStoredSessionValue() !== storedSession) {
    reconcileStoredSession();
    throw authIdentityChanged();
  }
  next = normalizeSession(next);
  const value = next ? JSON.stringify(next) : null;
  session = next;
  if (value !== null) localStorage.setItem(STORAGE_KEY, value);
  else localStorage.removeItem(STORAGE_KEY);
  storedSession = value;
  if (settledIdentityEpoch !== null && pendingIdentityEpoch === settledIdentityEpoch) pendingIdentityEpoch = null;
  listeners.forEach(listener => listener(session));
}
function timeoutSignal(timeoutMs=DEFAULT_TIMEOUT_MS, externalSignal=null) {
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(new DOMException(`Loginforbindelsen svarede ikke inden ${Math.round(timeoutMs/1000)} sekunder.`, 'TimeoutError')),timeoutMs);
  if(externalSignal){
    if(externalSignal.aborted)controller.abort(externalSignal.reason);
    else externalSignal.addEventListener('abort',()=>controller.abort(externalSignal.reason),{once:true});
  }
  return {signal:controller.signal,done:()=>clearTimeout(timer)};
}
function friendlyNetworkError(error){
  if(error?.name==='AbortError'||error?.name==='TimeoutError')return new Error('Loginforbindelsen svarede ikke i tide. Kontrollér forbindelsen og prøv igen.');
  if(error instanceof TypeError)return new Error('RavRadar kunne ikke kontakte loginforbindelsen. Prøv igen, eller kontrollér netværket.');
  return error;
}
function friendlyAuthResponse(body,status){
  const raw=String(body?.msg||body?.error_description||body?.message||'').toLowerCase();
  const problem=message=>Object.assign(new Error(message),{status,body});
  if(/invalid login|invalid credentials/.test(raw))return problem('E-mail eller adgangskode er forkert.');
  if(/email not confirmed/.test(raw))return problem('Åbn først bekræftelsesmailen, og prøv derefter igen.');
  if(/already registered|already exists/.test(raw))return problem('Der findes allerede en konto med denne e-mail. Prøv at logge ind.');
  if(/rate limit|too many/.test(raw))return problem('Der er sendt for mange forsøg på kort tid. Vent lidt, og prøv igen.');
  return problem('Login kunne ikke gennemføres. Prøv igen.');
}
// Consume fixed JSON or error text under the existing deadline. A timed-out POST
// has an unknown remote outcome; abort is not a server-completion receipt.
async function readResponseBody(response, guard, readText = false) {
  if (guard.signal.aborted) throw friendlyNetworkError(guard.signal.reason);
  let abort;
  const interrupted = new Promise((resolve, reject) => {
    abort = () => reject(guard.signal.reason);
    guard.signal.addEventListener('abort', abort, { once: true });
  });
  try {
    // Attach a rejection handler even when timeout wins. Do not await an
    // uncooperative body's cleanup or treat requested abort as observed stop.
    const parsing = Promise.resolve().then(() => readText ? response.text() : response.json()).catch(() => readText ? "" : undefined);
    const body = await Promise.race([parsing, interrupted]);
    if (guard.signal.aborted) throw guard.signal.reason;
    return body;
  } catch (error) { throw friendlyNetworkError(error); }
  finally { guard.signal.removeEventListener('abort', abort); }
}
async function authRequest(path, options = {}, { useAuthorization = true, timeoutMs=DEFAULT_TIMEOUT_MS } = {}) {
  if (!enabled) throw new Error("Login er ikke tilgængeligt lige nu.");
  const guard=timeoutSignal(timeoutMs,options.signal);
  let response;
  try {
  try { response = await fetch(`${PUBLIC_CONFIG.supabaseUrl}/auth/v1${path}`, {
    ...options,
    headers: {
      apikey: PUBLIC_CONFIG.supabasePublishableKey,
      "Content-Type": "application/json",
      ...(useAuthorization && session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
      ...(options.headers || {})
    },
    signal:guard.signal
  }); } catch(error) { throw friendlyNetworkError(error); }
  const parsed = await readResponseBody(response, guard);
  const body = parsed === undefined ? {} : parsed;
  if (!response.ok) throw friendlyAuthResponse(body,response.status);
  return body;
  } finally { guard.done(); }
}

// Positive observations only: this journal cannot prove absence of activity.
// Missing/failed writes never authorize retention deletion. A future server
// eligibility transaction still needs complete activity coverage, delivered
// notice evidence and a fresh login/use check before the existing tombstone.
let activityWrite = null;
function noteAccountActivity(active, epoch = identityEpoch) {
  reconcileStoredSession();
  if (!enabled || !active?.access_token || !active?.user?.id
    || epoch !== identityEpoch || pendingIdentityEpoch !== null) return;
  if (activityWrite?.epoch === epoch && activityWrite.ownerId === active.user.id) return;
  const write = { epoch, ownerId: active.user.id };
  activityWrite = write;
  // Deliberately not authorizedFetch: no recursion, refresh, replay under a new
  // owner, browser timestamp, target owner, or profile metadata in this RPC.
  write.promise = (async () => {
    const guard = timeoutSignal();
    try {
      const response = await fetch(`${PUBLIC_CONFIG.supabaseUrl}/rest/v1/rpc/record_account_lifecycle_activity`, {
        method: 'POST', body: '{}',
        headers: { apikey: PUBLIC_CONFIG.supabasePublishableKey,
          Authorization: `Bearer ${active.access_token}`, 'Content-Type': 'application/json' },
        signal: guard.signal,
      });
      if (response.ok) await readResponseBody(response, guard);
      // Neither success nor a client response is a retention/erasure receipt.
    } catch {
      // Auth/trip use remains available. Unknown journal coverage must retain.
    } finally {
      guard.done();
      if (activityWrite === write) activityWrite = null;
    }
  })();
}

function tokenNeedsRefresh() {
  if (!session?.access_token) return true;
  if (!session.expires_at) return false;
  return Number(session.expires_at) <= Math.floor(Date.now() / 1000) + REFRESH_MARGIN_SECONDS;
}
async function hydrateSessionUser(settledIdentityEpoch = null) {
  const active = session;
  const epoch = identityEpoch;
  if (!active?.access_token || active?.user?.id) return active;
  if (hydrationState?.session === active) return hydrationState.promise;
  const pending = authRequest("/user").then(user => {
    reconcileStoredSession();
    if (identityEpoch !== epoch) throw authIdentityChanged();
    if (session !== active) {
      if (session?.user?.id && sameBrowserLogin(active, session)) return session;
      throw authIdentityChanged();
    }
    saveSession({ ...active, user }, settledIdentityEpoch);
    return session;
  }).finally(() => {
    if (hydrationState?.promise === pending) hydrationState = null;
  });
  hydrationState = { session: active, promise: pending };
  return pending;
}
export async function refreshSession({ force = false } = {}) {
  if (!enabled) throw new Error("Loginforbindelsen er ikke klar lige nu.");
  reconcileStoredSession();
  const active = session;
  const epoch = identityEpoch;
  if (!active?.refresh_token) {
    if (active?.access_token && !force) return active;
    throw new Error("Din login-session kunne ikke fornyes. Log ind igen.");
  }
  if (!force && !tokenNeedsRefresh()) return active;
  if (refreshState?.session === active) return refreshState.promise;
  const pending = authRequest("/token?grant_type=refresh_token", {
    method: "POST",
    body: JSON.stringify({ refresh_token: active.refresh_token })
  }, { useAuthorization: false }).then(next => {
    reconcileStoredSession();
    if (identityEpoch !== epoch) throw authIdentityChanged();
    if (session !== active) {
      if (sameBrowserLogin(active, session)) return session;
      throw authIdentityChanged();
    }
    if (!next.refresh_token) next.refresh_token = active.refresh_token;
    saveSession(next);
    noteAccountActivity(session);
    return session;
  }).catch(error => {
    reconcileStoredSession();
    if (identityEpoch === epoch) {
      if (session !== active && sameBrowserLogin(active, session)) return session;
      if (session === active && (error.status === 400 || error.status === 401)) saveSession(null);
    }
    throw error;
  }).finally(() => {
    if (refreshState?.promise === pending) refreshState = null;
  });
  refreshState = { session: active, promise: pending };
  return pending;
}
export async function requireFreshSession() {
  assertAuthIdentitySettled();
  const startingEpoch = identityEpoch;
  const ownerId = session?.user?.id;
  const assertIdentity = () => {
    assertIdentityEpoch(startingEpoch);
    if (!session?.access_token
      || (ownerId && session?.user?.id && session.user.id !== ownerId)) {
      throw new Error("Kontoen blev ændret. Prøv igen fra den rigtige konto.");
    }
  };
  if (!session?.access_token) throw new Error("Du er ikke logget ind.");
  if (tokenNeedsRefresh()) await refreshSession();
  assertIdentity();
  if (!session?.user?.id) await hydrateSessionUser();
  assertIdentity();
  return session;
}
export async function authorizedFetch(url, options = {}, { retry401 = true, timeoutMs=DEFAULT_TIMEOUT_MS, consumeJson = false, consumeErrorText = false, expectedUserId = null } = {}) {
  const startingEpoch = authIdentityEpoch();
  const active = await requireFreshSession();
  const ownerId = expectedUserId ?? active?.user?.id;
  const assertOwner = candidate => {
    assertIdentityEpoch(startingEpoch);
    if (!ownerId || candidate?.user?.id !== ownerId || session?.user?.id !== ownerId) {
      throw new Error("Kontoen blev ændret. Prøv igen fra den rigtige konto.");
    }
  };
  async function requestOnce(current, mayRetry) {
    assertOwner(current);
    const guard=timeoutSignal(timeoutMs,options.signal);
    let response;
    try {
    try { response = await fetch(url, {
      ...options,
      headers: {
        apikey: PUBLIC_CONFIG.supabasePublishableKey,
        Authorization: `Bearer ${current.access_token}`,
        ...(options.headers || {})
      },
      signal:guard.signal
    }); } catch(error) { throw friendlyNetworkError(error); }
    assertOwner(current);
    if (response.status === 401 && mayRetry && session?.refresh_token) {
      guard.done();
      await refreshSession({ force: true });
      const renewed = await requireFreshSession();
      assertOwner(renewed);
      return requestOnce(renewed, false);
    }
    if (consumeJson !== true && consumeErrorText !== true) {
      if (response.ok) noteAccountActivity(current, startingEpoch);
      return response;
    }
    const body = response.ok && consumeJson === true ? await readResponseBody(response, guard) : undefined;
    const errorText = !response.ok && consumeErrorText === true ? await readResponseBody(response, guard, true) : undefined;
    assertOwner(current);
    if (response.ok) noteAccountActivity(current, startingEpoch);
    return consumeErrorText === true ? { response, body, errorText } : { response, body };
    } finally { guard.done(); }
  }
  return requestOnce(active, retry401);
}

export function authEnabled() { return enabled; }
export function currentSession() { reconcileStoredSession(); return session; }
// Same-login renewal leaves this unchanged; explicit auth choices do not.
export function authIdentityEpoch() { reconcileStoredSession(); return identityEpoch; }
export function assertAuthIdentitySettled() {
  reconcileStoredSession();
  if (pendingIdentityEpoch !== null) throw authIdentityChanged();
}
export function onAuthChange(listener) { listeners.add(listener); return () => listeners.delete(listener); }
export async function sendMagicLink(email) {
  const redirectTo = typeof location === 'undefined' ? null : `${location.origin}${location.pathname}`;
  const path = redirectTo ? `/otp?redirect_to=${encodeURIComponent(redirectTo)}` : '/otp';
  await authRequest(path, { method: "POST", body: JSON.stringify({ email, create_user: true }) }, { useAuthorization: false });
}
export async function signInWithPassword(email, password) {
  reconcileStoredSession();
  const startingEpoch = ++identityEpoch;
  pendingIdentityEpoch = startingEpoch;
  try {
    const next = await authRequest("/token?grant_type=password", { method: "POST", body: JSON.stringify({ email, password }) }, { useAuthorization: false });
    assertIdentityEpoch(startingEpoch);
    saveSession(next, startingEpoch);
    noteAccountActivity(session, startingEpoch);
    return session;
  } finally {
    if (pendingIdentityEpoch === startingEpoch) pendingIdentityEpoch = null;
  }
}
export async function signUpWithPassword(email, password) {
  reconcileStoredSession();
  const startingEpoch = ++identityEpoch;
  pendingIdentityEpoch = startingEpoch;
  try {
    const next = await authRequest("/signup", { method: "POST", body: JSON.stringify({ email, password }) }, { useAuthorization: false });
    assertIdentityEpoch(startingEpoch);
    if (next.access_token) {
      saveSession(next, startingEpoch);
      noteAccountActivity(session, startingEpoch);
    }
    return next;
  } finally {
    if (pendingIdentityEpoch === startingEpoch) pendingIdentityEpoch = null;
  }
}
export async function signOut() {
  reconcileStoredSession();
  const active = session;
  const startingEpoch = ++identityEpoch;
  pendingIdentityEpoch = startingEpoch;
  try {
    if (enabled && active?.access_token) await authRequest("/logout", { method: "POST" }).catch(() => {});
    assertIdentityEpoch(startingEpoch);
    saveSession(null, startingEpoch);
  } finally {
    if (pendingIdentityEpoch === startingEpoch) pendingIdentityEpoch = null;
  }
}
export async function consumeAuthCallback() {
  reconcileStoredSession();
  const values = new URLSearchParams(location.hash.replace(/^#/, ""));
  const accessToken = values.get("access_token");
  if (!accessToken) return session;
  const startingEpoch = ++identityEpoch;
  pendingIdentityEpoch = startingEpoch;
  try {
    saveSession({ access_token: accessToken, refresh_token: values.get("refresh_token"), expires_in: Number(values.get("expires_in") || 0), token_type: values.get("token_type") || "bearer", user: { email: values.get("email") || null } });
    history.replaceState(null, "", location.pathname + location.search);
    await hydrateSessionUser(startingEpoch).catch(() => {});
    reconcileStoredSession();
    if (identityEpoch !== startingEpoch) return null;
    noteAccountActivity(session, startingEpoch);
    return session;
  } finally {
    if (pendingIdentityEpoch === startingEpoch) pendingIdentityEpoch = null;
  }
}
export async function getCurrentProfile() {
  const identity = authIdentityEpoch();
  const s = await requireFreshSession();
  const userId = s.user?.id;
  if (!userId) throw new Error("Din login-session kunne ikke knyttes til din konto. Log ind igen.");
  const assertOwner = () => {
    if (authIdentityEpoch() !== identity || currentSession()?.user?.id !== userId)
      throw new Error("Kontoen blev ændret. Prøv igen fra den rigtige konto.");
  };
  assertOwner();
  const { response, body: profiles } = await authorizedFetch(`${PUBLIC_CONFIG.supabaseUrl}/rest/v1/profiles?select=id,email,display_name,role,is_active&id=eq.${encodeURIComponent(userId)}&limit=1`, {}, { consumeJson: true });
  assertOwner();
  if (!response.ok) throw new Error(`Kunne ikke kontrollere brugerprofilen (${response.status})`);
  if (!Array.isArray(profiles) || profiles.length > 1
    || (profiles.length === 1 && (!profiles[0] || typeof profiles[0] !== "object"
      || Array.isArray(profiles[0]) || profiles[0].id !== userId)))
    throw new Error("Brugerprofilen kunne ikke hentes sikkert.");
  assertOwner();
  return profiles[0] || null;
}
export async function getCurrentRole(){ return (await getCurrentProfile())?.role || null; }
export function expertLoginConfig(){ return { username: PUBLIC_CONFIG.expertLoginUsername || 'ekspert', email: PUBLIC_CONFIG.expertAuthEmail || 'ekspert@ravradar.dk' }; }
export async function signInAsExpert(username,password){
  const cfg=expertLoginConfig();
  if(String(username||'').trim().toLowerCase()!==cfg.username.toLowerCase()) throw new Error('Forkert brugernavn eller kode.');
  await signInWithPassword(cfg.email,password);
  const profile=await getCurrentProfile();
  if(profile?.role!=='expert' || !profile?.is_active){ await signOut(); throw new Error('Denne konto har ikke aktiv ekspertadgang.'); }
  return currentSession();
}
export async function testConnection(){
  if(!enabled) return {ok:false,status:0,authenticated:false,message:'Loginforbindelsen er ikke sat op'};
  try {
    const s = await requireFreshSession();
    const response=await authorizedFetch(`${PUBLIC_CONFIG.supabaseUrl}/rest/v1/profiles?select=id&limit=1`);
    return {ok:response.ok,status:response.status,authenticated:Boolean(s?.access_token),refreshed:true};
  } catch (error) {
    return {ok:false,status:error.status||0,authenticated:false,message:error.message};
  }
}
