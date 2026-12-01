import {createHash} from 'node:crypto';
import {ACCOUNT_ERASURE_APP_MIGRATION, readAccountErasureSource,
  readAccountSessionActivityGuardSource} from '../verify-account-erasure-schema.mjs';
import {ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION,
  readAccountSessionActivityGuardSql} from './account-session-activity-guard-source.mjs';

const families=[
  {key:'erasureUuid',functionName:'account_erasure_auth_uuid_guard',table:'users',
    triggers:[{name:'account_erasure_auth_uuid_insert_guard',events:7}]},
  {key:'sessionActivity',functionName:'account_session_activity_guard',table:'sessions',
    triggers:[{name:'account_session_activity_admission',events:23},
      {name:'account_session_activity_verification',events:21,deferred:true}]},
];
const hash=text=>createHash('sha256').update(text).digest('hex');

function triggerStatement(source,trigger) {
  const pattern=new RegExp('^create '+(trigger.deferred?'constraint ':'')+'trigger '+trigger.name+'\\n[^;]+;','gm');
  const matches=[...source.matchAll(pattern)];
  if(matches.length!==1)throw new Error('ARCHIVE_MANAGED_AUTH_TRIGGER_SOURCE');
  return matches[0][0];
}

function triggerCatalog(family,trigger) {
  const attribute=family.table==='sessions'?
    "(select a.attnum::text from pg_catalog.pg_attribute a where a.attrelid=t.tgrelid and a.attname='refreshed_at' and a.attnum>0 and not a.attisdropped and a.atttypid='pg_catalog.timestamp'::regtype)"
    : "''";
  const timing=trigger.deferred?String.raw`t.tgdeferrable and t.tginitdeferred
      and exists(select from pg_catalog.pg_constraint k where k.oid=t.tgconstraint and k.contype='t'
        and k.conname=t.tgname and k.conrelid=t.tgrelid and k.condeferrable and k.condeferred)`
    :'t.tgconstraint=0 and not t.tgdeferrable and not t.tginitdeferred';
  return String.raw`exists(select from pg_catalog.pg_trigger t
    where t.tgname='${trigger.name}' and t.tgrelid='auth.${family.table}'::regclass and t.tgfoid=function_oid
      and t.tgtype=${trigger.events} and t.tgenabled='O' and not t.tgisinternal
      and t.tgparentid=0 and t.tgnargs=0 and t.tgqual is null and t.tgoldtable is null and t.tgnewtable is null
      and t.tgconstrrelid=0 and t.tgconstrindid=0 and t.tgattr::text=${attribute} and ${timing})`;
}

