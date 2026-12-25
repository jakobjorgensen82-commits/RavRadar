import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';
import { buildSupabaseAdminHeaders } from './lib/supabase-admin-rest.mjs';

const REPO = 'jakobjorgensen82-commits/RavRadar';
const REPO_ID = 1306858343;
const ACTIONS = 'https://github.com/' + REPO + '/actions';
const WEATHER = 'run-current-weather-once.yml';
const PROJECT = 'afqhhdrkjfjtpadntdzo';
const PROJECT_ORIGIN = `https://${PROJECT}.supabase.co`;
const KEY = 'operations-usage-status';
const GITHUB = 'https://github.com/jakobjorgensen82-commits/RavRadar/actions/caches';
const CF = 'https://dash.cloudflare.com/';
const SUPABASE = 'https://supabase.com/dashboard';
const RESEND = 'https://resend.com/settings/billing';
const GB = 1_000_000_000;
const MB = 1_000_000;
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
    if (response.status === 403 && url.startsWith('https://api.supabase.com/v2/organizations/')
      && (url.endsWith('/billing/subscription') || url.includes('/usage/meters/'))) {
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

const positive = value => Number.isSafeInteger(value) && value > 0;
function requireEvidence(condition) {
  if (!condition) throw new Error('USAGE_EVIDENCE_UNAVAILABLE');
}

// Each meter has one shared deadline for all requests, including the body.
// Only the job log may redirect, once. Never send GitHub headers to storage.
function actionsReader(fetchImpl, token) {
  requireEvidence(token);
  const signal = AbortSignal.timeout(20_000);
  const options = { method: 'GET', signal, cache: 'no-store', credentials: 'omit', redirect: 'error' };
  return async route => {
    const log = route.endsWith('/logs');
    let url = 'https://api.github.com/repos/' + REPO + '/actions/' + route;
    let response = await fetchImpl(url, { ...options, redirect: log ? 'manual' : 'error',
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2026-03-10' } });
    const limit = log ? 1024 * 1024 : 2_000_000;
    let slice;
    try {
      if (log && response.status === 302) {
        requireEvidence(response.url === url && response.redirected === false);
        const target = new URL(response.headers.get('location'));
        requireEvidence(target.protocol === 'https:' && !target.port && !target.username && !target.password
          && !target.hash && target.pathname !== '/' && target.searchParams.get('sig')
          && /^productionresultssa\d+\.blob\.core\.windows\.net$/.test(target.hostname));
        await response.body?.cancel();
        url = target.href;
        // The build log can be much larger than the footprint near its end.
        // Read a bounded tail, with no API credentials on either storage call.
        response = await fetchImpl(url, { ...options, method: 'HEAD' });
        const total = Number(response.headers.get('content-length'));
        requireEvidence(response.url === url && !response.redirected && response.status === 200 && positive(total));
        const start = Math.max(0, total - limit);
        const range = start + '-' + (total - 1);
        slice = { start, length: total - start };
        response = await fetchImpl(url, { ...options, headers: { Range: 'bytes=' + range } });
        requireEvidence(response.headers.get('content-range') === 'bytes ' + range + '/' + total);
      }
      const declared = Number(response.headers.get('content-length'));
      requireEvidence(response.url === url && response.redirected === false && response.status === (slice ? 206 : 200)
        && response.body && Number.isSafeInteger(declared) && declared >= 0 && declared <= limit);
      const chunks = [];
      let bytes = 0;
      for await (const chunk of response.body) {
        bytes += chunk.byteLength;
        requireEvidence(bytes <= limit);
        chunks.push(chunk);
      }
      requireEvidence(!slice || bytes === slice.length);
      const buffer = Buffer.concat(chunks, bytes);
      // Discard the first partial line, which may start inside a UTF-8 character.
      const offset = slice?.start ? buffer.indexOf(10) + 1 : 0;
      requireEvidence(!slice?.start || offset > 0);
      const text = new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(offset));
      return log ? text : JSON.parse(text);
    } finally { await response.body?.cancel().catch(() => {}); }
  };
}

function oneNamed(entries, name) {
  const matches = entries.filter(entry => entry.name === name);
  requireEvidence(matches.length === 1);
  return matches[0];
}
const passed = entry => entry.status === 'completed' && entry.conclusion === 'success';

async function pagesUsage(fetchImpl, env, now) {
  const id = 'github-pages', label = 'GitHub Pages – ukomprimeret vejrpakke';
  try {
    const read = actionsReader(fetchImpl, env.GITHUB_TOKEN);
    const list = await read('workflows/' + WEATHER + '/runs?branch=main&event=workflow_dispatch&status=success&per_page=5');
    const runs = list.workflow_runs;
    requireEvidence(Array.isArray(runs) && positive(list.total_count) && runs.length === Math.min(5, list.total_count)
      && new Set(runs.map(run => run.id)).size === runs.length && new Set(runs.map(run => run.run_number)).size === runs.length);
    requireEvidence(runs.every(run => positive(run.id) && positive(run.run_number) && positive(run.run_attempt) && passed(run)
      && run.path === '.github/workflows/' + WEATHER && run.event === 'workflow_dispatch' && run.head_branch === 'main'
      && run.repository?.id === REPO_ID && run.head_repository?.id === REPO_ID && /^[a-f0-9]{40}$/.test(run.head_sha)));
    for (const run of runs.sort((a,b) => b.run_number - a.run_number)) {
      if (run.run_attempt !== 1 || run.actor?.login !== 'github-actions[bot]') continue;
      const { jobs, total_count } = await read('runs/' + run.id + '/attempts/1/jobs?per_page=100');
      requireEvidence(Array.isArray(jobs) && jobs.length === total_count && jobs.length <= 100
        && new Set(jobs.map(job => job.id)).size === jobs.length
        && jobs.every(job => positive(job.id) && job.run_id === run.id && job.run_attempt === 1 && job.head_sha === run.head_sha));
      const terminal = oneNamed(jobs, 'Require a verified current-weather deployment');
      if (terminal.conclusion === 'skipped') continue;
      const target = oneNamed(jobs, 'Lock one normal run to exact current main and UTC hour');
      const build = oneNamed(jobs, 'Build and prepare weather production through reusable workflow / build-and-prepare');
      const ordinary = oneNamed(target.steps, 'Identify the default scheduled weather caller');
      const weather = oneNamed(build.steps, 'Update central weather cache');
      if (ordinary.conclusion === 'skipped' || weather.conclusion === 'skipped') continue;
      const audit = oneNamed(build.steps, 'Audit the complete Pages artifact for private runtime material');
      const verified = oneNamed(terminal.steps, 'Summarize and require the complete normal production path');
      requireEvidence([target, ordinary, build, weather, audit, terminal, verified].every(passed)
        && Date.parse(run.created_at) <= Date.parse(ordinary.completed_at)
        && Date.parse(ordinary.completed_at) <= Date.parse(weather.completed_at)
        && Date.parse(weather.completed_at) <= Date.parse(audit.started_at)
        && Date.parse(audit.started_at) <= Date.parse(audit.completed_at)
        && Date.parse(audit.completed_at) <= Date.parse(verified.completed_at)
        && Date.parse(verified.completed_at) <= now.getTime());

      // Do not fall back to an older log if the latest qualifying build lacks a reliable reading.
      const log = await read('jobs/' + build.id + '/logs');
      const marker = 'Pages artifact footprint:';
      const match = /^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{1,9}Z) Pages artifact footprint: uncompressed_regular_file_bytes=([1-9]\d{0,9}); regular_files=[1-9]\d{0,8}\.\r?$/m.exec(log);
      requireEvidence(match && log.indexOf(marker) === log.lastIndexOf(marker)
        && Date.parse(match[1]) >= Date.parse(audit.started_at) && Date.parse(match[1]) < Date.parse(audit.completed_at) + 1000);
      const bytes = Number(match[2]);
      requireEvidence(bytes <= GB);
      const time = new Date(audit.completed_at).toLocaleString('da-DK', {
        timeZone:'Europe/Copenhagen', dateStyle:'short', timeStyle:'short',
      });
      const warning = bytes >= 850 * MB ? 'Advarsel! Pakken fylder mindst 850 MB. ' : '';
      const remaining = ((GB - bytes) / MB).toLocaleString('da-DK', { maximumFractionDigits: 2 });
      return item(id, label, bytes / MB, GB / MB, 'MB', 'measured',
        warning + remaining + ' MB tilbage til 1 GB ved vejrkørsel #' + run.run_number
          + ' (' + time + ' dansk tid). Den offentlige pakke kan have ændret sig siden.',
        ACTIONS + '/runs/' + run.id + '/job/' + build.id);
    }
  } catch { /* Never retain log contents, signed URLs or transport errors. */ }
  return unavailable(id, label, GB / MB, 'MB', ACTIONS + '/workflows/' + WEATHER,
    'Størrelsen kunne ikke bekræftes i de seneste fem vellykkede vejrkørsler.');
}

async function pagesArtifactUsage(fetchImpl, env, now) {
  const id = 'github-pages-artifacts', label = 'GitHub Actions – gemte Pages-pakker';
  try {
    const read = actionsReader(fetchImpl, env.GITHUB_TOKEN);
    const { artifacts, total_count } = await read('artifacts?name=github-pages&per_page=100');
    requireEvidence(Array.isArray(artifacts) && artifacts.length === total_count && artifacts.length <= 100
      && new Set(artifacts.map(row => row.id)).size === artifacts.length);
    let bytes = 0, count = 0;
    for (const row of artifacts) {
      requireEvidence(positive(row.id) && row.name === 'github-pages' && row.workflow_run?.repository_id === REPO_ID);
      if (row.expired === true) continue;
      requireEvidence(row.expired === false && Date.parse(row.expires_at) > now.getTime() && positive(row.size_in_bytes));
      bytes += row.size_in_bytes;
      count++;
    }
    requireEvidence(Number.isSafeInteger(bytes));
    return item(id, label, bytes / MB, null, 'MB', 'measured',
      'Antal gemte udgivelsespakker: ' + count + '. De ligger adskilt fra vejrcachen. Se eventuelle udgifter i GitHubs kontooversigt.', ACTIONS);
  } catch { return unavailable(id, label, null, 'MB', ACTIONS, 'En komplet liste over aktive Pages-pakker kunne ikke bekræftes.'); }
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
  const billingToken = env.SUPABASE_BILLING_READ_TOKEN;
  const analyticsToken = env.SUPABASE_USAGE_ANALYTICS_READ_TOKEN;
  const values = specs.map(([id,label,limit,unit]) => unavailable(id,label,limit,unit,SUPABASE, billingToken || analyticsToken ? undefined : 'Automatisk kontomåling kræver særskilt læseadgang til Supabase-forbrug. Se abonnement og aktuelt forbrug hos Supabase.'));
  try {
    const organization = env.SUPABASE_BILLING_ORGANIZATION ?? '';
    if ((!billingToken && !analyticsToken) || !/^[a-z0-9-]{1,100}$/.test(organization)) return values;
    const request = (route,token = billingToken) => json(fetchImpl, `https://api.supabase.com${route}`, { headers: bearer(token) });
    const root = `/v2/organizations/${organization}`;
    // The billing-only credential cannot query project administration. The
    // organization is explicitly configured, and the meter catalog is public.
    const [subscriptionResponse, catalogResponse] = await Promise.allSettled([
      billingToken ? request(root + '/billing/subscription') : Promise.reject(new Error('USAGE_BILLING_CREDENTIAL_ABSENT')),
      json(fetchImpl, 'https://api.supabase.com/v2/public/usage-meter-catalog', { headers: { Accept: 'application/json' } }),
    ]);
    const catalog = catalogResponse.status === 'fulfilled' ? catalogResponse.value?.data : null;
    async function readMeter(spec, start, subscription, plan, fallback = false, token = billingToken) {
      const [id,label,freeLimit,unit,meter,variant] = spec;
      const meterDefinition = catalog.find(row => row.id === meter)?.attributes;
      const divisor = meterDefinition?.display_divisor;
      const rates = subscription?.rates?.filter(rate => rate.meter === meter && (rate.variant ?? null) === variant && (!rate.effective_to || Date.parse(rate.effective_to) > now.getTime()));
      const rate = rates?.length === 1 ? rates[0] : null;
      if (!numeric(divisor) || divisor <= 0 || !['sum','max','last'].includes(meterDefinition.display_aggregation)) return;
      if (unit === 'GB' && meterDefinition.display_unit !== 'GB') return;
      if (unit !== 'GB' && divisor !== 1) return;
      const isoSeconds = time => new Date(time).toISOString().replace(/\.\d{3}Z$/, 'Z');
      const query = new URLSearchParams({ start_at: isoSeconds(start), end_at: isoSeconds(now) });
      if (variant) query.set('variants', variant);
      if (rate?.included?.scope === 'project' || meter === 'database_size') query.set('project_refs', PROJECT);
      const result = (await request(`${root}/usage/meters/${meter}?${query}`,token)).data;
      const summary = result?.attributes?.summary;
      if (result?.id !== meter || result.attributes?.aggregation !== meterDefinition.display_aggregation) return;
      const value = variant ? summary?.variants?.find(entry => entry.variant === variant)?.quantity : summary?.quantity;
      if (!numeric(value)) return;
      // Size meters report the last observed size independently of the billing
      // cycle. For other meters, a 31-day window cannot be compared to an
      // unverified subscription period or used as a quota alarm.
      const isLastSize = ['database_size','storage_size'].includes(meter) && meterDefinition.display_aggregation === 'last';
      const limit = fallback ? (isLastSize && (!plan || plan === 'free') ? freeLimit : null)
        : numeric(rate?.included?.quantity) ? rate.included.quantity / divisor : plan === 'free' ? freeLimit : null;
      const detail = fallback
        ? `${isLastSize ? 'Senest rapporterede størrelse' : 'Måling'} inden for de seneste ca. 31 døgn (UTC fra ${new Date(start).toISOString().slice(0,10)}). ${plan ? 'Abonnementet er målt særskilt; afregningsperioden' : 'Abonnement og afregningsperiode'} kunne ikke bekræftes automatisk.${isLastSize && limit !== null ? ' Grænsen viser Free-planens reference.' : ` Free-reference: ${freeLimit.toLocaleString('da-DK')} ${unit}${isLastSize ? '.' : ' pr. afregningsperiode.'}`}`
        : 'Leverandørens måling i den aktuelle afregningsperiode. Kan være forsinket.';
      return item(id,label,rounded(value/divisor),limit,unit,'measured',detail,SUPABASE);
    }
    if (subscriptionResponse.status === 'rejected') {
      const status = /^USAGE_HTTP_(401|403|429|5\d\d)$/.exec(subscriptionResponse.reason?.message ?? '')?.[1];
      const denials = {
        billing_permission: ' Supabase angiver, at læsetilladelsen til fakturering mangler.',
        other_permission: ' Supabase angiver en yderligere manglende tilladelse.',
        endpoint_unavailable: ' Supabase angiver, at adgangen til dette målepunkt ikke er aktiveret eller tilgængelig.',
      };
      const explanation = denials[subscriptionResponse.reason?.billingDenial] ?? '';
      if (status) values.forEach((row,index) => {
        values[index] = { ...row, detail: `Supabases læseopslag kunne ikke gennemføres (HTTP ${status}).${explanation} Se abonnement og forbrug hos Supabase.` };
      });
      const alternate = analyticsToken && (status === '403' || !billingToken);
      let fallbackPlan = null;
      if (alternate) {
        // The separate, RavRadar-scoped read token can verify the actual plan
        // via the stable organization endpoint independently of Alpha billing.
        try {
          const account = await request(`/v1/organizations/${organization}`,analyticsToken);
          if (account?.id !== organization || !['free','pro','team','enterprise'].includes(account.plan)) throw new Error('USAGE_ORGANIZATION_UNCONFIRMED');
          fallbackPlan = account.plan;
          values[0] = item(specs[0][0],specs[0][1],fallbackPlan === 'free' ? 'Free' : `${fallbackPlan.toUpperCase()} – kontrollér abonnementet`,null,'','measured','Faktisk abonnement aflæst fra Supabases organisationsoplysninger. Afregningsperioden kunne ikke bekræftes.',SUPABASE);
        } catch { values[0].detail += ' Det særskilte organisationsopslag kunne heller ikke bekræftes.'; return values; }
      } else if (status !== '403' || ['billing_permission','other_permission'].includes(subscriptionResponse.reason?.billingDenial)) return values;
      if (!Array.isArray(catalog)) return values;
      // The subscription and the meter endpoints have their own admissions.
      // Probe at most two read-only meters before attempting the remainder.
      const start = now.getTime() - 31 * 86400000;
      const probes = [1,3]; // uncached egress and project database size
      const meterToken = alternate ? analyticsToken : billingToken;
      const observed = await Promise.allSettled(probes.map(index => readMeter(specs[index],start,null,fallbackPlan,true,meterToken)));
      observed.forEach((result,index) => {
        if (result.status === 'fulfilled' && result.value) values[probes[index]] = result.value;
      });
      if (!observed.some(result => result.status === 'fulfilled' && result.value)) {
        values[0].detail += ' Særskilte måleropslag kunne heller ikke bekræftes.';
        return values;
      }
      if (observed.some(result => result.status === 'rejected'
        && (/^USAGE_HTTP_(401|429)$/.test(result.reason?.message ?? '')
          || ['billing_permission','other_permission'].includes(result.reason?.billingDenial)))) {
        values[0].detail += ' Yderligere måleropslag blev undladt efter et særskilt adgangsafslag eller en kaldgrænse.';
        return values;
      }
      await Promise.allSettled(specs.slice(1).map(async (spec,index) => {
        const slot = index + 1;
        if (probes.includes(slot)) return;
        const observed = await readMeter(spec,start,null,fallbackPlan,true,meterToken);
        if (observed) values[slot] = observed;
      }));
      return values;
    }
    const subscriptionData = subscriptionResponse.value?.data;
    if (subscriptionData?.id !== organization || subscriptionData.type !== 'billing_subscription') return values;
    const subscription = subscriptionData.attributes;
    const cycle = subscription?.billing_cycle;
    const start = Date.parse(cycle?.start), finish = Date.parse(cycle?.end);
    const plan = subscription?.plan?.id;
    if (!['free','pro','team','enterprise'].includes(plan)) return values;
    values[0] = item(specs[0][0], specs[0][1], plan === 'free' ? 'Free' : `${plan.toUpperCase()} – kontrollér abonnementet`, null, '', 'measured', 'Faktisk abonnement aflæst hos Supabase.', SUPABASE);
    if (!Array.isArray(catalog) || !Number.isFinite(start) || !Number.isFinite(finish) || start >= now.getTime() || finish <= now.getTime()) return values;
    await Promise.allSettled(specs.slice(1).map(async (spec,index) => {
      const observed = await readMeter(spec,start,subscription,plan);
      if (observed) values[index + 1] = observed;
    }));
  } catch { /* An optional billing API must not affect operations. */ }
  return values;
}

export async function collectOperationsUsageStatus({ fetchImpl = globalThis.fetch, env = process.env, now = new Date() } = {}) {
  const [github, pages, artifacts, cloudflare, supabase] = await Promise.all([
    githubUsage(fetchImpl,env), pagesUsage(fetchImpl,env,now), pagesArtifactUsage(fetchImpl,env,now),
    cloudflareUsage(fetchImpl,env,now), supabaseUsage(fetchImpl,env,now),
  ]);
  return { schemaVersion: 1, measuredAt: now.toISOString(), items: [github,pages,artifacts,...cloudflare,...supabase,
    unavailable('cf-observability','Cloudflare – Observability',0.5,'GB/døgn',CF,'Free omfatter 0,5 GB pr. døgn; dette forbrug skal aflæses hos Cloudflare.'),
    unavailable('resend','Resend – udsendte mails',3000,'mails/måned',RESEND,'Resend har ingen eksisterende skrivefri nøgle til denne måling. Free omfatter også højst 100 mails pr. døgn; se Resends overblik.'),
    unavailable('github-billing','GitHub – øvrigt abonnement og lager',null,'', 'https://github.com/settings/billing','Se GitHubs kontooverblik for andre kvoter og afregning.'),
  ] };
}

// Store only comparable instantaneous storage readings, one per UTC date.
// The bounded summary travels with the existing private daily document.
const STORAGE_TREND_UNITS = {
  'github-cache':'GB', 'github-pages':'MB', 'github-pages-artifacts':'MB',
  'cf-d1-storage':'MB', 'cf-r2-storage':'GB', 'supabase-database':'GB', 'supabase-storage':'GB',
};
function storageTrendEntry(snapshot) {
  const timestamp = Date.parse(snapshot?.measuredAt);
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString() !== snapshot.measuredAt || !Array.isArray(snapshot.items) || snapshot.items.length > 50) return null;
  const items = Object.entries(STORAGE_TREND_UNITS).flatMap(([id,unit]) => {
    const matches = snapshot.items.filter(row => row?.id === id && row.unit === unit);
    if (matches.length !== 1) return [];
    const {value,status} = matches[0];
    if (status === 'unavailable' && value === null || ['measured','estimate'].includes(status) && numeric(value)) return [{id,unit,value,status}];
    return [];
  });
  return items.length ? {measuredAt:snapshot.measuredAt,items} : null;
}
export function summarizeStorageTrend(snapshot, prior, older = []) {
  const today = Date.parse(snapshot.measuredAt);
  const earliest = new Date(today).setUTCHours(0,0,0,0) - 6 * 86400000;
  const byDay = new Map();
  const previous = Array.isArray(prior?.storageTrend) ? prior.storageTrend.slice(0,7) : [];
  for (const candidate of [...older.slice(0,16),...previous,prior,snapshot]) {
    const entry = storageTrendEntry(candidate);
    const time = Date.parse(entry?.measuredAt);
    if (!entry || time < earliest || time > today) continue;
    const day = entry.measuredAt.slice(0,10);
    if (!byDay.has(day) || byDay.get(day).measuredAt <= entry.measuredAt) byDay.set(day,entry);
  }
  return [...byDay.values()].sort((a,b) => a.measuredAt.localeCompare(b.measuredAt));
}
function usageThreshold(row) {
  if (!['measured','estimate'].includes(row?.status) || !numeric(row.value) || !numeric(row.limit) || row.limit <= 0) return null;
  // The ten provisioned D1 databases are intentional. Still report an excess.
  if (row.id === 'cf-d1-count' && row.value <= row.limit) return 0;
  if (row.value > row.limit) return 3;
  if (row.value === row.limit) return 2;
  return row.value >= 0.8 * row.limit ? 1 : 0;
}
export function newUsageThresholds(snapshot, prior) {
  const priorTime = Date.parse(prior?.measuredAt);
  if (!Array.isArray(prior?.items) || prior.items.length > 50 || !Number.isFinite(priorTime) || priorTime >= Date.parse(snapshot.measuredAt)) return [];
  return snapshot.items.flatMap(row => {
    const matches = prior.items.filter(previous => previous?.id === row.id && previous.unit === row.unit && previous.limit === row.limit && previous.status === row.status);
    if (matches.length !== 1) return [];
    const before = usageThreshold(matches[0]), after = usageThreshold(row);
    return before !== null && after !== null && after > before ? [{id:row.id,level:after}] : [];
  });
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
    // A valid daily snapshot from before the two optional Pages meters is still current.
    && Array.isArray(prior.items) && [22,24].includes(prior.items.length)
    && ['github-pages','github-pages-artifacts'].every(id => prior.items.some(row => row?.id === id) === (prior.items.length === 24))
    && new Set(prior.items.map(row => row?.id)).size === prior.items.length
    && prior.items.every(row => typeof row?.id === 'string' && ['measured','estimate','unavailable'].includes(row.status))
    && !(env.GITHUB_EVENT_NAME === 'workflow_dispatch' && (env.SUPABASE_BILLING_READ_TOKEN || env.SUPABASE_USAGE_ANALYTICS_READ_TOKEN)
      && prior.items.some(row => row.id === 'supabase-plan' && row.status === 'unavailable'))) return 'ALREADY_MEASURED';
  const snapshot = await collectOperationsUsageStatus({ fetchImpl, env, now });
  let older = [];
  // Seed the summary from the already retained versions on the first daily
  // measurement after deployment. A read failure must never prevent storage.
  if (prior?.schemaVersion === 1 && !Array.isArray(prior.storageTrend)) {
    try {
      const since = new Date(new Date(now).setUTCHours(0,0,0,0) - 6 * 86400000).toISOString();
      const query = new URLSearchParams({document_key:`eq.${KEY}`,select:'payload',created_at:`gte.${since}`,order:'created_at.desc',limit:'16'});
      const versions = await json(fetchImpl, `${PROJECT_ORIGIN}/rest/v1/admin_document_versions?${query}`, {headers});
      if (Array.isArray(versions) && versions.length <= 16) older = versions.map(row => row?.payload);
    } catch { /* The current and subsequent daily readings remain available. */ }
  }
  snapshot.storageTrend = summarizeStorageTrend(snapshot,prior,older);
  snapshot.newThresholds = newUsageThresholds(snapshot,prior);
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
