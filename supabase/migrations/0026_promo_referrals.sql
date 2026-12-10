-- Founder promo (FOUNDER100): pehle 100 users ko Basic trial (1-3 mahine, bina payment).
-- Referral: har user ka ek code; naye user ka phone pakka hone par dono ko booster credits.
-- Sab tables par RLS on, aur policy nahi: sirf service role (Worker) hi padhe-likhe.

create table if not exists sthamly_v3.promo_codes (
  code text primary key,
  plan text not null default 'plus',
  trial_months int not null check (trial_months between 1 and 3),
  max_redemptions int not null check (max_redemptions > 0),
  redeemed int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists sthamly_v3.promo_redemptions (
  code text not null references sthamly_v3.promo_codes(code),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (code, user_id)
);

create table if not exists sthamly_v3.referral_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique
);

create table if not exists sthamly_v3.referrals (
  referred_id uuid primary key references auth.users(id) on delete cascade,
  referrer_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (referrer_id <> referred_id)
);

alter table sthamly_v3.promo_codes enable row level security;
alter table sthamly_v3.promo_redemptions enable row level security;
alter table sthamly_v3.referral_codes enable row level security;
alter table sthamly_v3.referrals enable row level security;

insert into sthamly_v3.promo_codes (code, plan, trial_months, max_redemptions)
values ('FOUNDER100', 'plus', 3, 100)
on conflict (code) do nothing;

-- Coupon bhunaana. Result: ok | invalid | exhausted | already | has_plan
create or replace function sthamly_v3.redeem_promo(p_code text, p_user uuid)
returns text
language plpgsql
security definer
set search_path = sthamly_v3, public
as $$
declare
  v sthamly_v3.promo_codes%rowtype;
begin
  select * into v from sthamly_v3.promo_codes where code = p_code for update;
  if not found then return 'invalid'; end if;
  if v.redeemed >= v.max_redemptions then return 'exhausted'; end if;
  if exists (select 1 from sthamly_v3.promo_redemptions where code = p_code and user_id = p_user) then
    return 'already';
  end if;
  if exists (
    select 1 from sthamly_v3.subscriptions
    where user_id = p_user and status in ('active', 'past_due')
  ) then
    return 'has_plan';
  end if;

  insert into sthamly_v3.promo_redemptions (code, user_id) values (p_code, p_user);
  update sthamly_v3.promo_codes set redeemed = redeemed + 1 where code = p_code;

  update sthamly_v3.subscriptions
    set plan = v.plan,
        status = 'trial',
        current_period_end = now() + make_interval(months => v.trial_months),
        updated_at = now()
    where user_id = p_user;
  if not found then
    insert into sthamly_v3.subscriptions (user_id, plan, status, current_period_end, billing_cycle)
    values (p_user, v.plan, 'trial', now() + make_interval(months => v.trial_months), 'monthly');
  end if;
  return 'ok';
end;
$$;

-- User ka referral code (pehli baar ban jaata hai). Code: 6 akshar, bina confusing akshar ke.
create or replace function sthamly_v3.referral_code_for(p_user uuid)
returns text
language plpgsql
security definer
set search_path = sthamly_v3, public
as $$
declare
  alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  c text;
  i int;
  tries int := 0;
begin
  loop
    select code into c from sthamly_v3.referral_codes where user_id = p_user;
    if found then return c; end if;

    c := '';
    for i in 1..6 loop
      c := c || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    begin
      insert into sthamly_v3.referral_codes (user_id, code) values (p_user, c);
      return c;
    exception when unique_violation then
      tries := tries + 1;
      if tries > 10 then raise; end if;
    end;
  end loop;
end;
$$;

-- Referral claim. Result: {"status": ok|invalid|self|already, "referrer": uuid|null}
create or replace function sthamly_v3.claim_referral(p_code text, p_user uuid)
returns jsonb
language plpgsql
security definer
set search_path = sthamly_v3, public
as $$
declare
  v_referrer uuid;
begin
  select user_id into v_referrer from sthamly_v3.referral_codes where code = upper(p_code);
  if v_referrer is null then
    return jsonb_build_object('status', 'invalid', 'referrer', null);
  end if;
  if v_referrer = p_user then
    return jsonb_build_object('status', 'self', 'referrer', null);
  end if;
  insert into sthamly_v3.referrals (referred_id, referrer_id)
  values (p_user, v_referrer)
  on conflict (referred_id) do nothing;
  if not found then
    return jsonb_build_object('status', 'already', 'referrer', null);
  end if;
  return jsonb_build_object('status', 'ok', 'referrer', v_referrer);
end;
$$;

revoke execute on function sthamly_v3.redeem_promo(text, uuid) from public, anon, authenticated;
revoke execute on function sthamly_v3.referral_code_for(uuid) from public, anon, authenticated;
revoke execute on function sthamly_v3.claim_referral(text, uuid) from public, anon, authenticated;
