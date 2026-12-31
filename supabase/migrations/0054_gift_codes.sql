-- Naye saal ka gift code: credits balance mein jaate hain (booster ki tarah, kabhi expire nahi).
-- Cap (max_redemptions) aur expiry database mein lock ke saath check hote hain, taaki race condition na ho.
-- Credits Worker jodta hai (grant_topup_credits, ref gift:<code>:<user>). Sirf service role padhe-likhe.

create table if not exists sthamly_v3.gift_codes (
  code text primary key,
  credits int not null check (credits > 0),
  expires_at timestamptz not null,
  max_redemptions int not null check (max_redemptions > 0),
  redeemed int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists sthamly_v3.gift_redemptions (
  code text not null references sthamly_v3.gift_codes(code),
  user_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (code, user_id)
);

alter table sthamly_v3.gift_codes enable row level security;
alter table sthamly_v3.gift_redemptions enable row level security;

-- Naye saal ka gift: 100 credits, 1000 logon tak, 15 Jan 2027 raat 23:59 IST tak.
insert into sthamly_v3.gift_codes (code, credits, expires_at, max_redemptions)
values ('HAPPYNEW2027', 100, '2027-01-15 23:59:59+05:30', 1000)
on conflict (code) do nothing;

create or replace function sthamly_v3.redeem_gift(p_code text, p_user uuid)
returns jsonb
language plpgsql
security definer
set search_path = sthamly_v3, public
as $$
declare
  v sthamly_v3.gift_codes%rowtype;
begin
  select * into v from sthamly_v3.gift_codes where code = p_code for update;
  if not found then return jsonb_build_object('status', 'invalid', 'credits', 0); end if;
  if now() > v.expires_at then return jsonb_build_object('status', 'expired', 'credits', 0); end if;
  if v.redeemed >= v.max_redemptions then return jsonb_build_object('status', 'exhausted', 'credits', 0); end if;
  if exists (select 1 from sthamly_v3.gift_redemptions where code = p_code and user_id = p_user) then
    return jsonb_build_object('status', 'already', 'credits', 0);
  end if;

  insert into sthamly_v3.gift_redemptions (code, user_id) values (p_code, p_user);
  update sthamly_v3.gift_codes set redeemed = redeemed + 1 where code = p_code;
  return jsonb_build_object('status', 'ok', 'credits', v.credits);
end;
$$;

revoke execute on function sthamly_v3.redeem_gift(text, uuid) from public, anon, authenticated;
