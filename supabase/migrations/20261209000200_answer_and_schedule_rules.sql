-- What a participant may do with answers and schedules.
--
-- 1. The server sets an answer's time. A participant may correct an answer's
--    value (and its paradata) for 24 hours while the study is open, and
--    nothing else about it. Until now a closed study refused new answers but
--    not corrections of old ones, and the time could be sent by the client.
-- 2. A participant may change only a schedule's status, and only the way the
--    app does: to completed once the prompt has answers (or nothing in the
--    survey needs an answer), or to missed once it has expired. Completing a
--    recurring prompt queues the next one, so completing without answering
--    could otherwise create rows at will.
--
-- The guards run as the caller (not security definer): the database's own
-- functions run as their owner and are not limited by them.

-- Participants cannot read the studies table, so the closed check goes through
-- a function that can.
create function public.participant_study_is_closed(p_participant_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.participants p join public.studies s on s.id = p.study_id
    where p.id = p_participant_id and s.closed_at is not null
  );
$$;
revoke all on function public.participant_study_is_closed(uuid) from public, anon;
grant execute on function public.participant_study_is_closed(uuid) to authenticated;

-- 1. Answers --------------------------------------------------------------------------------

create function public.guard_response_change()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.created_at := now();
    return new;
  end if;
  if (to_jsonb(new) - array['answer_value', 'paradata']) is distinct from (to_jsonb(old) - array['answer_value', 'paradata']) then
    raise exception 'Only the answer itself can be corrected.';
  end if;
  if old.created_at < now() - interval '24 hours' then
    raise exception 'Answers can be corrected for 24 hours.';
  end if;
  if public.participant_study_is_closed(old.participant_id) then
    raise exception 'This study is closed and takes no new answers.';
  end if;
  return new;
end;
$$;

create trigger trg_guard_response_change
  before insert or update on public.responses
  for each row execute function public.guard_response_change();

-- 2. Schedules ------------------------------------------------------------------------------

create or replace function public.guard_schedule_participant_update()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if current_user not in ('anon', 'authenticated') or public.is_participant_researcher(old.participant_id) then
    return new;
  end if;
  if (to_jsonb(new) - 'status') is distinct from (to_jsonb(old) - 'status') then
    raise exception 'Participants can only change a schedule''s status.';
  end if;
  if new.status is distinct from old.status then
    if old.status not in ('pending', 'sent') then
      raise exception 'This schedule is already closed.';
    end if;
    if new.status = 'completed' then
      -- A survey with nothing required (only instructions and optional
      -- questions) can be sent empty and still counts as answered.
      if not exists (select 1 from public.responses r where r.schedule_id = old.id)
         and exists (
           select 1 from public.questions q
           where q.survey_id = old.survey_id
             and coalesce(q.options->>'is_instruction', '') <> 'true'
             and coalesce(q.options->>'is_optional', '') <> 'true'
         ) then
        raise exception 'A schedule is completed by answering it.';
      end if;
    elsif new.status = 'missed' then
      if old.expires_at is null or old.expires_at > now() + interval '5 minutes' then
        raise exception 'Only expired schedules can be marked missed.';
      end if;
    else
      raise exception 'Participants can only mark schedules as completed or missed.';
    end if;
  end if;
  return new;
end;
$$;
