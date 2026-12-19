-- Sthamly: agent share link. Owner link banata hai; link par agent ka SNAPSHOT hota hai
-- (naam, nirdesh, bhasha, tools, starters). Apps/connections/user id kabhi nahi jaate.
-- Dost login karke accept kare to uske account mein alag COPY banti hai.
-- Sirf worker (service role) padhta/likhta hai (RLS on, policy nahi). Ek agent ka ek hi active link.

create table if not exists sthamly_v3.agent_shares (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  agent_id uuid not null,
  token text not null unique check (char_length(token) between 20 and 64),
  snapshot jsonb not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days'),
  revoked_at timestamptz,
  accepted_count integer not null default 0
);

create unique index if not exists agent_shares_one_active_per_agent
  on sthamly_v3.agent_shares (user_id, agent_id)
  where revoked_at is null;

alter table sthamly_v3.agent_shares enable row level security;
grant select, insert, update, delete on sthamly_v3.agent_shares to service_role;
