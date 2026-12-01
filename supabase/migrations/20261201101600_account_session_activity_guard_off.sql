-- Prepare the Auth session activity check with the check and both lifecycle
-- automatics OFF. Keep the existing token hook and its native receipt intact.
begin;
set local lock_timeout = '2s';
set local statement_timeout = '15s';

do $install$
begin
  if current_user <> 'postgres'
    or not pg_catalog.has_schema_privilege(current_user, 'auth', 'USAGE')
    or not pg_catalog.has_table_privilege(current_user, 'auth.sessions', 'TRIGGER')
    or not exists (
      select 1 from pg_catalog.pg_class
        where oid = 'auth.sessions'::regclass and relkind = 'r'
          and pg_catalog.pg_get_userbyid(relowner) = 'supabase_auth_admin'
    )
    or not exists (
      select 1 from pg_catalog.pg_attribute
        where attrelid = 'auth.sessions'::regclass and attname = 'refreshed_at'
          and atttypid = 'timestamp without time zone'::regtype and attnum > 0 and not attisdropped
    )
    or 2 <> (
      select count(*) from pg_catalog.pg_attribute
        where attrelid = 'auth.sessions'::regclass and attname in ('id', 'user_id')
          and atttypid = 'pg_catalog.uuid'::regtype and attnum > 0 and not attisdropped
    ) then
    raise exception 'ACCOUNT_SESSION_GUARD_INSTALL_ROLE_OR_RELATION';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_proc p
      where p.oid = pg_catalog.to_regprocedure('public.account_native_activity_capture(uuid)')
        and p.prosecdef and pg_catalog.pg_get_userbyid(p.proowner) = current_user
        and pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(
          pg_catalog.btrim(replace(p.prosrc, E'\r\n', E'\n'), E' \n\r\t'), 'UTF8')), 'hex')
          = '06ce9ca5851a56060933d2f4ff0a79253b73b2c24dde9a1aeffac960ee491ba7'
  ) then
    raise exception 'ACCOUNT_SESSION_GUARD_REQUIRES_ORIGINAL_CAPTURE';
  end if;
  perform 1 from public.account_automatic_notice_policy
    where singleton and enabled is false for share;
  if not found then
    raise exception 'ACCOUNT_SESSION_GUARD_REQUIRES_NOTICE_OFF';
  end if;
  perform 1 from public.account_automatic_erasure_policy
    where singleton and enabled is false for share;
  if not found then
    raise exception 'ACCOUNT_SESSION_GUARD_REQUIRES_ERASURE_OFF';
  end if;
  perform 1 from public.account_inactivity_policy
    where singleton and notices_enabled is false for share;
  if not found then
    raise exception 'ACCOUNT_SESSION_GUARD_REQUIRES_LIFECYCLE_NOTICE_OFF';
  end if;
end;
$install$;

alter table public.account_inactivity_policy
  add column session_guard_enabled boolean not null default false;
alter table public.account_lifecycle_activity
  add column last_native_issue_xact pg_catalog.xid8;

create or replace function public.account_native_activity_capture(p_target uuid)
returns jsonb language plpgsql security definer set search_path = '' set lock_timeout = '250ms' as $capture$
declare
  observed timestamptz := pg_catalog.clock_timestamp();
  epoch uuid; native_xact pg_catalog.xid8; admitted boolean := false; cancelled bigint; changed bigint;
