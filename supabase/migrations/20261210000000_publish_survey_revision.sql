-- Publishing a revised survey in one step.
--
-- The dashboard publishes a revision as a new survey row. Before this, it
-- then archived the old row and moved the study's schedule rules in separate
-- requests, and left every prompt already queued on the old, now inactive,
-- survey: participants got pushes with nothing to answer. Two tabs publishing
-- the same survey, or publishing from an archived version, left two active
-- versions.
--
-- publish_survey_revision does it all in one transaction, after locking the
-- old row: it archives the old version, moves the schedule rules, and moves
-- prompts that are still waiting (pending or sent) to the new version.
-- Answered, missed and cancelled prompts keep the version they belong to.
-- It runs with the caller's rights, so row level security applies as usual.

create function public.publish_survey_revision(p_old_survey_id uuid, p_new_survey_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_old public.surveys;
  v_new public.surveys;
begin
  select * into v_old from public.surveys where id = p_old_survey_id for update;
  if not found or v_old.study_id not in (select public.my_study_ids()) then
    raise exception 'Survey not found.';
  end if;
  select * into v_new from public.surveys where id = p_new_survey_id for update;
  if not found or v_new.study_id is distinct from v_old.study_id then
    raise exception 'The new version must belong to the same study.';
  end if;
  if p_new_survey_id = p_old_survey_id then
    raise exception 'The new version must be a different survey.';
  end if;
  if not coalesce(v_old.is_active, false) then
    raise exception 'This version is no longer the latest. Reload and edit the latest version.';
  end if;

  update public.surveys set is_active = false where id = p_old_survey_id;
  update public.study_protocols set survey_id = p_new_survey_id where survey_id = p_old_survey_id;
  update public.schedules set survey_id = p_new_survey_id
  where survey_id = p_old_survey_id and status in ('pending', 'sent');
end $$;

revoke all on function public.publish_survey_revision(uuid, uuid) from public, anon, authenticated;
grant execute on function public.publish_survey_revision(uuid, uuid) to authenticated;
