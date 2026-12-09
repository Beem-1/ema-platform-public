-- Database hardening: participant codes, chat senders, confirmed team emails
-- and function privileges.
--
-- 1. Participant codes are made by the server: long, unambiguous, from a
--    strong random source. Guessing codes is rate limited per caller.
-- 2. Chat: a researcher cannot write as a participant, and nobody can
--    rewrite a message (only is_read changes).
-- 3. Team: only accounts with a confirmed email can be added to a study.
-- 4. Functions: closed to the API roles unless listed here. Hosted Supabase
--    grants new functions to anon and authenticated directly, so
--    `revoke ... from public` alone leaves e.g. purge_closed_studies() callable.
--
-- Joining functions that create or move a participant set the
-- transaction-local flag ema.trusted_update; the code trigger lets that
-- through and refuses the same change made directly through the API.

-- 1. Participant codes ---------------------------------------------------------------------

-- 10 characters from 31 (no 0/O, 1/I/L), about 8 * 10^14 codes, shown as two
-- groups of five (ABCDE-FGHJK). gen_random_uuid() uses the operating system's
-- strong random source; the version and variant bytes are skipped and bytes
-- >= 248 are rejected so every character is equally likely.
create function public.new_participant_code()
returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  pool bytea;
  code text;
  b int;
  i int;
begin
  loop
    code := '';
    pool := ''::bytea;
    i := 0;
    while length(code) < 10 loop
      if i >= length(pool) then
        pool := uuid_send(gen_random_uuid());
        i := 0;
      end if;
      b := get_byte(pool, i);
      if i not in (6, 8) and b < 248 then
        code := code || substr(alphabet, (b % 31) + 1, 1);
      end if;
      i := i + 1;
    end loop;
    code := substr(code, 1, 5) || '-' || substr(code, 6, 5);
    exit when not exists (select 1 from public.participants where access_code = code)
      and not exists (select 1 from public.studies where clinic_code = code);
  end loop;
  return code;
end;
$$;

-- Every participant made through the API gets a server-made code, whatever
-- the client sent. Only the database owner (seed data, tests) picks its own.
-- A participant's sign-in (auth_id) is set only by the joining functions.
create function public.assign_participant_code()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null or new.access_code is null then
    new.access_code := public.new_participant_code();
  end if;
  if auth.uid() is not null and new.auth_id is not null
     and coalesce(current_setting('ema.trusted_update', true), '') <> 'on' then
    raise exception 'A participant''s sign-in is set only when they join.';
  end if;
  return new;
end;
$$;

create trigger trg_assign_participant_code
  before insert on public.participants
  for each row execute function public.assign_participant_code();

-- Wrong guesses at a code, for rate limiting. Holds the anonymous sign-in's
-- id and the time only, and is cleared after a day.
create table public.participant_link_attempts (
  id bigint generated always as identity primary key,
  auth_id uuid not null,
  attempted_at timestamptz not null default now()
);
create index participant_link_attempts_caller_idx on public.participant_link_attempts (auth_id, attempted_at);
create index participant_link_attempts_time_idx on public.participant_link_attempts (attempted_at);
alter table public.participant_link_attempts enable row level security;
-- No policies: only link_anonymous_participant reads or writes it.
revoke all on public.participant_link_attempts from anon, authenticated;

create or replace function public.register_anonymous_participant(
  clinic_code text,
  p_auth_id uuid,
  p_language text default 'en'
)
returns json language plpgsql security definer set search_path = '' as $$
declare
  v_study_id uuid;
  v_participant_id uuid;
  v_code text;
begin
  if auth.uid() is null or p_auth_id is distinct from auth.uid() then
    raise exception 'auth id must be the caller';
  end if;
  select s.id into v_study_id
  from public.studies s
  where s.clinic_code = upper(trim(register_anonymous_participant.clinic_code))
    and s.closed_at is null;
  if v_study_id is null then
    raise exception 'Invalid clinic code';
  end if;
  perform set_config('ema.trusted_update', 'on', true);
  insert into public.participants (auth_id, study_id, language)
  values (p_auth_id, v_study_id, p_language)
  returning id, access_code into v_participant_id, v_code;
  perform set_config('ema.trusted_update', '', true);
  return json_build_object(
    'participant_id', v_participant_id,
    'participant_code', v_code,
    'study_id', v_study_id
  );
end;
$$;

-- Move a participant to the calling device with their code. A wrong code does
-- not raise (that would roll back the attempt record): it returns
-- {"error": "invalid_code"}. Five wrong codes from one caller in 15 minutes
-- return {"error": "too_many_attempts"} until the window passes. Supabase also
-- limits anonymous sign-ins per IP, and a new caller needs a new sign-in.
-- On success the result carries participant_code in its stored form, so a
-- code typed without the hyphen is kept the way the database has it.
create or replace function public.link_anonymous_participant(p_access_code text, p_auth_id uuid)
returns json language plpgsql security definer set search_path = '' as $$
declare
  v_code text;
  v_participant_id uuid;
  v_language text;
