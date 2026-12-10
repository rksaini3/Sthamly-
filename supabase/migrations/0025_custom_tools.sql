-- Sthamly: user ke apne custom tools (naam, input fields, AI ka niyam). Sirf worker (service role) se access.
create table if not exists sthamly_v3.custom_tools (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  fields jsonb not null default '[]'::jsonb,
  rule text not null check (char_length(rule) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists custom_tools_user_idx on sthamly_v3.custom_tools (user_id, created_at desc);

alter table sthamly_v3.custom_tools enable row level security;
