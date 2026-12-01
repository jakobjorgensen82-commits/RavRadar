import { createHash } from 'node:crypto';
import { readAccountErasureSource } from '../verify-account-erasure-schema.mjs';
import { readAccountErasureExpertAddressSql } from './account-erasure-expert-address-source.mjs';

// The isolated restore caller must authenticate the newer archive and load its
// entire supported journal COPY into this temporary table in the same session.
// This query neither transports that evidence nor changes the restored rows.
export const restoredAccountErasureJournalTable = 'pg_temp.rr_restore_erasure_journal';
export const restoredAccountErasureComparisonScope = 'ISOLATED_POSTGRES_ARCHIVE_JOURNAL_COMPARISON';
export const restoredAccountErasureJournalStageSql = `create temp table ${restoredAccountErasureJournalTable}
  (like public.account_erasure_operations including all) on commit drop;`;

const exactAuthGeneration = '^[0-9]{4}-[0-9]{2}-[0-9]{2}T([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]([.][0-9]{1,6}0{0,3})?Z$';

function archiveCaptureTime(value) {
  if (typeof value !== 'string' || value.length !== 24 || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) {
    throw new TypeError('ARCHIVE_ERASURE_CAPTURE_COMPLETION');
  }
  return `timestamptz '${value}'`;
}

