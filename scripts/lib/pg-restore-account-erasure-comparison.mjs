import { createHash } from 'node:crypto';
import { readAccountErasureSource } from '../verify-account-erasure-schema.mjs';
import { readAccountErasureExpertAddressSql } from './account-erasure-expert-address-source.mjs';

// The isolated restore caller must authenticate the newer archive and load its
// entire supported journal COPY into this temporary table in the same session.
// This query neither transports that evidence nor changes the restored rows.
export const restoredAccountErasureJournalTable = 'pg_temp.rr_restore_erasure_journal';
export const restoredAccountErasureComparisonScope = 'ISOLATED_POSTGRES_ARCHIVE_JOURNAL_COMPARISON';
export const restoredAccountErasureFenceRecoveryScope = 'ISOLATED_POSTGRES_ARCHIVE_FENCE_RECOVERY';
export const restoredAccountErasureJournalStageSql = `create temp table ${restoredAccountErasureJournalTable}
  (like public.account_erasure_operations including all) on commit drop;`;
const exactAuthGeneration = '^[0-9]{4}-[0-9]{2}-[0-9]{2}T([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]([.][0-9]{1,6}0{0,3})?Z$';

function archiveCaptureTime(time) {
  if (typeof time !== 'string' || time.length !== 24 || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(time)) {
    throw new TypeError('ARCHIVE_ERASURE_CAPTURE_COMPLETION');
  }
  return `timestamptz '${time}'`;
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

async function archivedAccountErasureReplayAdmission(olderCaptureCompletedAt, laterCaptureCompletedAt) {
  const cutoff = archiveCaptureTime(olderCaptureCompletedAt), latest = archiveCaptureTime(laterCaptureCompletedAt);
  if (olderCaptureCompletedAt >= laterCaptureCompletedAt) throw new TypeError('ARCHIVE_ERASURE_CAPTURE_ORDER');
  const expertSql = await readAccountErasureExpertAddressSql();
  const policyBody = /as \$policy\$\n([\s\S]+?)\n\$policy\$;/.exec(expertSql)?.[1];
  if (!policyBody) throw new Error('ARCHIVE_ERASURE_REPLAY_POLICY_SOURCE');
  const policyHash = createHash('sha256').update(policyBody.trim()).digest('hex');
  const storageHash = readAccountErasureSource().bodies.account_erasure_storage_hold;
  const protectedCatalog = `(select count(*) from (values
          ('public.account_erasure_policy_hold(uuid)','${policyHash}'),
          ('public.account_erasure_storage_hold(uuid)','${storageHash}')
        ) expected(signature,body_hash)
        join pg_catalog.pg_proc p on p.oid = pg_catalog.to_regprocedure(expected.signature)
        join pg_catalog.pg_roles r on r.oid = p.proowner
        where p.prosecdef and (r.rolsuper or r.rolbypassrls) and 'search_path=""' = any(p.proconfig)
          and pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(
            pg_catalog.btrim(replace(p.prosrc, E'\\r\\n', E'\\n'), E' \\n\\r\\t'), 'UTF8')), 'hex') = expected.body_hash) = 2
        and (select count(*) = 1 and bool_and(singleton and hold_id is null and held_at is null)
          from public.trip_erasure_recovery_gate)`;
  // The journal actor must be the sole active owner in this isolated copy.
  // No current live owner or past owner's Auth generation is inferred from this.
  const candidates = `from ${restoredAccountErasureJournalTable} j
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
          and public.account_erasure_policy_hold(j.target_user_id) is null`;
  return {protectedCatalog,candidates};
}

export async function restoredAccountErasureReplayPreflightSql(olderCaptureCompletedAt, laterCaptureCompletedAt) {
  const {protectedCatalog,candidates} = await archivedAccountErasureReplayAdmission(olderCaptureCompletedAt,laterCaptureCompletedAt);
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
      if ${protectedCatalog} then
        select count(*) into candidates ${candidates};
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

// Test-only probe after the owned test transaction has staged the journal COPY.
// The rollback is part of the probe. No prepared operation or temporary receipt
// can authorize a separate GoTrue request after it completes.
export async function restoredAccountErasureReplayPgProbeSql(olderCaptureCompletedAt,laterCaptureCompletedAt) {
  return archivedAccountErasureReplayPgEffects(olderCaptureCompletedAt,laterCaptureCompletedAt,null);
}

export async function syntheticBArchivedAccountReplayPgStageSql(olderCaptureCompletedAt,laterCaptureCompletedAt,binding) {
  const {operationId,targetUserId,actorId}=binding;
  const ids=[operationId,targetUserId,actorId];
  if (!ids.every(id=>typeof id==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id))
    || new Set(ids).size!==3 || ids.some(id=>id==='00000000-0000-0000-0000-000000000000')) {
    throw new TypeError('SYNTHETIC_REPLAY_PG_STAGE_BINDING');
  }
  return archivedAccountErasureReplayPgEffects(olderCaptureCompletedAt,laterCaptureCompletedAt,binding);
}

async function archivedAccountErasureReplayPgEffects(olderCaptureCompletedAt,laterCaptureCompletedAt,syntheticBinding) {
  const {protectedCatalog,candidates} = await archivedAccountErasureReplayAdmission(olderCaptureCompletedAt,laterCaptureCompletedAt);
  const comparison = restoredAccountErasureComparisonSql(olderCaptureCompletedAt).slice(0, -1);
  const journal = restoredAccountErasureJournalTable, result = 'pg_temp.rr_restore_erasure_pg_probe';
  const controlSnapshot = `jsonb_build_array(to_jsonb(u),to_jsonb(p),
    (select jsonb_agg(to_jsonb(o) order by o.id) from public.observations o where o.user_id = u.id))`;
  // Only the synthetic fixture selects a committed effect. An archive has no
  // admitted owned-console marker and never invokes the synthetic caller.
  const syntheticScope = syntheticBinding===null ? '' : `
    and pg_catalog.to_regclass('public.rr_native_activity_probe') is not null
    and j.operation_id = '${syntheticBinding.operationId}'::uuid
    and j.target_user_id = '${syntheticBinding.targetUserId}'::uuid
    and j.requested_by = '${syntheticBinding.actorId}'::uuid`;
  return `create temp table ${result}(report jsonb) on commit drop;
do $restore_replay_pg_probe$
declare
  original jsonb; candidate public.account_erasure_operations%rowtype; donor_before jsonb;
  control_id uuid; control_before jsonb; expected_observations integer;
  staged integer := 0; removed integer := 0; outcome text := 'ERASURE_REPLAY_PRECONDITION_HELD';
begin
  lock table public.account_erasure_operations, auth.users, auth.sessions, auth.refresh_tokens, auth.identities,
    public.profiles, public.observations, public.account_activity_journal, public.account_statistics_preferences,
    public.user_permissions, public.app_user_roles, public.handbook_reviews, public.handbook_review_versions,
    public.admin_documents, public.admin_document_versions, public.admin_audit_log, auth.scim_users,
    storage.objects, storage.buckets, storage.s3_multipart_uploads, storage.s3_multipart_uploads_parts,
    public.account_inactivity_notices, public.account_automatic_erasure_admissions, public.trip_erasure_recovery_gate
    in share row exclusive mode nowait;
  select (${comparison}) into strict original;
  if original->>'status' = 'CONFIRMED_ERASURE_PRESENT' and (original->>'survivingAuthUsers')::integer = 1
    and (original->>'stagedUnconfirmed')::integer = 0 and original->>'authUuidFencePresent' = 'true'
    and original->>'unrelatedControlPresent' = 'true' and ${protectedCatalog} then
    select j.* into strict candidate ${candidates} and j.state = 'COMPLETE'${syntheticScope};
    donor_before := to_jsonb(candidate);
    select u.id,${controlSnapshot} into strict control_id,control_before
    from auth.users u join public.profiles p on p.id = u.id where p.is_active and p.role <> 'owner'
      and not exists(select from ${journal} j where j.target_user_id = u.id) order by u.id limit 1;
    select count(*) into expected_observations from public.observations where user_id = candidate.target_user_id;
    if expected_observations > 0 then
      -- Same scoped profile and observation effects as the normal PG stage.
      -- The probe never claims, stages or replaces an active outbox row.
      update public.profiles set is_active = false where id = candidate.target_user_id and is_active;
      get diagnostics staged = row_count;
      delete from public.observations where user_id = candidate.target_user_id;
      get diagnostics removed = row_count;
      if staged <> 1 or removed <> expected_observations
        or not exists(select from public.profiles where id = candidate.target_user_id and not is_active)
        or exists(select from public.observations where user_id = candidate.target_user_id)
        or not exists(select from auth.users where id = candidate.target_user_id
          and created_at = candidate.auth_user_created_at::timestamptz)
        or exists(select from public.account_erasure_operations where operation_id = candidate.operation_id
          or target_user_id = candidate.target_user_id)
        or (select to_jsonb(j) from ${journal} j where j.operation_id = candidate.operation_id) is distinct from donor_before
        or (select ${controlSnapshot} from auth.users u join public.profiles p on p.id = u.id where u.id = control_id)
          is distinct from control_before then
        raise exception 'ISOLATED_ERASURE_PG_PROBE_READBACK' using errcode = '23514';
      end if;
      outcome := 'ISOLATED_ERASURE_PG_EFFECT_OBSERVED';
    end if;
  end if;
  insert into ${result} values (jsonb_build_object('status',outcome,'stagedProfiles',staged,'removedObservations',removed,
    'authDeleteAttempted',false,'d1AcknowledgementCopied',false,'replayAuthority',false,'reopenAuthority',false));
exception
  when no_data_found or too_many_rows or check_violation or unique_violation or insufficient_privilege or lock_not_available
    or undefined_table or undefined_column or undefined_function or sqlstate '55000' then
    insert into ${result} values (jsonb_build_object('status','ERASURE_REPLAY_PRECONDITION_HELD','stagedProfiles',0,'removedObservations',0,
      'authDeleteAttempted',false,'d1AcknowledgementCopied',false,'replayAuthority',false,'reopenAuthority',false));
end;
$restore_replay_pg_probe$;
select report from ${result};${syntheticBinding===null?'\nrollback;':''}`;
}

// Private restore preparation only. A caller must bind this to the authenticated
// COPY, original parity and an owned database with Auth held stopped. The default
// archive path uses the read-only comparison above.
export function restoredAccountErasureFenceRecoverySql(olderCaptureCompletedAt, laterCaptureCompletedAt) {
  const cutoff = archiveCaptureTime(olderCaptureCompletedAt), latest = archiveCaptureTime(laterCaptureCompletedAt);
  if (olderCaptureCompletedAt >= laterCaptureCompletedAt) throw new TypeError('ARCHIVE_ERASURE_CAPTURE_ORDER');
  const comparison = 'pg_temp.rr_restore_erasure_fence_comparison', result = 'pg_temp.rr_restore_erasure_fence_result';
  const journal = restoredAccountErasureJournalTable;
  return `create temp view ${comparison} as ${restoredAccountErasureComparisonSql(olderCaptureCompletedAt)}
create temp table ${result}(report jsonb) on commit drop;
do $restore_fence$
declare
  before_report jsonb; after_report jsonb; outcome text; inserted integer := 0; exact_inserted integer := 0;
  control_id uuid; control_data jsonb;
begin
  -- Block ordinary local and Auth writers for the entire check/write/readback.
  -- This lock is not permission to start Auth or release a recovery hold.
  lock table public.account_erasure_operations, auth.users, auth.sessions, auth.refresh_tokens, auth.identities,
    public.profiles, public.observations, public.account_activity_journal, public.account_statistics_preferences,
    public.user_permissions, public.account_lifecycle_activity, public.account_inactivity_notices,
    public.account_automatic_erasure_admissions, public.app_user_roles, public.handbook_reviews,
    public.handbook_review_versions, public.admin_documents, public.admin_document_versions, public.admin_audit_log,
    auth.scim_users in share row exclusive mode nowait;
  select jsonb_build_object into strict before_report from ${comparison};
  outcome := before_report->>'status';
  if outcome in ('ZERO_SURVIVORS_FOR_ARCHIVED_JOURNAL','ERASURE_FENCE_UNVERIFIED')
    and before_report->>'authUuidFencePresent' = 'true' and before_report->>'unrelatedControlPresent' = 'true' then
    outcome := 'ERASURE_FENCE_UNVERIFIED';
    -- Existing operations may be read through unchanged only on exact immutable
    -- identity. A prior D1 acknowledgement is never rewritten or copied.
    if not exists (
      select from ${journal} j join public.account_erasure_operations h
        on h.operation_id = j.operation_id or h.target_user_id = j.target_user_id
      where j.auth_absent_at is not null and (
        h.operation_id <> j.operation_id or h.target_user_id <> j.target_user_id or
        (h.requested_by,h.mode,h.pg_staged_at,h.auth_user_created_at,h.auth_claimed_at,h.auth_absent_at,
          h.auth_attempt_id,h.auth_attempt_ids,h.d1_owner_subject) is distinct from
        (j.requested_by,j.mode,j.pg_staged_at,j.auth_user_created_at,j.auth_claimed_at,j.auth_absent_at,
          j.auth_attempt_id,j.auth_attempt_ids,j.d1_owner_subject)
      )
    ) and not exists (
      select from ${journal} j where j.auth_absent_at is not null and (
        exists(select from public.account_lifecycle_activity where user_id = j.target_user_id)
        or exists(select from public.account_inactivity_notices where target_user_id = j.target_user_id)
        or exists(select from public.account_automatic_erasure_admissions where operation_id = j.operation_id)
        or exists(select from public.app_user_roles where user_id = j.target_user_id)
        or exists(select from public.handbook_reviews where j.target_user_id in (created_by,resolved_by))
        or exists(select from public.handbook_review_versions where changed_by = j.target_user_id)
        or exists(select from public.admin_documents where updated_by = j.target_user_id)
        or exists(select from public.admin_document_versions where created_by = j.target_user_id)
        or exists(select from public.admin_audit_log where actor_id = j.target_user_id)
        or exists(select from auth.scim_users where user_id = j.target_user_id)
        or public.account_erasure_storage_hold(j.target_user_id) is not null
      )
    ) and not exists (
      select from ${journal} j where j.auth_absent_at is not null
        and not exists (select from public.account_erasure_operations h where h.operation_id = j.operation_id)
        and (j.pg_staged_at <= ${cutoff} or j.auth_absent_at <= ${cutoff} or j.auth_absent_at > ${latest}
          or j.hold_reason is not null
          or not coalesce(case when j.auth_user_created_at ~ '${exactAuthGeneration}'
            and pg_catalog.pg_input_is_valid(j.auth_user_created_at, 'timestamp with time zone')
            then j.auth_user_created_at::timestamptz <= j.pg_staged_at end,false))
    ) then
      select u.id, jsonb_build_array(to_jsonb(u),to_jsonb(p)) into strict control_id,control_data
      from auth.users u join public.profiles p on p.id = u.id
      where p.is_active and not exists(select from ${journal} j where j.target_user_id = u.id)
      order by u.id limit 1;
      if (before_report->>'missingFences')::integer > 0 then
        -- Normal installed write guards stay active. In particular a copied
        -- trip recovery hold vetoes this whole INSERT, without release/retry.
        with restored as (insert into public.account_erasure_operations(
          operation_id,target_user_id,requested_by,mode,state,activity_first,activity_last,
          profile_was_active,prepared_at,updated_at,pg_staged_at,pg_rows_removed,
          auth_attempt_id,auth_attempt_ids,auth_user_created_at,auth_claimed_at,auth_absent_at,d1_owner_subject,d1_ack_at,d1_deleted_count
        ) select operation_id,target_user_id,requested_by,mode,'AUTH_ABSENT_D1_PENDING',activity_first,activity_last,
          profile_was_active,prepared_at,updated_at,pg_staged_at,pg_rows_removed,
          auth_attempt_id,auth_attempt_ids,auth_user_created_at,auth_claimed_at,auth_absent_at,d1_owner_subject,null,null
        from ${journal} j where j.auth_absent_at is not null
          and not exists (select from public.account_erasure_operations h where h.operation_id = j.operation_id)
          returning *)
        select count(*),count(*) filter (where to_jsonb(h) is not distinct from
          to_jsonb(j) || jsonb_build_object('state','AUTH_ABSENT_D1_PENDING','d1_ack_at',null,'d1_deleted_count',null))
          into inserted,exact_inserted from restored h left join ${journal} j using (operation_id);
      end if;
      select jsonb_build_object into strict after_report from ${comparison};
      if inserted <> exact_inserted or inserted <> (before_report->>'missingFences')::integer
        or after_report is distinct from (before_report || jsonb_build_object('missingFences',0,'status','ZERO_SURVIVORS_FOR_ARCHIVED_JOURNAL'))
        or (select jsonb_build_array(to_jsonb(u),to_jsonb(p)) from auth.users u
          join public.profiles p on p.id = u.id where u.id = control_id) is distinct from control_data then
        raise exception 'ISOLATED_ERASURE_FENCE_READBACK' using errcode = '23514';
      end if;
      outcome := case when inserted > 0 then 'ERASURE_FENCE_RESTORED_ISOLATED' else 'ERASURE_FENCE_ALREADY_PRESENT_ISOLATED' end;
    end if;
  end if;
  insert into ${result} values (jsonb_build_object(
    'scope','${restoredAccountErasureFenceRecoveryScope}','status',outcome,
    'comparison',coalesce(after_report,before_report),'insertedFences',inserted,
    'd1AcknowledgementCopied',false,'reopenAuthority',false));
exception
  when check_violation or unique_violation or lock_not_available or sqlstate '55000' then
    -- The exception subtransaction rolls back every tentative insert before reporting HOLD.
    insert into ${result} values (jsonb_build_object(
      'scope','${restoredAccountErasureFenceRecoveryScope}','status','ERASURE_FENCE_UNVERIFIED',
      'comparison',before_report,'insertedFences',0,'d1AcknowledgementCopied',false,'reopenAuthority',false));
end;
$restore_fence$;
select report from ${result};`;
}
