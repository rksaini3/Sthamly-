-- Sthamly: do tables jo worker use karta hai par kisi migration mein nahi the.
--   messages       : chat ka sawal aur jawab (history, chat route ka saveTurn)
--   project_steps  : orchestrator ka har kaam (routes/project.ts)
-- Projects table pehle se hai, usmein sirf zaroori columns jodte hain (agar na hon).
-- Ye migration dobara chalane par safe hai (if not exists / add column if not exists).

-- 1. messages
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  provider text,
  model text,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  finish_reason text,
  request_id text,
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_created_idx
  on public.messages (conversation_id, created_at);

alter table public.messages enable row level security;

-- messages par koi user policy nahi: worker service role se likhta/padhta hai (RLS bypass).

-- 2. projects: zaroori columns (pehle se hon to kuch nahi hota)
alter table public.projects add column if not exists prompt text;
alter table public.projects add column if not exists status text not null default 'planned';
alter table public.projects add column if not exists estimated_cost_inr numeric(10,2) not null default 0;
alter table public.projects add column if not exists spent_cost_inr numeric(10,2) not null default 0;
alter table public.projects add column if not exists created_at timestamptz not null default now();

-- 3. project_steps
create table if not exists public.project_steps (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  user_id uuid not null,
  idx integer not null,
  kind text not null check (kind in ('image', 'slides', 'website', 'document')),
  prompt text not null,
  status text not null default 'pending' check (status in ('pending', 'running', 'ready', 'failed')),
  file_id uuid,
  error_code text,
  attempts integer not null default 0,
  started_at timestamptz,
  created_at timestamptz not null default now(),
  unique (project_id, idx)
);

create index if not exists project_steps_project_idx
  on public.project_steps (project_id, idx);

alter table public.project_steps enable row level security;

drop policy if exists project_steps_select_own on public.project_steps;
create policy project_steps_select_own on public.project_steps
  for select to authenticated
  using (user_id = auth.uid());