export function restoredAccountErasureComparisonSql(olderCaptureCompletedAt = null) {
  // The authenticated receipt records milliseconds. Compare the journal's
  // native timestamps in PostgreSQL so events a microsecond later still count.
  const cutoff = olderCaptureCompletedAt === null ? null : archiveCaptureTime(olderCaptureCompletedAt);
  const guardHash = readAccountErasureSource().bodies.account_erasure_auth_uuid_guard;
  return `with confirmed as materialized (
    select operation_id, target_user_id, pg_staged_at, auth_user_created_at, auth_absent_at
    from ${restoredAccountErasureJournalTable}
    where pg_staged_at is not null and auth_absent_at is not null
      and state in ('AUTH_ABSENT_D1_PENDING', 'COMPLETE')
  ), restored_users as materialized (
    select case
      -- Do not round a more precise recorded provider timestamp to a different generation.
      when j.auth_user_created_at ~ '${exactAuthGeneration}'
        then u.created_at is not distinct from j.auth_user_created_at::timestamptz
      else false
    end as generation_matches
    from auth.users as u join confirmed as j on u.id = j.target_user_id
  ), counts as (
    select
      (select count(*) from confirmed) as confirmed_targets,${cutoff === null ? '' : `
      (select count(*) from confirmed where auth_absent_at > ${cutoff}) as auth_absences_after_capture,
      (select count(*) from ${restoredAccountErasureJournalTable} where pg_staged_at > ${cutoff}) as pg_stages_after_capture,`}
      (select count(*) from ${restoredAccountErasureJournalTable} as j
        where j.pg_staged_at is not null and j.auth_absent_at is null) as staged_unconfirmed,
      (select count(*) from restored_users) as users,
      (select count(*) from restored_users where generation_matches) as matched_generations,
      (select count(*) from public.profiles as p join confirmed as j on p.id = j.target_user_id) as profiles,
      (select count(*) from auth.sessions as s join confirmed as j on s.user_id = j.target_user_id) as sessions,
      (select count(*) from auth.refresh_tokens as t join confirmed as j on t.user_id::text = j.target_user_id::text) as tokens,
      (select count(*) from auth.identities as i join confirmed as j on i.user_id = j.target_user_id) as identities,
      (select count(*) from public.observations as o join confirmed as j on o.user_id = j.target_user_id) as observations,
      (select count(*) from public.account_activity_journal as a join confirmed as j on a.user_id = j.target_user_id) as activity_rows,
      (select count(*) from public.account_statistics_preferences as s join confirmed as j on s.user_id = j.target_user_id) as preference_rows,
      (select count(*) from public.user_permissions as p join confirmed as j on p.user_id = j.target_user_id) as permission_rows,
      (select count(*) from confirmed as j where not exists (
        select from public.account_erasure_operations as old
        where old.operation_id = j.operation_id and old.target_user_id = j.target_user_id
          and old.pg_staged_at = j.pg_staged_at
      )) as missing_fences,
      exists (
        select from auth.users as u join public.profiles as p on p.id = u.id
        where p.is_active and not exists (
          select from ${restoredAccountErasureJournalTable} as j where j.target_user_id = u.id
        )
      ) as unrelated_control_present,
      exists (
        select from pg_catalog.pg_trigger as t join pg_catalog.pg_proc as p on p.oid = t.tgfoid
        where t.tgrelid = 'auth.users'::regclass and t.tgname = 'account_erasure_auth_uuid_insert_guard'
          and t.tgfoid = pg_catalog.to_regprocedure('public.account_erasure_auth_uuid_guard()')
          and t.tgtype = 7 and t.tgenabled in ('O', 'A') and not t.tgisinternal
          and t.tgqual is null and t.tgnargs = 0 and p.prosecdef
          and pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(
            pg_catalog.btrim(replace(p.prosrc, E'\\r\\n', E'\\n'), E' \\n\\r\\t'), 'UTF8')), 'hex') = '${guardHash}'
      ) as auth_uuid_fence_present
  )
  select pg_catalog.jsonb_build_object(
    'scope', '${restoredAccountErasureComparisonScope}',
    'status', case
      when users > matched_generations then 'RESTORED_AUTH_GENERATION_UNVERIFIED'
      when users + profiles + sessions + tokens + identities + observations + activity_rows + preference_rows + permission_rows > 0
        then 'CONFIRMED_ERASURE_PRESENT'
      when staged_unconfirmed > 0 then 'ERASURE_STAGE_UNRESOLVED'
      when confirmed_targets = 0 then 'NO_QUALIFYING_ERASURES'
      when missing_fences > 0 or not auth_uuid_fence_present then 'ERASURE_FENCE_UNVERIFIED'
      when not unrelated_control_present then 'UNRELATED_CONTROL_UNVERIFIED'${cutoff === null ? '' : `
      when auth_absences_after_capture = 0 then 'NO_AUTH_ABSENCE_AFTER_OLDER_CAPTURE'`}
      else 'ZERO_SURVIVORS_FOR_ARCHIVED_JOURNAL'
    end,
    'confirmedTargets', confirmed_targets, 'stagedUnconfirmed', staged_unconfirmed,${cutoff === null ? '' : `
    'authAbsencesAfterOlderCapture', auth_absences_after_capture, 'pgStagesAfterOlderCapture', pg_stages_after_capture,`}
    'survivingAuthUsers', users, 'matchingAuthGenerations', matched_generations,
    'unresolvedAuthGenerations', users - matched_generations,
    'survivingProfiles', profiles, 'survivingSessions', sessions,
    'survivingRefreshTokens', tokens, 'survivingIdentities', identities, 'survivingObservations', observations,
    'survivingAccountActivityJournal', activity_rows, 'survivingStatisticsPreferences', preference_rows,
    'survivingUserPermissions', permission_rows,
    'missingFences', missing_fences, 'authUuidFencePresent', auth_uuid_fence_present,
    'unrelatedControlPresent', unrelated_control_present, 'reopenAuthority', false
  ) from counts;`;
}

