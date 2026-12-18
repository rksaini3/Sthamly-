-- API wallet: plan ki mahine ki limit khatam hone ke baad har API call ka paisa (paise mein) yahin se katta hai.
-- Top-up Razorpay se aata hai; ref unique hai, isliye ek payment ka paisa dobara nahi jorta.
-- Sirf worker (service_role) likhta/padhta hai; RLS on.

create table if not exists sthamly_v3.api_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance_paise int not null default 0 check (balance_paise >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists sthamly_v3.api_wallet_topups (
  ref text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  paise int not null check (paise > 0),
  created_at timestamptz not null default now()
);

alter table sthamly_v3.api_wallets enable row level security;
alter table sthamly_v3.api_wallet_topups enable row level security;

grant select, insert, update, delete on sthamly_v3.api_wallets to service_role;
grant select, insert, update, delete on sthamly_v3.api_wallet_topups to service_role;

-- Top-up: ref pehle se hai to kuch nahi (false). Nahi to balance badhta hai.
create or replace function sthamly_v3.api_wallet_credit(p_user uuid, p_paise int, p_ref text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_paise is null or p_paise <= 0 then return false; end if;
  insert into sthamly_v3.api_wallet_topups (ref, user_id, paise) values (p_ref, p_user, p_paise)
  on conflict (ref) do nothing;
  if not found then return false; end if;
  insert into sthamly_v3.api_wallets (user_id, balance_paise) values (p_user, p_paise)
  on conflict (user_id) do update
    set balance_paise = sthamly_v3.api_wallets.balance_paise + excluded.balance_paise,
        updated_at = now();
  return true;
end;
$$;

-- Ek call ka kharcha. Balance kaafi na ho to false, aur kuch nahi katta.
create or replace function sthamly_v3.api_wallet_debit(p_user uuid, p_paise int)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_left int;
begin
  if p_paise is null or p_paise <= 0 then return false; end if;
  update sthamly_v3.api_wallets
     set balance_paise = balance_paise - p_paise, updated_at = now()
   where user_id = p_user and balance_paise >= p_paise
   returning balance_paise into v_left;
  return v_left is not null;
end;
$$;

revoke all on function sthamly_v3.api_wallet_credit(uuid, int, text) from public, anon, authenticated;
revoke all on function sthamly_v3.api_wallet_debit(uuid, int) from public, anon, authenticated;
grant execute on function sthamly_v3.api_wallet_credit(uuid, int, text) to service_role;
grant execute on function sthamly_v3.api_wallet_debit(uuid, int) to service_role;