function restoreFamily(family,{version,name,sql,bodySha256}) {
  const session=family.table==='sessions';
  const statements=family.triggers.map(trigger=>triggerStatement(sql,trigger));
  const names=family.triggers.map(trigger=>`'${trigger.name}'`).join(', ');
  const knownTriggers=family.triggers.map(trigger=>triggerCatalog(family,trigger)).join(' and ');
  const quotedFunction=`public\\.${family.functionName}\\(\\)`;
  const revokedRoles=`public, anon, authenticated, service_role${session?', supabase_auth_admin':''}`;
  const revokes=[...sql.matchAll(new RegExp(`^revoke all on function ${quotedFunction}\\s+from ${revokedRoles};$`,'gm'))];
  if(revokes.length!==1)throw new Error('ARCHIVE_MANAGED_AUTH_TRIGGER_SOURCE');
  const revoke=revokes[0][0];
  const statementEvidence=statement=>String.raw`and 1=(select count(*) from pg_catalog.unnest(m.statements) s
      where pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(
        pg_catalog.btrim(pg_catalog.replace(s,E'\r\n',E'\n'),E'; \n\r\t'),'UTF8')),'hex')
        ='${hash(statement.replace(/;$/,''))}')`;
  const extraFunctionConfig=session? ",'lock_timeout=250ms'":'';
  const restartPolicy=session?String.raw`
    -- The provider-managed token hook is not part of this archive. Probe
    -- GoTrue only under the captured OFF configuration.
    if not coalesce((select count(*)=1 and bool_and(p.singleton and not p.session_guard_enabled)
      from public.account_inactivity_policy p),false) then
      raise exception 'ARCHIVE_MANAGED_AUTH_SESSION_CONFIG' using errcode='P01A4';
    end if;`:'';
  return String.raw`
do $rr_auth_restore$
declare
  ledger_rows integer;
  function_oid oid;
  trigger_rows integer;
  restored_state text;
  default_execute_removed boolean:=false;
begin
  select count(*) into ledger_rows from supabase_migrations.schema_migrations m
    where m.version='${version}' or m.name='${name}';
  function_oid:=pg_catalog.to_regprocedure('public.${family.functionName}()');
  select count(*) into trigger_rows from pg_catalog.pg_trigger t
    where t.tgname in (${names}) or t.tgfoid=function_oid;
  if ledger_rows=0 and function_oid is null and trigger_rows=0
    and not exists(select from pg_catalog.pg_proc p where p.pronamespace='public'::regnamespace
      and p.proname='${family.functionName}') then
    restored_state:='NOT_APPLICABLE';
  else
    if ledger_rows<>1 or not exists(select from supabase_migrations.schema_migrations m
      where m.version='${version}' and m.name='${name}'
      ${statements.map(statementEvidence).join('\n      ')}) then
      raise exception 'ARCHIVE_MANAGED_AUTH_LEDGER' using errcode='P01A1';
    end if;
    if not exists(select from pg_catalog.pg_class r where r.oid='auth.${family.table}'::regclass and r.relkind='r'
      and pg_catalog.pg_get_userbyid(r.relowner)='supabase_auth_admin')
      or 1<>(select count(*) from pg_catalog.pg_proc p where p.pronamespace='public'::regnamespace
        and p.proname='${family.functionName}')
      or not exists(select from pg_catalog.pg_proc p join pg_catalog.pg_language l on l.oid=p.prolang
      join pg_catalog.pg_roles owner on owner.oid=p.proowner
      where p.oid=function_oid and p.prokind='f' and p.prorettype='pg_catalog.trigger'::regtype
        and p.prosecdef and not p.proretset and not p.proisstrict and p.provolatile='v' and l.lanname='plpgsql'
        and p.proconfig=array['search_path=""'${extraFunctionConfig}]
        and owner.rolname='postgres' and (owner.rolsuper or owner.rolbypassrls)
        and pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(
          pg_catalog.btrim(pg_catalog.replace(p.prosrc,E'\r\n',E'\n'),E' \n\r\t'),'UTF8')),'hex')='${bodySha256}') then
      raise exception 'ARCHIVE_MANAGED_AUTH_FUNCTION' using errcode='P01A2';
    end if;
    ${restartPolicy}
    -- The public schema is restored before reattaching managed Auth triggers.
    -- Its restore role can add EXECUTE through Supabase's function defaults.
    if exists(select from pg_catalog.pg_proc p
      cross join lateral pg_catalog.aclexplode(coalesce(p.proacl,pg_catalog.acldefault('f',p.proowner))) a
      where p.oid=function_oid and a.grantee<>p.proowner) then
      if exists(select from pg_catalog.pg_proc p
        cross join lateral pg_catalog.aclexplode(coalesce(p.proacl,pg_catalog.acldefault('f',p.proowner))) a
        where p.oid=function_oid and a.grantee<>p.proowner and (
          a.grantor<>p.proowner or a.privilege_type<>'EXECUTE' or a.is_grantable
          or (a.grantee<>0 and not exists(select from pg_catalog.pg_default_acl d
            join pg_catalog.pg_roles creator on creator.oid=d.defaclrole
            cross join lateral pg_catalog.aclexplode(d.defaclacl) da
            join pg_catalog.pg_roles grantee on grantee.oid=da.grantee
            where creator.rolname='supabase_admin' and d.defaclobjtype='f'
              and d.defaclnamespace in (0,'public'::regnamespace)
              and da.grantee=a.grantee and da.privilege_type='EXECUTE' and not da.is_grantable
              and grantee.rolname in ('anon','authenticated','service_role')))))
        or not exists(select from supabase_migrations.schema_migrations m
          where m.version='${version}' and m.name='${name}' ${statementEvidence(revoke)}) then
        raise exception 'ARCHIVE_MANAGED_AUTH_DEFAULT_EXECUTE' using errcode='P01A5';
      end if;
      execute $rr_auth_revoke$${revoke}$rr_auth_revoke$;
      default_execute_removed:=true;
    end if;
    if exists(select from pg_catalog.pg_proc p
      cross join lateral pg_catalog.aclexplode(coalesce(p.proacl,pg_catalog.acldefault('f',p.proowner))) a
      where p.oid=function_oid and a.grantee<>p.proowner)
      or exists(select from (values ('anon'),('authenticated'),('service_role')${session?",('supabase_auth_admin')":''}) roles(name)
        where pg_catalog.has_function_privilege(roles.name,function_oid,'EXECUTE')) then
      raise exception 'ARCHIVE_MANAGED_AUTH_FUNCTION_ACCESS' using errcode='P01A6';
    end if;
    if trigger_rows=0 then
      ${statements.map(statement=>`execute $rr_auth_trigger$${statement}$rr_auth_trigger$;`).join('\n      ')}
      restored_state:='REATTACHED';
    elsif trigger_rows=${statements.length} then
      restored_state:='ORIGINAL';
    else
      raise exception 'ARCHIVE_MANAGED_AUTH_TRIGGER_BINDING' using errcode='P01A3';
    end if;
    if ${statements.length}<>(select count(*) from pg_catalog.pg_trigger t
      where t.tgname in (${names}) or t.tgfoid=function_oid) or not (${knownTriggers}) then
      raise exception 'ARCHIVE_MANAGED_AUTH_TRIGGER_BINDING' using errcode='P01A3';
    end if;
  end if;
  insert into pg_temp.rr_managed_auth_restore values ('${family.key}',restored_state,default_execute_removed);
end;
$rr_auth_restore$;
`;
}

