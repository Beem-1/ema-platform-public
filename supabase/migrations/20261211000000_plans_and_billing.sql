-- Plans and billing for a hosted installation. Off by default: a self-hosted
-- installation keeps working exactly as before, with no limits and no payment.
--
-- When billing is on (billing_settings.enabled):
-- - an account with an active subscription may create studies, as may anyone
--   on the researchers list (accounts the operator adds by hand, unlimited);
-- - each study is billed to the account that created it, and the plan of that
--   account limits its number of studies and each study's participants (test
--   participants do not count);
-- - an account whose subscription has ended keeps its studies and data but
--   cannot create studies or take new participants.
-- Subscriptions are written only by the stripe-webhook function (service role),
-- which takes their state from Stripe itself.

create table public.billing_settings (
  id boolean primary key default true check (id),  -- one row
  enabled boolean not null default false,
  -- Stripe's hosted customer portal, where customers change or cancel their plan.
  customer_portal_url text
);
insert into public.billing_settings (id) values (true);

create table public.plans (
  id text primary key,
  name text not null,
  description text,
  max_studies integer check (max_studies is null or max_studies >= 0),        -- null = unlimited
  max_participants integer check (max_participants is null or max_participants >= 0),  -- per study; null = unlimited
  stripe_price_id text unique,
  -- A Stripe Payment Link for this plan; the dashboard adds the account's id
  -- (client_reference_id) so the payment can be matched to the account.
  payment_link_url text,
  sort_order integer not null default 0,
  is_public boolean not null default true
);

create table public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan_id text references public.plans(id),
  status text not null check (status in (
    'trialing', 'active', 'past_due', 'canceled', 'unpaid', 'incomplete',
    'incomplete_expired', 'paused')),
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.studies add column billing_user_id uuid references auth.users(id) on delete set null;
comment on column public.studies.billing_user_id is
  'The account whose plan covers this study (its creator). Null for studies made before billing or by the operator.';

alter table public.billing_settings enable row level security;
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
-- Read through billing_status() only; written by the operator and the webhook.
revoke all on public.billing_settings, public.plans, public.subscriptions from public, anon, authenticated;
grant all on public.billing_settings, public.plans, public.subscriptions to service_role;

create function public.billing_enabled()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select enabled from public.billing_settings), false);
$$;

-- The plan that limits an account, or null when it is not limited: billing
-- off, or the account is on the researchers list.
create function public.account_limits(p_user_id uuid)
returns table (unlimited boolean, active boolean, max_studies integer, max_participants integer)
language sql stable security definer set search_path = '' as $$
  select
    (not public.billing_enabled()) or exists (select 1 from public.researchers r where r.user_id = p_user_id),
    coalesce(s.status in ('trialing', 'active', 'past_due'), false),
    p.max_studies,
    p.max_participants
  from (select 1) one
  left join public.subscriptions s on s.user_id = p_user_id
  left join public.plans p on p.id = s.plan_id;
$$;

-- Who may create studies: the researchers list, or with billing on, an
-- account with an active subscription.
create or replace function public.is_researcher()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.researchers where user_id = auth.uid())
    or (public.billing_enabled() and exists (
      select 1 from public.subscriptions
      where user_id = auth.uid() and status in ('trialing', 'active', 'past_due')));
$$;

-- A new study is billed to its creator and must fit the creator's plan.
create function public.check_study_plan()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_lim record;
  v_count integer;
begin
  if auth.uid() is null or not public.billing_enabled() then
    return new;
  end if;
  new.billing_user_id := auth.uid();
  select * into v_lim from public.account_limits(auth.uid());
  if v_lim.unlimited then
    return new;
  end if;
  if not v_lim.active then
    raise exception 'Choose a plan on the Account page to create studies.';
  end if;
  select count(*) into v_count from public.studies
  where billing_user_id = auth.uid() and data_deleted_at is null;
  if v_lim.max_studies is not null and v_count >= v_lim.max_studies then
    raise exception 'Your plan allows % studies. Close a study or change your plan on the Account page.', v_lim.max_studies;
  end if;
  return new;
end;
$$;

create trigger trg_check_study_plan
before insert on public.studies
for each row execute function public.check_study_plan();

-- A new participant must fit the plan of the study's account.
create function public.check_participant_plan()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_owner uuid;
  v_lim record;
  v_count integer;