begin
  if auth.uid() is null or p_auth_id is distinct from auth.uid() then
    raise exception 'auth id must be the caller';
  end if;

  delete from public.participant_link_attempts where attempted_at < now() - interval '1 day';
  if (select count(*) from public.participant_link_attempts
      where auth_id = auth.uid() and attempted_at > now() - interval '15 minutes') >= 5 then
    return json_build_object('error', 'too_many_attempts');
  end if;

  v_code := upper(regexp_replace(coalesce(p_access_code, ''), '\s', '', 'g'));
  if v_code ~ '^[A-Z0-9]{10}$' then
    v_code := substr(v_code, 1, 5) || '-' || substr(v_code, 6, 5);  -- typed without the hyphen
  end if;

  select p.id, p.language into v_participant_id, v_language
  from public.participants p
  where p.access_code = v_code and p.status = 'active';

  if v_participant_id is null then
    insert into public.participant_link_attempts (auth_id) values (auth.uid());
    return json_build_object('error', 'invalid_code');
  end if;

  perform set_config('ema.trusted_update', 'on', true);
  update public.participants set auth_id = p_auth_id where id = v_participant_id;
  perform set_config('ema.trusted_update', '', true);
  return json_build_object(
    'participant_id', v_participant_id,
    'language', v_language,
    'participant_code', v_code
  );
end;
$$;

-- 2. Chat ----------------------------------------------------------------------------------

-- A researcher's message is always marked as the researcher's.
drop policy "Researchers can insert chat_messages" on public.chat_messages;
create policy "Researchers can insert chat_messages" on public.chat_messages
  for insert to authenticated
  with check (sender_type = 'researcher' and participant_id in (select public.my_study_participant_ids()));

-- Researchers may mark messages read; nobody may rewrite one.
create function public.guard_chat_message_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null and (
    new.text is distinct from old.text
    or new.sender_type is distinct from old.sender_type
    or new.participant_id is distinct from old.participant_id
    or new.created_at is distinct from old.created_at
  ) then
    raise exception 'Chat messages cannot be edited.';
  end if;
  return new;
end;
$$;

create trigger trg_guard_chat_message_update
  before update on public.chat_messages
  for each row execute function public.guard_chat_message_update();

-- 3. Study team ----------------------------------------------------------------------------

-- Only accounts that confirmed their email can be added. Otherwise someone
-- could sign up with a colleague's address first and receive their invite.
create or replace function public.add_study_member(p_study_id uuid, p_email text, p_role text default 'collaborator')
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid;
begin
  if not exists (select 1 from public.my_owned_study_ids() s where s = p_study_id) then
    raise exception 'Only the study''s owners can change its team.';
  end if;
  if p_role not in ('owner', 'collaborator') then
    raise exception 'Role must be owner or collaborator.';
  end if;
  select id into v_user from auth.users
  where lower(email) = lower(trim(p_email))
    and not coalesce(is_anonymous, false)
    and email_confirmed_at is not null;
  if v_user is null then
    raise exception 'No dashboard account with a confirmed email uses that address. Ask them to create one on the dashboard sign-in page and confirm their email first.';
  end if;
  insert into public.study_researchers (study_id, user_id, role)
  values (p_study_id, v_user, p_role)
  on conflict (study_id, user_id) do update set role = excluded.role;
end;
$$;

-- 4. Function privileges -------------------------------------------------------------------

-- Close every function in public (except extensions' own) to the API roles,
-- then open the ones the apps call. service_role keeps its access.
do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
  end loop;

  -- Before sign-in: checking a clinic code, and the helpers the RLS policies call.
  for f in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = any (array[
      'study_join_info', 'is_researcher', 'my_study_ids', 'my_owned_study_ids',
      'my_study_participant_ids', 'my_study_survey_ids', 'my_participant_study_ids',
      'my_participant_survey_ids', 'is_participant_researcher'])
  loop
    execute format('grant execute on function %s to anon, authenticated', f.sig);
  end loop;

  -- Signed in (participants sign in anonymously and are "authenticated" too).
  for f in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = any (array[
      'survey_has_responses', 'question_has_responses', 'participant_has_responses',
      'register_anonymous_participant', 'link_anonymous_participant', 'set_web_push_subscription',
      'schedule_pre_intervention', 'schedule_post_intervention', 'schedule_from_enrollment',
      'create_study', 'study_team', 'add_study_member', 'log_audit_event',
      'erase_participant', 'close_study', 'reopen_study'])
  loop
    execute format('grant execute on function %s to authenticated', f.sig);
  end loop;
end $$;

-- New functions start closed. A migration that adds a function the apps call
-- must grant it explicitly (and add it to the list in supabase/tests/smoke.sql).
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;
