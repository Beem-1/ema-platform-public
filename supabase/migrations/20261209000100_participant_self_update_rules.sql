-- What a participant may change in their own record, and which push
-- addresses are accepted.
--
-- Until now the guard listed the columns a participant may NOT change. Now it
-- lists the ones they may, so a column added later is protected by default.
-- From the app a participant may change only: device settings (time zone,
-- language, push addresses), consent (once) and withdrawing from the study
-- (not undoing it). Researchers still change what they did before, except
-- that a participant's code and sign-in change only through the joining
-- functions.
--
-- Push addresses are checked when they are saved: web push only to the
-- browsers' push services, app tokens only in the Expo format. Otherwise the
-- push scheduler would send a request to any address a participant stores.

create function public.is_allowed_push_subscription(p_subscription jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select p_subscription is null or (
    jsonb_typeof(p_subscription) = 'object'
    and jsonb_typeof(p_subscription->'endpoint') = 'string'
    and length(p_subscription::text) <= 4096
    and (p_subscription->>'endpoint') ~ ('^https://('
      || 'fcm\.googleapis\.com'
      || '|updates\.push\.services\.mozilla\.com'
      || '|[a-z0-9-]+\.push\.services\.mozilla\.com'
      || '|[a-z0-9-]+\.notify\.windows\.com'
      || '|web\.push\.apple\.com'
      || '|[a-z0-9-]+\.push\.apple\.com'
      || ')/[^\s]*$')
  );
$$;

create function public.is_allowed_push_token(p_token text)
returns boolean language sql immutable set search_path = '' as $$
  select p_token is null or p_token ~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]{10,200}\]$';
$$;

-- The guard below runs as the caller and calls these.
grant execute on function public.is_allowed_push_subscription(jsonb) to authenticated;
grant execute on function public.is_allowed_push_token(text) to authenticated;

-- Runs as the caller (not security definer): the joining and scheduling
-- functions run as their owner and are not limited by it.
create or replace function public.guard_participant_self_update()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare
  free_columns constant text[] := array['timezone', 'language', 'push_token', 'web_push_subscription',
    'consent_version', 'consented_at', 'status', 'withdrawal_reason', 'withdrawn_at'];
begin
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;
  if new.auth_id is distinct from old.auth_id or new.access_code is distinct from old.access_code then
    raise exception 'Participant codes and sign-ins change only through the joining functions.';
  end if;
  -- Checked when they change, so an address saved before these rules does not
  -- block other changes (such as withdrawing). The scheduler never sends to it.
  if new.push_token is distinct from old.push_token and not public.is_allowed_push_token(new.push_token) then
    raise exception 'Invalid push token.';
  end if;
  if new.web_push_subscription is distinct from old.web_push_subscription
     and not public.is_allowed_push_subscription(new.web_push_subscription) then
    raise exception 'Invalid web push subscription.';
  end if;
  if public.is_participant_researcher(old.id) then
    return new;
  end if;

  if (to_jsonb(new) - free_columns) is distinct from (to_jsonb(old) - free_columns) then
    raise exception 'Participants cannot modify protected profile fields.';
  end if;
  if new.timezone is distinct from old.timezone
     and not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'Invalid timezone: %', new.timezone;
  end if;
  if new.language is distinct from old.language and new.language not in ('en', 'fi') then
    raise exception 'Invalid language.';
  end if;
  -- Consent is recorded once, with the server's time.
  if new.consent_version is distinct from old.consent_version or new.consented_at is distinct from old.consented_at then
    if old.consented_at is not null then
      raise exception 'Consent is recorded once.';
    end if;
    new.consented_at := now();
  end if;
  -- A participant can withdraw, not come back; the time is the server's.
  if new.status is distinct from old.status then
    if not (old.status = 'active' and new.status = 'withdrawn') then
      raise exception 'Participants can only withdraw from a study.';
    end if;
    new.withdrawn_at := now();
  elsif new.withdrawal_reason is distinct from old.withdrawal_reason or new.withdrawn_at is distinct from old.withdrawn_at then
    raise exception 'The withdrawal reason is given when withdrawing.';
  end if;
  return new;
end;
$$;

create or replace function public.set_web_push_subscription(p_participant_id uuid, p_subscription jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_participant_researcher(p_participant_id) and not exists (
    select 1 from public.participants where id = p_participant_id and auth_id = auth.uid()
  ) then
    raise exception 'caller does not own this participant';
  end if;
  if not public.is_allowed_push_subscription(p_subscription) then
    raise exception 'Invalid web push subscription.';
  end if;
  -- One device, one participant: drop this subscription from anyone else.
  update public.participants set web_push_subscription = null
  where web_push_subscription = p_subscription and id <> p_participant_id;
  update public.participants set web_push_subscription = p_subscription where id = p_participant_id;
end;
$$;
