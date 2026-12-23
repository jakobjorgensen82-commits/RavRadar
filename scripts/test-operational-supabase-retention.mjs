import test from 'node:test';
import assert from 'node:assert/strict';
import { rotateOperationalSupabaseHistory } from './rotate-operational-supabase-history.mjs';

const NOW = new Date('2026-12-23T09:00:00Z');
const ENV = { SUPABASE_URL: 'https://afqhhdrkjfjtpadntdzo.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'synthetic-only' };
const CONFIRMATION = 'ROTATE-EXPIRED-TECHNICAL-RECORDS';
const POINTER = 'ravscore-operational-reentry-evidence-pointer';
const BACKUP = 'supabase-database-backup-locator';
const KEY = 'github-e2e-1790000000000';
const OLD = '2026-08-01T12:00:00Z';
const RECENT = '2026-12-22T12:00:00Z';
const MONTH = '2026-12-01T12:00:00Z';

function fixtures() {
  const limits = [
    {scope:'trip-log:minute',subject_hash:'a'.repeat(64),updated_at:OLD,window_started_at:OLD},
    {scope:'trip-log:minute',subject_hash:'b'.repeat(64),updated_at:RECENT,window_started_at:OLD},
    {scope:'trip-log:hour',subject_hash:'c'.repeat(64),updated_at:OLD,window_started_at:RECENT},
    {scope:'trip-log:hour',subject_hash:'d'.repeat(64),updated_at:OLD,window_started_at:OLD},
    {scope:'trip-log:global-day',subject_hash:'global',updated_at:OLD,window_started_at:OLD},
  ];
  const version = (id,document_key,created_at=OLD,extra={}) => ({
    id,document_key,created_at,created_by:null,version:1,payload:{phase:'create',id:document_key},...extra,
  });
  const audit = (id,subject_key,created_at=OLD,extra={}) => ({
    id,subject_key,created_at,actor_id:null,event_type:'admin_document_saved',...extra,
  });
  return {
    public_request_limits: limits,
    admin_documents: [{document_key:POINTER,version:12,updated_at:RECENT},{document_key:BACKUP,version:8,updated_at:RECENT}],
    admin_document_versions: [
      version(1,KEY), version(2,KEY,RECENT), version(3,KEY,OLD,{created_by:'synthetic-actor'}),
      version(4,POINTER), version(5,POINTER,OLD,{version:11}), version(6,POINTER,MONTH),
      version(7,BACKUP), version(8,'handbook'), version(9,'github-e2e-user-data'), version(10,KEY,OLD,{payload:{phase:'update',id:KEY}}),
      version(11,POINTER,OLD,{version:10}),
    ],
    admin_audit_log: [
      audit(1,KEY), audit(2,KEY,MONTH), audit(3,KEY,OLD,{actor_id:'synthetic-actor'}),
      audit(4,POINTER), audit(5,'weather-health'), audit(6,'weather-health',MONTH),
      audit(7,'weather-health',OLD,{actor_id:'synthetic-actor'}),
      audit(8,'weather-health',OLD,{event_type:'permissions_saved'}),
      audit(9,BACKUP), audit(10,'handbook'), audit(11,'github-e2e-user-data'), audit(12,'account-erasure'),
    ],
  };
}

function value(row,column) {
  const parts = column.split('->>');
  return parts.length === 2 ? row[parts[0]]?.[parts[1]] : row[column];
}

function matches(row, query) {
  for (const [column,filter] of query) {
    if (['order','select','limit'].includes(column)) continue;
    const field = value(row,column);
    if (filter.startsWith('eq.')) { if (String(field) !== filter.slice(3)) return false; }
    else if (filter === 'is.null') { if (field !== null) return false; }
    else if (filter.startsWith('lt.')) {
      const expected = filter.slice(3);
      if (column === 'version' ? !(Number(field) < Number(expected)) : !(Date.parse(field) < Date.parse(expected))) return false;
    } else if (filter.startsWith('match.')) { if (!new RegExp(filter.slice(6)).test(field)) return false; }
    else if (filter.startsWith('in.(')) { if (!filter.slice(4,-1).split(',').includes(String(field))) return false; }
    else throw new Error('Unrecognized fixture predicate');
  }
  return true;
}

function projection(row,fields) {
  return Object.fromEntries(fields.split(',').map(field => {
    const [alias,source=alias] = field.split(':');
    return [alias,value(row,source)];
  }));
}

function api({ data = fixtures(), reviveCounter = false, loseMutationReply = false, badCandidate = false } = {}) {
  const calls = [], writes = [];
  let revived = false, lost = false;
  const fetchImpl = async (target, options) => {
    const url = new URL(target);
    assert.equal(url.origin, ENV.SUPABASE_URL);
    assert.equal(options.redirect,'error');
    assert.equal(options.headers.apikey,ENV.SUPABASE_SERVICE_ROLE_KEY);
    assert.ok(options.signal);
    const table = url.pathname.split('/').at(-1), query = url.searchParams;
    assert.ok(Object.hasOwn(data,table));
    const method = options.method;
    calls.push({table,method,query});
    const rows = data[table];
    if (method === 'DELETE') {
      assert.ok(table !== 'admin_documents');
      if (table === 'public_request_limits') {
        assert.match(query.get('updated_at'),/^lt\./);
        assert.match(query.get('window_started_at'),/^lt\./);
        assert.match(query.get('subject_hash'),/^in\.\(/);
        if (reviveCounter && !revived) { rows[0].updated_at = RECENT; rows[0].window_started_at = RECENT; revived = true; }
      } else {
        assert.match(query.get('created_at'),/^lt\./);
        assert.match(query.get('id'),/^in\.\(/);
      }
      const removed = rows.filter(row => matches(row,query));
      data[table] = rows.filter(row => !removed.includes(row));
      writes.push({table,removed,query});
      if (loseMutationReply && !lost) { lost = true; throw Error('private response body'); }
      return Response.json(removed.map(row => projection(row,query.get('select'))));
    }
    assert.equal(method,'GET');
    const eligible = rows.filter(row => matches(row,query));
    if (query.has('order')) {
      const columns = query.get('order').split(',').map(part => part.split('.'));
      eligible.sort((a,b) => {
        for (const [field,direction] of columns) {
          if (a[field] === b[field]) continue;
          return (a[field] < b[field] ? -1 : 1) * (direction === 'desc' ? -1 : 1);
        }
        return 0;
      });
    }
    const result = eligible.slice(0,Number(query.get('limit') ?? 1000)).map(row => projection(row,query.get('select')));
    if (badCandidate && table==='public_request_limits' && query.get('order') && result.length)
      result[0].updated_at = RECENT;
    return Response.json(result,{headers:{'content-range': result.length ? '0-'+(result.length-1)+'/'+eligible.length : '*/'+eligible.length}});
  };
  return {data,calls,writes,fetchImpl};
}

const rotate = transport => rotateOperationalSupabaseHistory({env:ENV,confirmation:CONFIRMATION,now:NOW,fetchImpl:transport.fetchImpl});

test('five finite, explicitly filtered groups remove only eligible technical records and verify the active pointer', async () => {
  const transport = api(), initial = structuredClone(transport.data);
  const result = await rotate(transport);
  assert.equal(result.status,'TECHNICAL_RETENTION_VERIFIED');
  assert.deepEqual(result.completed.map(row=>[row.category,row.eligibleBefore,row.deleted,row.eligibleAfter]),[
    ['expired_request_limits',3,3,0],['synthetic_test_versions',1,1,0],
    ['old_reentry_versions',1,1,0],['synthetic_test_audit',1,1,0],['automatic_document_audit',2,2,0],
  ]);
  assert.deepEqual(transport.data.admin_documents,initial.admin_documents);
  assert.deepEqual(transport.data.admin_document_versions.map(row=>row.id),[2,3,5,6,7,8,9,10,11]);
  assert.deepEqual(transport.data.admin_audit_log.map(row=>row.id),[2,3,6,7,8,9,10,11,12]);
  assert.deepEqual(transport.data.public_request_limits.map(row=>row.subject_hash),['b'.repeat(64),'c'.repeat(64)]);
  for (const key of [KEY, BACKUP, 'synthetic-actor', 'a'.repeat(64)]) assert.doesNotMatch(JSON.stringify(result),new RegExp(key));
  const next = await rotate(transport);
  assert.equal(next.status,'TECHNICAL_RETENTION_VERIFIED');
  assert(next.completed.every(row=>row.deleted===0));
});

test('a concurrent request which renews an old rate counter is preserved by the DELETE predicates', async () => {
  const transport = api({reviveCounter:true});
  const result = await rotate(transport);
  assert.equal(result.status,'TECHNICAL_RETENTION_VERIFIED');
  assert.equal(result.completed[0].deleted,2);
  assert.deepEqual(transport.data.public_request_limits.find(row=>row.subject_hash==='a'.repeat(64)).updated_at,RECENT);
});

test('unknown DELETE result is never retried in that pass; later normal selection safely settles it', async () => {
  const transport = api({loseMutationReply:true});
  const first = await rotate(transport);
  assert.equal(first.status,'TECHNICAL_RETENTION_UNCONFIRMED');
  assert.equal(first.phase,'expired_request_limits');
  assert.equal(transport.writes.length,1);
  assert.deepEqual(first.completed,[]);
  const next = await rotate(transport);
  assert.equal(next.status,'TECHNICAL_RETENTION_VERIFIED');
  assert.doesNotMatch(JSON.stringify(first),/private response/);
});

test('contradictory candidate, missing active pointer or wrong authority never authorizes deletion', async () => {
  const malformed = api({badCandidate:true});
  assert.equal((await rotate(malformed)).status,'TECHNICAL_RETENTION_UNCONFIRMED');
  assert.equal(malformed.writes.length,0);
  const missing = api(); missing.data.admin_documents = [];
  assert.equal((await rotate(missing)).status,'TECHNICAL_RETENTION_UNCONFIRMED');
  assert.equal(missing.writes.length,0);
  const wrong = api();
  await assert.rejects(rotateOperationalSupabaseHistory({env:{...ENV,SUPABASE_URL:'https://example.invalid'},now:NOW,confirmation:CONFIRMATION,fetchImpl:wrong.fetchImpl}));
  await assert.rejects(rotateOperationalSupabaseHistory({env:ENV,now:NOW,confirmation:'',fetchImpl:wrong.fetchImpl}));
  assert.equal(wrong.calls.length,0);
});

test('large backlogs progress in bounded normal runs without widening age or exact row predicates', async () => {
  const transport = api();
  transport.data.public_request_limits = Array.from({length:1050},(_,index)=>({
    scope:'trip-log:minute',subject_hash:index.toString(16).padStart(64,'0'),updated_at:OLD,window_started_at:OLD,
  }));
  const outcome = await rotate(transport);
  assert.equal(outcome.status,'TECHNICAL_RETENTION_VERIFIED');
  assert.deepEqual(outcome.completed[0],{category:'expired_request_limits',eligibleBefore:1050,deleted:1000,eligibleAfter:50});
  assert(transport.writes.filter(row=>row.table==='public_request_limits').every(row=>row.removed.length<=50));
  const later = await rotate(transport);
  assert.equal(later.completed[0].eligibleAfter,0);
});

test('two actual prior pointer versions survive retention even if old version numbers have gaps', async () => {
  const transport = api();
  transport.data.admin_documents[0].version = 100;
  const earlier = transport.data.admin_document_versions.filter(row => row.document_key===POINTER);
  earlier[0].version = 2; earlier[1].version = 50; earlier[2].version = 7; earlier[3].version = 21;
  for (const row of earlier) row.created_at = OLD;
  const result = await rotate(transport);
  assert.equal(result.status,'TECHNICAL_RETENTION_VERIFIED');
  assert.deepEqual(transport.data.admin_document_versions.filter(row=>row.document_key===POINTER).map(row=>row.version),[50,21]);
});