begin
  if coalesce(new.is_test, false) or not public.billing_enabled() then
    return new;
  end if;
  select billing_user_id into v_owner from public.studies where id = new.study_id;
  if v_owner is null then
    return new;
  end if;
  select * into v_lim from public.account_limits(v_owner);
  if v_lim.unlimited then
    return new;
  end if;
  if not v_lim.active then
    raise exception 'This study is not taking new participants at the moment.';
  end if;
  select count(*) into v_count from public.participants
  where study_id = new.study_id and not coalesce(is_test, false);
  if v_lim.max_participants is not null and v_count >= v_lim.max_participants then
    raise exception 'This study has reached its number of participants.';
  end if;
  return new;
end;
$$;

create trigger trg_check_participant_plan
before insert on public.participants
for each row execute function public.check_participant_plan();

-- The caller's billing state for the dashboard's Account page.
create function public.billing_status()
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'enabled', public.billing_enabled(),
    'unlimited', l.unlimited,
    'active', l.active,
    'plan', (select json_build_object('id', p.id, 'name', p.name, 'max_studies', p.max_studies,
                                      'max_participants', p.max_participants)
             from public.subscriptions s join public.plans p on p.id = s.plan_id
             where s.user_id = auth.uid()),
    'status', (select status from public.subscriptions where user_id = auth.uid()),
    'current_period_end', (select current_period_end from public.subscriptions where user_id = auth.uid()),
    'studies_used', (select count(*) from public.studies
                     where billing_user_id = auth.uid() and data_deleted_at is null),
    'customer_portal_url', (select customer_portal_url from public.billing_settings),
    'plans', coalesce((select json_agg(json_build_object(
                         'id', id, 'name', name, 'description', description,
                         'max_studies', max_studies, 'max_participants', max_participants,
                         'payment_link_url', payment_link_url) order by sort_order, id)
                       from public.plans where is_public), '[]'::json)
  )
  from public.account_limits(auth.uid()) l
  where auth.uid() is not null;
$$;

-- The create_study message depends on whether the account can pay for access.
create or replace function public.create_study(
  p_name text,
  p_clinic_code text,
  p_schedule_mode text default 'enrollment',
  p_anchor_label text default null
)
returns table (id uuid, name text, clinic_code text, schedule_mode text, anchor_label text)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_code text := upper(trim(p_clinic_code));
  v_mode text := coalesce(p_schedule_mode, 'enrollment');
  v_id uuid;
begin
  if not public.is_researcher() then
    if public.billing_enabled() then
      raise exception 'Choose a plan on the Account page to create studies.';
    end if;
    raise exception 'Your account cannot create studies yet. Contact the platform administrator.';
  end if;
  if coalesce(trim(p_name), '') = '' then
    raise exception 'The study needs a name.';
  end if;
  if v_mode not in ('enrollment', 'anchor_event', 'manual') then
    raise exception 'Invalid schedule mode.';
  end if;
  if v_code !~ '^[A-Z0-9-]{5,40}$' then
    raise exception 'The join code must be 5 to 40 letters, digits or hyphens.';
  end if;
  if v_code ~ '^[0-9A-F]{6}$' then
    raise exception 'That code looks like a participant code. Use a longer code or include a hyphen, e.g. STUDY-2027.';
  end if;
  if exists (select 1 from public.studies s where s.clinic_code = v_code)
     or exists (select 1 from public.participants p where p.access_code = v_code) then
    raise exception 'That join code is already in use. Choose another.';
  end if;

  insert into public.studies (name, clinic_code, schedule_mode, anchor_label)
  values (trim(p_name), v_code, v_mode, nullif(trim(coalesce(p_anchor_label, '')), ''))
  returning studies.id into v_id;

  insert into public.study_researchers (study_id, user_id, role)
  values (v_id, auth.uid(), 'owner') on conflict do nothing;

  return query
    select s.id, s.name, s.clinic_code, s.schedule_mode, s.anchor_label
    from public.studies s where s.id = v_id;
end;
$$;

revoke all on function public.billing_enabled() from public, anon, authenticated;
revoke all on function public.account_limits(uuid) from public, anon, authenticated;
revoke all on function public.check_study_plan() from public, anon, authenticated;
revoke all on function public.check_participant_plan() from public, anon, authenticated;
revoke all on function public.billing_status() from public, anon;
grant execute on function public.billing_status() to authenticated;
-- create_study and is_researcher keep their grants (create or replace).
