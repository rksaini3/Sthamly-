-- Live agent share: dost owner ka agent COPY nahi karta, owner ke agent se hi chat karta hai.
-- agent_shares.live = true wale link par accept karne wale ka access agent_share_members mein rehta hai.
-- Owner link band kare to access bhi band (worker har chat par link ki haalat dekhta hai).
-- Ek agent par ek copy link aur ek live link ek saath chal sakte hain (index ab live ko bhi ginta hai).
-- Sirf worker (service role) padhta/likhta hai (RLS on, policy nahi).

alter table sthamly_v3.agent_shares add column if not exists live boolean not null default false;

drop index if exists sthamly_v3.agent_shares_one_active_per_agent;
create unique index if not exists agent_shares_one_active_per_agent_mode
  on sthamly_v3.agent_shares (user_id, agent_id, live)
  where revoked_at is null;

create table if not exists sthamly_v3.agent_share_members (
  id uuid primary key default gen_random_uuid(),
  share_id uuid not null references sthamly_v3.agent_shares(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (share_id, user_id)
);

create index if not exists agent_share_members_user_idx on sthamly_v3.agent_share_members (user_id);

alter table sthamly_v3.agent_share_members enable row level security;
grant select, insert, update, delete on sthamly_v3.agent_share_members to service_role;