export async function restoredAccountErasureReplayPreflightSql(olderCaptureCompletedAt, laterCaptureCompletedAt) {
  const cutoff = archiveCaptureTime(olderCaptureCompletedAt), latest = archiveCaptureTime(laterCaptureCompletedAt);
  if (olderCaptureCompletedAt >= laterCaptureCompletedAt) throw new TypeError('ARCHIVE_ERASURE_CAPTURE_ORDER');
  const expertSql = await readAccountErasureExpertAddressSql();
  const policyBody = /as \$policy\$\n([\s\S]+?)\n\$policy\$;/.exec(expertSql)?.[1];
  if (!policyBody) throw new Error('ARCHIVE_ERASURE_REPLAY_POLICY_SOURCE');
  const policyHash = createHash('sha256').update(policyBody.trim()).digest('hex');
  const storageHash = readAccountErasureSource().bodies.account_erasure_storage_hold;
  const comparison = restoredAccountErasureComparisonSql(olderCaptureCompletedAt).slice(0, -1);
  const result = 'pg_temp.rr_restore_erasure_replay_preflight';
  return `create temp table ${result}(report jsonb) on commit drop;
do $restore_replay_preflight$
declare
  original jsonb; surviving integer; candidates integer := 0;
begin
  select (${comparison}) into strict original;
  surviving := (original->>'survivingAuthUsers')::integer;
  if surviving > 0 and original->>'authUuidFencePresent' = 'true'
    and original->>'unrelatedControlPresent' = 'true' and (original->>'stagedUnconfirmed')::integer = 0 then
    begin
      -- Match the donor's actor to the only owner profile and its active
      -- Auth account in this copy.
      if (select count(*) from (values
          ('public.account_erasure_policy_hold(uuid)','${policyHash}'),
          ('public.account_erasure_storage_hold(uuid)','${storageHash}')
        ) expected(signature,body_hash)
        join pg_catalog.pg_proc p on p.oid = pg_catalog.to_regprocedure(expected.signature)
        join pg_catalog.pg_roles r on r.oid = p.proowner
        where p.prosecdef and (r.rolsuper or r.rolbypassrls) and 'search_path=""' = any(p.proconfig)
          and pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(
            pg_catalog.btrim(replace(p.prosrc, E'\\r\\n', E'\\n'), E' \\n\\r\\t'), 'UTF8')), 'hex') = expected.body_hash) = 2
        and (select count(*) = 1 and bool_and(singleton and hold_id is null and held_at is null)
          from public.trip_erasure_recovery_gate) then
        select count(*) into candidates from ${restoredAccountErasureJournalTable} j
          join auth.users u on u.id = j.target_user_id
          join public.profiles p on p.id = j.target_user_id
        where j.state in ('AUTH_ABSENT_D1_PENDING','COMPLETE') and j.hold_reason is null
          and j.pg_staged_at > ${cutoff} and j.auth_absent_at > ${cutoff} and j.auth_absent_at <= ${latest}
          and p.is_active and u.deleted_at is null and u.created_at <= ${cutoff}
          and case when j.auth_user_created_at ~ '${exactAuthGeneration}'
            and pg_catalog.pg_input_is_valid(j.auth_user_created_at, 'timestamp with time zone')
            then u.created_at = j.auth_user_created_at::timestamptz else false end
          and (select count(*) from public.profiles where role = 'owner') = 1
          and exists(select from public.profiles owner join auth.users owner_auth on owner_auth.id = owner.id
            where owner.id = j.requested_by and owner.role = 'owner' and owner.is_active
              and owner_auth.deleted_at is null and owner_auth.created_at <= ${cutoff})
          and not exists(select from public.account_erasure_operations h
            where h.operation_id = j.operation_id or h.target_user_id = j.target_user_id)
          and not exists(select from public.account_inactivity_notices n
            where n.notice_id = j.operation_id or n.target_user_id = j.target_user_id)
          and not exists(select from public.account_automatic_erasure_admissions a where a.operation_id = j.operation_id)
          and public.account_erasure_policy_hold(j.target_user_id) is null;
      end if;
    exception when undefined_table or undefined_column or undefined_function or insufficient_privilege or lock_not_available then
      -- An older or incompatible protected schema cannot qualify a candidate.
      candidates := 0;
    end;
  end if;
  insert into ${result} values (original || jsonb_build_object('replayPreflight',jsonb_build_object(
    'candidateAuthTargets',candidates,'heldAuthTargets',surviving-candidates,'replayAuthority',false)));
end;
$restore_replay_preflight$;
select report from ${result};`;
}