export async function archiveManagedAuthTriggerSql() {
  const erasure=readAccountErasureSource();
  const session=readAccountSessionActivityGuardSource();
  const sql=await readAccountSessionActivityGuardSql();
  return Buffer.from(`
set local lock_timeout='5s';
set local statement_timeout='30s';
set local session_replication_role='origin';
lock table auth.users, auth.sessions in share row exclusive mode;
create temporary table rr_managed_auth_restore(
  family text primary key, state text not null, default_execute_removed boolean not null
) on commit drop;
${restoreFamily(families[0],{version:ACCOUNT_ERASURE_APP_MIGRATION.version,
    name:'account_erasure_outbox_off',sql:erasure.sql,bodySha256:erasure.bodies.account_erasure_auth_uuid_guard})}
${restoreFamily(families[1],{version:ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION.version,
    name:'account_session_activity_guard_off',sql,bodySha256:session.guardBodySha256})}
select pg_catalog.jsonb_build_object('kind','ARCHIVE_MANAGED_AUTH_TRIGGERS_V2',
  'erasureUuid',(select state from pg_temp.rr_managed_auth_restore where family='erasureUuid'),
  'sessionActivity',(select state from pg_temp.rr_managed_auth_restore where family='sessionActivity'),
  'defaultExecuteRemoved',(select pg_catalog.jsonb_object_agg(family,default_execute_removed) from pg_temp.rr_managed_auth_restore),
  'legacySignup','UNQUALIFIED');
`);
}

export function readArchiveManagedAuthTriggerReport(bytes) {
  if(!Buffer.isBuffer(bytes)||bytes.length>1024)throw new Error('ARCHIVE_MANAGED_AUTH_TRIGGER_REPORT');
  const report=JSON.parse(bytes.toString('utf8').trim());
  const states=['NOT_APPLICABLE','ORIGINAL','REATTACHED'];
  if(Object.keys(report??{}).sort().join(',')!=='defaultExecuteRemoved,erasureUuid,kind,legacySignup,sessionActivity'
    ||report.kind!=='ARCHIVE_MANAGED_AUTH_TRIGGERS_V2'||report.legacySignup!=='UNQUALIFIED'
    ||Object.keys(report.defaultExecuteRemoved??{}).sort().join(',')!=='erasureUuid,sessionActivity'
    ||families.some(({key})=>!states.includes(report[key])||typeof report.defaultExecuteRemoved[key]!=='boolean'
      ||(report[key]==='NOT_APPLICABLE'&&report.defaultExecuteRemoved[key])))
    throw new Error('ARCHIVE_MANAGED_AUTH_TRIGGER_REPORT');
  return report;
}
