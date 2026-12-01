-- Disposable Supabase B fixture only. This is not a production migration.
-- The native hook records activity; the deferred trigger checks that the
-- same PostgreSQL transaction captured activity before making it visible.
alter table public.account_lifecycle_activity
  add column last_native_issue_xact pg_catalog.xid8;

create or replace function public.account_native_activity_token_hook(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
set lock_timeout = '250ms'
as $hook$
declare
  target uuid;
  outcome jsonb;
begin
  if jsonb_typeof(event) is distinct from 'object'
    or jsonb_typeof(event->'claims') is distinct from 'object' then
    raise exception 'ACCOUNT_ACTIVITY_HOOK_EVENT_INVALID' using errcode = '22023';
  end if;
  target := (event->>'user_id')::uuid;
  if target is null or (event->'claims'->>'sub')::uuid is distinct from target then
    raise exception 'ACCOUNT_ACTIVITY_HOOK_EVENT_INVALID' using errcode = '22023';
  end if;
  outcome := public.account_native_activity_capture(target);
  if session_user = 'supabase_auth_admin' and outcome->'recorded' = 'true'::jsonb then
    update public.account_lifecycle_activity
      set last_native_issue_xact = pg_catalog.pg_current_xact_id()
      where user_id = target;
    if not found then
      raise exception 'ACCOUNT_ACTIVITY_WITNESS_WRITE_FAILED';
    end if;
  end if;
  return jsonb_build_object('claims',event->'claims');
end;
$hook$;

create function public.rr_fixture_require_native_issue_capture()
returns trigger
language plpgsql
security definer
set search_path = ''
set lock_timeout = '250ms'
as $witness$
begin
  if TG_LEVEL <> 'ROW' or TG_RELID <> 'auth.sessions'::regclass
    or TG_OP not in ('INSERT', 'UPDATE') then
    raise exception 'ACCOUNT_ACTIVITY_WITNESS_CONTEXT' using errcode = '42501';
  end if;
  if session_user <> 'supabase_auth_admin' or NEW.user_id is null then
    return NEW;
  end if;
  if TG_OP = 'UPDATE' then
    if NEW.id is distinct from OLD.id or NEW.user_id is distinct from OLD.user_id
      or NEW.refreshed_at is null or not pg_catalog.isfinite(NEW.refreshed_at)
      or (OLD.refreshed_at is not null and NEW.refreshed_at <= OLD.refreshed_at) then
      return NEW;
    end if;
  end if;

  if TG_WHEN = 'BEFORE' then
    -- Preserve the existing exclusion with erasure admission from the first
    -- relevant row statement, including when the native hook did not run.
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
    return null;
  end if;

  -- A provider event with no matching proof cannot support inactivity.
  -- These writes share the provider transaction and fail closed.
  update public.account_inactivity_policy set coverage_status = 'INVALID' where singleton;
  if not found then
    raise exception 'ACCOUNT_ACTIVITY_COVERAGE_INVALIDATION_FAILED';
  end if;
  update public.account_inactivity_notices set state = 'CANCELLED', hold_reason = 'ACTIVITY_OBSERVED',
    revision = revision + 1, delete_not_before = null where target_user_id = NEW.user_id and state <> 'CANCELLED';
  return null;
end;
$witness$;

revoke all on function public.rr_fixture_require_native_issue_capture()
  from public, anon, authenticated, service_role, supabase_auth_admin;

drop trigger account_session_activity_observer on auth.sessions;
create trigger rr_fixture_admit_native_issue
  before insert or update of refreshed_at on auth.sessions for each row
  execute function public.rr_fixture_require_native_issue_capture();
create constraint trigger rr_fixture_require_native_issue_capture
  after insert or update of refreshed_at on auth.sessions
  deferrable initially deferred for each row
  execute function public.rr_fixture_require_native_issue_capture();
