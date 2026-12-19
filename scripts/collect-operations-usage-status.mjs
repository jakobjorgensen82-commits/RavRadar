import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';
import { buildSupabaseAdminHeaders } from './lib/supabase-admin-rest.mjs';

const REPO = 'jakobjorgensen82-commits/RavRadar';
const PROJECT = 'afqhhdrkjfjtpadntdzo';
const PROJECT_ORIGIN = `https://${PROJECT}.supabase.co`;
const KEY = 'operations-usage-status';
const GITHUB = 'https://github.com/jakobjorgensen82-commits/RavRadar/actions/caches';
const CF = 'https://dash.cloudflare.com/';
const SUPABASE = 'https://supabase.com/dashboard';
const RESEND = 'https://resend.com/settings/billing';
const GB = 1_000_000_000;
const numeric = value => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const rounded = value => Math.round(value * 1000) / 1000;
const item = (id, label, value, limit, unit, status, detail, url) => ({
  id, label, value, limit, unit, status, detail, url,
});
const unavailable = (id, label, limit, unit, url, detail = 'Målingen kunne ikke hentes med den nuværende adgang. Se leverandørens eget overblik.') =>
  item(id, label, null, limit, unit, 'unavailable', detail, url);

async function json(fetchImpl, url, options = {}) {
  const response = await fetchImpl(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(8000) });
  if (!response.ok) {
    const error = new Error('USAGE_HTTP_' + response.status);
    if (response.status === 403 && url.startsWith('https://api.supabase.com/v2/organizations/') && url.endsWith('/billing/subscription')) {
      // Supabase's scoped-token error can name missing permissions. Preserve a
      // fixed category without storing provider error messages or credentials.
      try {
        const declared = response.headers.get('content-length');
        if (declared === null || Number(declared) <= 16_384) {
          const bytes = await response.arrayBuffer();
          if (bytes.byteLength <= 16_384) {
            const body = JSON.parse(new TextDecoder().decode(bytes));
            if (Array.isArray(body?.missing_permissions) && body.missing_permissions.includes('billing_read')) error.billingDenial = 'billing_permission';
            else if (Array.isArray(body?.missing_permissions) && body.missing_permissions.length) error.billingDenial = 'other_permission';
            else if (/alpha|beta|experimental|feature flag|not enabled|not available/i.test(String(body?.message ?? ''))) error.billingDenial = 'endpoint_unavailable';
          }
        }
      } catch { /* Retain the verified HTTP status if the error is unrecognized. */ }
    }
    throw error;
  }
  const declared = response.headers.get('content-length');
  if (declared !== null && Number(declared) > 2_000_000) throw new Error('USAGE_RESPONSE_TOO_LARGE');
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength > 2_000_000) throw new Error('USAGE_RESPONSE_TOO_LARGE');
  return JSON.parse(new TextDecoder().decode(bytes));
}
const bearer = token => ({ Authorization: `Bearer ${token}`, Accept: 'application/json' });

async function githubUsage(fetchImpl, env) {
  try {
    if (!env.GITHUB_TOKEN) throw new Error('USAGE_ACCESS_UNAVAILABLE');
    const response = await json(fetchImpl, `https://api.github.com/repos/${REPO}/actions/cache/usage`, {
      headers: { ...bearer(env.GITHUB_TOKEN), 'X-GitHub-Api-Version': '2026-03-10' },
    });
    if (response.full_name !== REPO || !numeric(response.active_caches_size_in_bytes)) throw new Error('USAGE_CACHE_INVALID');
    return item('github-cache', 'GitHub – cachelager', rounded(response.active_caches_size_in_bytes / GB), 10, 'GB', 'measured', 'Aktivt cachelager i RavRadar. Måleren kan være lidt forsinket.', GITHUB);
  } catch { return unavailable('github-cache', 'GitHub – cachelager', 10, 'GB', GITHUB); }
}

