import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {readAccountErasureSource, readAccountInactivitySource} from '../verify-account-erasure-schema.mjs';
import {accountErasureNativeFixtureSql} from './account-erasure-outbox-native-fixture.mjs';
import {readFixedNativeActivityReceiptSource} from './account-native-activity-receipt-source.mjs';
import {ACCOUNT_AUTOMATIC_OFF_MIGRATIONS, readAccountAutomaticOffSql} from './account-automatic-off-source.mjs';
import {TRIP_ERASURE_RECOVERY_MIGRATION} from './trip-erasure-recovery-native-fixture.mjs';
import {ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION, readAccountSessionActivityGuardSql} from './account-session-activity-guard-source.mjs';

const DATABASE = 'rr_account_session_activity_guard';
const OWNER = 'postgres';
const AUTH = 'supabase_auth_admin';
const USER = '70b2cf68-7b08-4dd1-8906-000000000001';
const ACTOR = '70b2cf68-7b08-4dd1-8906-000000000002';
const SESSION = '70b2cf68-7b08-4dd1-8906-000000000003';
const ABORTED = '70b2cf68-7b08-4dd1-8906-000000000004';

// SQL qualification on the existing owned PostgreSQL socket. The Auth table
// models the checked vendor columns and grants. Actual GoTrue is qualified
// separately by the isolated Auth fixture, never by these SQL calls.
export async function exerciseAccountSessionActivityGuard({psql, runSql, repositoryRoot, includeStatisticsPreferenceProfileShare=false}) {
  assert.equal(await psql("select current_setting('listen_addresses');"), '');
  assert.equal(await psql('select inet_server_addr() is null;'), 't');
  assert.equal(await psql('select current_user;'), 'rr_native_test');
  const migrations = path.join(repositoryRoot, 'supabase', 'migrations');
  const guardSql = await readAccountSessionActivityGuardSql(migrations);
  const database = '\\connect ' + DATABASE + '\n';
  const asRole = (role, sql) => database + 'set session authorization ' + role + ';\n' + sql;
  const owner = sql => psql(asRole(OWNER, sql));
  const native = sql => psql(asRole(AUTH, sql));
  const insert = id => "insert into auth.sessions(id,user_id) values ('" + id + "','" + USER + "');";
  const hook = `do $$begin perform public.account_native_activity_token_hook(
    pg_catalog.jsonb_build_object('user_id','${USER}','claims',pg_catalog.jsonb_build_object('sub','${USER}')));end;$$;`;
  const legacyState = () => owner(`select pg_catalog.row_to_json(p) from (
    select oid,prosrc,proacl,proowner,prosecdef,proconfig from pg_catalog.pg_proc
    where oid='public.account_native_activity_token_hook(jsonb)'::regprocedure) p;`);
  let ownerCreated = false, databaseCreated = false, firstError = null;
  try {
    // The preceding native phase owns this cluster-wide role. Reuse it without
    // changing its capabilities or removing it before the later Auth fixtures.
    assert.equal(await psql(`select not rolcanlogin and not rolinherit and not rolsuper and not rolbypassrls
      from pg_catalog.pg_roles where rolname='${AUTH}';`), 't');
    await psql('create role postgres nologin noinherit bypassrls;');
    ownerCreated = true;
    await psql('create database ' + DATABASE + ' owner postgres;');
    databaseCreated = true;
    await owner(accountErasureNativeFixtureSql(repositoryRoot));
    await owner(readAccountErasureSource(repositoryRoot).sql);
    for (const migration of readAccountInactivitySource(repositoryRoot).migrations) await owner(migration.sql);
    await owner(readFixedNativeActivityReceiptSource().sql);
    await owner(await fs.readFile(path.join(migrations, TRIP_ERASURE_RECOVERY_MIGRATION), 'utf8'));
    await owner(`alter table auth.users add column email text, add column created_at timestamptz,
      add column email_confirmed_at timestamptz, add column deleted_at timestamptz;`);
    for (const migration of ACCOUNT_AUTOMATIC_OFF_MIGRATIONS) {
      await owner(await readAccountAutomaticOffSql(migration, migrations));
    }
    await owner(`create table auth.sessions(id uuid primary key, user_id uuid not null references auth.users(id) on delete cascade,
      refreshed_at timestamp without time zone);
      grant usage on schema auth to supabase_auth_admin;
      insert into auth.users(id) values ('${USER}');
      insert into public.profiles(id,email,role) values ('${USER}','owned-session@example.invalid','user');`);
    await psql(database + 'alter table auth.sessions owner to supabase_auth_admin;');
    const before = await legacyState();
    assert.notEqual(before, '');

    const deniedInstall = await runSql(asRole(OWNER, guardSql));
    assert.equal(deniedInstall.code, 3);
    assert.equal(deniedInstall.sqlState, 'P0001');
    assert.equal(await owner("select to_regprocedure('public.account_session_activity_guard()') is null;"), 't');
    await psql(database + 'grant trigger on auth.sessions to postgres;');
    await owner(guardSql);
    assert.equal(await legacyState(), before);
    assert.equal(await owner(`select
      (select not session_guard_enabled and not notices_enabled and coverage_status='UNKNOWN' from public.account_inactivity_policy)
      and (select not enabled from public.account_automatic_notice_policy)
      and (select not enabled from public.account_automatic_erasure_policy)
      and (select count(*)=2 and bool_and(tgenabled='O' and not tgisinternal
        and tgfoid='public.account_session_activity_guard()'::regprocedure)
        and count(*) filter(where tgdeferrable and tginitdeferred)=1 from pg_catalog.pg_trigger
        where tgrelid='auth.sessions'::regclass and tgname in
          ('account_session_activity_admission','account_session_activity_verification'));`), 't');
    assert.equal(await owner(`select not exists(select 1 from unnest(array['anon','authenticated','service_role','supabase_auth_admin']) as r(role_name)
      where pg_catalog.has_function_privilege(r.role_name,'public.account_session_activity_guard()','EXECUTE'));`), 't');
    const statisticsPreferenceProfileShare=includeStatisticsPreferenceProfileShare
      ?await qualifyStatisticsPreferenceProfileShare({owner,asRole,runSql,psql,migrations}):undefined;
    for (const role of ['anon', 'authenticated', 'service_role']) {
      assert.equal((await runSql(asRole(role, hook))).sqlState, '42501');
    }
    await native(insert(SESSION));
    assert.equal(await owner(`select (select coverage_status='UNKNOWN' from public.account_inactivity_policy)
      and not exists(select 1 from public.account_lifecycle_activity);`), 't');

    // Seed only synthetic policy state to exercise the exact deferred guard.
    // Keep both automation switches OFF throughout.
    await owner(`update public.account_inactivity_policy set session_guard_enabled=true,
      coverage_status='CAPTURING',coverage_started_at=clock_timestamp() where singleton;`);
    await native(`begin; update auth.sessions set refreshed_at='2026-01-01' where id='${SESSION}'; ${hook} commit;`);
    const activityState = () => owner(`select pg_catalog.jsonb_build_array(p.coverage_status,a.revision,a.last_native_issue_xact::text)
      from public.account_inactivity_policy p join public.account_lifecycle_activity a on a.coverage_epoch=p.coverage_epoch
      where p.singleton and a.user_id='${USER}';`);
    const committed = await activityState();
    const [status, revision, transaction] = JSON.parse(committed);
    assert.equal(status, 'CAPTURING');
    assert.equal(revision, 1);
    assert.match(transaction, /^[0-9]+$/);

    const rolledBack = await runSql(asRole(AUTH, `begin; ${insert(ABORTED)} ${hook}
      set constraints all immediate; do $$begin raise exception 'SYNTHETIC_GUARD_ROLLBACK';end;$$; commit;`));
    assert.equal(rolledBack.code, 3);
    assert.equal(rolledBack.sqlState, 'P0001');
    assert.equal(await activityState(), committed);
    assert.equal(await native(`select not exists(select 1 from auth.sessions where id='${ABORTED}');`), 't');

    await owner(`insert into public.account_inactivity_notices(notice_id,target_user_id,requested_by,state)
      values ('${SESSION}','${USER}','${ACTOR}','HELD');`);
    await native(`update auth.sessions set refreshed_at='2026-01-02' where id='${SESSION}';`);
    assert.deepEqual(JSON.parse(await activityState()), ['INVALID', revision, transaction]);
    assert.equal(await owner(`select state='CANCELLED' and hold_reason='ACTIVITY_OBSERVED' and delete_not_before is null
      from public.account_inactivity_notices where notice_id='${SESSION}';`), 't');
    return {
      migrationSha256: ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION.sha256,
      sqlExecuted: true, actualPostgres: true, defaultOff: true, legacyHookBodyAndAclPreserved: true,
      roleGuardsVerified: true, sessionBindingVerified: true, rollbackVerified: true,
      ...(statisticsPreferenceProfileShare?{statisticsPreferenceProfileShare}:{}),
    };
  } catch (error) {
    firstError = error;
    throw error;
  } finally {
    try {
      if (databaseCreated) await psql('drop database ' + DATABASE + ';');
      if (ownerCreated) await psql('drop role postgres;');
    } catch (error) {
      if (!firstError) throw error;
    }
  }
}

