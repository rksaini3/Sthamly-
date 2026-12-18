-- 1) Sadasya ka running kharcha (mahine-wise, ₹). usage_logs mein entry aate hi trigger jodta hai (sirf sangathan ke sadasya ka).
-- 2) Sangathan ka audit log: kisne kab seema, role, sadasya ya invite badla.
-- Sirf worker (service_role) likhta/padhta hai; RLS on.

create table if not exists sthamly_v3.member_spend (
  user_id uuid not null references auth.users(id) on delete cascade,
  month date not null,
  spend_inr numeric(12, 2) not null default 0 check (spend_inr >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, month)
);

create table if not exists sthamly_v3.org_audit (
  id bigint generated always as identity primary key,
  org_id uuid not null references sthamly_v3.organizations(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null check (char_length(action) between 1 and 60),
  target_user_id uuid references auth.users(id) on delete set null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists org_audit_org_idx on sthamly_v3.org_audit (org_id, created_at desc);

alter table sthamly_v3.member_spend enable row level security;
alter table sthamly_v3.org_audit enable row level security;

grant select, insert, update, delete on sthamly_v3.member_spend to service_role;
grant select, insert, update, delete on sthamly_v3.org_audit to service_role;
grant usage, select on sequence sthamly_v3.org_audit_id_seq to service_role;

-- Ek sadasya ka kharcha jodna. Sirf sangathan ke sadasya ke liye; baaki users ke liye kuch nahi.
create or replace function sthamly_v3.member_spend_add(p_user uuid, p_inr numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_inr is null or p_inr <= 0 then return; end if;
  if not exists (select 1 from sthamly_v3.org_members where user_id = p_user) then return; end if;
  insert into sthamly_v3.member_spend (user_id, month, spend_inr)
  values (p_user, date_trunc('month', now() at time zone 'utc')::date, p_inr)
  on conflict (user_id, month) do update
    set spend_inr = sthamly_v3.member_spend.spend_inr + excluded.spend_inr,
        updated_at = now();
end;
$$;

-- usage_logs mein nayi entry: uska ₹ kharcha sadasya ke khate mein.
create or replace function sthamly_v3.usage_logs_member_spend()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform sthamly_v3.member_spend_add(new.user_id, coalesce(new.estimated_cost_inr, 0)::numeric);
  return new;
end;
$$;

drop trigger if exists usage_logs_member_spend_trg on sthamly_v3.usage_logs;
create trigger usage_logs_member_spend_trg
  after insert on sthamly_v3.usage_logs
  for each row execute function sthamly_v3.usage_logs_member_spend();

revoke all on function sthamly_v3.member_spend_add(uuid, numeric) from public, anon, authenticated;
grant execute on function sthamly_v3.member_spend_add(uuid, numeric) to service_role;
