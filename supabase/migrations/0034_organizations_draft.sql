-- DRAFT (abhi lagu nahi): Team/Enterprise ke liye sangathan, sadasya, bhoomikaayen aur seat.
-- Pattern wahi jo custom_agents mein hai: RLS on, sirf worker (service_role) likhta/padhta hai.
-- Seat ka daam, billing aur existing personal plan ka vilay abhi tay nahi hua; woh is file mein nahi hai.

create table if not exists sthamly_v3.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  owner_user_id uuid not null references auth.users(id) on delete restrict,
  plan text not null default 'team' check (plan in ('team', 'enterprise')),
  seat_quota int not null default 0 check (seat_quota >= 0),
  created_at timestamptz not null default now()
);

create table if not exists sthamly_v3.org_members (
  org_id uuid not null references sthamly_v3.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'manager', 'member')),
  seat_type text not null default 'standard' check (seat_type in ('standard', 'pro')),
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);

create index if not exists org_members_user_idx on sthamly_v3.org_members (user_id);

-- Ek user ek hi sangathan mein sadasya ho (pehle ke liye saadhaa niyam; badalna ho to yahan se).
create unique index if not exists org_members_one_org_per_user on sthamly_v3.org_members (user_id);

alter table sthamly_v3.organizations enable row level security;
alter table sthamly_v3.org_members enable row level security;

grant select, insert, update, delete on sthamly_v3.organizations to service_role;
grant select, insert, update, delete on sthamly_v3.org_members to service_role;
