-- Credits: ek hi currency chat, tasveer aur aage ke sab features ke liye.
--  plan_balance : plan ke credits. Har billing cycle mein grant_plan_credits se RESET hote hain (rollover nahi).
--  topup_balance: booster ke credits. Kabhi expire nahi hote.
--  Kharch pehle plan_balance se, phir topup_balance se (spend_credits).
--  credit_events: har badlav ka record. ref unique hai, isliye same payment ya request do baar nahi lagta.
--  Sab badlav ek transaction mein hote hain. Balance kabhi manfi nahi jaata (check constraint).

create table if not exists sthamly_v3.credit_wallets (
  user_id uuid primary key,
  plan_balance integer not null default 0 check (plan_balance >= 0),
  topup_balance integer not null default 0 check (topup_balance >= 0),
  plan_period_start timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists sthamly_v3.credit_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  kind text not null check (kind in ('plan_grant', 'topup', 'spend')),
  amount integer not null,
  ref text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists credit_events_user_idx on sthamly_v3.credit_events (user_id, created_at desc);

-- Har plan ke monthly credits. Base plans ke asli numbers yahin se aayenge.
alter table sthamly_v3.plans add column if not exists monthly_credits integer not null default 0;

-- ---------------------------------------------------------------
-- Plan credits: billing cycle shuru hone par. Purana balance hata kar naya plan amount rakhta hai.
-- Ek ref par ek hi baar. Dobara aaye to abhi ka balance lautata hai.
-- ---------------------------------------------------------------
create or replace function sthamly_v3.grant_plan_credits(p_user uuid, p_amount integer, p_ref text)
returns integer
language plpgsql
as $$
declare
  v_balance integer;
begin
  if p_amount < 0 then
    raise exception 'invalid_amount';
  end if;

  insert into sthamly_v3.credit_wallets (user_id) values (p_user)
  on conflict (user_id) do nothing;

  -- Per-user lock: ek hi user ke badlav ek-ek karke chalte hain.
  perform 1 from sthamly_v3.credit_wallets where user_id = p_user for update;

  if exists (select 1 from sthamly_v3.credit_events where ref = p_ref) then
    select plan_balance into v_balance from sthamly_v3.credit_wallets where user_id = p_user;
    return v_balance;
  end if;

  update sthamly_v3.credit_wallets
    set plan_balance = p_amount,
        plan_period_start = now(),
        updated_at = now()
    where user_id = p_user
    returning plan_balance into v_balance;

  insert into sthamly_v3.credit_events (user_id, kind, amount, ref)
  values (p_user, 'plan_grant', p_amount, p_ref);

  return v_balance;
end;
$$;

-- ---------------------------------------------------------------
-- Booster credits: kharidne par. Balance mein jud te hain, kabhi reset nahi.
-- ---------------------------------------------------------------
create or replace function sthamly_v3.grant_topup_credits(p_user uuid, p_amount integer, p_ref text)
returns integer
language plpgsql
as $$
declare
  v_balance integer;
begin
  if p_amount <= 0 then
    raise exception 'invalid_amount';
  end if;

  insert into sthamly_v3.credit_wallets (user_id) values (p_user)
  on conflict (user_id) do nothing;

  perform 1 from sthamly_v3.credit_wallets where user_id = p_user for update;

  if exists (select 1 from sthamly_v3.credit_events where ref = p_ref) then
    select topup_balance into v_balance from sthamly_v3.credit_wallets where user_id = p_user;
    return v_balance;
  end if;

  update sthamly_v3.credit_wallets
    set topup_balance = topup_balance + p_amount,
        updated_at = now()
    where user_id = p_user
    returning topup_balance into v_balance;

  insert into sthamly_v3.credit_events (user_id, kind, amount, ref)
  values (p_user, 'topup', p_amount, p_ref);

  return v_balance;
end;
$$;

-- ---------------------------------------------------------------
-- Kharch: pehle plan se, phir booster se. Balance kaafi na ho to ok=false (kuch nahi katta).
-- Same ref dobara aaye to kuch nahi katta, ok=true aur abhi ka balance lautata hai.
-- ---------------------------------------------------------------
-- Return type badla hai (ok column aaya), isliye pehle purana function hatana zaroori hai.
drop function if exists sthamly_v3.spend_credits(uuid, integer, text);

create or replace function sthamly_v3.spend_credits(p_user uuid, p_amount integer, p_ref text)
returns table (ok boolean, plan_left integer, topup_left integer)
language plpgsql
as $$
declare
  v_plan integer;
  v_top integer;
  v_from_plan integer;
  v_from_top integer;
begin
  if p_amount <= 0 then
    raise exception 'invalid_amount';
  end if;

  insert into sthamly_v3.credit_wallets (user_id) values (p_user)
  on conflict (user_id) do nothing;

  select w.plan_balance, w.topup_balance into v_plan, v_top
  from sthamly_v3.credit_wallets w
  where w.user_id = p_user
  for update;

  if exists (select 1 from sthamly_v3.credit_events e where e.ref = p_ref) then
    ok := true;
    plan_left := v_plan;
    topup_left := v_top;
    return next;
    return;
  end if;

  if v_plan + v_top < p_amount then
    ok := false;
    plan_left := v_plan;
    topup_left := v_top;
    return next;
    return;
  end if;

  v_from_plan := least(v_plan, p_amount);
  v_from_top := p_amount - v_from_plan;

  update sthamly_v3.credit_wallets w
    set plan_balance = w.plan_balance - v_from_plan,
        topup_balance = w.topup_balance - v_from_top,
        updated_at = now()
    where w.user_id = p_user;

  insert into sthamly_v3.credit_events (user_id, kind, amount, ref)
  values (p_user, 'spend', -p_amount, p_ref);

  ok := true;
  plan_left := v_plan - v_from_plan;
  topup_left := v_top - v_from_top;
  return next;
end;
$$;

-- ---------------------------------------------------------------
-- Security: wallet aur events sirf apne user ko dikhen. Likhna sirf worker (service_role) karta hai.
-- ---------------------------------------------------------------
alter table sthamly_v3.credit_wallets enable row level security;
alter table sthamly_v3.credit_events enable row level security;

drop policy if exists credit_wallets_select_own on sthamly_v3.credit_wallets;
create policy credit_wallets_select_own on sthamly_v3.credit_wallets
  for select to authenticated using (user_id = auth.uid());

drop policy if exists credit_events_select_own on sthamly_v3.credit_events;
create policy credit_events_select_own on sthamly_v3.credit_events
  for select to authenticated using (user_id = auth.uid());

grant select on sthamly_v3.credit_wallets, sthamly_v3.credit_events to authenticated;
grant all on sthamly_v3.credit_wallets, sthamly_v3.credit_events to service_role;

revoke execute on function sthamly_v3.grant_plan_credits(uuid, integer, text) from public, anon, authenticated;
revoke execute on function sthamly_v3.grant_topup_credits(uuid, integer, text) from public, anon, authenticated;
revoke execute on function sthamly_v3.spend_credits(uuid, integer, text) from public, anon, authenticated;
grant execute on function sthamly_v3.grant_plan_credits(uuid, integer, text) to service_role;
grant execute on function sthamly_v3.grant_topup_credits(uuid, integer, text) to service_role;
grant execute on function sthamly_v3.spend_credits(uuid, integer, text) to service_role;
