-- Sthamly: public API keys (optimization API). Key ka sirf hash store hota hai; plain key ek baar dikhti hai.
-- Roz ki ginti (api_usage) atomic function se badhti hai. Sirf worker (service role) padhta/likhta hai.

create table if not exists sthamly_v3.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  key_prefix text not null,
  key_hash text not null unique,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);

create index if not exists api_keys_user_idx on sthamly_v3.api_keys (user_id);

create table if not exists sthamly_v3.api_usage (
  key_id uuid not null references sthamly_v3.api_keys(id) on delete cascade,
  day date not null,
  calls integer not null default 0,
  primary key (key_id, day)
);

alter table sthamly_v3.api_keys enable row level security;
alter table sthamly_v3.api_usage enable row level security;

-- Ek call ginta hai, sirf tab jab roz ki limit ke andar ho. true = chalne do, false = limit khatam.
create or replace function sthamly_v3.consume_api_call(p_key uuid, p_day date, p_limit integer)
returns boolean
language plpgsql
security definer
set search_path = sthamly_v3
as $$
declare
  v_calls integer;
begin
  insert into sthamly_v3.api_usage (key_id, day, calls) values (p_key, p_day, 0) on conflict do nothing;
  update sthamly_v3.api_usage
     set calls = calls + 1
   where key_id = p_key and day = p_day and calls < p_limit
   returning calls into v_calls;
  return v_calls is not null;
end;
$$;

revoke execute on function sthamly_v3.consume_api_call(uuid, date, integer) from public, anon, authenticated;