async function cloudflareUsage(fetchImpl, env, now) {
  const start = new Date(now); start.setUTCHours(0, 0, 0, 0);
  const day = start.toISOString();
  const end = now.toISOString();
  const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const graph = async (dataset, from, fields, limit = 100) => {
    if (!/^[a-f0-9]{32}$/i.test(env.CLOUDFLARE_ACCOUNT_ID ?? '') || !env.CLOUDFLARE_USAGE_READ_TOKEN) throw new Error('USAGE_ACCESS_UNAVAILABLE');
    const response = await json(fetchImpl, 'https://api.cloudflare.com/client/v4/graphql', {
      method: 'POST', headers: { ...bearer(env.CLOUDFLARE_USAGE_READ_TOKEN), 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: `query Usage($account: string!, $start: Time!, $end: Time!) { viewer { accounts(filter: { accountTag: $account }) { ${dataset}(limit: ${limit}, filter: {datetime_geq: $start, datetime_lt: $end}) { ${fields} } } } }`,
        variables: { account: env.CLOUDFLARE_ACCOUNT_ID, start: from, end } }),
    });
    const accounts = response.data?.viewer?.accounts;
    const rows = accounts?.[0]?.[dataset];
    if (response.errors?.length || accounts?.length !== 1 || !Array.isArray(rows) || !rows.length || rows.length >= limit) throw new Error('USAGE_ANALYTICS_UNAVAILABLE');
    return rows;
  };
  const daily = 'Forbrug i UTC-døgnet til måletidspunktet. Cloudflare Analytics kan være forsinket eller estimeret.';
  const specs = [
    ['cf-d1-count', 'Cloudflare D1 – databaser', 10, 'stk.'],
    ['cf-d1-read', 'Cloudflare D1 – læste rækker', 5_000_000, 'rækker'],
    ['cf-d1-write', 'Cloudflare D1 – skrevne rækker', 100_000, 'rækker'],
    ['cf-d1-storage', 'Cloudflare D1 – lager', 5000, 'MB'],
    ['cf-workers', 'Cloudflare Workers – kald', 100_000, 'kald'],
    ['cf-r2-storage', 'Cloudflare R2 – lager', null, 'GB'],
    ['cf-r2-a', 'Cloudflare R2 – klasse A-kald', 1_000_000, 'kald'],
    ['cf-r2-b', 'Cloudflare R2 – klasse B-kald', 10_000_000, 'kald'],
    ['cf-d1-largest', 'Cloudflare D1 – største database', 500, 'MB'],
  ];
  const values = specs.map(spec => unavailable(...spec, CF, env.CLOUDFLARE_USAGE_READ_TOKEN ? undefined : 'Automatisk kontomåling kræver særskilt læseadgang til Cloudflare Analytics. Se det aktuelle forbrug hos Cloudflare.'));
  const set = (index, value, detail, status = 'estimate') => {
    if (numeric(value)) values[index] = item(specs[index][0], specs[index][1], rounded(value), specs[index][2], specs[index][3], status, detail, CF);
  };
  const sum = (rows, group, field) => rows.every(row => numeric(row[group]?.[field]))
    ? rows.reduce((total, row) => total + row[group][field], 0) : NaN;
  // Use the previous successful existing audit's already verified values.
  const numberOutput = value => /^\d+$/.test(value ?? '') && Number.isSafeInteger(Number(value)) ? Number(value) : NaN;
  const count = numberOutput(env.OPERATIONS_D1_COUNT);
  const total = numberOutput(env.OPERATIONS_D1_TOTAL_BYTES);
  const largest = numberOutput(env.OPERATIONS_D1_LARGEST_BYTES);
  if (count === 10 && numeric(total) && numeric(largest) && largest <= total && total <= largest * count) {
    set(0, count, 'Antallet af databaser på hele kontoen ifølge den gennemførte daglige D1-kontrol.', 'measured');
    set(3, total / 1_000_000, 'Samlet lager ifølge den gennemførte daglige D1-kontrol.', 'measured');
    set(8, largest / 1_000_000, 'Største database ifølge den gennemførte daglige D1-kontrol.', 'measured');
  }
  const accountValid = /^[a-f0-9]{32}$/i.test(env.CLOUDFLARE_ACCOUNT_ID ?? '') && env.CLOUDFLARE_USAGE_READ_TOKEN;
  if (!accountValid) return values;
  await Promise.allSettled([
    (async () => {
      const rows = await graph('d1AnalyticsAdaptiveGroups', day, 'sum { rowsRead rowsWritten }');
      set(1, sum(rows, 'sum', 'rowsRead'), daily); set(2, sum(rows, 'sum', 'rowsWritten'), daily);
    })(),
    (async () => {
      const rows = await graph('workersInvocationsAdaptive', day, 'sum { requests }');
      set(4, sum(rows, 'sum', 'requests'), daily);
    })(),
    (async () => {
      const yesterday = new Date(start.getTime() - 86400000).toISOString();
      const rows = await graph('r2StorageAdaptiveGroups', yesterday, 'max { payloadSize metadataSize } dimensions { bucketName }');
      set(5, (sum(rows, 'max', 'payloadSize') + sum(rows, 'max', 'metadataSize')) / GB, 'Summen af hvert lagers højeste målte størrelse inden for ca. to døgn. Free omfatter 10 GB-måneder i Standard-lager; den endelige månedsmåling ses hos Cloudflare.');
    })(),
    (async () => {
      const rows = await graph('r2OperationsAdaptiveGroups', month, 'sum { requests } dimensions { actionType }', 1000);
      const classA = new Set('listbuckets putbucket listobjects putobject copyobject completemultipartupload createmultipartupload lifecyclestoragetiertransition listmultipartuploads uploadpart uploadpartcopy listparts putbucketencryption putbucketcors putbucketlifecycleconfiguration'.split(' '));
      const classB = new Set('headbucket headobject getobject usagesummary getbucketlocation getbucketencryption getbucketcors getbucketlifecycleconfiguration'.split(' '));
      const free = new Set('deleteobject deleteobjects deletebucket abortmultipartupload'.split(' '));
      let a = 0, b = 0, unclassified = 0;
      for (const row of rows) {
        const operation = String(row.dimensions?.actionType ?? '').toLowerCase().replace(/[^a-z]/g, '');
        const count = row.sum?.requests;
        if (!numeric(count)) return;
        if (classA.has(operation)) a += count;
        else if (classB.has(operation)) b += count;
        else if (!free.has(operation)) unclassified += count;
      }
      const detail = 'Estimat i indeværende kalendermåned ud fra Cloudflare Analytics. Kontroller den faktiske afregningsperiode hos Cloudflare.';
      const bound = unclassified ? ' Ukendte operationstyper er medregnet i begge grupper som en forsigtig øvre grænse for hver enkelt gruppe.' : '';
      set(6, a + unclassified, detail + bound); set(7, b + unclassified, detail + bound);
    })(),
  ]);
  return values;
}

