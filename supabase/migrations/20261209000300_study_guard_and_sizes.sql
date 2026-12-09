-- Studies change only the way the functions intend, and stored text has a size limit.
--
-- 1. Closing and deleting dates change only through close_study,
--    reopen_study and purge_closed_studies. Until now an owner's browser could
--    set `closed_at` or `delete_data_after` with a plain update and skip the
--    checks those functions make.
-- 2. A join code changed or created directly through the API follows the
--    rules create_study applies (5 to 40 letters, digits or hyphens, upper
--    case) and cannot equal a participant's code.
-- 3. Size limits for chat messages, answers and a withdrawal reason. NOT
--    VALID: enforced for new rows without failing on anything already stored.
--
-- The guard runs as the caller: the database's own functions run as their
-- owner and are not limited by it.

create function public.guard_study_change()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.clinic_code is distinct from old.clinic_code then
    if current_user in ('anon', 'authenticated') then
      new.clinic_code := upper(trim(new.clinic_code));
      if new.clinic_code !~ '^[A-Z0-9-]{5,40}$' then
        raise exception 'The join code must be 5 to 40 letters, digits or hyphens.';
      end if;
      if exists (select 1 from public.participants p where p.access_code = new.clinic_code) then
        raise exception 'That join code is already in use. Choose another.';
      end if;
    end if;
  end if;
  if tg_op = 'UPDATE' and current_user in ('anon', 'authenticated') and (
    new.closed_at is distinct from old.closed_at
    or new.delete_data_after is distinct from old.delete_data_after
    or new.data_deleted_at is distinct from old.data_deleted_at
  ) then
    raise exception 'Close or reopen a study with close_study / reopen_study.';
  end if;
  return new;
end;
$$;

create trigger trg_guard_study_change
  before insert or update on public.studies
  for each row execute function public.guard_study_change();

alter table public.chat_messages
  add constraint chat_messages_text_length check (length(text) between 1 and 4000) not valid;
alter table public.responses
  add constraint responses_answer_size check (length(answer_value::text) <= 20000) not valid;
alter table public.responses
  add constraint responses_paradata_size check (length(paradata::text) <= 20000) not valid;
alter table public.participants
  add constraint participants_withdrawal_reason_length check (length(withdrawal_reason) <= 1000) not valid;
