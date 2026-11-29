-- Sthamly: शेड्यूल (baad ke liye sawaal). Sirf worker (service role) padhta aur likhta hai.
-- नोट: यह migration अभी लागू नहीं की गई है। Production par chalane se pehle maalik ki haan lein.

create table if not exists sthamly_v3.scheduled_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  prompt text not null check (char_length(prompt) between 1 and 500),
  run_at timestamptz not null,
  status text not null default 'pending'
    check (status in ('pending', 'running', 'done', 'failed', 'cancelled')),
  conversation_id uuid null,
  error_code text null,
  created_at timestamptz not null default now(),
  completed_at timestamptz null
);

create index if not exists scheduled_tasks_due_idx
  on sthamly_v3.scheduled_tasks (status, run_at);
create index if not exists scheduled_tasks_user_idx
  on sthamly_v3.scheduled_tasks (user_id, created_at desc);

alter table sthamly_v3.scheduled_tasks enable row level security;

-- Worker (service role) ko access. App (authenticated) seedha table nahi chhuta: sab kuch /api/schedules se.
grant select, insert, update, delete on sthamly_v3.scheduled_tasks to service_role;
