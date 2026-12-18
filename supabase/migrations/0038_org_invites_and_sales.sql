-- Team invite link (token sirf hash mein; ek baar, 7 din mein expire) aur Enterprise "Contact sales" leads.
-- Sirf worker (service_role) likhta/padhta hai; RLS on.

create table if not exists sthamly_v3.org_invites (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references sthamly_v3.organizations(id) on delete cascade,
  token_hash text not null unique,
  role text not null check (role in ('admin', 'manager', 'member')),
  seat_type text not null default 'standard' check (seat_type in ('standard', 'pro')),
  created_by uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists org_invites_org_idx on sthamly_v3.org_invites (org_id);

create table if not exists sthamly_v3.sales_leads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  company text check (char_length(company) <= 160),
  email text not null check (char_length(email) between 3 and 254),
  team_size text check (char_length(team_size) <= 40),
  message text check (char_length(message) <= 2000),
  created_at timestamptz not null default now()
);

alter table sthamly_v3.org_invites enable row level security;
alter table sthamly_v3.sales_leads enable row level security;

grant select, insert, update, delete on sthamly_v3.org_invites to service_role;
grant select, insert, update, delete on sthamly_v3.sales_leads to service_role;