async function qualifyStatisticsPreferenceProfileShare({owner,asRole,runSql,psql,migrations}) {
  const {STATISTICS_PREFERENCE_PROFILE_SHARE_MIGRATION,readStatisticsPreferenceProfileShareSql} =
    await import('./statistics-preference-profile-share-source.mjs');
  const migration=STATISTICS_PREFERENCE_PROFILE_SHARE_MIGRATION;
  const sql=await readStatisticsPreferenceProfileShareSql(migrations);
  const {statisticsPreferenceProfileShareCatalogQuery,verifyStatisticsPreferenceProfileShareCatalogMetadata} =
    await import('../verify-account-assistant-schema.mjs');
  const statements=sql.split(/\n(?=set local statement_timeout|do \$predecessor\$|create or replace function public\.set_own_statistics_preference)/)
    .map(statement=>statement.trim());
  assert.equal(statements.length,migration.ledgerStatementCount);
  const ledgerInsert=`insert into supabase_migrations.schema_migrations(version,name,statements)
    values('${migration.version}','${migration.name}',array[${statements.map(statement=>`$fixture_statement$${statement}$fixture_statement$`).join(',')}]);`;
  const timeoutCheck=(lock,statement)=>`do $fixture_timeouts$ begin
    if current_setting('lock_timeout')<>'${lock}' or current_setting('statement_timeout')<>'${statement}' then
      raise exception 'STATISTICS_PREFERENCE_FIXTURE_TIMEOUTS'; end if;
    end $fixture_timeouts$;`;
  // psql files auto-commit individual commands. Wrap the owned replay to
  // mirror the linked CLI batch, which shares one transaction with the ledger.
  const batch=`set lock_timeout='11s'; set statement_timeout='47s';
    begin; ${sql} ${timeoutCheck('5s','30s')} ${ledgerInsert} commit; ${timeoutCheck('11s','47s')}`;
  const catalog=async()=>JSON.parse(await owner(`select pg_catalog.jsonb_build_object(
    'bodySha256',pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(
      pg_catalog.btrim(prosrc,E' \\n\\r\\t'),'UTF8')),'hex'),
    'identity',pg_catalog.jsonb_build_array(oid,proowner,proacl::text,proconfig))
    from pg_catalog.pg_proc where oid='public.set_own_statistics_preference(boolean,bigint)'::regprocedure;`));
  const off=()=>owner(`select (select not session_guard_enabled and not notices_enabled from public.account_inactivity_policy)
    and (select not enabled from public.account_automatic_notice_policy)
    and (select not enabled from public.account_automatic_erasure_policy);`);
  const request=(role,call)=>asRole(role,`begin; select pg_catalog.set_config('request.jwt.claim.sub','${USER}',true),
    pg_catalog.set_config('request.jwt.claim.role','${role}',true); select ${call}; commit;`);
  const setter=(role,args)=>request(role,`public.set_own_statistics_preference(${args})`);
  const result=async sql=>JSON.parse((await psql(sql)).trim().split('\n').at(-1));
  assert.equal(await off(),'t');
  const before=await catalog();
  await owner(`create schema supabase_migrations;
    create table supabase_migrations.schema_migrations(version text primary key,name text,statements text[]);
    insert into supabase_migrations.schema_migrations(version) values('20261013230000'),('20261201101600');
    insert into supabase_migrations.schema_migrations(version,name) values('${migration.version}','synthetic_duplicate');`);
  const rollback=await runSql(asRole(OWNER,batch));
  assert.equal(rollback.code,3);assert.equal(rollback.sqlState,'23505');
  assert.deepEqual(await catalog(),before);
  assert.equal(await owner(`select name='synthetic_duplicate' and statements is null
    from supabase_migrations.schema_migrations where version='${migration.version}';`),'t');
  await owner(`delete from supabase_migrations.schema_migrations where version='${migration.version}' and name='synthetic_duplicate';`);
  await owner(batch);
  const ledger=JSON.parse(await owner(await statisticsPreferenceProfileShareCatalogQuery()));
  assert.equal((await verifyStatisticsPreferenceProfileShareCatalogMetadata(ledger,'installed')).migrationSha256,migration.sha256);
  const installed=await catalog();
  assert.deepEqual(installed,{...before,bodySha256:migration.setterBodySha256});
  assert.notEqual(before.bodySha256,installed.bodySha256);
  const replay=await runSql(asRole(OWNER,batch));
  assert.equal(replay.code,3);assert.equal(replay.sqlState,'P0001');
  assert.deepEqual(await catalog(),installed);
  for(const role of ['anon','service_role']) assert.equal((await runSql(setter(role,'true,0'))).sqlState,'42501');
  for(const [args,state] of [['true,null','40001'],['false,1','40001'],['false,-1','22023']])
    assert.equal((await runSql(setter('authenticated',args))).sqlState,state);
  assert.equal(await owner(`select not exists(select 1 from public.account_statistics_preferences where user_id='${USER}');`),'t');
  assert.deepEqual(await result(setter('authenticated','true,0')),{enabled:true,source:'stored',revision:'1'});
  assert.equal((await runSql(setter('authenticated','true,0'))).sqlState,'40001');
  assert.deepEqual(await result(setter('authenticated','false,0')),{enabled:false,source:'stored',revision:'2'});
  assert.deepEqual(await result(request('authenticated','public.disable_own_statistics_preference()')),{enabled:false,source:'stored',revision:'3'});
  assert.equal(await off(),'t');
  return {migrationSha256:migration.sha256,setterBodySha256:migration.setterBodySha256,sqlExecuted:true,
    actualPostgres:true,catalogIdentityPreserved:true,predecessorRefusalVerified:true,roleAndRevisionSemanticsVerified:true,
    automationOff:true,ledgerRollbackVerified:true};
}