async function supabaseUsage(fetchImpl, env, now) {
  const specs = [
    ['supabase-plan', 'Supabase – abonnement', null, '', null, null],
    ['supabase-egress-uncached', 'Supabase – almindelig datatrafik', 5, 'GB', 'egress', 'uncached'],
    ['supabase-egress-cached', 'Supabase – cachet datatrafik', 5, 'GB', 'egress', 'cached'],
    ['supabase-database', 'Supabase – databasestørrelse', 0.5, 'GB', 'database_size', null],
    ['supabase-storage', 'Supabase – fillager', 1, 'GB', 'storage_size', null],
    ['supabase-mau', 'Supabase – månedlige aktive brugere', 50_000, 'brugere', 'monthly_active_users', null],
    ['supabase-functions', 'Supabase – funktionskald', 500_000, 'kald', 'function_invocations', null],
    ['supabase-log-ingestion', 'Supabase – modtagne logs', 1, 'GB', 'logs_ingested', null],
    ['supabase-log-query', 'Supabase – logforespørgsler', 100, 'GB', 'logs_queried', null],
  ];
  const values = specs.map(([id,label,limit,unit]) => unavailable(id,label,limit,unit,SUPABASE, env.SUPABASE_BILLING_READ_TOKEN ? undefined : 'Automatisk kontomåling kræver særskilt læseadgang til Supabase-forbrug. Se abonnement og aktuelt forbrug hos Supabase.'));
  try {
    const organization = env.SUPABASE_BILLING_ORGANIZATION ?? '';
    if (!env.SUPABASE_BILLING_READ_TOKEN || !/^[a-z0-9-]{1,100}$/.test(organization)) return values;
    const request = route => json(fetchImpl, `https://api.supabase.com${route}`, { headers: bearer(env.SUPABASE_BILLING_READ_TOKEN) });
    const root = `/v2/organizations/${organization}`;
    // The billing-only credential cannot query project administration. The
    // organization is explicitly configured, and the meter catalog is public.
    const [subscriptionResponse, catalogResponse] = await Promise.allSettled([
      request(root + '/billing/subscription'),
      json(fetchImpl, 'https://api.supabase.com/v2/public/usage-meter-catalog', { headers: { Accept: 'application/json' } }),
    ]);
    if (subscriptionResponse.status === 'rejected') {
      const status = /^USAGE_HTTP_(401|403|429|5\d\d)$/.exec(subscriptionResponse.reason?.message ?? '')?.[1];
      const denials = {
        billing_permission: ' Supabase angiver, at læsetilladelsen til fakturering mangler.',
        other_permission: ' Supabase angiver en yderligere manglende tilladelse.',
        endpoint_unavailable: ' Supabase angiver, at adgangen til dette målepunkt ikke er aktiveret eller tilgængelig.',
      };
      const explanation = denials[subscriptionResponse.reason?.billingDenial] ?? '';
      if (status) return values.map(row => ({ ...row, detail: `Supabases læseopslag kunne ikke gennemføres (HTTP ${status}).${explanation} Se abonnement og forbrug hos Supabase.` }));
      return values;
    }
    const subscriptionData = subscriptionResponse.value?.data;
    if (subscriptionData?.id !== organization || subscriptionData.type !== 'billing_subscription') return values;
    const subscription = subscriptionData.attributes;
    const catalog = catalogResponse.status === 'fulfilled' ? catalogResponse.value?.data : null;
    const cycle = subscription?.billing_cycle;
    const start = Date.parse(cycle?.start), finish = Date.parse(cycle?.end);
    const plan = subscription?.plan?.id;
    if (!['free','pro','team','enterprise'].includes(plan)) return values;
    values[0] = item(specs[0][0], specs[0][1], plan === 'free' ? 'Free' : `${plan.toUpperCase()} – kontrollér abonnementet`, null, '', 'measured', 'Faktisk abonnement aflæst hos Supabase.', SUPABASE);
    if (!Array.isArray(catalog) || !Number.isFinite(start) || !Number.isFinite(finish) || start >= now.getTime() || finish <= now.getTime()) return values;
    await Promise.allSettled(specs.slice(1).map(async (spec,index) => {
      const [id,label,freeLimit,unit,meter,variant] = spec;
      const meterDefinition = catalog.find(row => row.id === meter)?.attributes;
      const divisor = meterDefinition?.display_divisor;
      const rates = subscription.rates?.filter(rate => rate.meter === meter && (rate.variant ?? null) === variant && (!rate.effective_to || Date.parse(rate.effective_to) > now.getTime()));
      const rate = rates?.length === 1 ? rates[0] : null;
      if (!numeric(divisor) || divisor <= 0 || !['sum','max','last'].includes(meterDefinition.display_aggregation)) return;
      if (unit === 'GB' && meterDefinition.display_unit !== 'GB') return;
      if (unit !== 'GB' && divisor !== 1) return;
      const isoSeconds = time => new Date(time).toISOString().replace(/\.\d{3}Z$/, 'Z');
      const query = new URLSearchParams({ start_at: isoSeconds(start), end_at: isoSeconds(now) });
      if (variant) query.set('variants', variant);
      if (rate?.included?.scope === 'project' || meter === 'database_size') query.set('project_refs', PROJECT);
      const result = (await request(`${root}/usage/meters/${meter}?${query}`)).data;
      const summary = result?.attributes?.summary;
      if (result?.id !== meter || result.attributes?.aggregation !== meterDefinition.display_aggregation) return;
      const value = variant ? summary?.variants?.find(entry => entry.variant === variant)?.quantity : summary?.quantity;
      if (!numeric(value)) return;
      const limit = numeric(rate?.included?.quantity) ? rate.included.quantity / divisor : plan === 'free' ? freeLimit : null;
      values[index + 1] = item(id,label,rounded(value/divisor),limit,unit,'measured','Leverandørens måling i den aktuelle afregningsperiode. Kan være forsinket.',SUPABASE);
    }));
  } catch { /* An optional billing API must not affect operations. */ }
  return values;
}

