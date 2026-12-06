-- Sthamly: projects. User ke paas projects (max 5 worker mein enforce). Project ke instructions
-- us project ki chats mein system message ki tarah jaate hain. Chat project se judi ho sakti hai (nullable).
-- Sirf worker (service role) padhta/likhta hai (RLS on, policy nahi).

create table if not exists sthamly_v3.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  instructions text not null default '' check (char_length(instructions) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_user_idx on sthamly_v3.projects (user_id, created_at);

alter table sthamly_v3.projects enable row level security;

alter table sthamly_v3.conversations
  add column if not exists project_id uuid references sthamly_v3.projects(id) on delete set null;

create index if not exists conversations_project_idx on sthamly_v3.conversations (project_id);
