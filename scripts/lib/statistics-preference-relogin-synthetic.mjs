import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { runInNewContext } from 'node:vm';

const root = new URL('../../', import.meta.url);
const preferencePaths = new Set([
  '/rest/v1/rpc/get_own_statistics_preference',
  '/rest/v1/rpc/set_own_statistics_preference',
]);
const allowedPaths = new Set([
  ...preferencePaths, '/auth/v1/token', '/auth/v1/logout', '/auth/v1/user',
  '/rest/v1/rpc/record_account_lifecycle_activity',
]);
const moduleBody = async relative => (await readFile(new URL(relative, root), 'utf8'))
  .replace(/^import[^\n]+\r?\n/gm, '').replace(/^export\s+/gm, '');
const storageKey = 'ravradar-auth-session';

export async function exerciseStatisticsChoiceRelogin({ email, password, expectedOwner, origin, anon }) {
  assert.equal(origin, 'http://127.0.0.1:54321');
  assert.match(email, /^owned-statistics-[a-f0-9]{32}@example[.]invalid$/);
  const [authBody, preferenceBody, accountBody] = await Promise.all([
    moduleBody('js/services/auth-service.js'), moduleBody('js/services/permissions-service.js'),
    moduleBody('js/ui/account-panel.js'),
  ]);
  const receipts = [];
  let successfulLogouts = 0;
  const PUBLIC_CONFIG = { supabaseUrl: origin, supabasePublishableKey: anon };
  const makeClient = () => {
    const storage = new Map(), pending = new Set();
    const context = {
      PUBLIC_CONFIG, AbortController, DOMException, atob, setTimeout, clearTimeout,
      localStorage: {
        getItem: key => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, String(value)),
        removeItem: key => storage.delete(key),
      },
      fetch(input, options) {
        const url = new URL(input);
        assert.equal(url.origin, origin);
        assert(allowedPaths.has(url.pathname), 'Unexpected loopback request');
        const request = (async () => {
          const response = await fetch(url, { ...options, redirect: 'error' });
          if (preferencePaths.has(url.pathname)) {
            const body = await response.clone().json();
            receipts.push({ operation: url.pathname.split('/').at(-1), status: response.status, body });
          } else if (url.pathname === '/auth/v1/logout') {
            if (response.ok) successfulLogouts++;
          }
          return response;
        })();
        pending.add(request);
        void request.then(() => pending.delete(request), () => pending.delete(request));
        return request;
      },
    };
    runInNewContext(authBody + '\nthis.auth = {authEnabled,authIdentityEpoch,currentSession,onAuthChange,authorizedFetch,requireFreshSession,signInWithPassword,signOut};', context);
    const auth = context.auth;
    const permissions = { ...auth, PUBLIC_CONFIG };
    runInNewContext(preferenceBody + '\nthis.preference={getOwnStatisticsPreference,setOwnStatisticsPreference};', permissions);
    const ui = { ...auth, ...permissions.preference, getLanguage: () => 'da', t: key => key };
    runInNewContext(accountBody + '\nthis.openAccountDialog=openAccountDialog;', ui);

    const makeNode = () => ({
      checked: false, disabled: true, isConnected: true, handlers: new Map(),
      addEventListener(name, callback) { this.handlers.set(name, callback); },
    });
    const nodes = {
      '#accountStatisticsPreference': makeNode(), '#accountStatisticsStatus': makeNode(),
      '#accountStatisticsConfirmation': makeNode(), '#accountStatisticsConfirm': makeNode(),
    };
    const dialog = Object.assign(new EventTarget(), {
      open: false, querySelector: () => ({ querySelector: key => nodes[key] ?? null }),
      showModal() { this.open = true; },
      close() { this.open = false; this.dispatchEvent(new Event('close')); },
    });
    return { auth, dialog, storage, pending, open: () => ui.openAccountDialog(dialog),
      checkbox: nodes['#accountStatisticsPreference'], status: nodes['#accountStatisticsStatus'],
      confirmation: nodes['#accountStatisticsConfirmation'] };
  };
  const login = async (client) => {
    assert.equal(client.storage.has(storageKey), false);
    await client.auth.signInWithPassword(email, password);
    const session = client.auth.currentSession();
    assert.equal(session.user.id, expectedOwner);
    const claims = JSON.parse(Buffer.from(session.access_token.split('.')[1], 'base64url'));
    assert.equal(claims.sub, expectedOwner);
    assert.equal(claims.role, 'authenticated');
    assert.match(claims.session_id, /^[a-f0-9-]{36}$/);
    return claims.session_id;
  };
  const open = async client => {
    client.open();
    for (let attempt = 0; client.checkbox.disabled && attempt < 160; attempt++) {
      if (client.status.textContent === 'account.statisticsUnavailable') break;
      await sleep(50);
    }
    assert.equal(client.checkbox.disabled, false, 'The account panel did not receive a preference');
    assert.equal(client.checkbox.indeterminate, false);
  };
  const first = makeClient(), second = makeClient();
  try {
    const firstSession = await login(first);
    await open(first);
    assert.equal(first.checkbox.checked, true);
    assert.equal(first.confirmation.hidden, false);

    first.checkbox.checked = false;
    await first.checkbox.handlers.get('change')();
    assert.equal(first.checkbox.checked, false);
    assert.equal(first.checkbox.disabled, false);
    assert.equal(first.status.textContent, 'account.statisticsSaved');
    assert.equal(first.confirmation.hidden, true);
    first.dialog.close();
    await first.auth.signOut();
    assert.equal(successfulLogouts, 1, 'GoTrue did not accept logout');
    assert.equal(first.auth.currentSession(), null);
    assert.equal(first.storage.has(storageKey), false);

    assert.notEqual(await login(second), firstSession);
    await open(second);
    assert.equal(second.checkbox.checked, false);
    assert.equal(second.confirmation.hidden, true);

    assert.deepEqual(receipts, [
      { operation: 'get_own_statistics_preference', status: 200, body: { enabled: true, source: 'default', revision: '0' } },
      { operation: 'set_own_statistics_preference', status: 200, body: { enabled: false, source: 'stored', revision: '1' } },
      { operation: 'get_own_statistics_preference', status: 200, body: { enabled: false, source: 'stored', revision: '1' } },
    ]);
    return { freshClientStorage: true, newAuthSession: true, ordinaryAccountPanelController: true,
      nativeBrowserRendering: false, defaultOn: true, offAfterRelogin: true, revision: '1' };
  } finally {
    for (const client of [first, second]) {
      if (client.dialog.open) client.dialog.close();
      if (client.auth.currentSession()) await client.auth.signOut();
      await Promise.allSettled(client.pending);
    }
  }
}