export async function collectOperationsUsageStatus({ fetchImpl = globalThis.fetch, env = process.env, now = new Date() } = {}) {
  const [github, cloudflare, supabase] = await Promise.all([githubUsage(fetchImpl,env),cloudflareUsage(fetchImpl,env,now),supabaseUsage(fetchImpl,env,now)]);
  return { schemaVersion: 1, measuredAt: now.toISOString(), items: [github,...cloudflare,...supabase,
    unavailable('cf-observability','Cloudflare – Observability',0.5,'GB/døgn',CF,'Free omfatter 0,5 GB pr. døgn; dette forbrug skal aflæses hos Cloudflare.'),
    unavailable('resend','Resend – udsendte mails',3000,'mails/måned',RESEND,'Resend har ingen eksisterende skrivefri nøgle til denne måling. Free omfatter også højst 100 mails pr. døgn; se Resends overblik.'),
    unavailable('github-billing','GitHub – øvrigt abonnement og lager',null,'', 'https://github.com/settings/billing','Se GitHubs kontooverblik for andre kvoter og afregning.'),
  ] };
}

export async function saveOperationsUsageStatus({ fetchImpl = globalThis.fetch, env = process.env, now = new Date() } = {}) {
  if (env.SUPABASE_URL?.replace(/\/$/,'') !== PROJECT_ORIGIN || !env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('USAGE_STATUS_STORAGE_UNAVAILABLE');
  const headers = buildSupabaseAdminHeaders(env.SUPABASE_SERVICE_ROLE_KEY);
  const endpoint = PROJECT_ORIGIN + '/rest/v1/admin_documents';
  const current = await json(fetchImpl, `${endpoint}?document_key=eq.${KEY}&select=payload&limit=2`, { headers });
  if (!Array.isArray(current) || current.length > 1) throw new Error('USAGE_STATUS_STORAGE_INVALID');
  const prior = current[0]?.payload;
  if (prior?.schemaVersion === 1 && Number.isFinite(Date.parse(prior.measuredAt))
    && new Date(Date.parse(prior.measuredAt)).toISOString() === prior.measuredAt
    && prior.measuredAt.slice(0,10) === now.toISOString().slice(0,10)
    && Array.isArray(prior.items) && prior.items.length === 22
    && new Set(prior.items.map(row => row?.id)).size === prior.items.length
    && prior.items.every(row => typeof row?.id === 'string' && ['measured','estimate','unavailable'].includes(row.status))
    && !(env.GITHUB_EVENT_NAME === 'workflow_dispatch' && env.SUPABASE_BILLING_READ_TOKEN
      && prior.items.some(row => row.id === 'supabase-plan' && row.status === 'unavailable'))) return 'ALREADY_MEASURED';
  const snapshot = await collectOperationsUsageStatus({ fetchImpl, env, now });
  const response = await fetchImpl(`${endpoint}?on_conflict=document_key`, {
    method: 'POST', headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=minimal' },
    redirect: 'error', signal: AbortSignal.timeout(8000), body: JSON.stringify({ document_key: KEY, payload: snapshot, updated_by: null }),
  });
  if (!response.ok) throw new Error('USAGE_STATUS_STORAGE_UNAVAILABLE');
  const stored = await json(fetchImpl, `${endpoint}?document_key=eq.${KEY}&select=payload&limit=2`, { headers });
  if (!Array.isArray(stored) || stored.length !== 1 || !isDeepStrictEqual(stored[0].payload, snapshot)) throw new Error('USAGE_STATUS_READBACK_UNCONFIRMED');
  // Retain only a small recent window of this one derived status document.
  const cutoff = new Date(now.getTime() - 8 * 86400000).toISOString();
  const query = new URLSearchParams({ document_key: `eq.${KEY}`, created_at: `lt.${cutoff}` });
  const expired = await fetchImpl(`${PROJECT_ORIGIN}/rest/v1/admin_document_versions?${query}`, {
    method: 'DELETE', headers: { ...headers, Prefer: 'return=minimal' }, redirect:'error', signal:AbortSignal.timeout(8000),
  });
  if (!expired.ok) return 'STORED_RETENTION_UNCONFIRMED';
  return 'STORED';
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const env = process.env;
  if (env.GITHUB_REPOSITORY !== REPO || env.GITHUB_REF !== 'refs/heads/main' || env.GITHUB_RUN_ATTEMPT !== '1' || env.GITHUB_JOB !== 'operations-usage-status' || !['workflow_run','workflow_dispatch'].includes(env.GITHUB_EVENT_NAME)) {
    console.log('OPERATIONS_USAGE_STATUS_CONTEXT_UNAVAILABLE');
  } else {
    try { console.log('OPERATIONS_USAGE_STATUS_' + await saveOperationsUsageStatus()); }
    catch { console.log('::warning::Forbrugsoversigten kunne ikke opdateres. Vejrhentning og almindelig drift fortsætter.'); }
  }
}