begin
  if p_target is null then raise exception 'ACCOUNT_ACTIVITY_TARGET_REQUIRED' using errcode = '22023'; end if;
  -- Native Auth already owns user/session/token locks. Never wait for a profile
  -- writer, and remain compatible with the journal's FK KEY SHARE checks.
  begin
    perform 1 from public.profiles where id = p_target for share nowait;
    admitted := found;
    if exists(select 1 from public.account_erasure_operations
      where target_user_id = p_target and pg_staged_at is not null) then admitted := false; end if;
  exception when others then
    admitted := false;
  end;
  if admitted then
    -- Keep the successful profile admission outside this rollback boundary.
    begin
      insert into public.account_activity_journal as a(user_id,first_observed_at,last_activity_at)
        values(p_target,observed,observed)
      on conflict(user_id) do update set last_activity_at = greatest(a.last_activity_at,excluded.last_activity_at);
      select coverage_epoch into epoch from public.account_inactivity_policy
        where singleton and coverage_status = 'CAPTURING';
      if session_user = 'supabase_auth_admin' then
        native_xact := pg_catalog.pg_current_xact_id();
      end if;
      insert into public.account_lifecycle_activity as a(user_id,revision,first_observed_at,last_activity_at,coverage_epoch,last_native_issue_xact)
        values(p_target,1,observed,observed,epoch,native_xact)
      on conflict(user_id) do update set revision = a.revision + 1,
        last_activity_at = greatest(a.last_activity_at,excluded.last_activity_at),coverage_epoch = excluded.coverage_epoch,
        last_native_issue_xact = coalesce(excluded.last_native_issue_xact,a.last_native_issue_xact);
      update public.account_inactivity_notices set state = 'CANCELLED',hold_reason = 'ACTIVITY_OBSERVED',
        revision = revision + 1,delete_not_before = null where target_user_id = p_target and state <> 'CANCELLED';
      get diagnostics cancelled = row_count;
      return jsonb_build_object('recorded',true,'noticesCancelled',cancelled);
    exception when others then
      -- No partial journal/revision/cancel survives this subtransaction.
      null;
    end;
  end if;
  -- Fail open for token availability ONLY if both safety writes commit in the
  -- SAME Auth transaction. Query cancellation/assert failures are not OTHERS;
  -- any error here propagates and rolls back positive token issuance.
  update public.account_inactivity_policy set coverage_status = 'INVALID' where singleton;
  get diagnostics changed = row_count;
  if changed <> 1 then raise exception 'ACCOUNT_ACTIVITY_COVERAGE_INVALIDATION_FAILED' using errcode = 'P0001'; end if;
  update public.account_inactivity_notices set state = 'CANCELLED',hold_reason = 'ACTIVITY_OBSERVED',
    revision = revision + 1,delete_not_before = null where target_user_id = p_target and state <> 'CANCELLED';
  return jsonb_build_object('recorded',false,'coverageInvalidated',true,'noticesCancelled',cancelled);
end;
$capture$;

create function public.account_session_activity_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
set lock_timeout = '250ms'
as $guard$
declare
  guard_enabled boolean;
begin
  if TG_LEVEL <> 'ROW' or TG_RELID <> 'auth.sessions'::regclass
    or TG_OP not in ('INSERT', 'UPDATE') or TG_WHEN not in ('BEFORE', 'AFTER') then
    raise exception 'ACCOUNT_SESSION_GUARD_CONTEXT' using errcode = '42501';
  end if;
  if TG_OP = 'UPDATE' then
    if NEW.id is distinct from OLD.id or NEW.user_id is distinct from OLD.user_id
      or NEW.refreshed_at is null or not pg_catalog.isfinite(NEW.refreshed_at)
      or (OLD.refreshed_at is not null and NEW.refreshed_at <= OLD.refreshed_at) then
      return NEW;
    end if;
  end if;
  select session_guard_enabled into guard_enabled from public.account_inactivity_policy where singleton;
  if not found then
    raise exception 'ACCOUNT_SESSION_GUARD_POLICY_MISSING';
  end if;
  if not guard_enabled then
    return NEW;
  end if;

  if TG_WHEN = 'BEFORE' then
    perform 1 from public.profiles where id = NEW.user_id for share nowait;
    if exists (select 1 from public.account_erasure_operations
      where target_user_id = NEW.user_id and pg_staged_at is not null) then
      raise exception 'ACCOUNT_ACTIVITY_ERASURE_ALREADY_STAGED';
    end if;
    return NEW;
  end if;

  if exists (
    select 1
      from public.account_lifecycle_activity a
      join public.account_inactivity_policy p on p.singleton and a.coverage_epoch = p.coverage_epoch
      where a.user_id = NEW.user_id and p.coverage_status = 'CAPTURING'
        and a.last_native_issue_xact = pg_catalog.pg_current_xact_id_if_assigned()
  ) then
    return NULL;
  end if;

  -- Missing evidence, including from an unexpected session writer, must
  -- invalidate coverage and cancel the notice in the same Auth transaction.
  update public.account_inactivity_policy set coverage_status = 'INVALID' where singleton;
  if not found then
    raise exception 'ACCOUNT_ACTIVITY_COVERAGE_INVALIDATION_FAILED';
  end if;
  update public.account_inactivity_notices set state = 'CANCELLED', hold_reason = 'ACTIVITY_OBSERVED',
    revision = revision + 1, delete_not_before = null where target_user_id = NEW.user_id and state <> 'CANCELLED';
  return NULL;
end;
$guard$;
revoke all on function public.account_session_activity_guard()
  from public, anon, authenticated, service_role, supabase_auth_admin;

create trigger account_session_activity_admission
  before insert or update of refreshed_at on auth.sessions
  for each row execute function public.account_session_activity_guard();
create constraint trigger account_session_activity_verification
  after insert or update of refreshed_at on auth.sessions
  deferrable initially deferred for each row
  execute function public.account_session_activity_guard();

commit;
